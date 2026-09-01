import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages exam practice questions:
 * - Fetching saved questions
 * - Generating new questions via Edge Function
 * - Star/unstar, review tracking
 * - Session state (current question, reveal, navigate)
 */
export function useExamPractice() {
  const auth = useAuthStore()

  const questions = ref([])
  const lectures = ref([])
  const loading = ref(false)
  const generating = ref(false)
  const error = ref(null)

  // ── Config ──
  const configTypes = ref(['multiple_choice', 'short_answer', 'theory'])
  const configDifficulty = ref('medium')
  const configCount = ref(10)
  const configLectureIds = ref([])

  // ── Session state ──
  const currentIndex = ref(0)
  const showAnswer = ref(false)
  const sessionComplete = ref(false)
  const sessionQuestions = ref([]) // Subset for current session

  // ── Filters ──
  const filterType = ref('')
  const filterDifficulty = ref('')
  const filterStarred = ref(false)
  const searchQuery = ref('')

  // ── Fetch saved questions ──
  async function fetchQuestions() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('study_questions')
        .select('*')
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: false })

      if (fetchErr) throw fetchErr
      questions.value = data || []
    } catch (err) {
      console.error('Fetch study questions error:', err)
      error.value = err.message ?? 'Failed to load questions'
    } finally {
      loading.value = false
    }
  }

  // ── Fetch lectures (for multi-lecture picker) ──
  async function fetchLectures() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    try {
      const { data, error: fetchErr } = await supabase
        .from('lectures')
        .select('id, title, status, course_id, courses(name, code)')
        .eq('user_id', auth.userId)
        .eq('status', 'ready')
        .order('created_at', { ascending: false })

      if (fetchErr) throw fetchErr
      lectures.value = data || []
    } catch (err) {
      console.error('Fetch lectures error:', err)
    }
  }

  // ── Generate via Edge Function ──
  async function generate() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }
    if (configLectureIds.value.length === 0) {
      error.value = 'Select at least one lecture.'
      return
    }

    generating.value = true
    error.value = null

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('generate-exam-practice', {
        body: {
          lecture_ids: configLectureIds.value,
          question_types: configTypes.value,
          difficulty: configDifficulty.value,
          question_count: configCount.value,
        },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      // Prepend new questions
      if (data?.questions) {
        questions.value = [...data.questions, ...questions.value]
      }

      return data
    } catch (err) {
      console.error('Generate exam practice error:', err)
      error.value = err.message ?? 'Failed to generate questions'
      return null
    } finally {
      generating.value = false
    }
  }

  // ── Star / Unstar ──
  async function toggleStar(id) {
    const q = questions.value.find((q) => q.id === id)
    if (!q) return

    const newState = !q.is_starred

    // Optimistic update
    q.is_starred = newState

    try {
      const { error: upErr } = await supabase
        .from('study_questions')
        .update({ is_starred: newState })
        .eq('id', id)
        .eq('user_id', auth.userId)

      if (upErr) throw upErr
    } catch (err) {
      // Revert
      q.is_starred = !newState
      console.error('Toggle star error:', err)
    }
  }

  // ── Mark reviewed ──
  async function markReviewed(id) {
    try {
      await supabase
        .from('study_questions')
        .update({
          times_reviewed: supabase.rpc ? undefined : undefined, // Will use raw update
          last_reviewed_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('user_id', auth.userId)

      // Update locally
      const q = questions.value.find((q) => q.id === id)
      if (q) {
        q.times_reviewed = (q.times_reviewed || 0) + 1
        q.last_reviewed_at = new Date().toISOString()
      }
    } catch (err) {
      console.error('Mark reviewed error:', err)
    }
  }

  // ── Delete question ──
  async function deleteQuestion(id) {
    try {
      const { error: delErr } = await supabase
        .from('study_questions')
        .delete()
        .eq('id', id)
        .eq('user_id', auth.userId)

      if (delErr) throw delErr
      questions.value = questions.value.filter((q) => q.id !== id)
      return true
    } catch (err) {
      console.error('Delete question error:', err)
      return false
    }
  }

  // ── Session controls ──
  function startSession(qs) {
    sessionQuestions.value = qs || filteredQuestions.value
    currentIndex.value = 0
    showAnswer.value = false
    sessionComplete.value = false
  }

  function revealAnswer() {
    showAnswer.value = true
  }

  function hideAnswer() {
    showAnswer.value = false
  }

  function nextQuestion() {
    if (currentIndex.value < sessionQuestions.value.length - 1) {
      currentIndex.value++
      showAnswer.value = false
    } else {
      sessionComplete.value = true
    }
  }

  function previousQuestion() {
    if (currentIndex.value > 0) {
      currentIndex.value--
      showAnswer.value = false
    }
  }

  function goToQuestion(index) {
    if (index >= 0 && index < sessionQuestions.value.length) {
      currentIndex.value = index
      showAnswer.value = false
    }
  }

  function resetSession() {
    currentIndex.value = 0
    showAnswer.value = false
    sessionComplete.value = false
  }

  // ── Computed ──
  const filteredQuestions = computed(() => {
    let result = [...questions.value]

    if (filterType.value) {
      result = result.filter((q) => q.question_type === filterType.value)
    }
    if (filterDifficulty.value) {
      result = result.filter((q) => q.difficulty === filterDifficulty.value)
    }
    if (filterStarred.value) {
      result = result.filter((q) => q.is_starred)
    }
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase()
      result = result.filter(
        (item) =>
          item.question.toLowerCase().includes(q) ||
          item.correct_answer.toLowerCase().includes(q)
      )
    }

    return result
  })

  const hasQuestions = computed(() => questions.value.length > 0)
  const currentQuestion = computed(() => sessionQuestions.value[currentIndex.value] ?? null)
  const totalSession = computed(() => sessionQuestions.value.length)

  const typeCounts = computed(() => {
    const counts = { multiple_choice: 0, short_answer: 0, theory: 0 }
    for (const q of questions.value) {
      counts[q.question_type] = (counts[q.question_type] || 0) + 1
    }
    return counts
  })

  const starredCount = computed(() => questions.value.filter((q) => q.is_starred).length)

  return {
    // Data
    questions,
    lectures,
    loading,
    generating,
    error,

    // Config
    configTypes,
    configDifficulty,
    configCount,
    configLectureIds,

    // Filters
    filterType,
    filterDifficulty,
    filterStarred,
    searchQuery,
    filteredQuestions,

    // Session
    currentIndex,
    showAnswer,
    sessionComplete,
    sessionQuestions,
    currentQuestion,
    totalSession,

    // Computed
    hasQuestions,
    typeCounts,
    starredCount,

    // Actions
    fetchQuestions,
    fetchLectures,
    generate,
    toggleStar,
    markReviewed,
    deleteQuestion,
    startSession,
    revealAnswer,
    hideAnswer,
    nextQuestion,
    previousQuestion,
    goToQuestion,
    resetSession,
  }
}
