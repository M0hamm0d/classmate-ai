import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

/**
 * Manages study plans:
 * - Fetching saved plans
 * - Generating new plans via Edge Function
 * - Editing plan items
 * - Marking items as completed/skipped
 * - Deleting plans
 */
export function useStudyPlan() {
  const auth = useAuthStore()

  const plans = ref([])
  const currentPlan = ref(null)
  const planItems = ref([])
  const courses = ref([])
  const loading = ref(false)
  const generating = ref(false)
  const error = ref(null)

  // ── Config for generation ──
  const configExamName = ref('')
  const configExamDate = ref('')
  const configCourseIds = ref([])
  const configDailyHours = ref(2.0)
  const configStudyDays = ref([
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  ])
  const configPreferredTime = ref('any')

  // ── Fetch all plans ──
  async function fetchPlans() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchErr } = await supabase
        .from('study_plans')
        .select('*')
        .eq('user_id', auth.userId)
        .order('exam_date', { ascending: true })

      if (fetchErr) throw fetchErr
      plans.value = data || []
    } catch (err) {
      console.error('Fetch study plans error:', err)
      error.value = err.message ?? 'Failed to load study plans'
    } finally {
      loading.value = false
    }
  }

  // ── Fetch single plan with items ──
  async function fetchPlan(planId) {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    loading.value = true
    error.value = null

    try {
      const [planRes, itemsRes] = await Promise.all([
        supabase
          .from('study_plans')
          .select('*')
          .eq('id', planId)
          .eq('user_id', auth.userId)
          .single(),
        supabase
          .from('study_plan_items')
          .select('*')
          .eq('plan_id', planId)
          .eq('user_id', auth.userId)
          .order('scheduled_date', { ascending: true })
          .order('start_time', { ascending: true }),
      ])

      if (planRes.error) throw planRes.error
      if (itemsRes.error) throw itemsRes.error

      currentPlan.value = planRes.data
      planItems.value = itemsRes.data || []
    } catch (err) {
      console.error('Fetch plan error:', err)
      error.value = err.message ?? 'Failed to load study plan'
    } finally {
      loading.value = false
    }
  }

  // ── Fetch courses for picker ──
  async function fetchCourses() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) return

    try {
      const { data, error: fetchErr } = await supabase
        .from('courses')
        .select('id, name, code')
        .eq('user_id', auth.userId)
        .order('name', { ascending: true })

      if (fetchErr) throw fetchErr
      courses.value = data || []
    } catch (err) {
      console.error('Fetch courses error:', err)
    }
  }

  // ── Generate via Edge Function ──
  async function generate() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured.'
      return
    }
    if (!configExamName.value.trim()) {
      error.value = 'Enter an exam name.'
      return
    }
    if (!configExamDate.value) {
      error.value = 'Select an exam date.'
      return
    }
    if (configCourseIds.value.length === 0) {
      error.value = 'Select at least one course.'
      return
    }

    // Validate exam date is in the future
    const examDate = new Date(configExamDate.value)
    if (examDate <= new Date()) {
      error.value = 'Exam date must be in the future.'
      return
    }

    generating.value = true
    error.value = null

    try {
      const { data, error: fnErr } = await supabase.functions.invoke('generate-study-plan', {
        body: {
          exam_name: configExamName.value.trim(),
          exam_date: configExamDate.value,
          course_ids: configCourseIds.value,
          daily_hours: configDailyHours.value,
          study_days: configStudyDays.value,
          preferred_time: configPreferredTime.value,
        },
      })

      if (fnErr) throw fnErr
      if (data?.error) throw new Error(data.error)

      // Add new plan to list
      if (data?.plan_id) {
        await fetchPlans()
      }

      return data
    } catch (err) {
      console.error('Generate study plan error:', err)
      error.value = err.message ?? 'Failed to generate study plan'
      return null
    } finally {
      generating.value = false
    }
  }

  // ── Update plan status ──
  async function updatePlanStatus(planId, status) {
    try {
      const { error: upErr } = await supabase
        .from('study_plans')
        .update({ status })
        .eq('id', planId)
        .eq('user_id', auth.userId)

      if (upErr) throw upErr

      // Update local
      const plan = plans.value.find((p) => p.id === planId)
      if (plan) plan.status = status
      if (currentPlan.value?.id === planId) {
        currentPlan.value.status = status
      }
    } catch (err) {
      console.error('Update plan status error:', err)
    }
  }

  // ── Update plan item ──
  async function updateItem(itemId, updates) {
    try {
      const { error: upErr } = await supabase
        .from('study_plan_items')
        .update(updates)
        .eq('id', itemId)
        .eq('user_id', auth.userId)

      if (upErr) throw upErr

      // Update local
      const idx = planItems.value.findIndex((i) => i.id === itemId)
      if (idx !== -1) {
        planItems.value[idx] = { ...planItems.value[idx], ...updates }
      }
    } catch (err) {
      console.error('Update plan item error:', err)
    }
  }

  // ── Complete item ──
  async function completeItem(itemId) {
    await updateItem(itemId, {
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
  }

  // ── Skip item ──
  async function skipItem(itemId) {
    await updateItem(itemId, { status: 'skipped' })
  }

  // ── Delete plan ──
  async function deletePlan(planId) {
    try {
      // Delete items first (cascade should handle this, but be explicit)
      await supabase
        .from('study_plan_items')
        .delete()
        .eq('plan_id', planId)
        .eq('user_id', auth.userId)

      const { error: delErr } = await supabase
        .from('study_plans')
        .delete()
        .eq('id', planId)
        .eq('user_id', auth.userId)

      if (delErr) throw delErr

      plans.value = plans.value.filter((p) => p.id !== planId)
      if (currentPlan.value?.id === planId) {
        currentPlan.value = null
        planItems.value = []
      }
      return true
    } catch (err) {
      console.error('Delete plan error:', err)
      return false
    }
  }

  // ── Add custom item ──
  async function addItem(itemId, itemData) {
    try {
      const { data, error: insErr } = await supabase
        .from('study_plan_items')
        .insert({
          plan_id: itemId,
          user_id: auth.userId,
          ...itemData,
          is_ai_generated: false,
        })
        .select()
        .single()

      if (insErr) throw insErr

      planItems.value.push(data)
      return data
    } catch (err) {
      console.error('Add plan item error:', err)
      return null
    }
  }

  // ── Delete item ──
  async function deleteItem(itemId) {
    try {
      const { error: delErr } = await supabase
        .from('study_plan_items')
        .delete()
        .eq('id', itemId)
        .eq('user_id', auth.userId)

      if (delErr) throw delErr

      planItems.value = planItems.value.filter((i) => i.id !== itemId)
    } catch (err) {
      console.error('Delete plan item error:', err)
    }
  }

  // ── Computed ──

  // Group plan items by date
  const itemsByDate = computed(() => {
    const groups = {}
    for (const item of planItems.value) {
      const date = item.scheduled_date
      if (!groups[date]) groups[date] = []
      groups[date].push(item)
    }
    return groups
  })

  // Grouped dates
  const groupedDates = computed(() => {
    return Object.keys(itemsByDate.value).sort().map((date) => ({
      date,
      items: itemsByDate.value[date],
      label: formatDateLabel(date),
    }))
  })

  // Plan progress
  const planProgress = computed(() => {
    const total = planItems.value.length
    const completed = planItems.value.filter((i) => i.status === 'completed').length
    const skipped = planItems.value.filter((i) => i.status === 'skipped').length
    const pending = total - completed - skipped
    return {
      total,
      completed,
      skipped,
      pending,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    }
  })

  // Upcoming plans
  const upcomingPlans = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return plans.value.filter((p) => p.exam_date >= today && p.status !== 'archived')
  })

  // Past plans
  const pastPlans = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return plans.value.filter((p) => p.exam_date < today || p.status === 'archived')
  })

  // Days until exam
  const daysUntilExam = computed(() => {
    if (!currentPlan.value?.exam_date) return null
    const exam = new Date(currentPlan.value.exam_date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return Math.max(0, Math.ceil((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
  })

  // ── Helpers ──

  function formatDateLabel(dateStr) {
    const date = new Date(dateStr + 'T00:00:00')
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (date.getTime() === today.getTime()) return 'Today'
    if (date.getTime() === tomorrow.getTime()) return 'Tomorrow'

    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    })
  }

  function formatTime(timeStr) {
    if (!timeStr) return ''
    const [h, m] = timeStr.split(':').map(Number)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const hour12 = h % 12 || 12
    return `${hour12}:${String(m).padStart(2, '0')} ${ampm}`
  }

  function categoryIcon(category) {
    const icons = {
      review: '📖',
      flashcards: '🃏',
      practice: '❓',
      notes: '📝',
      new_material: '📚',
      break: '☕',
    }
    return icons[category] || '📖'
  }

  function categoryLabel(category) {
    const labels = {
      review: 'Review',
      flashcards: 'Flashcards',
      practice: 'Practice Questions',
      notes: 'Notes',
      new_material: 'New Material',
      break: 'Break',
    }
    return labels[category] || category
  }

  function priorityColor(priority) {
    const colors = {
      high: 'error',
      normal: 'default',
      low: 'info',
    }
    return colors[priority] || 'default'
  }

  return {
    // Data
    plans,
    currentPlan,
    planItems,
    courses,
    loading,
    generating,
    error,

    // Config
    configExamName,
    configExamDate,
    configCourseIds,
    configDailyHours,
    configStudyDays,
    configPreferredTime,

    // Computed
    groupedDates,
    planProgress,
    upcomingPlans,
    pastPlans,
    daysUntilExam,

    // Actions
    fetchPlans,
    fetchPlan,
    fetchCourses,
    generate,
    updatePlanStatus,
    updateItem,
    completeItem,
    skipItem,
    deletePlan,
    addItem,
    deleteItem,

    // Helpers
    formatDateLabel,
    formatTime,
    categoryIcon,
    categoryLabel,
    priorityColor,
  }
}
