import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

export function useDashboard() {
  const auth = useAuthStore()

  const courses = ref([])
  const lectures = ref([])
  const profile = ref(null)
  const loading = ref(true)
  const error = ref(null)

  /**
   * Safely query a table. Returns { data, error } but never throws.
   * Returns empty array if the table doesn't exist or query fails.
   */
  async function safeQuery(queryFn) {
    try {
      const result = await queryFn()
      if (result.error) {
        // Table might not exist yet — return empty instead of crashing
        console.warn('Dashboard query warning:', result.error.message)
        return { data: null, error: result.error }
      }
      return { data: result.data, error: null }
    } catch (err) {
      console.warn('Dashboard query catch:', err.message)
      return { data: null, error: err }
    }
  }

  /**
   * Fetch all dashboard data in parallel.
   * Handles missing tables gracefully.
   */
  async function fetchDashboard() {
    if (!auth.userId) {
      loading.value = false
      return
    }

    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      loading.value = false
      error.value =
        'Supabase is not configured. Update your .env file with real credentials from your Supabase dashboard.'
      return
    }

    loading.value = true
    error.value = null

    try {
      const [profileRes, coursesRes, lecturesRes] = await Promise.all([
        safeQuery(() =>
          supabase
            .from('profiles')
            .select('id, full_name, avatar_url')
            .eq('id', auth.userId)
            .single(),
        ),
        safeQuery(() =>
          supabase
            .from('courses')
            .select('id, name, code, lecturer_name')
            .eq('user_id', auth.userId)
            .order('created_at', { ascending: false }),
        ),
        safeQuery(() =>
          supabase
            .from('lectures')
            .select(
              'id, title, description, lecture_date, duration_seconds, status, course_id, created_at, courses(name, code)',
            )
            .eq('user_id', auth.userId)
            .order('created_at', { ascending: false })
            .limit(20),
        ),
      ])

      // Set data — null results mean table doesn't exist or query failed
      profile.value = profileRes.data
      courses.value = coursesRes.data ?? []
      lectures.value = lecturesRes.data ?? []

      // Only show error if ALL queries failed (likely auth or network issue)
      const allFailed = profileRes.error && coursesRes.error && lecturesRes.error
      if (allFailed) {
        error.value = 'Could not load dashboard data. Please check your connection and try again.'
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err)
      error.value = err.message ?? 'Failed to load dashboard data'
    } finally {
      loading.value = false
    }
  }

  // ── Computed derivations ──

  const userName = computed(() => {
    return profile.value?.full_name ?? auth.user?.user_metadata?.full_name ?? null
  })

  const userInitials = computed(() => {
    if (userName.value) {
      return userName.value
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    }
    return (auth.userEmail ?? 'U').substring(0, 2).toUpperCase()
  })

  const greeting = computed(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  })

  const recentLectures = computed(() => {
    return lectures.value.slice(0, 5)
  })

  const inProgressLecture = computed(() => {
    return (
      lectures.value.find(
        (l) => l.status === 'processing' || l.status === 'uploading' || l.status === 'recording',
      ) ?? null
    )
  })

  const latestReadyLecture = computed(() => {
    return lectures.value.find((l) => l.status === 'ready') ?? null
  })

  const needsReviewLectures = computed(() => {
    return lectures.value.filter((l) => l.status === 'ready').slice(0, 3)
  })

  const stats = computed(() => {
    const totalLectures = lectures.value.length
    const readyLectures = lectures.value.filter((l) => l.status === 'ready').length
    const totalMinutes = lectures.value.reduce((acc, l) => acc + (l.duration_seconds ?? 0), 0)
    const totalHours = Math.round(totalMinutes / 60)

    return [
      { label: 'Courses', value: courses.value.length, icon: 'courses' },
      { label: 'Lectures', value: totalLectures, icon: 'lectures' },
      { label: 'Study hours', value: totalHours, icon: 'clock' },
      { label: 'Ready', value: readyLectures, icon: 'check' },
    ]
  })

  return {
    // Data
    profile,
    courses,
    lectures,
    loading,
    error,

    // Computed
    userName,
    userInitials,
    greeting,
    recentLectures,
    inProgressLecture,
    latestReadyLecture,
    needsReviewLectures,
    stats,

    // Actions
    fetchDashboard,
  }
}
