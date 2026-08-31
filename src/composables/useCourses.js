import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

export function useCourses() {
  const auth = useAuthStore()

  const courses = ref([])
  const loading = ref(false)
  const error = ref(null)
  const submitting = ref(false)

  async function fetchCourses() {
    if (!auth.userId) return
    if (!isSupabaseConfigured()) {
      error.value = 'Supabase is not configured. Update your .env file.'
      return
    }

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('courses')
        .select('id, name, code, lecturer_name, description, created_at, updated_at')
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError
      courses.value = data ?? []
    } catch (err) {
      console.error('Fetch courses error:', err)
      error.value = err.message ?? 'Failed to load courses'
    } finally {
      loading.value = false
    }
  }

  async function fetchCourse(id) {
    if (!auth.userId) return { data: null, error: 'Not authenticated' }

    try {
      const { data, error: fetchError } = await supabase
        .from('courses')
        .select('id, name, code, lecturer_name, description, created_at, updated_at')
        .eq('id', id)
        .eq('user_id', auth.userId)
        .single()

      if (fetchError) throw fetchError
      return { data, error: null }
    } catch (err) {
      console.error('Fetch course error:', err)
      return { data: null, error: err.message ?? 'Failed to load course' }
    }
  }

  async function createCourse(courseData) {
    submitting.value = true
    try {
      const { data, error: insertError } = await supabase
        .from('courses')
        .insert({
          user_id: auth.userId,
          name: courseData.name,
          code: courseData.code || null,
          lecturer_name: courseData.lecturer_name || null,
          description: courseData.description || null,
        })
        .select()
        .single()

      if (insertError) throw insertError

      // Prepend to local list
      courses.value.unshift(data)
      return { data, error: null }
    } catch (err) {
      console.error('Create course error:', err)
      return { data: null, error: friendlyCourseError(err) }
    } finally {
      submitting.value = false
    }
  }

  async function updateCourse(id, courseData) {
    submitting.value = true
    try {
      const { data, error: updateError } = await supabase
        .from('courses')
        .update({
          name: courseData.name,
          code: courseData.code || null,
          lecturer_name: courseData.lecturer_name || null,
          description: courseData.description || null,
        })
        .eq('id', id)
        .eq('user_id', auth.userId)
        .select()
        .single()

      if (updateError) throw updateError

      // Update in local list
      const idx = courses.value.findIndex((c) => c.id === id)
      if (idx !== -1) courses.value[idx] = data

      return { data, error: null }
    } catch (err) {
      console.error('Update course error:', err)
      return { data: null, error: friendlyCourseError(err) }
    } finally {
      submitting.value = false
    }
  }

  async function deleteCourse(id) {
    submitting.value = true
    try {
      const { error: deleteError } = await supabase
        .from('courses')
        .delete()
        .eq('id', id)
        .eq('user_id', auth.userId)

      if (deleteError) throw deleteError

      // Remove from local list
      courses.value = courses.value.filter((c) => c.id !== id)
      return { error: null }
    } catch (err) {
      console.error('Delete course error:', err)
      return { error: err.message ?? 'Failed to delete course' }
    } finally {
      submitting.value = false
    }
  }

  function friendlyCourseError(err) {
    const msg = err.message ?? ''
    if (msg.includes('courses_name_user_id_unique')) {
      return 'You already have a course with this name.'
    }
    return msg || 'Something went wrong. Please try again.'
  }

  return {
    courses,
    loading,
    error,
    submitting,
    fetchCourses,
    fetchCourse,
    createCourse,
    updateCourse,
    deleteCourse,
  }
}

export function useCourseLectures(courseId) {
  const auth = useAuthStore()

  const lectures = ref([])
  const loading = ref(false)
  const error = ref(null)

  async function fetchLectures() {
    if (!auth.userId || !courseId) return

    loading.value = true
    error.value = null

    try {
      const { data, error: fetchError } = await supabase
        .from('lectures')
        .select('id, title, description, lecture_date, duration_seconds, status, created_at')
        .eq('course_id', courseId)
        .eq('user_id', auth.userId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError
      lectures.value = data ?? []
    } catch (err) {
      console.error('Fetch course lectures error:', err)
      error.value = err.message ?? 'Failed to load lectures'
    } finally {
      loading.value = false
    }
  }

  const totalDurationSeconds = computed(() => {
    return lectures.value.reduce((acc, l) => acc + (l.duration_seconds ?? 0), 0)
  })

  const totalDurationFormatted = computed(() => {
    const total = totalDurationSeconds.value
    if (total === 0) return '0m'
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    if (h > 0) return `${h}h ${m}m`
    return `${m}m`
  })

  return {
    lectures,
    loading,
    error,
    totalDurationFormatted,
    fetchLectures,
  }
}
