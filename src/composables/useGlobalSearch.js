import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

const RECENT_SEARCHES_KEY = 'classmate_recent_searches'
const MAX_RECENT = 8

/**
 * Global search across all student data:
 * courses, lectures, transcripts, AI notes, personal notes,
 * materials, flashcards, study questions.
 */
export function useGlobalSearch() {
  const auth = useAuthStore()

  const query = ref('')
  const results = ref([])
  const loading = ref(false)
  const error = ref(null)
  const hasSearched = ref(false)
  const totalResults = ref(0)

  // Recent searches (persisted in localStorage)
  const recentSearches = ref(loadRecent())

  function loadRecent() {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY)
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  }

  function saveRecent(term) {
    const trimmed = term.trim()
    if (!trimmed || trimmed.length < 2) return

    const updated = [trimmed, ...recentSearches.value.filter((s) => s !== trimmed)].slice(
      0,
      MAX_RECENT
    )
    recentSearches.value = updated
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
    } catch {
      // Non-critical
    }
  }

  function clearRecent() {
    recentSearches.value = []
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY)
    } catch {
      // Non-critical
    }
  }

  // ── Search ──
  async function search(searchQuery) {
    const q = (searchQuery || query.value || '').trim()

    if (!q || q.length < 2) {
      results.value = []
      hasSearched.value = false
      totalResults.value = 0
      return
    }

    if (!auth.userId || !isSupabaseConfigured()) {
      error.value = 'Search is not available.'
      return
    }

    query.value = q
    loading.value = true
    error.value = null
    hasSearched.value = true

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('global-search', {
        body: { query: q, limit: 30 },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      results.value = data?.results || []
      totalResults.value = data?.total || 0

      // Save to recent
      saveRecent(q)
    } catch (err) {
      console.error('Global search error:', err)
      error.value = err.message ?? 'Search failed'
      results.value = []
      totalResults.value = 0
    } finally {
      loading.value = false
    }
  }

  // ── Group results by type ──
  const groupedResults = computed(() => {
    const groups = {}
    for (const r of results.value) {
      if (!groups[r.type]) groups[r.type] = []
      groups[r.type].push(r)
    }
    return groups
  })

  const resultTypes = computed(() => Object.keys(groupedResults.value))

  // ── Type labels ──
  const typeLabels = {
    course: 'Courses',
    lecture: 'Lectures',
    transcript: 'Transcripts',
    'ai-notes': 'AI Notes',
    'personal-notes': 'My Notes',
    material: 'Materials',
    flashcard: 'Flashcards',
    practice: 'Practice Questions',
  }

  const typeIcons = {
    course: '📚',
    lecture: '🎙️',
    transcript: '📝',
    'ai-notes': '🤖',
    'personal-notes': '✏️',
    material: '📁',
    flashcard: '🃏',
    practice: '❓',
  }

  function getTypeLabel(type) {
    return typeLabels[type] || type
  }

  function getTypeIcon(type) {
    return typeIcons[type] || '📄'
  }

  return {
    query,
    results,
    loading,
    error,
    hasSearched,
    totalResults,
    recentSearches,
    groupedResults,
    resultTypes,
    search,
    clearRecent,
    getTypeLabel,
    getTypeIcon,
  }
}
