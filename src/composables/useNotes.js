import { ref, computed, watch } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages personal notes for a specific lecture.
 * - One note per lecture per user
 * - Autosave with debounce
 * - Save status tracking
 */
export function useNotes(lectureId) {
  const auth = useAuthStore()

  const note = ref(null)
  const content = ref('')
  const loading = ref(false)
  const saving = ref(false)
  const saved = ref(true)
  const error = ref(null)
  const lastSaved = ref(null)

  // ── Fetch note ──
  async function fetchNote() {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) {
      loading.value = false
      return
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('personal_notes')
        .select('id, content, created_at, updated_at')
        .eq('lecture_id', lectureId)
        .eq('user_id', auth.userId)
        .maybeSingle()

      if (fetchErr) throw fetchErr

      note.value = data
      content.value = data?.content ?? ''
      lastSaved.value = data?.updated_at ?? null
      saved.value = true
    } catch (err) {
      console.error('Fetch note error:', err)
      error.value = err.message ?? 'Failed to load notes'
    } finally {
      loading.value = false
    }
  }

  // ── Save note ──
  async function saveNote(newContent) {
    if (!auth.userId || !lectureId) return false
    if (!isSupabaseConfigured()) return false

    saving.value = true
    error.value = null

    try {
      const contentToSave = newContent ?? content.value

      if (note.value?.id) {
        // Update existing note (allow empty content to clear notes)
        const { error: updateErr } = await supabase
          .from('personal_notes')
          .update({ content: contentToSave })
          .eq('id', note.value.id)
          .eq('user_id', auth.userId)

        if (updateErr) throw updateErr
      } else if (contentToSave.trim()) {
        // Only create a new note if there's actual content
        const { data, error: insertErr } = await supabase
          .from('personal_notes')
          .insert({
            lecture_id: lectureId,
            user_id: auth.userId,
            content: contentToSave,
          })
          .select('id, created_at, updated_at')
          .single()

        if (insertErr) throw insertErr
        note.value = data
      } else {
        // Empty content and no existing note — nothing to save
        return true
      }

      content.value = contentToSave
      lastSaved.value = new Date().toISOString()
      saved.value = true
      return true
    } catch (err) {
      console.error('Save note error:', err)
      error.value = err.message ?? 'Failed to save notes'
      saved.value = false
      return false
    } finally {
      saving.value = false
    }
  }

  // ── Delete note ──
  async function deleteNote() {
    if (!note.value?.id || !auth.userId) return false

    try {
      const { error: delErr } = await supabase
        .from('personal_notes')
        .delete()
        .eq('id', note.value.id)
        .eq('user_id', auth.userId)

      if (delErr) throw delErr

      note.value = null
      content.value = ''
      lastSaved.value = null
      saved.value = true
      return true
    } catch (err) {
      console.error('Delete note error:', err)
      error.value = err.message ?? 'Failed to delete notes'
      return false
    }
  }

  // ── Mark as unsaved ──
  function markUnsaved() {
    saved.value = false
  }

  // ── Computed ──
  const hasNote = computed(() => !!note.value)
  const hasContent = computed(() => content.value.trim().length > 0)
  const wordCount = computed(() => {
    const text = content.value.trim()
    if (!text) return 0
    return text.split(/\s+/).length
  })

  const saveStatus = computed(() => {
    if (saving.value) return 'saving'
    if (!saved.value) return 'unsaved'
    return 'saved'
  })

  const formattedLastSaved = computed(() => {
    if (!lastSaved.value) return ''
    const d = new Date(lastSaved.value)
    const now = new Date()
    const diffMs = now - d
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  })

  return {
    // Data
    note,
    content,
    loading,
    saving,
    saved,
    error,
    lastSaved,

    // Computed
    hasNote,
    hasContent,
    wordCount,
    saveStatus,
    formattedLastSaved,

    // Actions
    fetchNote,
    saveNote,
    deleteNote,
    markUnsaved,
  }
}
