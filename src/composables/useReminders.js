import { ref, computed, onMounted, onUnmounted } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages study reminders:
 * - Fetches and saves reminder preferences
 * - Generates reminders based on student activity
 * - Smart scheduling based on student's productive hours
 * - Email notifications via Edge Function
 * - Browser Notification API
 * - Checks for due reminders periodically
 * - Dismisses and completes reminders
 * - Full history management
 */
export function useReminders() {
  const auth = useAuthStore()

  const preferences = ref(null)
  const reminders = ref([])
  const allReminders = ref([]) // includes dismissed/completed for history
  const loading = ref(false)
  const generating = ref(false)
  const error = ref(null)
  const notificationPermission = ref(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  )

  let checkInterval = null

  // ── Default preferences ──
  const defaultPrefs = {
    lecture_review: true,
    quiz_completion: true,
    flashcard_review: true,
    study_session: true,
    quiet_hours_start: '22:00',
    quiet_hours_end: '08:00',
    reminder_days_before: 1,
    browser_notifications: false,
    in_app_notifications: true,
    email_notifications: false,
  }

  // ── Fetch preferences ──
  async function fetchPreferences() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    try {
      const { data, error: fetchErr } = await supabase
        .from('reminder_preferences')
        .select('*')
        .eq('user_id', auth.userId)
        .maybeSingle()

      if (fetchErr) throw fetchErr

      if (data) {
        preferences.value = data
      } else {
        // Create default preferences
        const { data: created, error: createErr } = await supabase
          .from('reminder_preferences')
          .insert({ user_id: auth.userId, ...defaultPrefs })
          .select()
          .single()

        if (createErr) throw createErr
        preferences.value = created
      }
    } catch (err) {
      console.error('Fetch reminder preferences error:', err)
      error.value = err.message ?? 'Failed to load reminder preferences'
    }
  }

  // ── Update preferences ──
  async function updatePreferences(updates) {
    if (!auth.userId || !preferences.value) return

    try {
      const { error: upErr } = await supabase
        .from('reminder_preferences')
        .update(updates)
        .eq('user_id', auth.userId)

      if (upErr) throw upErr
      preferences.value = { ...preferences.value, ...updates }
    } catch (err) {
      console.error('Update reminder preferences error:', err)
      error.value = err.message ?? 'Failed to update preferences'
    }
  }

  // ── Fetch active reminders ──
  async function fetchReminders() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('study_reminders')
        .select('*')
        .eq('user_id', auth.userId)
        .eq('is_dismissed', false)
        .eq('is_completed', false)
        .order('scheduled_for', { ascending: true })

      if (fetchErr) throw fetchErr
      reminders.value = data || []
    } catch (err) {
      console.error('Fetch reminders error:', err)
      error.value = err.message ?? 'Failed to load reminders'
    } finally {
      loading.value = false
    }
  }

  // ── Fetch all reminders (history) ──
  async function fetchAllReminders() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('study_reminders')
        .select('*')
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: false })
        .limit(100)

      if (fetchErr) throw fetchErr
      allReminders.value = data || []
    } catch (err) {
      console.error('Fetch all reminders error:', err)
      error.value = err.message ?? 'Failed to load reminders'
    } finally {
      loading.value = false
    }
  }

  // ── Smart scheduling: analyze student activity patterns ──
  async function getSmartScheduleTime() {
    if (!auth.userId || !isSupabaseConfigured()) {
      return getDefaultScheduleTime()
    }

    try {
      // Fetch recent activity timestamps to find productive hours
      const [quizzesRes, flashcardsRes, practiceRes] = await Promise.all([
        supabase
          .from('quizzes')
          .select('created_at')
          .eq('user_id', auth.userId)
          .eq('status', 'completed')
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('flashcards')
          .select('last_studied_at')
          .eq('user_id', auth.userId)
          .not('last_studied_at', 'is', null)
          .order('last_studied_at', { ascending: false })
          .limit(20),
        supabase
          .from('study_questions')
          .select('last_reviewed_at')
          .eq('user_id', auth.userId)
          .not('last_reviewed_at', 'is', null)
          .order('last_reviewed_at', { ascending: false })
          .limit(20),
      ])

      const timestamps = [
        ...(quizzesRes.data || []).map((q) => q.created_at),
        ...(flashcardsRes.data || []).map((f) => f.last_studied_at),
        ...(practiceRes.data || []).map((p) => p.last_reviewed_at),
      ].filter(Boolean)

      if (timestamps.length < 3) {
        return getDefaultScheduleTime()
      }

      // Analyze hours
      const hourCounts = new Array(24).fill(0)
      for (const ts of timestamps) {
        const hour = new Date(ts).getHours()
        hourCounts[hour]++
      }

      // Find peak hours (top 3)
      const hourIndices = hourCounts
        .map((count, hour) => ({ hour, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)
        .map((h) => h.hour)

      // Return the earliest peak hour, or default
      if (hourIndices.length > 0) {
        const peakHour = Math.min(...hourIndices)
        return `${String(peakHour).padStart(2, '0')}:00`
      }

      return getDefaultScheduleTime()
    } catch (err) {
      console.error('Smart schedule error:', err)
      return getDefaultScheduleTime()
    }
  }

  function getDefaultScheduleTime() {
    // Default to 9 AM
    return '09:00'
  }

  // ── Generate reminders based on student activity ──
  async function generateReminders() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return
    if (!preferences.value) return

    generating.value = true
    error.value = null

    try {
      const now = new Date()
      const newReminders = []

      // Get smart schedule time
      const smartTime = await getSmartScheduleTime()

      // Fetch what we need
      const [lecturesRes, flashcardsRes, quizzesRes, plansRes] = await Promise.all([
        supabase
          .from('lectures')
          .select('id, title, status, course_id, created_at, courses(name, code)')
          .eq('user_id', auth.userId)
          .eq('status', 'ready'),
        supabase
          .from('flashcards')
          .select('id, lecture_id, difficulty, last_studied_at')
          .eq('user_id', auth.userId),
        supabase
          .from('quizzes')
          .select('id, lecture_id, score, total_questions, status, created_at')
          .eq('user_id', auth.userId)
          .order('created_at', { ascending: false }),
        supabase
          .from('study_plan_items')
          .select('id, plan_id, scheduled_date, start_time, title, status, study_plans!inner(exam_name, exam_date, user_id)')
          .eq('user_id', auth.userId)
          .eq('status', 'pending'),
      ])

      const lectures = lecturesRes.data || []
      const flashcards = flashcardsRes.data || []
      const quizzes = quizzesRes.data || []
      const planItems = (plansRes.data || []).filter(
        (pi) => pi.study_plans?.user_id === auth.userId
      )

      // ── Reminder 1: Lecture review (lectures older than 7 days without recent review) ──
      if (preferences.value.lecture_review) {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        const lectureIds = new Set(flashcards.map((fc) => fc.lecture_id))

        for (const lecture of lectures) {
          const createdDate = new Date(lecture.created_at)
          if (createdDate < sevenDaysAgo && !lectureIds.has(lecture.id)) {
            newReminders.push({
              user_id: auth.userId,
              reminder_type: 'lecture_review',
              title: `Review: ${lecture.title}`,
              description: `This lecture hasn't been reviewed in a while. Generate flashcards or take a quiz.`,
              source_id: lecture.id,
              source_type: 'lecture',
              scheduled_for: getNextOccurrence(smartTime),
              action_route: `/lectures/${lecture.id}`,
            })
          }
        }
      }

      // ── Reminder 2: Flashcards marked hard ──
      if (preferences.value.flashcard_review) {
        const hardCards = flashcards.filter((fc) => fc.difficulty === 'hard')
        if (hardCards.length > 0) {
          const byLecture = {}
          for (const fc of hardCards) {
            if (!byLecture[fc.lecture_id]) byLecture[fc.lecture_id] = 0
            byLecture[fc.lecture_id]++
          }

          for (const [lectureId, count] of Object.entries(byLecture)) {
            if (count >= 2) {
              const existing = reminders.value.find(
                (r) =>
                  r.reminder_type === 'flashcard_review' &&
                  r.source_id === lectureId &&
                  !r.is_dismissed
              )
              if (!existing) {
                const lecture = lectures.find((l) => l.id === lectureId)
                newReminders.push({
                  user_id: auth.userId,
                  reminder_type: 'flashcard_review',
                  title: `${count} difficult flashcards to review`,
                  description: `You have ${count} flashcards marked as hard from "${lecture?.title || 'a lecture'}". Review them to improve.`,
                  source_id: lectureId,
                  source_type: 'flashcard',
                  scheduled_for: smartTime,
                  action_route: `/lectures/${lectureId}`,
                })
              }
            }
          }
        }
      }

      // ── Reminder 3: Quiz retake (low scores) ──
      if (preferences.value.quiz_completion) {
        const recentQuizzes = quizzes.slice(0, 5)
        for (const quiz of recentQuizzes) {
          if (quiz.total_questions > 0) {
            const pct = Math.round((quiz.score / quiz.total_questions) * 100)
            if (pct < 60) {
              const existing = reminders.value.find(
                (r) =>
                  r.reminder_type === 'quiz_completion' &&
                  r.source_id === quiz.id &&
                  !r.is_dismissed
              )
              if (!existing) {
                newReminders.push({
                  user_id: auth.userId,
                  reminder_type: 'quiz_completion',
                  title: `Quiz scored ${pct}% — try again`,
                  description: `Review the material and retake this quiz to improve your score.`,
                  source_id: quiz.lecture_id,
                  source_type: 'quiz',
                  scheduled_for: smartTime,
                  action_route: `/lectures/${quiz.lecture_id}`,
                })
              }
            }
          }
        }
      }

      // ── Reminder 4: Upcoming study sessions ──
      if (preferences.value.study_session) {
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)
        tomorrow.setHours(0, 0, 0, 0)
        const dayAfter = new Date(tomorrow)
        dayAfter.setDate(dayAfter.getDate() + 1)

        for (const item of planItems) {
          const itemDate = new Date(item.scheduled_date + 'T00:00:00')
          if (itemDate >= tomorrow && itemDate < dayAfter) {
            newReminders.push({
              user_id: auth.userId,
              reminder_type: 'study_session',
              title: `Study session: ${item.title}`,
              description: `You have a planned study session today. Don't forget to review your material.`,
              source_id: item.plan_id,
              source_type: 'study_plan',
              scheduled_for: item.start_time
                ? `${item.scheduled_date}T${item.start_time}:00`
                : `${item.scheduled_date}T${smartTime}`,
              action_route: `/study/plan/${item.plan_id}`,
            })
          }
        }
      }

      // ── Save new reminders ──
      if (newReminders.length > 0) {
        const existingKeys = new Set(
          reminders.value.map(
            (r) => `${r.reminder_type}:${r.source_id}`
          )
        )

        const uniqueReminders = newReminders.filter(
          (r) => !existingKeys.has(`${r.reminder_type}:${r.source_id}`)
        )

        if (uniqueReminders.length > 0) {
          const { error: insErr } = await supabase
            .from('study_reminders')
            .insert(uniqueReminders)

          if (insErr) throw insErr
          await fetchReminders()
        }
      }
    } catch (err) {
      console.error('Generate reminders error:', err)
      error.value = err.message ?? 'Failed to generate reminders'
    } finally {
      generating.value = false
    }
  }

  // ── Get next occurrence of a time ──
  function getNextOccurrence(timeStr) {
    const now = new Date()
    const [hours, minutes] = timeStr.split(':').map(Number)
    const target = new Date(now)
    target.setHours(hours, minutes, 0, 0)

    // If time has passed today, schedule for tomorrow
    if (target <= now) {
      target.setDate(target.getDate() + 1)
    }

    return target.toISOString()
  }

  // ── Send email reminder ──
  async function sendEmailReminder(reminder) {
    if (!preferences.value?.email_notifications) return false

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('send-reminder-email', {
        body: {
          reminder_id: reminder.id,
          title: reminder.title,
          description: reminder.description,
          action_route: reminder.action_route,
        },
      })

      if (fnErr) {
        console.error('Send email reminder error:', fnErr)
        return false
      }

      return data?.message !== 'Email notifications disabled by user'
    } catch (err) {
      console.error('Send email reminder error:', err)
      return false
    }
  }

  // ── Dismiss reminder ──
  async function dismissReminder(reminderId) {
    try {
      const { error: upErr } = await supabase
        .from('study_reminders')
        .update({
          is_dismissed: true,
          dismissed_at: new Date().toISOString(),
        })
        .eq('id', reminderId)
        .eq('user_id', auth.userId)

      if (upErr) throw upErr
      reminders.value = reminders.value.filter((r) => r.id !== reminderId)
      allReminders.value = allReminders.value.map((r) =>
        r.id === reminderId ? { ...r, is_dismissed: true, dismissed_at: new Date().toISOString() } : r
      )
    } catch (err) {
      console.error('Dismiss reminder error:', err)
    }
  }

  // ── Complete reminder ──
  async function completeReminder(reminderId) {
    try {
      const { error: upErr } = await supabase
        .from('study_reminders')
        .update({
          is_completed: true,
          completed_at: new Date().toISOString(),
        })
        .eq('id', reminderId)
        .eq('user_id', auth.userId)

      if (upErr) throw upErr
      reminders.value = reminders.value.filter((r) => r.id !== reminderId)
      allReminders.value = allReminders.value.map((r) =>
        r.id === reminderId ? { ...r, is_completed: true, completed_at: new Date().toISOString() } : r
      )
    } catch (err) {
      console.error('Complete reminder error:', err)
    }
  }

  // ── Dismiss all ──
  async function dismissAll() {
    const ids = reminders.value.map((r) => r.id)
    if (ids.length === 0) return

    try {
      const { error: upErr } = await supabase
        .from('study_reminders')
        .update({
          is_dismissed: true,
          dismissed_at: new Date().toISOString(),
        })
        .in('id', ids)
        .eq('user_id', auth.userId)

      if (upErr) throw upErr
      reminders.value = []
      if (allReminders.value.length > 0) {
        allReminders.value = allReminders.value.map((r) =>
          ids.includes(r.id) ? { ...r, is_dismissed: true, dismissed_at: new Date().toISOString() } : r
        )
      }
    } catch (err) {
      console.error('Dismiss all reminders error:', err)
    }
  }

  // ── Delete reminder permanently ──
  async function deleteReminder(reminderId) {
    try {
      const { error: delErr } = await supabase
        .from('study_reminders')
        .delete()
        .eq('id', reminderId)
        .eq('user_id', auth.userId)

      if (delErr) throw delErr
      allReminders.value = allReminders.value.filter((r) => r.id !== reminderId)
      reminders.value = reminders.value.filter((r) => r.id !== reminderId)
    } catch (err) {
      console.error('Delete reminder error:', err)
    }
  }

  // ── Request browser notification permission ──
  async function requestNotificationPermission() {
    if (typeof Notification === 'undefined') {
      error.value = 'Browser notifications are not supported.'
      return false
    }

    try {
      const permission = await Notification.requestPermission()
      notificationPermission.value = permission

      if (permission === 'granted') {
        await updatePreferences({ browser_notifications: true })
        return true
      } else {
        await updatePreferences({ browser_notifications: false })
        return false
      }
    } catch (err) {
      console.error('Notification permission error:', err)
      return false
    }
  }

  // ── Send browser notification ──
  function sendBrowserNotification(title, body, route) {
    if (typeof Notification === 'undefined') return
    if (Notification.permission !== 'granted') return
    if (!preferences.value?.browser_notifications) return

    try {
      const notification = new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: 'classmate-reminder',
      })

      notification.onclick = () => {
        window.focus()
        if (route) {
          window.location.hash = route
        }
        notification.close()
      }
    } catch (err) {
      console.error('Send notification error:', err)
    }
  }

  // ── Check for due reminders and send notifications ──
  async function checkDueReminders() {
    if (!preferences.value?.in_app_notifications && !preferences.value?.browser_notifications && !preferences.value?.email_notifications) return

    const now = new Date()

    // Check quiet hours
    if (isQuietHours(now)) return

    for (const reminder of reminders.value) {
      const scheduled = new Date(reminder.scheduled_for)
      if (scheduled <= now) {
        // Send browser notification if enabled
        if (preferences.value.browser_notifications) {
          sendBrowserNotification(
            reminder.title,
            reminder.description,
            reminder.action_route
          )
        }

        // Send email if enabled
        if (preferences.value.email_notifications) {
          await sendEmailReminder(reminder)
        }
      }
    }
  }

  // ── Check if current time is in quiet hours ──
  function isQuietHours(now) {
    if (!preferences.value) return false

    const hours = now.getHours()
    const minutes = now.getMinutes()
    const currentMinutes = hours * 60 + minutes

    const [startH, startM] = preferences.value.quiet_hours_start.split(':').map(Number)
    const [endH, endM] = preferences.value.quiet_hours_end.split(':').map(Number)

    const startMinutes = startH * 60 + startM
    const endMinutes = endH * 60 + endM

    if (startMinutes > endMinutes) {
      return currentMinutes >= startMinutes || currentMinutes < endMinutes
    } else {
      return currentMinutes >= startMinutes && currentMinutes < endMinutes
    }
  }

  // ── Start periodic check ──
  function startChecking() {
    if (checkInterval) return
    checkDueReminders()
    checkInterval = setInterval(checkDueReminders, 60 * 1000)
  }

  // ── Stop periodic check ──
  function stopChecking() {
    if (checkInterval) {
      clearInterval(checkInterval)
      checkInterval = null
    }
  }

  // ── Computed ──
  const dueReminders = computed(() => {
    const now = new Date()
    return reminders.value.filter((r) => new Date(r.scheduled_for) <= now)
  })

  const upcomingReminders = computed(() => {
    const now = new Date()
    return reminders.value.filter((r) => new Date(r.scheduled_for) > now)
  })

  const remindersByType = computed(() => {
    const groups = {
      lecture_review: [],
      quiz_completion: [],
      flashcard_review: [],
      study_session: [],
    }
    for (const r of reminders.value) {
      if (groups[r.reminder_type]) {
        groups[r.reminder_type].push(r)
      }
    }
    return groups
  })

  const hasDueReminders = computed(() => dueReminders.value.length > 0)

  // History computed
  const historyReminders = computed(() => {
    return allReminders.value.filter((r) => r.is_dismissed || r.is_completed)
  })

  const dismissedReminders = computed(() => {
    return allReminders.value.filter((r) => r.is_dismissed && !r.is_completed)
  })

  const completedReminders = computed(() => {
    return allReminders.value.filter((r) => r.is_completed)
  })

  const historyByType = computed(() => {
    const groups = {
      lecture_review: [],
      quiz_completion: [],
      flashcard_review: [],
      study_session: [],
    }
    for (const r of allReminders.value) {
      if (groups[r.reminder_type]) {
        groups[r.reminder_type].push(r)
      }
    }
    return groups
  })

  // ── Helpers ──
  function typeIcon(type) {
    const icons = {
      lecture_review: '📖',
      quiz_completion: '❓',
      flashcard_review: '🃏',
      study_session: '📅',
    }
    return icons[type] || '🔔'
  }

  function typeLabel(type) {
    const labels = {
      lecture_review: 'Lecture Review',
      quiz_completion: 'Quiz',
      flashcard_review: 'Flashcards',
      study_session: 'Study Session',
    }
    return labels[type] || type
  }

  function timeUntil(dateStr) {
    const now = new Date()
    const date = new Date(dateStr)
    const diff = date.getTime() - now.getTime()

    if (diff < 0) return 'Due now'
    if (diff < 60000) return 'In less than a minute'
    if (diff < 3600000) return `In ${Math.floor(diff / 60000)}m`
    if (diff < 86400000) return `In ${Math.floor(diff / 3600000)}h`
    return `In ${Math.floor(diff / 86400000)}d`
  }

  function formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  // ── Lifecycle ──
  onMounted(() => {
    startChecking()
  })

  onUnmounted(() => {
    stopChecking()
  })

  return {
    // Data
    preferences,
    reminders,
    allReminders,
    loading,
    generating,
    error,
    notificationPermission,

    // Computed
    dueReminders,
    upcomingReminders,
    remindersByType,
    hasDueReminders,
    historyReminders,
    dismissedReminders,
    completedReminders,
    historyByType,

    // Actions
    fetchPreferences,
    updatePreferences,
    fetchReminders,
    fetchAllReminders,
    generateReminders,
    sendEmailReminder,
    dismissReminder,
    completeReminder,
    deleteReminder,
    dismissAll,
    requestNotificationPermission,
    startChecking,
    stopChecking,

    // Helpers
    typeIcon,
    typeLabel,
    timeUntil,
    formatDate,
  }
}
