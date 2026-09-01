import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Aggregates study data across all features for the Study Center.
 * Pulls flashcards, quizzes, practice questions, and lectures
 * to build a unified view of the student's study status.
 */
export function useStudyCenter() {
  const auth = useAuthStore()

  const loading = ref(true)
  const error = ref(null)

  // ── Raw data ──
  const flashcards = ref([])
  const quizzes = ref([])
  const practiceQuestions = ref([])
  const lectures = ref([])

  // ── Fetch all study data ──
  async function fetchAll() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) {
      loading.value = false
      return
    }

    loading.value = true
    error.value = null

    try {
      const [fcRes, qzRes, pqRes, lecRes] = await Promise.all([
        supabase
          .from('flashcards')
          .select('id, lecture_id, difficulty, times_studied, last_studied_at, created_at')
          .eq('user_id', auth.userId),
        supabase
          .from('quizzes')
          .select('id, lecture_id, difficulty, score, total_questions, status, completed_at, created_at')
          .eq('user_id', auth.userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('study_questions')
          .select('id, question_type, difficulty, is_starred, times_reviewed, last_reviewed_at, created_at')
          .eq('user_id', auth.userId),
        supabase
          .from('lectures')
          .select('id, title, status, course_id, created_at, courses(name, code)')
          .eq('user_id', auth.userId)
          .order('created_at', { ascending: false }),
      ])

      if (lecRes.error) throw lecRes.error
      flashcards.value = fcRes.data || []
      quizzes.value = qzRes.data || []
      practiceQuestions.value = pqRes.data || []
      lectures.value = lecRes.data || []
    } catch (err) {
      console.error('Fetch study center data error:', err)
      error.value = err.message ?? 'Failed to load study data'
    } finally {
      loading.value = false
    }
  }

  // ── Flashcard stats ──
  const totalFlashcards = computed(() => flashcards.value.length)

  const flashcardsByDifficulty = computed(() => {
    const counts = { new: 0, easy: 0, hard: 0 }
    for (const fc of flashcards.value) {
      counts[fc.difficulty] = (counts[fc.difficulty] || 0) + 1
    }
    return counts
  })

  const dueFlashcards = computed(() => {
    // Cards that are "hard" or "new" and haven't been studied recently
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    return flashcards.value.filter((fc) => {
      if (fc.difficulty === 'new') return true
      if (fc.difficulty === 'hard') {
        if (!fc.last_studied_at) return true
        return new Date(fc.last_studied_at) < threeDaysAgo
      }
      return false
    }).length
  })

  // ── Quiz stats ──
  const totalQuizzes = computed(() => quizzes.value.length)
  const completedQuizzes = computed(() => quizzes.value.filter((q) => q.status === 'completed'))
  const lastQuiz = computed(() => completedQuizzes.value[0] || null)

  const averageQuizScore = computed(() => {
    const completed = completedQuizzes.value
    if (completed.length === 0) return null
    const total = completed.reduce((sum, q) => sum + (q.score || 0), 0)
    const count = completed.reduce((sum, q) => sum + (q.total_questions || 0), 0)
    return count > 0 ? Math.round((total / count) * 100) : null
  })

  // ── Practice question stats ──
  const totalPractice = computed(() => practiceQuestions.value.length)
  const starredPractice = computed(() => practiceQuestions.value.filter((q) => q.is_starred).length)

  // ── Lecture stats ──
  const totalLectures = computed(() => lectures.value.length)
  const readyLectures = computed(() => lectures.value.filter((l) => l.status === 'ready'))
  const lecturesWithFlashcards = computed(() => {
    const ids = new Set(flashcards.value.map((fc) => fc.lecture_id))
    return readyLectures.value.filter((l) => ids.has(l.id))
  })

  // ── Topics needing review (from flashcard difficulty + quiz results) ──
  const topicsNeedingReview = computed(() => {
    const topics = []

    // Hard flashcards
    const hardCount = flashcardsByDifficulty.value.hard || 0
    if (hardCount > 0) {
      topics.push({
        label: `${hardCount} flashcard${hardCount !== 1 ? 's' : ''} marked as hard`,
        type: 'flashcards',
        urgency: 'high',
      })
    }

    // New untested flashcards
    const newCount = flashcardsByDifficulty.value.new || 0
    if (newCount > 0) {
      topics.push({
        label: `${newCount} new flashcard${newCount !== 1 ? 's' : ''} to study`,
        type: 'flashcards',
        urgency: 'medium',
      })
    }

    // Quizzes with low scores
    for (const quiz of completedQuizzes.value.slice(0, 3)) {
      if (quiz.total_questions > 0) {
        const pct = Math.round((quiz.score / quiz.total_questions) * 100)
        if (pct < 70) {
          topics.push({
            label: `Quiz scored ${pct}%`,
            type: 'quizzes',
            urgency: pct < 50 ? 'high' : 'medium',
            quizId: quiz.id,
            lectureId: quiz.lecture_id,
          })
        }
      }
    }

    // Unstarred practice questions (suggest reviewing starred)
    if (starredPractice.value > 0) {
      topics.push({
        label: `${starredPractice.value} starred practice question${starredPractice.value !== 1 ? 's' : ''} to review`,
        type: 'practice',
        urgency: 'low',
      })
    }

    return topics
  })

  // ── Recent study activity ──
  const recentActivity = computed(() => {
    const activities = []

    // Recent quizzes
    for (const quiz of completedQuizzes.value.slice(0, 3)) {
      const pct = quiz.total_questions > 0 ? Math.round((quiz.score / quiz.total_questions) * 100) : null
      activities.push({
        type: 'quiz',
        label: pct !== null ? `Quiz: ${pct}% score` : 'Quiz completed',
        date: quiz.completed_at || quiz.created_at,
        lectureId: quiz.lecture_id,
      })
    }

    // Recent flashcard sessions
    const studied = flashcards.value
      .filter((fc) => fc.last_studied_at)
      .sort((a, b) => new Date(b.last_studied_at) - new Date(a.last_studied_at))
      .slice(0, 3)

    for (const fc of studied) {
      activities.push({
        type: 'flashcards',
        label: `Flashcards: ${fc.difficulty === 'easy' ? 'Easy' : fc.difficulty === 'hard' ? 'Hard' : 'Studied'}`,
        date: fc.last_studied_at,
        lectureId: fc.lecture_id,
      })
    }

    // Recent practice reviews
    const reviewed = practiceQuestions.value
      .filter((q) => q.last_reviewed_at)
      .sort((a, b) => new Date(b.last_reviewed_at) - new Date(a.last_reviewed_at))
      .slice(0, 3)

    for (const q of reviewed) {
      activities.push({
        type: 'practice',
        label: `Practice: ${q.question_type.replace('_', ' ')}`,
        date: q.last_reviewed_at,
      })
    }

    // Sort by date
    activities.sort((a, b) => new Date(b.date) - new Date(a.date))

    return activities.slice(0, 8)
  })

  // ── Suggested next actions ──
  const nextActions = computed(() => {
    const actions = []

    // If there are new flashcards, suggest studying them
    if (flashcardsByDifficulty.value.new > 0) {
      actions.push({
        label: 'Study new flashcards',
        description: `${flashcardsByDifficulty.value.new} cards haven't been reviewed yet`,
        type: 'flashcards',
        priority: 1,
      })
    }

    // If there are hard flashcards, suggest reviewing
    if (flashcardsByDifficulty.value.hard > 0) {
      actions.push({
        label: 'Review hard flashcards',
        description: `${flashcardsByDifficulty.value.hard} cards need more practice`,
        type: 'flashcards',
        priority: 2,
      })
    }

    // If no quizzes taken yet
    if (totalQuizzes.value === 0 && readyLectures.value.length > 0) {
      actions.push({
        label: 'Take your first quiz',
        description: 'Test your understanding of lecture material',
        type: 'quizzes',
        priority: 3,
      })
    }

    // If low quiz scores
    if (averageQuizScore.value !== null && averageQuizScore.value < 70) {
      actions.push({
        label: 'Improve your quiz scores',
        description: `Average: ${averageQuizScore.value}% — try reviewing flashcards first`,
        type: 'quizzes',
        priority: 3,
      })
    }

    // If no practice questions
    if (totalPractice.value === 0 && readyLectures.value.length > 0) {
      actions.push({
        label: 'Generate practice questions',
        description: 'Create exam-style questions from your lectures',
        type: 'practice',
        priority: 4,
      })
    }

    // Lectures without flashcards
    const lecturesWithout = readyLectures.value.filter((l) => {
      return !flashcards.value.some((fc) => fc.lecture_id === l.id)
    })
    if (lecturesWithout.length > 0) {
      actions.push({
        label: 'Generate flashcards for new lectures',
        description: `${lecturesWithout.length} lecture${lecturesWithout.length !== 1 ? 's' : ''} without flashcards`,
        type: 'flashcards',
        priority: 5,
      })
    }

    return actions.slice(0, 4)
  })

  // ── Has any study data ──
  const hasAnyData = computed(() =>
    totalFlashcards.value > 0 ||
    totalQuizzes.value > 0 ||
    totalPractice.value > 0
  )

  return {
    // Data
    loading,
    error,
    flashcards,
    quizzes,
    practiceQuestions,
    lectures,

    // Flashcard stats
    totalFlashcards,
    flashcardsByDifficulty,
    dueFlashcards,

    // Quiz stats
    totalQuizzes,
    completedQuizzes,
    lastQuiz,
    averageQuizScore,

    // Practice stats
    totalPractice,
    starredPractice,

    // Lecture stats
    totalLectures,
    readyLectures,

    // Insights
    topicsNeedingReview,
    recentActivity,
    nextActions,
    hasAnyData,

    // Actions
    fetchAll,
  }
}
