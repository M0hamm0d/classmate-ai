import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Analyzes student activity to identify topics that may need review.
 *
 * Signals:
 * - Repeatedly incorrect quiz answers (same category)
 * - Flashcards marked hard repeatedly
 * - Topics not reviewed recently
 * - Incomplete study activities
 *
 * Each topic includes:
 * - topic (the concept/category name)
 * - course (which course it belongs to)
 * - reason (why it was surfaced)
 * - action (what the student should do)
 * - urgency (high / medium / low)
 * - source (where the signal came from)
 */
export function useNeedsReview() {
  const auth = useAuthStore()

  const loading = ref(true)
  const error = ref(null)
  const reviewTopics = ref([])

  // ── Fetch all relevant data and analyze ──
  async function analyze() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) {
      loading.value = false
      return
    }

    loading.value = true
    error.value = null
    const topics = []

    try {
      // Fetch quiz questions with results
      const { data: quizQuestions } = await supabase
        .from('quiz_questions')
        .select('id, question, category, explanation, is_correct, quiz_id, quizzes!inner(lecture_id, user_id, lectures!inner(title, course_id, courses(name, code)))')
        .eq('user_id', auth.userId)
        .eq('is_correct', false)

      // Fetch all quiz questions (correct ones too, for context)
      const { data: allQuizQuestions } = await supabase
        .from('quiz_questions')
        .select('id, category, is_correct, quiz_id, quizzes!inner(lecture_id, user_id)')
        .eq('user_id', auth.userId)

      // Fetch hard flashcards
      const { data: hardFlashcards } = await supabase
        .from('flashcards')
        .select('id, front, back, category, difficulty, times_studied, last_studied_at, lecture_id, lectures!inner(title, course_id, courses(name, code))')
        .eq('user_id', auth.userId)
        .eq('difficulty', 'hard')

      // Fetch all flashcards for context
      const { data: allFlashcards } = await supabase
        .from('flashcards')
        .select('id, category, difficulty, last_studied_at, lecture_id')
        .eq('user_id', auth.userId)

      // Fetch new (unstudied) flashcards
      const { data: newFlashcards } = await supabase
        .from('flashcards')
        .select('id, front, category, lecture_id, lectures!inner(title, course_id, courses(name, code))')
        .eq('user_id', auth.userId)
        .eq('difficulty', 'new')

      // Fetch study questions with review counts
      const { data: studyQuestions } = await supabase
        .from('study_questions')
        .select('id, question, category, times_reviewed, last_reviewed_at, lecture_names')

      // Fetch recent lectures for staleness check
      const { data: recentLectures } = await supabase
        .from('lectures')
        .select('id, title, status, course_id, created_at, courses(name, code)')
        .eq('user_id', auth.userId)
        .eq('status', 'ready')
        .order('created_at', { ascending: false })
        .limit(10)

      // ═══════════════════════════════════════
      // Analysis 1: Quiz categories with high error rates
      // ═══════════════════════════════════════
      if (allQuizQuestions && quizQuestions) {
        const categoryStats = {}
        for (const q of allQuizQuestions) {
          if (!categoryStats[q.category]) {
            categoryStats[q.category] = { correct: 0, incorrect: 0, questions: [] }
          }
          if (q.is_correct) {
            categoryStats[q.category].correct++
          } else {
            categoryStats[q.category].incorrect++
          }
        }

        // Find categories with >40% error rate and at least 2 attempts
        for (const [category, stats] of Object.entries(categoryStats)) {
          const total = stats.correct + stats.incorrect
          if (total >= 2) {
            const errorRate = stats.incorrect / total
            if (errorRate >= 0.4) {
              // Find which lecture this category came from
              const incorrectQ = quizQuestions.find((q) => q.category === category)
              const lectureData = incorrectQ?.quizzes?.lectures
              const courseData = lectureData?.courses

              topics.push({
                id: `quiz-${category}`,
                topic: formatCategory(category),
                course: courseData
                  ? courseData.code
                    ? `${courseData.code} — ${courseData.name}`
                    : courseData.name
                  : null,
                lecture: lectureData?.title || null,
                reason: `You answered ${stats.incorrect} of ${total} questions incorrectly in this area (${Math.round(errorRate * 100)}% error rate).`,
                action: 'Review flashcards and retake quiz',
                urgency: errorRate >= 0.6 ? 'high' : 'medium',
                source: 'quiz',
                icon: '❓',
                stats: `${stats.incorrect}/${total} incorrect`,
                lectureId: incorrectQ?.quizzes?.lecture_id,
              })
            }
          }
        }
      }

      // ═══════════════════════════════════════
      // Analysis 2: Hard flashcards (repeatedly marked difficult)
      // ═══════════════════════════════════════
      if (hardFlashcards) {
        // Group hard flashcards by lecture
        const hardByLecture = {}
        for (const fc of hardFlashcards) {
          const lid = fc.lecture_id
          if (!hardByLecture[lid]) {
            hardByLecture[lid] = {
              cards: [],
              lecture: fc.lectures,
            }
          }
          hardByLecture[lid].cards.push(fc)
        }

        for (const [lectureId, data] of Object.entries(hardByLecture)) {
          if (data.cards.length >= 2) {
            const lectureData = data.lectures
            const courseData = lectureData?.courses

            // Get the most common category
            const catCounts = {}
            for (const c of data.cards) {
              catCounts[c.category] = (catCounts[c.category] || 0) + 1
            }
            const topCat = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'concept'

            topics.push({
              id: `hard-fc-${lectureId}`,
              topic: `${formatCategory(topCat)} concepts`,
              course: courseData
                ? courseData.code
                  ? `${courseData.code} — ${courseData.name}`
                  : courseData.name
                : null,
              lecture: lectureData?.title || null,
              reason: `${data.cards.length} flashcards from this lecture are marked as difficult — you've found these challenging.`,
              action: 'Study these flashcards again',
              urgency: data.cards.length >= 5 ? 'high' : 'medium',
              source: 'flashcards',
              icon: '🃏',
              stats: `${data.cards.length} hard cards`,
              lectureId,
            })
          }
        }
      }

      // ═══════════════════════════════════════
      // Analysis 3: New flashcards not yet studied
      // ═══════════════════════════════════════
      if (newFlashcards && newFlashcards.length > 0) {
        // Group by lecture
        const newByLecture = {}
        for (const fc of newFlashcards) {
          const lid = fc.lecture_id
          if (!newByLecture[lid]) {
            newByLecture[lid] = {
              cards: [],
              lecture: fc.lectures,
            }
          }
          newByLecture[lid].cards.push(fc)
        }

        for (const [lectureId, data] of Object.entries(newByLecture)) {
          if (data.cards.length >= 3) {
            const lectureData = data.lectures
            const courseData = lectureData?.courses

            topics.push({
              id: `new-fc-${lectureId}`,
              topic: `New flashcards: ${lectureData?.title || 'Lecture'}`,
              course: courseData
                ? courseData.code
                  ? `${courseData.code} — ${courseData.name}`
                  : courseData.name
                : null,
              lecture: lectureData?.title || null,
              reason: `${data.cards.length} flashcards from this lecture haven't been studied yet.`,
              action: 'Start a flashcard session',
              urgency: 'medium',
              source: 'flashcards',
              icon: '🆕',
              stats: `${data.cards.length} unstudied`,
              lectureId,
            })
          }
        }
      }

      // ═══════════════════════════════════════
      // Analysis 4: Practice questions never reviewed
      // ═══════════════════════════════════════
      if (studyQuestions) {
        const unreviewed = studyQuestions.filter(
          (q) => q.times_reviewed === 0 || !q.last_reviewed_at
        )
        if (unreviewed.length >= 3) {
          // Group by category
          const catCounts = {}
          for (const q of unreviewed) {
            catCounts[q.category] = (catCounts[q.category] || 0) + 1
          }

          for (const [cat, count] of Object.entries(catCounts)) {
            if (count >= 2) {
              topics.push({
                id: `unreviewed-${cat}`,
                topic: `Practice: ${formatCategory(cat)}`,
                course: null,
                lecture: null,
                reason: `${count} practice questions in this category haven't been reviewed yet.`,
                action: 'Review practice questions',
                urgency: 'low',
                source: 'practice',
                icon: '📝',
                stats: `${count} unreviewed`,
              })
            }
          }
        }
      }

      // ═══════════════════════════════════════
      // Analysis 5: Lectures with no study activity
      // ═══════════════════════════════════════
      if (recentLectures) {
        const studiedLectureIds = new Set([
          ...(allFlashcards || []).map((fc) => fc.lecture_id),
          ...(allQuizQuestions || []).map((q) => q.quizzes?.lecture_id).filter(Boolean),
        ])

        const unstudied = recentLectures.filter((l) => !studiedLectureIds.has(l.id))
        if (unstudied.length > 0) {
          for (const lecture of unstudied.slice(0, 3)) {
            const courseData = lecture.courses
            topics.push({
              id: `no-activity-${lecture.id}`,
              topic: lecture.title,
              course: courseData
                ? courseData.code
                  ? `${courseData.code} — ${courseData.name}`
                  : courseData.name
                : null,
              lecture: lecture.title,
              reason: 'No flashcards or quizzes have been created for this lecture yet.',
              action: 'Generate flashcards or take a quiz',
              urgency: 'low',
              source: 'lectures',
              icon: '🎙️',
              lectureId: lecture.id,
            })
          }
        }
      }

      // ═══════════════════════════════════════
      // Analysis 6: Stale flashcard categories
      // ═══════════════════════════════════════
      if (allFlashcards) {
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        const categoryLastStudied = {}

        for (const fc of allFlashcards) {
          if (fc.last_studied_at) {
            const lastStudied = new Date(fc.last_studied_at)
            if (!categoryLastStudied[fc.category] || lastStudied > categoryLastStudied[fc.category]) {
              categoryLastStudied[fc.category] = lastStudied
            }
          }
        }

        for (const [cat, lastDate] of Object.entries(categoryLastStudied)) {
          if (lastDate < sevenDaysAgo) {
            // Check if this category already has a topic
            const existing = topics.find((t) =>
              t.topic.toLowerCase().includes(formatCategory(cat).toLowerCase())
            )
            if (!existing) {
              const daysSince = Math.floor((Date.now() - lastDate.getTime()) / 86400000)
              topics.push({
                id: `stale-${cat}`,
                topic: `${formatCategory(cat)} concepts`,
                course: null,
                lecture: null,
                reason: `You haven't reviewed ${formatCategory(cat).toLowerCase()} concepts in ${daysSince} days.`,
                action: 'Review flashcards in this category',
                urgency: daysSince > 14 ? 'high' : 'medium',
                source: 'flashcards',
                icon: '⏰',
                stats: `${daysSince} days since last review`,
              })
            }
          }
        }
      }

      // Sort by urgency
      const urgencyOrder = { high: 0, medium: 1, low: 2 }
      topics.sort((a, b) => urgencyOrder[a.urgency] - urgencyOrder[b.urgency])

      reviewTopics.value = topics
    } catch (err) {
      console.error('Needs review analysis error:', err)
      error.value = err.message ?? 'Failed to analyze study data'
    } finally {
      loading.value = false
    }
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

  // ── Computed ──
  const hasTopics = computed(() => reviewTopics.value.length > 0)
  const highUrgency = computed(() => reviewTopics.value.filter((t) => t.urgency === 'high'))
  const mediumUrgency = computed(() => reviewTopics.value.filter((t) => t.urgency === 'medium'))
  const lowUrgency = computed(() => reviewTopics.value.filter((t) => t.urgency === 'low'))

  return {
    loading,
    error,
    reviewTopics,
    hasTopics,
    highUrgency,
    mediumUrgency,
    lowUrgency,
    analyze,
    formatCategory,
  }
}
