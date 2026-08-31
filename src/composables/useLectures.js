import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

export function useLectures() {
  const auth = useAuthStore()

  const lectures = ref([])
  const courses = ref([])
  const loading = ref(false)
  const error = ref(null)
  const submitting = ref(false)

  // ── Filters ──
  const searchQuery = ref('')
  const filterCourse = ref('')
  const filterStatus = ref('')
  const sortBy = ref('newest')

  async function fetchLectures() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured. Update your .env file.'
      return
    }

    loading.value = true
    error.value = null

    try {
      const [lecturesRes, coursesRes] = await Promise.all([
        supabase
          .from('lectures')
          .select(
            'id, title, description, lecture_date, duration_seconds, status, course_id, created_at, courses(name, code)',
          )
          .eq('user_id', auth.userId)
          .order('created_at', { ascending: false }),
        supabase.from('courses').select('id, name, code').eq('user_id', auth.userId).order('name'),
      ])

      if (lecturesRes.error) throw lecturesRes.error
      if (coursesRes.error) throw coursesRes.error

      lectures.value = lecturesRes.data ?? []
      courses.value = coursesRes.data ?? []
    } catch (err) {
      console.error('Fetch lectures error:', err)
      error.value = err.message ?? 'Failed to load lectures'
    } finally {
      loading.value = false
    }
  }

  async function deleteLecture(id) {
    submitting.value = true
    try {
      const { error: deleteError } = await supabase
        .from('lectures')
        .delete()
        .eq('id', id)
        .eq('user_id', auth.userId)

      if (deleteError) throw deleteError

      lectures.value = lectures.value.filter((l) => l.id !== id)
      return { error: null }
    } catch (err) {
      console.error('Delete lecture error:', err)
      return { error: err.message ?? 'Failed to delete lecture' }
    } finally {
      submitting.value = false
    }
  }

  // ── Course lookup ──
  const courseMap = computed(() => {
    const map = {}
    for (const c of courses.value) {
      map[c.id] = c
    }
    return map
  })

  function courseName(lecture) {
    return courseMap.value[lecture.course_id]?.name ?? ''
  }

  function courseCode(lecture) {
    return courseMap.value[lecture.course_id]?.code ?? ''
  }

  function courseLabel(lecture) {
    const c = courseMap.value[lecture.course_id]
    if (!c) return ''
    return c.code ? `${c.code} — ${c.name}` : c.name
  }

  // ── Course options for filter dropdown ──
  const courseOptions = computed(() => {
    const seen = new Set()
    const opts = []
    for (const l of lectures.value) {
      const cid = l.course_id
      if (cid && !seen.has(cid)) {
        seen.add(cid)
        const c = courseMap.value[cid]
        if (c) {
          opts.push({ value: cid, label: c.code ? `${c.code} — ${c.name}` : c.name })
        }
      }
    }
    return opts
  })

  // ── Status options ──
  const statusOptions = [
    { value: 'draft', label: 'Draft' },
    { value: 'recording', label: 'Recording' },
    { value: 'uploading', label: 'Uploading' },
    { value: 'processing', label: 'Processing' },
    { value: 'ready', label: 'Ready' },
    { value: 'failed', label: 'Failed' },
  ]

  // ── Filtered + sorted results ──
  const filteredLectures = computed(() => {
    let result = [...lectures.value]

    // Search
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim()
      result = result.filter((l) => {
        const name = courseName(l).toLowerCase()
        const title = (l.title ?? '').toLowerCase()
        const desc = (l.description ?? '').toLowerCase()
        return title.includes(q) || name.includes(q) || desc.includes(q)
      })
    }

    // Filter by course
    if (filterCourse.value) {
      result = result.filter((l) => l.course_id === filterCourse.value)
    }

    // Filter by status
    if (filterStatus.value) {
      result = result.filter((l) => l.status === filterStatus.value)
    }

    // Sort
    if (sortBy.value === 'newest') {
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    } else {
      result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    }

    return result
  })

  const hasActiveFilters = computed(() => {
    return !!(searchQuery.value || filterCourse.value || filterStatus.value)
  })

  function clearFilters() {
    searchQuery.value = ''
    filterCourse.value = ''
    filterStatus.value = ''
  }

  return {
    // Data
    lectures,
    courses,
    loading,
    error,
    submitting,

    // Filters
    searchQuery,
    filterCourse,
    filterStatus,
    sortBy,
    courseOptions,
    statusOptions,
    hasActiveFilters,
    clearFilters,

    // Computed
    filteredLectures,
    courseName,
    courseCode,
    courseLabel,

    // Actions
    fetchLectures,
    deleteLecture,
  }
}
