import { ref, computed, onBeforeUnmount } from 'vue'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Recording states:
 *   idle        → not recording, ready to start
 *   requesting  → asking for microphone permission
 *   recording   → actively capturing audio
 *   paused      → recording paused
 *   stopping    → user confirmed stop, waiting for MediaRecorder to finalize
 *   uploading   → uploading blob to Supabase Storage
 *   complete    → upload finished, recording saved
 *   error       → something went wrong
 */

function browserSupported() {
  return (
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  )
}

function getSupportedMimeType() {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/mp4',
    'audio/wav',
  ]
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || ''
}

export function useRecording() {
  const auth = useAuthStore()

  // ── State ──
  const state = ref('idle')
  const error = ref(null)
  const durationSeconds = ref(0)
  const uploadProgress = ref(0)

  // ── Internal refs ──
  let mediaRecorder = null
  let audioStream = null
  let chunks = []
  let timerInterval = null
  let audioBlob = null

  // ── Public computed ──
  const isRecording = computed(() => state.value === 'recording')
  const isPaused = computed(() => state.value === 'paused')
  const isUploading = computed(() => state.value === 'uploading')
  const isComplete = computed(() => state.value === 'complete')
  const isError = computed(() => state.value === 'error')
  const isIdle = computed(() => state.value === 'idle')
  const canPauseResume = computed(() => state.value === 'recording' || state.value === 'paused')

  const formattedDuration = computed(() => {
    const total = durationSeconds.value
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s = total % 60
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  })

  // ── Timer ──
  function startTimer() {
    stopTimer()
    timerInterval = setInterval(() => {
      durationSeconds.value++
    }, 1000)
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval)
      timerInterval = null
    }
  }

  function pauseTimer() {
    stopTimer()
  }

  function resumeTimer() {
    timerInterval = setInterval(() => {
      durationSeconds.value++
    }, 1000)
  }

  // ── Core recording methods ──

  /**
   * Request microphone permission and prepare the stream.
   */
  async function requestMicrophone() {
    if (state.value !== 'idle' && state.value !== 'error') return

    // Check browser support first
    if (!browserSupported()) {
      state.value = 'error'
      error.value =
        'Your browser does not support audio recording. Please use a modern browser like Chrome, Firefox, or Edge.'
      return false
    }

    // Check if served over secure context
    if (!window.isSecureContext) {
      state.value = 'error'
      error.value =
        'Microphone access requires a secure connection (HTTPS). Please access this app via HTTPS or localhost.'
      return false
    }

    state.value = 'requesting'
    error.value = null

    try {
      audioStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      })
      return true
    } catch (err) {
      state.value = 'error'
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        error.value =
          'Microphone access was denied. Please allow microphone access in your browser settings and try again.'
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        error.value = 'No microphone found. Please connect a microphone and try again.'
      } else if (err.name === 'NotReadableError') {
        error.value =
          'Microphone is already in use by another application. Please close other apps using the microphone.'
      } else {
        error.value = `Could not access microphone: ${err.message}`
      }
      return false
    }
  }

  /**
   * Start recording audio.
   */
  async function startRecording() {
    // Prevent starting if already recording
    if (state.value === 'recording' || state.value === 'paused') return

    // Request mic if not already done
    if (!audioStream) {
      const ok = await requestMicrophone()
      if (!ok) return
    }

    chunks = []
    audioBlob = null
    durationSeconds.value = 0

    // Determine supported MIME type
    const mimeType = getSupportedMimeType()

    try {
      mediaRecorder = mimeType
        ? new MediaRecorder(audioStream, { mimeType })
        : new MediaRecorder(audioStream)
    } catch (err) {
      state.value = 'error'
      error.value = `Could not start recording: ${err.message}`
      cleanupStream()
      return
    }

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data)
      }
    }

    mediaRecorder.onstop = () => {
      audioBlob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' })
      chunks = []
      state.value = 'stopping'
    }

    mediaRecorder.onerror = (e) => {
      state.value = 'error'
      error.value = `Recording error: ${e.error?.message ?? 'Unknown error'}`
      cleanupStream()
    }

    try {
      mediaRecorder.start(1000) // Collect data every second
      state.value = 'recording'
      startTimer()
    } catch (err) {
      state.value = 'error'
      error.value = `Could not start recording: ${err.message}`
      cleanupStream()
    }
  }

  /**
   * Pause recording.
   */
  function pauseRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.pause()
      state.value = 'paused'
      pauseTimer()
    }
  }

  /**
   * Resume recording from pause.
   */
  function resumeRecording() {
    if (mediaRecorder && mediaRecorder.state === 'paused') {
      mediaRecorder.resume()
      state.value = 'recording'
      resumeTimer()
    }
  }

  /**
   * Stop recording. MediaRecorder fires onstop → state becomes 'stopping'.
   */
  function stopRecording() {
    if (
      mediaRecorder &&
      (mediaRecorder.state === 'recording' || mediaRecorder.state === 'paused')
    ) {
      stopTimer()
      mediaRecorder.stop()
    }
  }

  /**
   * Upload the recorded audio to Supabase Storage and save lecture metadata.
   */
  async function saveRecording(lectureData) {
    if (!audioBlob) {
      return { lectureId: null, error: 'No recording to save.' }
    }

    // Reject very short recordings (< 2 seconds)
    if (durationSeconds.value < 2) {
      state.value = 'error'
      error.value = 'Recording is too short. Please record for at least 2 seconds.'
      return { lectureId: null, error: error.value }
    }

    state.value = 'uploading'
    uploadProgress.value = 0
    error.value = null
    let createdLectureId = null

    try {
      // 1. Create the lecture row first (status: uploading)
      const { data: lecture, error: lectureError } = await supabase
        .from('lectures')
        .insert({
          user_id: auth.userId,
          course_id: lectureData.courseId,
          title: lectureData.title,
          description: lectureData.description || null,
          lecture_date: new Date().toISOString().split('T')[0],
          duration_seconds: durationSeconds.value,
          status: 'uploading',
        })
        .select()
        .single()

      if (lectureError) throw new Error(lectureError.message)
      createdLectureId = lecture.id

      // 2. Upload the audio file to storage
      const fileExt = audioBlob.type.includes('webm')
        ? 'webm'
        : audioBlob.type.includes('ogg')
          ? 'ogg'
          : audioBlob.type.includes('mp4')
            ? 'mp4'
            : 'webm'
      const storagePath = `${auth.userId}/${lectureData.courseId}/${lecture.id}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('recordings')
        .upload(storagePath, audioBlob, {
          contentType: audioBlob.type || 'audio/webm',
          upsert: false,
        })

      if (uploadError) {
        await supabase.from('lectures').update({ status: 'failed' }).eq('id', lecture.id)
        throw new Error(uploadError.message)
      }

      // 3. Save recording metadata
      const { error: recordingError } = await supabase.from('recordings').insert({
        lecture_id: lecture.id,
        user_id: auth.userId,
        storage_path: storagePath,
        duration_seconds: durationSeconds.value,
        file_size: audioBlob.size,
      })

      if (recordingError) throw new Error(recordingError.message)

      // 4. Update lecture status to processing
      await supabase.from('lectures').update({ status: 'processing' }).eq('id', lecture.id)

      // 5. Clean up
      cleanupStream()
      audioBlob = null
      state.value = 'complete'

      // 6. Trigger transcription (non-blocking — UI will poll for completion)
      // Errors are surfaced via the lecture detail page's retry button
      supabase.functions
        .invoke('transcribe-lecture', { body: { lecture_id: lecture.id } })
        .then(({ data, error: fnErr }) => {
          if (fnErr) {
            console.error('Transcription error:', fnErr)
          } else if (data?.error) {
            console.error('Transcription failed:', data.error)
          } else {
            console.log('Transcription complete:', data)
          }
        })
        .catch((err) => {
          console.error('Transcription invoke error:', err.message || err)
        })

      return { lectureId: lecture.id, error: null }
    } catch (err) {
      state.value = 'error'
      error.value = err.message ?? 'Upload failed. Your recording was not saved.'
      // If a lecture was created but subsequent steps failed, mark it as failed
      // so it doesn't stay stuck in 'uploading' status
      if (createdLectureId) {
        try {
          await supabase.from('lectures').update({ status: 'failed' }).eq('id', createdLectureId)
        } catch (_) { /* best-effort cleanup */ }
      }
      return { lectureId: null, error: error.value }
    }
  }

  /**
   * Cancel the current recording without saving.
   */
  function cancelRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop()
    }
    stopTimer()
    cleanupStream()
    audioBlob = null
    chunks = []
    durationSeconds.value = 0
    state.value = 'idle'
    error.value = null
  }

  /**
   * Reset to idle state after a complete or error.
   */
  function reset() {
    cleanupStream()
    audioBlob = null
    chunks = []
    durationSeconds.value = 0
    uploadProgress.value = 0
    state.value = 'idle'
    error.value = null
  }

  // ── Helpers ──

  function cleanupStream() {
    if (audioStream) {
      audioStream.getTracks().forEach((track) => track.stop())
      audioStream = null
    }
    mediaRecorder = null
  }

  /**
   * Handle beforeunload to warn user if recording is active.
   */
  function onBeforeUnload(e) {
    if (state.value === 'recording' || state.value === 'paused') {
      e.preventDefault()
      e.returnValue = ''
    }
  }

  // Register/deregister the beforeunload handler
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', onBeforeUnload)
  }

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', onBeforeUnload)
    stopTimer()
    cleanupStream()
  })

  return {
    // State
    state,
    error,
    durationSeconds,
    uploadProgress,

    // Computed
    isRecording,
    isPaused,
    isUploading,
    isComplete,
    isError,
    isIdle,
    canPauseResume,
    formattedDuration,

    // Actions
    requestMicrophone,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    saveRecording,
    cancelRecording,
    reset,
  }
}
