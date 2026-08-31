import { ref } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages transcription lifecycle:
 * - Manual trigger via Edge Function
 * - Error handling and retry
 * - Status polling
 */
export function useTranscription() {
  const auth = useAuthStore()

  const transcribing = ref(false)
  const error = ref(null)
  const success = ref(false)

  /**
   * Trigger transcription for a lecture.
   * Call this manually when auto-transcription failed or was skipped.
   */
  async function transcribe(lectureId) {
    if (!auth.userId || !lectureId) return false
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return false
    }

    transcribing.value = true
    error.value = null
    success.value = false

    try {
      // Update lecture status to processing
      await supabase
        .from('lectures')
        .update({ status: 'processing' })
        .eq('id', lectureId)
        .eq('user_id', auth.userId)

      // Invoke Edge Function
      const { data, error: fnErr } = await supabase.functions.invoke('transcribe-lecture', {
        body: { lecture_id: lectureId },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      success.value = true
      return true
    } catch (err) {
      console.error('Transcription error:', err)
      error.value = err.message ?? 'Transcription failed. Please try again.'
      return false
    } finally {
      transcribing.value = false
    }
  }

  /**
   * Reset lecture status from 'processing' back to 'ready'
   * (for cases where transcription is stuck)
   */
  async function resetStatus(lectureId) {
    if (!auth.userId || !lectureId) return

    try {
      await supabase
        .from('lectures')
        .update({ status: 'ready' })
        .eq('id', lectureId)
        .eq('user_id', auth.userId)
    } catch (err) {
      console.error('Reset status error:', err)
    }
  }

  return {
    transcribing,
    error,
    success,
    transcribe,
    resetStatus,
  }
}
