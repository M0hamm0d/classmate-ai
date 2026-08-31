import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages the AI lecture analysis lifecycle:
 * - Fetching persisted analyses
 * - Triggering new analysis via Edge Function
 * - Polling processing status
 * - Retry on failure
 */
export function useAnalysis(lectureId) {
  const auth = useAuthStore()

  const analysis = ref(null)
  const processingJob = ref(null)
  const loading = ref(false)
  const analyzing = ref(false)
  const error = ref(null)
  const summaryMode = ref('standard')

  // ── Fetch persisted analysis ──
  async function fetchAnalysis(mode) {
    const fetchMode = mode || summaryMode.value
    if (!auth.userId || !lectureId) return null
    if (!isSupabaseConfigured()) return null

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('lecture_analyses')
        .select('*')
        .eq('lecture_id', lectureId)
        .eq('user_id', auth.userId)
        .eq('summary_mode', fetchMode)
        .maybeSingle()

      if (fetchErr) throw fetchErr
      analysis.value = data
      return data
    } catch (err) {
      console.error('Fetch analysis error:', err)
      error.value = err.message ?? 'Failed to load analysis'
      return null
    } finally {
      loading.value = false
    }
  }

  // ── Fetch processing job status ──
  async function fetchProcessingStatus() {
    if (!auth.userId || !lectureId) return null
    if (!isSupabaseConfigured()) return null

    try {
      const { data, error: fetchErr } = await supabase
        .from('processing_jobs')
        .select('id, status, error_message, summary_mode, started_at, completed_at')
        .eq('lecture_id', lectureId)
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (fetchErr) throw fetchErr
      processingJob.value = data
      return data
    } catch (err) {
      console.error('Fetch processing status error:', err)
      return null
    }
  }

  // ── Trigger analysis via Edge Function ──
  async function startAnalysis(mode) {
    const triggerMode = mode || summaryMode.value
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }

    analyzing.value = true
    error.value = null

    try {
      // Update summary mode
      summaryMode.value = triggerMode

      // Create processing job locally
      processingJob.value = {
        ...processingJob.value,
        status: 'analyzing',
        summary_mode: triggerMode,
        started_at: new Date().toISOString(),
        error_message: null,
      }

      // Invoke Edge Function
      const { data, error: fnErr } = await supabase.functions.invoke('analyze-lecture', {
        body: {
          lecture_id: lectureId,
          summary_mode: triggerMode,
        },
      })

      if (fnErr) throw fnErr

      if (data?.error) throw new Error(data.error)

      // Analysis complete — fetch the persisted result
      await fetchAnalysis(triggerMode)

      // Update processing job
      processingJob.value = {
        ...processingJob.value,
        status: 'completed',
        completed_at: new Date().toISOString(),
      }
    } catch (err) {
      console.error('Analysis error:', err)
      error.value = err.message ?? 'Analysis failed. Please try again.'

      // Update processing job to failed
      processingJob.value = {
        ...processingJob.value,
        status: 'failed',
        error_message: error.value,
      }
    } finally {
      analyzing.value = false
    }
  }

  // ── Retry failed analysis ──
  async function retryAnalysis() {
    // Clean up old failed job
    if (processingJob.value?.id && processingJob.value.status === 'failed') {
      try {
        await supabase.from('processing_jobs').delete().eq('id', processingJob.value.id)
      } catch {
        // Ignore cleanup errors
      }
    }

    processingJob.value = null
    await startAnalysis(summaryMode.value)
  }

  // ── Change summary mode and re-fetch ──
  async function changeMode(mode) {
    summaryMode.value = mode
    analysis.value = null
    await fetchAnalysis(mode)
  }

  // ── Computed ──
  const hasAnalysis = computed(() => !!analysis.value)
  const isProcessing = computed(() => {
    return (
      analyzing.value ||
      processingJob.value?.status === 'analyzing' ||
      processingJob.value?.status === 'pending' ||
      processingJob.value?.status === 'transcribing'
    )
  })
  const isFailed = computed(() => processingJob.value?.status === 'failed')
  const isCompleted = computed(() => processingJob.value?.status === 'completed')
  const hasJob = computed(() => !!processingJob.value)

  const overview = computed(() => analysis.value?.overview ?? '')
  const mainTopics = computed(() => {
    const raw = analysis.value?.main_topics
    return Array.isArray(raw) ? raw : []
  })
  const keyTakeaways = computed(() => {
    const raw = analysis.value?.key_takeaways
    return Array.isArray(raw) ? raw : []
  })
  const definitions = computed(() => {
    const raw = analysis.value?.definitions
    return Array.isArray(raw) ? raw : []
  })
  const concepts = computed(() => {
    const raw = analysis.value?.concepts
    return Array.isArray(raw) ? raw : []
  })
  const examples = computed(() => {
    const raw = analysis.value?.examples
    return Array.isArray(raw) ? raw : []
  })
  const processes = computed(() => {
    const raw = analysis.value?.processes
    return Array.isArray(raw) ? raw : []
  })
  const formulas = computed(() => {
    const raw = analysis.value?.formulas
    return Array.isArray(raw) ? raw : []
  })
  const distinctions = computed(() => {
    const raw = analysis.value?.distinctions
    return Array.isArray(raw) ? raw : []
  })
  const lecturerEmphasis = computed(() => {
    const raw = analysis.value?.lecturer_emphasis
    return Array.isArray(raw) ? raw : []
  })

  return {
    // Data
    analysis,
    processingJob,
    loading,
    analyzing,
    error,
    summaryMode,

    // Computed
    hasAnalysis,
    isProcessing,
    isFailed,
    isCompleted,
    hasJob,
    overview,
    mainTopics,
    keyTakeaways,
    definitions,
    concepts,
    examples,
    processes,
    formulas,
    distinctions,
    lecturerEmphasis,

    // Actions
    fetchAnalysis,
    fetchProcessingStatus,
    startAnalysis,
    retryAnalysis,
    changeMode,
  }
}
