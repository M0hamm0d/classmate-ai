import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Aggregates learning progress across all features.
 * Every metric is designed to help the student understand their learning,
 * not to display vanity statistics.
 */
export function useProgress() {
  const auth = useAuthStore()

  const loading = ref(true)
  const error = ref(null)

  // Raw data
  const courses = ref([])
  const lectures = ref([])
  const flashcards = ref([])
  const quizzes = ref([])
  const quizQuestions = ref([])
  const practiceQuestions = ref([])
  const notes = ref([])
  const materials = ref([])

  async function fetchAll() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) {
      loading.value = false
      return
    }

    loading.value = true
    error.value = null

    try {
      const [coursesRes, lecturesRes, fcRes, qzRes, qqRes, pqRes, notesRes, matRes] = await Promise.all([
        supabase
          .from('courses')
          .select('id, name, code')
          .eq('user_id', auth.userId),
        supabase
          .from('lectures')
          .select('id, title, status, course_id, duration_seconds, created_at, courses(name, code)')
          .eq('user_id', auth.userId),
        supabase
          .from('flashcards')
          .select('id, lecture_id, difficulty, category, times_studied, last_studied_at, created_at')
          .eq('user_id', auth.userId),
        supabase
          .from('quizzes')
          .select('id, lecture_id, difficulty, score, total_questions, status, completed_at, created_at')
          .eq('user_id', auth.userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('quiz_questions')
          .select('id, category, is_correct, selected_index, quiz_id')
          .eq('user_id', auth.userId),
        supabase
          .from('study_questions')
          .select('id, question_type, difficulty, is_starred, times_reviewed, last_reviewed_at, created_at')
          .eq('user_id', auth.userId),
        supabase
          .from('personal_notes')
          .select('id, content, lecture_id, created_at, updated_at')
          .eq('user_id', auth.userId),
        supabase
          .from('learning_materials')
          .select('id, file_type, status, course_id')
          .eq('user_id', auth.userId),
      ])

      if (coursesRes.error) throw coursesRes.error

      courses.value = coursesRes.data || []
      lectures.value = lecturesRes.data || []
      flashcards.value = fcRes.data || []
      quizzes.value = qzRes.data || []
      quizQuestions.value = qqRes.data || []
      practiceQuestions.value = pqRes.data || []
      notes.value = notesRes.data || []
      materials.value = matRes.data || []
    } catch (err) {
      console.error('Progress fetch error:', err)
      error.value = err.message ?? 'Failed to load progress data'
    } finally {
      loading.value = false
    }
  }

  // ── Overall Stats ──

  const totalCourses = computed(() => courses.value.length)
  const totalLectures = computed(() => lectures.value.length)

  const readyLectures = computed(() =>
    lectures.value.filter((l) => l.status === 'ready')
  )

  const totalStudyTime = computed(() => {
    return readyLectures.value.reduce((sum, l) => sum + (l.duration_seconds || 0), 0)
  })

  const studyTimeFormatted = computed(() => {
    const total = totalStudyTime.value
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    if (h > 0) return `${h}h ${m}m`
    return `${m}m`
  })

  const totalFlashcards = computed(() => flashcards.value.length)
  const totalQuizzesTaken = computed(() => quizzes.value.filter((q) => q.status === 'completed').length)
  const totalPracticeQuestions = computed(() => practiceQuestions.value.length)
  const totalNotes = computed(() => notes.value.length)
  const totalMaterials = computed(() => materials.value.length)

  // ── Quiz Performance ──

  const completedQuizzes = computed(() =>
    quizzes.value.filter((q) => q.status === 'completed')
  )

  const averageQuizScore = computed(() => {
    const completed = completedQuizzes.value
    if (completed.length === 0) return null
    const totalScore = completed.reduce((sum, q) => sum + (q.score || 0), 0)
    const totalQuestions = completed.reduce((sum, q) => sum + (q.total_questions || 0), 0)
    return totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : null
  })

  const quizPerformanceByCategory = computed(() => {
    const cats = {}
    for (const q of quizQuestions.value) {
      if (!cats[q.category]) {
        cats[q.category] = { correct: 0, total: 0 }
      }
      cats[q.category].total++
      if (q.is_correct) cats[q.category].correct++
    }

    return Object.entries(cats)
      .map(([category, stats]) => ({
        category,
        correct: stats.correct,
        total: stats.total,
        percentage: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
      }))
      .sort((a, b) => a.percentage - b.percentage)
  })

  const strongCategories = computed(() =>
    quizPerformanceByCategory.value.filter((c) => c.percentage >= 70)
  )

  const weakCategories = computed(() =>
    quizPerformanceByCategory.value.filter((c) => c.percentage < 70 && c.total >= 2)
  )

  // ── Flashcard Mastery ──

  const flashcardDifficulty = computed(() => {
    const counts = { new: 0, easy: 0, hard: 0 }
    for (const fc of flashcards.value) {
      counts[fc.difficulty] = (counts[fc.difficulty] || 0) + 1
    }
    return counts
  })

  const masteryPercentage = computed(() => {
    const total = totalFlashcards.value
    if (total === 0) return 0
    const easy = flashcardDifficulty.value.easy || 0
    return Math.round((easy / total) * 100)
  })

  // ── Course Progress ──

  const courseProgress = computed(() => {
    return courses.value.map((course) => {
      const courseLectures = lectures.value.filter((l) => l.course_id === course.id)
      const readyCount = courseLectures.filter((l) => l.status === 'ready').length
      const lectureIds = new Set(courseLectures.map((l) => l.id))

      const courseFlashcards = flashcards.value.filter((fc) => lectureIds.has(fc.lecture_id))
      const courseQuizzes = quizzes.value.filter((q) => lectureIds.has(q.lecture_id))
      const completedCourseQuizzes = courseQuizzes.filter((q) => q.status === 'completed')

      const totalDuration = courseLectures.reduce((sum, l) => sum + (l.duration_seconds || 0), 0)

      // Quiz average for this course
      let avgScore = null
      if (completedCourseQuizzes.length > 0) {
        const totalScore = completedCourseQuizzes.reduce((s, q) => s + (q.score || 0), 0)
        const totalQ = completedCourseQuizzes.reduce((s, q) => s + (q.total_questions || 0), 0)
        avgScore = totalQ > 0 ? Math.round((totalScore / totalQ) * 100) : null
      }

      // Flashcard mastery for this course
      const fcEasy = courseFlashcards.filter((fc) => fc.difficulty === 'easy').length
      const fcMastery = courseFlashcards.length > 0
        ? Math.round((fcEasy / courseFlashcards.length) * 100)
        : null

      return {
        ...course,
        lectureCount: courseLectures.length,
        readyCount,
        flashcardCount: courseFlashcards.length,
        quizCount: completedCourseQuizzes.length,
        avgScore,
        fcMastery,
        totalDuration,
        durationFormatted: formatDuration(totalDuration),
      }
    })
  })

  // ── Recent Activity ──

  const recentActivity = computed(() => {
    const activities = []

    // Recent quizzes
    for (const quiz of completedQuizzes.value.slice(0, 5)) {
      const pct = quiz.total_questions > 0
        ? Math.round((quiz.score / quiz.total_questions) * 100)
        : null
      activities.push({
        type: 'quiz',
        label: pct !== null ? `Quiz: ${pct}%` : 'Quiz completed',
        date: quiz.completed_at || quiz.created_at,
        lectureId: quiz.lecture_id,
        icon: '❓',
      })
    }

    // Recent flashcard sessions
    const studied = flashcards.value
      .filter((fc) => fc.last_studied_at)
      .sort((a, b) => new Date(b.last_studied_at) - new Date(a.last_studied_at))
      .slice(0, 5)

    for (const fc of studied) {
      activities.push({
        type: 'flashcards',
        label: `Flashcards: ${fc.difficulty === 'easy' ? 'Easy' : fc.difficulty === 'hard' ? 'Hard' : 'Studied'}`,
        date: fc.last_studied_at,
        lectureId: fc.lecture_id,
        icon: '🃏',
      })
    }

    // Recent practice reviews
    const reviewed = practiceQuestions.value
      .filter((q) => q.last_reviewed_at)
      .sort((a, b) => new Date(b.last_reviewed_at) - new Date(a.last_reviewed_at))
      .slice(0, 5)

    for (const q of reviewed) {
      activities.push({
        type: 'practice',
        label: `Practice: ${q.question_type.replace('_', ' ')}`,
        date: q.last_reviewed_at,
        icon: '📝',
      })
    }

    // Sort by date, take top 10
    activities.sort((a, b) => new Date(b.date) - new Date(a.date))
    return activities.slice(0, 10)
  })

  // ── Weekly Activity (last 7 days) ──

  const weeklyActivity = computed(() => {
    const days = []
    const now = new Date()

    for (let i = 6; i >= 0; i--) {
      const day = new Date(now)
      day.setDate(day.getDate() - i)
      day.setHours(0, 0, 0, 0)

      const nextDay = new Date(day)
      nextDay.setDate(nextDay.getDate() + 1)

      const dayLabel = day.toLocaleDateString('en-US', { weekday: 'short' })

      // Count activities on this day
      let count = 0

      // Quizzes completed
      count += completedQuizzes.value.filter((q) => {
        const d = new Date(q.completed_at || q.created_at)
        return d >= day && d < nextDay
      }).length

      // Flashcards studied
      count += flashcards.value.filter((fc) => {
        if (!fc.last_studied_at) return false
        const d = new Date(fc.last_studied_at)
        return d >= day && d < nextDay
      }).length

      // Practice questions reviewed
      count += practiceQuestions.value.filter((q) => {
        if (!q.last_reviewed_at) return false
        const d = new Date(q.last_reviewed_at)
        return d >= day && d < nextDay
      }).length

      days.push({ day: dayLabel, date: day, count })
    }

    return days
  })

  const maxWeeklyCount = computed(() => {
    return Math.max(...weeklyActivity.value.map((d) => d.count), 1)
  })

  // ── Streak ──

  const currentStreak = computed(() => {
    let streak = 0
    const now = new Date()
    now.setHours(0, 0, 0, 0)

    for (let i = 0; i < 30; i++) {
      const day = new Date(now)
      day.setDate(day.getDate() - i)
      const nextDay = new Date(day)
      nextDay.setDate(nextDay.getDate() + 1)

      const hasActivity = recentActivity.value.some((a) => {
        const d = new Date(a.date)
        return d >= day && d < nextDay
      })

      if (hasActivity) {
        streak++
      } else if (i > 0) {
        // Allow today to have no activity yet
        break
      }
    }

    return streak
  })

  // ── Topics Needing Attention ──

  const topicsNeedingAttention = computed(() => {
    const topics = []

    // Weak quiz categories
    for (const cat of weakCategories.value) {
      topics.push({
        topic: formatCategory(cat.category),
        reason: `${cat.correct}/${cat.total} correct (${cat.percentage}%)`,
        severity: cat.percentage < 50 ? 'high' : 'medium',
      })
    }

    // Hard flashcards
    const hardCount = flashcardDifficulty.value.hard || 0
    if (hardCount >= 3) {
      topics.push({
        topic: 'Flashcards marked as hard',
        reason: `${hardCount} cards need more practice`,
        severity: hardCount >= 10 ? 'high' : 'medium',
      })
    }

    return topics
  })

  // ── Learning Coverage ──

  const learningCoverage = computed(() => {
    const ready = readyLectures.value.length
    const withFlashcards = new Set(flashcards.value.map((fc) => fc.lecture_id)).size
    const withQuizzes = new Set(
      completedQuizzes.value.map((q) => q.lecture_id)
    ).size

    return {
      total: totalLectures.value,
      ready,
      withFlashcards,
      withQuizzes,
      percentWithFlashcards: ready > 0 ? Math.round((withFlashcards / ready) * 100) : 0,
      percentWithQuizzes: ready > 0 ? Math.round((withQuizzes / ready) * 100) : 0,
    }
  })

  // ── Helpers ──

  function formatDuration(seconds) {
    if (!seconds) return '0m'
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    if (h > 0) return `${h}h ${m}m`
    return `${m}m`
  }

  function formatCategory(cat) {
    const map = {
      definition: 'Definition',
      concept: 'Concept',
      formula: 'Formula',
      process: 'Process',
      fact: 'Fact',
      relationship: 'Relationship',
    }
    return map[cat] || cat.charAt(0).toUpperCase() + cat.slice(1)
  }

  function timeAgo(dateStr) {
    if (!dateStr) return ''
    const now = new Date()
    const date = new Date(dateStr)
    const seconds = Math.floor((now - date) / 1000)

    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return {
    loading,
    error,
    fetchAll,

    // Overall
    totalCourses,
    totalLectures,
    studyTimeFormatted,
    totalFlashcards,
    totalQuizzesTaken,
    totalPracticeQuestions,
    totalNotes,
    totalMaterials,

    // Quiz performance
    averageQuizScore,
    quizPerformanceByCategory,
    strongCategories,
    weakCategories,

    // Flashcards
    flashcardDifficulty,
    masteryPercentage,

    // Course progress
    courseProgress,

    // Activity
    recentActivity,
    weeklyActivity,
    maxWeeklyCount,
    currentStreak,

    // Insights
    topicsNeedingAttention,
    learningCoverage,

    // Helpers
    formatDuration,
    formatCategory,
    timeAgo,
  }
}
