import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages quiz lifecycle:
 * - Creating quizzes via Edge Function
 * - Fetching persisted quizzes
 * - Taking quizzes (answer, navigate, submit)
 * - Viewing past results
 */
export function useQuiz(lectureId) {
  const auth = useAuthStore()

  // ── Quiz state ──
  const currentQuiz = ref(null)
  const questions = ref([])
  const loading = ref(false)
  const generating = ref(false)
  const error = ref(null)
  const submitting = ref(false)

  // ── Session state ──
  const currentIndex = ref(0)
  const answers = ref({}) // { questionId: selectedIndex }
  const quizComplete = ref(false)
  const quizResult = ref(null) // { score, total, percentage, incorrect }

  // ── Past quizzes ──
  const pastQuizzes = ref([])
  const loadingPast = ref(false)

  // ── Configuration ──
  const configDifficulty = ref('medium')
  const configCount = ref(10)

  // ── Fetch past quizzes ──
  async function fetchPastQuizzes() {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) return

    loadingPast.value = true

    try {
      const { data, error: fetchErr } = await supabase
        .from('quizzes')
        .select('id, difficulty, question_count, score, total_questions, status, completed_at, created_at')
        .eq('lecture_id', lectureId)
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: false })
        .limit(20)

      if (fetchErr) throw fetchErr
      pastQuizzes.value = data || []
    } catch (err) {
      console.error('Fetch past quizzes error:', err)
    } finally {
      loadingPast.value = false
    }
  }

  // ── Fetch a specific quiz with questions ──
  async function fetchQuiz(quizId) {
    if (!auth.userId) return null
    if (!isSupabaseConfigured()) return null

    loading.value = true
    error.value = null

    try {
      const { data: quiz, error: qErr } = await supabase
        .from('quizzes')
        .select('*')
        .eq('id', quizId)
        .eq('user_id', auth.userId)
        .single()

      if (qErr) throw qErr
      currentQuiz.value = quiz

      const { data: qData, error: qqErr } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('quiz_id', quizId)
        .eq('user_id', auth.userId)
        .order('sort_order', { ascending: true })

      if (qqErr) throw qqErr
      questions.value = qData || []

      // Rebuild answers from persisted data
      const restored = {}
      for (const q of questions.value) {
        if (q.selected_index !== null && q.selected_index !== undefined) {
          restored[q.id] = q.selected_index
        }
      }
      answers.value = restored

      // If quiz was completed, compute result
      if (quiz.status === 'completed') {
        computeResult()
        quizComplete.value = true
        currentIndex.value = 0
      } else {
        quizComplete.value = false
        currentIndex.value = 0
      }

      return quiz
    } catch (err) {
      console.error('Fetch quiz error:', err)
      error.value = err.message ?? 'Failed to load quiz'
      return null
    } finally {
      loading.value = false
    }
  }

  // ── Generate a new quiz via Edge Function ──
  async function generateQuiz() {
    if (!auth.userId || !lectureId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }

    generating.value = true
    error.value = null

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('generate-quiz', {
        body: {
          lecture_id: lectureId,
          difficulty: configDifficulty.value,
          question_count: configCount.value,
        },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      // Set up the quiz locally
      currentQuiz.value = {
        id: data.quiz_id,
        difficulty: configDifficulty.value,
        question_count: data.count,
        total_questions: data.count,
        status: 'in_progress',
        started_at: new Date().toISOString(),
      }

      questions.value = data.questions || []
      answers.value = {}
      currentIndex.value = 0
      quizComplete.value = false
      quizResult.value = null

      // Add to past quizzes
      pastQuizzes.value.unshift({
        id: data.quiz_id,
        difficulty: configDifficulty.value,
        question_count: data.count,
        score: null,
        total_questions: data.count,
        status: 'in_progress',
        created_at: new Date().toISOString(),
      })
    } catch (err) {
      console.error('Generate quiz error:', err)
      error.value = err.message ?? 'Failed to generate quiz'
    } finally {
      generating.value = false
    }
  }

  // ── Answer a question ──
  function selectAnswer(questionId, selectedIndex) {
    answers.value[questionId] = selectedIndex
  }

  // ── Navigate ──
  function goToQuestion(index) {
    if (index >= 0 && index < questions.value.length) {
      currentIndex.value = index
    }
  }

  function nextQuestion() {
    if (currentIndex.value < questions.value.length - 1) {
      currentIndex.value++
    }
  }

  function previousQuestion() {
    if (currentIndex.value > 0) {
      currentIndex.value--
    }
  }

  // ── Submit quiz ──
  async function submitQuiz() {
    if (!currentQuiz.value?.id || !auth.userId) return

    submitting.value = true
    error.value = null

    try {
      // Update each question with the answer — catch per-question to avoid partial state
      const updateResults = await Promise.allSettled(
        questions.value.map(async (q) => {
          const selected = answers.value[q.id]
          const isCorrect = selected === q.correct_index

          const { error: upErr } = await supabase
            .from('quiz_questions')
            .update({
              selected_index: selected ?? null,
              is_correct: selected !== undefined ? isCorrect : null,
            })
            .eq('id', q.id)
            .eq('user_id', auth.userId)

          if (upErr) throw upErr
          return { ...q, selected_index: selected, is_correct: isCorrect }
        }),
      )

      // Use local answers as fallback if DB update failed for some questions
      questions.value = questions.value.map((q, i) => {
        if (updateResults[i].status === 'fulfilled') {
          return updateResults[i].value
        }
        // Fallback: compute locally from answers
        const selected = answers.value[q.id]
        return {
          ...q,
          selected_index: selected ?? null,
          is_correct: selected !== undefined ? selected === q.correct_index : null,
        }
      })

      const failedCount = updateResults.filter((r) => r.status === 'rejected').length
      if (failedCount > 0) {
        console.warn(`Quiz submit: ${failedCount}/${questions.value.length} question updates failed, using local answers`)
      }

      // Compute score
      const correct = questions.value.filter((q) => q.is_correct === true).length
      const total = questions.value.length

      // Update quiz record
      const { error: quizErr } = await supabase
        .from('quizzes')
        .update({
          score: correct,
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', currentQuiz.value.id)
        .eq('user_id', auth.userId)

      if (quizErr) throw quizErr

      currentQuiz.value = {
        ...currentQuiz.value,
        score: correct,
        status: 'completed',
        completed_at: new Date().toISOString(),
      }

      computeResult()
      quizComplete.value = true

      // Update past quizzes
      const idx = pastQuizzes.value.findIndex((q) => q.id === currentQuiz.value.id)
      if (idx !== -1) {
        pastQuizzes.value[idx] = {
          ...pastQuizzes.value[idx],
          score: correct,
          status: 'completed',
          completed_at: new Date().toISOString(),
        }
      }
    } catch (err) {
      console.error('Submit quiz error:', err)
      error.value = err.message ?? 'Failed to submit quiz'
    } finally {
      submitting.value = false
    }
  }

  // ── Compute result from answers ──
  function computeResult() {
    const correct = questions.value.filter((q) => q.is_correct === true).length
    const incorrect = questions.value.filter((q) => q.is_correct === false)
    const total = questions.value.length
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0

    // Group incorrect by category for review topics
    const topicsNeedingReview = {}
    for (const q of incorrect) {
      if (!topicsNeedingReview[q.category]) {
        topicsNeedingReview[q.category] = []
      }
      topicsNeedingReview[q.category].push(q)
    }

    quizResult.value = {
      score: correct,
      total,
      percentage,
      incorrect,
      topicsNeedingReview,
    }
  }

  // ── Start a new quiz (reset state) ──
  function startNewQuiz() {
    currentQuiz.value = null
    questions.value = []
    answers.value = {}
    currentIndex.value = 0
    quizComplete.value = false
    quizResult.value = null
    error.value = null
  }

  // ── Computed ──
  const hasQuiz = computed(() => !!currentQuiz.value && questions.value.length > 0)
  const currentQuestion = computed(() => questions.value[currentIndex.value] ?? null)
  const totalQuestions = computed(() => questions.value.length)
  const answeredCount = computed(() => Object.keys(answers.value).length)
  const unansweredCount = computed(() => totalQuestions.value - answeredCount.value)
  const progress = computed(() => {
    if (totalQuestions.value === 0) return 0
    return Math.round((answeredCount.value / totalQuestions.value) * 100)
  })

  const categoryCounts = computed(() => {
    const counts = {}
    for (const q of questions.value) {
      counts[q.category] = (counts[q.category] || 0) + 1
    }
    return counts
  })

  return {
    // Data
    currentQuiz,
    questions,
    loading,
    generating,
    error,
    submitting,
    pastQuizzes,
    loadingPast,

    // Config
    configDifficulty,
    configCount,

    // Session
    currentIndex,
    answers,
    quizComplete,
    quizResult,
    currentQuestion,
    totalQuestions,
    answeredCount,
    unansweredCount,
    progress,
    categoryCounts,

    // Actions
    fetchPastQuizzes,
    fetchQuiz,
    generateQuiz,
    selectAnswer,
    goToQuestion,
    nextQuestion,
    previousQuestion,
    submitQuiz,
    startNewQuiz,
  }
}
