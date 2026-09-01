import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages flashcard lifecycle:
 * - Fetching persisted flashcards
 * - Generating new flashcards via Edge Function
 * - Editing and deleting cards
 * - Study session state (current card, reveal, rate difficulty)
 */
export function useFlashcards(lectureId) {
  const auth = useAuthStore()

  const flashcards = ref([])
  const loading = ref(false)
  const generating = ref(false)
  const error = ref(null)

  // ── Study session state ──
  const currentIndex = ref(0)
  const isRevealed = ref(false)
  const sessionComplete = ref(false)

  // ── Fetch persisted flashcards ──
  async function fetchFlashcards() {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('flashcards')
        .select('*')
        .eq('lecture_id', lectureId)
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: true })

      if (fetchErr) throw fetchErr
      flashcards.value = data || []
    } catch (err) {
      console.error('Fetch flashcards error:', err)
      error.value = err.message ?? 'Failed to load flashcards'
    } finally {
      loading.value = false
    }
  }

  // ── Generate flashcards via Edge Function ──
  async function generateFlashcards() {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }

    generating.value = true
    error.value = null

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('generate-flashcards', {
        body: { lecture_id: lectureId },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      // Refetch persisted flashcards
      await fetchFlashcards()

      // Reset study session
      resetSession()
    } catch (err) {
      console.error('Generate flashcards error:', err)
      error.value = err.message ?? 'Failed to generate flashcards'
    } finally {
      generating.value = false
    }
  }

  // ── Update a flashcard ──
  async function updateFlashcard(id, updates) {
    try {
      const { error: updateErr } = await supabase
        .from('flashcards')
        .update(updates)
        .eq('id', id)
        .eq('user_id', auth.userId)

      if (updateErr) throw updateErr

      // Update local state
      const idx = flashcards.value.findIndex((c) => c.id === id)
      if (idx !== -1) {
        flashcards.value[idx] = { ...flashcards.value[idx], ...updates }
      }
      return true
    } catch (err) {
      console.error('Update flashcard error:', err)
      return false
    }
  }

  // ── Delete a flashcard ──
  async function deleteFlashcard(id) {
    try {
      const { error: delErr } = await supabase
        .from('flashcards')
        .delete()
        .eq('id', id)
        .eq('user_id', auth.userId)

      if (delErr) throw delErr

      flashcards.value = flashcards.value.filter((c) => c.id !== id)

      // Adjust current index if needed
      if (currentIndex.value >= flashcards.value.length) {
        currentIndex.value = Math.max(0, flashcards.value.length - 1)
      }
      if (flashcards.value.length === 0) {
        sessionComplete.value = true
      }
      return true
    } catch (err) {
      console.error('Delete flashcard error:', err)
      return false
    }
  }

  // ── Study session controls ──
  function reveal() {
    isRevealed.value = true
  }

  function hide() {
    isRevealed.value = false
  }

  function next() {
    if (currentIndex.value < flashcards.value.length - 1) {
      currentIndex.value++
      isRevealed.value = false
    } else {
      sessionComplete.value = true
    }
  }

  function previous() {
    if (currentIndex.value > 0) {
      currentIndex.value--
      isRevealed.value = false
    }
  }

  async function markDifficulty(difficulty) {
    const card = flashcards.value[currentIndex.value]
    if (!card) return

    await updateFlashcard(card.id, {
      difficulty,
      times_studied: (card.times_studied || 0) + 1,
      last_studied_at: new Date().toISOString(),
    })

    next()
  }

  function resetSession() {
    currentIndex.value = 0
    isRevealed.value = false
    sessionComplete.value = false
  }

  // ── Computed ──
  const hasFlashcards = computed(() => flashcards.value.length > 0)
  const currentCard = computed(() => flashcards.value[currentIndex.value] ?? null)
  const totalCards = computed(() => flashcards.value.length)
  const progress = computed(() => {
    if (totalCards.value === 0) return 0
    return Math.round(((currentIndex.value + 1) / totalCards.value) * 100)
  })

  const categoryCounts = computed(() => {
    const counts = {}
    for (const card of flashcards.value) {
      counts[card.category] = (counts[card.category] || 0) + 1
    }
    return counts
  })

  const difficultyCounts = computed(() => {
    const counts = { new: 0, easy: 0, hard: 0 }
    for (const card of flashcards.value) {
      counts[card.difficulty] = (counts[card.difficulty] || 0) + 1
    }
    return counts
  })

  return {
    // Data
    flashcards,
    loading,
    generating,
    error,

    // Study session
    currentIndex,
    isRevealed,
    sessionComplete,
    currentCard,
    totalCards,
    progress,
    categoryCounts,
    difficultyCounts,

    // Actions
    fetchFlashcards,
    generateFlashcards,
    updateFlashcard,
    deleteFlashcard,
    reveal,
    hide,
    next,
    previous,
    markDifficulty,
    resetSession,
  }
}
