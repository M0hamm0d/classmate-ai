import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

export function useTranscript(lectureId) {
  const auth = useAuthStore()

  const transcript = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const recording = ref(null)
  const recordingUrl = ref(null)

  async function fetchTranscript() {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }

    loading.value = true
    error.value = null

    try {
      // Fetch transcript + recording in parallel
      const [transcriptRes, recordingRes] = await Promise.all([
        supabase
          .from('transcripts')
          .select('id, lecture_id, content, segments, status, created_at')
          .eq('lecture_id', lectureId)
          .eq('user_id', auth.userId)
          .maybeSingle(),
        supabase
          .from('recordings')
          .select('id, storage_path, duration_seconds, file_size')
          .eq('lecture_id', lectureId)
          .eq('user_id', auth.userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

      if (transcriptRes.error) throw transcriptRes.error
      if (recordingRes.error) throw recordingRes.error

      transcript.value = transcriptRes.data
      recording.value = recordingRes.data

      // Get signed URL for the audio file
      if (recording.value?.storage_path) {
        const { data: urlData, error: urlError } = await supabase.storage
          .from('recordings')
          .createSignedUrl(recording.value.storage_path, 3600)

        if (!urlError && urlData?.signedUrl) {
          recordingUrl.value = urlData.signedUrl
        }
      }
    } catch (err) {
      console.error('Fetch transcript error:', err)
      error.value = err.message ?? 'Failed to load transcript'
    } finally {
      loading.value = false
    }
  }

  // ── Computed ──

  const segments = computed(() => {
    if (!transcript.value?.segments) return []
    // segments is stored as JSONB — ensure it's an array
    const segs = transcript.value.segments
    return Array.isArray(segs) ? segs : []
  })

  const fullContent = computed(() => {
    return transcript.value?.content ?? ''
  })

  const status = computed(() => {
    return transcript.value?.status ?? null
  })

  const isProcessing = computed(() => status.value === 'processing')
  const isReady = computed(() => status.value === 'ready')
  const isFailed = computed(() => status.value === 'failed')
  const hasTranscript = computed(() => !!transcript.value)
  const hasSegments = computed(() => segments.value.length > 0)
  const hasRecording = computed(() => !!recording.value)

  const segmentCount = computed(() => segments.value.length)

  const totalDuration = computed(() => {
    if (!segments.value.length) return 0
    const last = segments.value[segments.value.length - 1]
    return last?.end ?? 0
  })

  return {
    // Data
    transcript,
    recording,
    recordingUrl,
    loading,
    error,

    // Computed
    segments,
    fullContent,
    status,
    isProcessing,
    isReady,
    isFailed,
    hasTranscript,
    hasSegments,
    hasRecording,
    segmentCount,
    totalDuration,

    // Actions
    fetchTranscript,
  }
}
