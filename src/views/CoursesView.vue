<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useCourses } from '@/composables/useCourses'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import CourseFormModal from '@/components/CourseFormModal.vue'
import Toast from '@/components/ui/Toast.vue'

const {
  courses,
  loading,
  error,
  submitting,
  fetchCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} = useCourses()

// ── Modals ──
const showFormModal = ref(false)
const editingCourse = ref(null)
const showDeleteConfirm = ref(false)
const deletingCourse = ref(null)

// ── Toast ──
const toastVisible = ref(false)
const toastMessage = ref('')
const toastVariant = ref('success')

function showToast(message, variant = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
  toastVisible.value = true
}

// ── Create ──
function openCreateModal() {
  editingCourse.value = null
  showFormModal.value = true
}

// ── Edit ──
function openEditModal(course, e) {
  e.preventDefault()
  e.stopPropagation()
  editingCourse.value = course
  showFormModal.value = true
}

async function handleSubmit(formData) {
  let result
  if (editingCourse.value) {
    result = await updateCourse(editingCourse.value.id, formData)
  } else {
    result = await createCourse(formData)
  }

  if (result.error) {
    showToast(result.error, 'error')
  } else {
    showFormModal.value = false
    showToast(editingCourse.value ? 'Course updated' : 'Course added')
  }
}

// ── Delete ──
function confirmDelete(course, e) {
  e.preventDefault()
  e.stopPropagation()
  deletingCourse.value = course
  showDeleteConfirm.value = true
}

async function handleDelete() {
  if (!deletingCourse.value) return
  const result = await deleteCourse(deletingCourse.value.id)
  showDeleteConfirm.value = false
  deletingCourse.value = null

  if (result.error) {
    showToast(result.error, 'error')
  } else {
    showToast('Course deleted')
  }
}

function formatCourseCode(code) {
  return code ?? ''
}

onMounted(fetchCourses)
</script>

<template>
  <AppLayout>
    <!-- ══════ ERROR ══════ -->
    <template v-if="error && !loading">
      <ErrorState title="Couldn't load courses" :description="error">
        <template #action>
          <BaseButton variant="primary" @click="fetchCourses">Try again</BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- ══════ LOADING ══════ -->
    <template v-else-if="loading">
      <PageHeader title="Courses" description="Manage your courses and access lecture materials." />
      <div class="courses-grid">
        <SkeletonLoader v-for="i in 6" :key="i" variant="card" height="180px" />
      </div>
    </template>

    <!-- ══════ POPULATED / EMPTY ══════ -->
    <template v-else>
      <PageHeader title="Courses" description="Manage your courses and access lecture materials.">
        <template #actions>
          <BaseButton variant="primary" @click="openCreateModal">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M8 3v10M3 8h10"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            Add Course
          </BaseButton>
        </template>
      </PageHeader>

      <EmptyState
        v-if="!courses.length"
        title="No courses yet"
        description="Add your first course to start organizing lectures."
      >
        <template #icon>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <path
              d="M4 9C4 7.34 5.34 6 7 6h12l4 4h16c1.66 0 3 1.34 3 3v24c0 1.66-1.34 3-3 3H7c-1.66 0-3-1.34-3-3V9z"
              stroke="currentColor"
              stroke-width="2"
            />
          </svg>
        </template>
        <template #action>
          <BaseButton variant="primary" @click="openCreateModal">Add Course</BaseButton>
        </template>
      </EmptyState>

      <div v-else class="courses-grid">
        <RouterLink
          v-for="course in courses"
          :key="course.id"
          :to="`/courses/${course.id}`"
          class="course-link"
        >
          <BaseCard padding="none" hoverable clickable>
            <div class="course-card">
              <div class="course-card__accent" />
              <div class="course-card__body">
                <div class="course-card__top">
                  <BaseBadge v-if="course.code" variant="default" size="sm">
                    {{ course.code }}
                  </BaseBadge>
                  <div class="course-card__actions">
                    <button
                      class="course-card__action"
                      title="Edit course"
                      @click="openEditModal(course, $event)"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    </button>
                    <button
                      class="course-card__action course-card__action--danger"
                      title="Delete course"
                      @click="confirmDelete(course, $event)"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M3 4.5h10M6 4.5V3.5a1 1 0 011-1h2a1 1 0 011 1v1M5 4.5v8a1 1 0 001 1h4a1 1 0 001-1v-8"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
                <h3 class="course-card__name">{{ course.name }}</h3>
                <p v-if="course.lecturer_name" class="course-card__instructor">
                  {{ course.lecturer_name }}
                </p>
              </div>
            </div>
          </BaseCard>
        </RouterLink>
      </div>
    </template>

    <!-- ══════ FORM MODAL ══════ -->
    <CourseFormModal
      v-model="showFormModal"
      :course="editingCourse"
      :loading="submitting"
      @submit="handleSubmit"
    />

    <!-- ══════ DELETE CONFIRM ══════ -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete course"
      :message="`Delete \u201c${deletingCourse?.name}\u201d? All lectures in this course will also be deleted.`"
      confirm-label="Delete"
      :loading="submitting"
      variant="danger"
      @confirm="handleDelete"
    />

    <!-- ══════ TOAST ══════ -->
    <Toast v-model="toastVisible" :message="toastMessage" :variant="toastVariant" />
  </AppLayout>
</template>

<style scoped>
.courses-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: var(--space-4);
}

.course-link {
  text-decoration: none;
  color: inherit;
}

.course-card {
  overflow: hidden;
}

.course-card__accent {
  height: 4px;
  width: 100%;
  background-color: var(--color-primary-muted);
}

.course-card__body {
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.course-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.course-card__actions {
  display: flex;
  gap: var(--space-1);
  opacity: 0;
  transition: opacity var(--duration-fast) ease;
}

.course-link:hover .course-card__actions {
  opacity: 1;
}

.course-card__action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  transition: all var(--duration-fast) ease;
}

.course-card__action:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

.course-card__action--danger:hover {
  background-color: var(--color-error-light);
  color: var(--color-error);
}

.course-card__name {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.course-card__instructor {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

@media (max-width: 640px) {
  .courses-grid {
    grid-template-columns: 1fr;
  }

  .course-card__actions {
    opacity: 1;
  }
}
</style>
