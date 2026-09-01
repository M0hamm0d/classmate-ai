<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, RouterLink, useRouter } from 'vue-router'
import { useCourses, useCourseLectures } from '@/composables/useCourses'
import { useMaterials } from '@/composables/useMaterials'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import CourseFormModal from '@/components/CourseFormModal.vue'
import MaterialUpload from '@/components/MaterialUpload.vue'
import MaterialList from '@/components/MaterialList.vue'
import MaterialViewer from '@/components/MaterialViewer.vue'
import Toast from '@/components/ui/Toast.vue'

const route = useRoute()
const router = useRouter()
const courseId = computed(() => route.params.id)

const { fetchCourse, updateCourse, deleteCourse, submitting } = useCourses()
const {
  lectures,
  loading: lecturesLoading,
  error: lecturesError,
  totalDurationFormatted,
  fetchLectures,
} = useCourseLectures(courseId.value)

const course = ref(null)
const loading = ref(true)
const courseError = ref(null)
const activeTab = ref('lectures')

const tabs = computed(() => [
  { id: 'lectures', label: 'Lectures', count: lectures.value.length },
  { id: 'materials', label: 'Materials', count: materialCount.value },
  { id: 'notes', label: 'Notes', count: 0 },
  { id: 'flashcards', label: 'Flashcards', count: 0 },
])

const courseHeaderDesc = computed(() => {
  if (!course.value) return ''
  const parts = []
  if (course.value.code) parts.push(course.value.code)
  if (course.value.lecturer_name) parts.push(course.value.lecturer_name)
  return parts.join(' · ')
})

// ── Modals ──
const showEditModal = ref(false)
const showDeleteConfirm = ref(false)

// ── Toast ──
const toastVisible = ref(false)
const toastMessage = ref('')
const toastVariant = ref('success')

function showToast(message, variant = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
  toastVisible.value = true
}

// ── Data fetching ──
async function loadCourse() {
  loading.value = true
  courseError.value = null
  const { data, error: err } = await fetchCourse(courseId.value)
  if (err) {
    courseError.value = err
  } else {
    course.value = data
  }
  loading.value = false
}

// ── Helpers ──
function formatDuration(seconds) {
  if (!seconds) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function statusBadgeVariant(status) {
  const map = {
    ready: 'success',
    processing: 'warning',
    uploading: 'warning',
    recording: 'primary',
    draft: 'default',
    failed: 'error',
  }
  return map[status] ?? 'default'
}

function statusLabel(status) {
  const map = {
    ready: 'Ready',
    processing: 'Processing',
    uploading: 'Uploading',
    recording: 'Recording',
    draft: 'Draft',
    failed: 'Failed',
  }
  return map[status] ?? status
}

// ── Edit ──
async function handleEditSubmit(formData) {
  const result = await updateCourse(courseId.value, formData)
  if (result.error) {
    showToast(result.error, 'error')
  } else {
    showEditModal.value = false
    course.value = result.data
    showToast('Course updated')
  }
}

// ── Delete ──
async function handleDelete() {
  const result = await deleteCourse(courseId.value)
  showDeleteConfirm.value = false
  if (result.error) {
    showToast(result.error, 'error')
  } else {
    showToast('Course deleted')
    router.push('/courses')
  }
}

const {
  materials,
  loading: materialsLoading,
  error: materialsError,
  uploadQueue,
  uploading,
  materialCount,
  fetchMaterials,
  uploadFiles,
  retryProcessing,
  deleteMaterial,
  clearCompleted,
  SUPPORTED_TYPES,
  MAX_FILE_SIZE,
} = useMaterials()

async function handleUpload(files) {
  try {
    await uploadFiles(files, courseId.value)
    showToast('Files uploaded successfully')
  } catch (err) {
    showToast(err.message || 'Upload failed', 'error')
  }
}

async function handleRetryProcess(materialId) {
  await retryProcessing(materialId)
  showToast('Retrying processing...')
}

async function handleDeleteMaterial(materialId) {
  const ok = await deleteMaterial(materialId)
  if (ok) showToast('Material deleted')
  else showToast('Failed to delete material', 'error')
}

const viewingMaterial = ref(null)
const showViewer = ref(false)

function handleViewText(material) {
  viewingMaterial.value = material
  showViewer.value = true
}

function handleViewMaterial(material) {
  viewingMaterial.value = material
  showViewer.value = true
}

onMounted(async () => {
  await Promise.all([loadCourse(), fetchLectures(), fetchMaterials(courseId.value)])
})
</script>

<template>
  <AppLayout>
    <!-- ══════ ERROR ══════ -->
    <template v-if="courseError && !loading">
      <ErrorState title="Couldn't load course" :description="courseError">
        <template #action>
          <BaseButton variant="primary" @click="loadCourse">Try again</BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- ══════ LOADING ══════ -->
    <template v-else-if="loading">
      <div class="detail-loading">
        <SkeletonLoader variant="text" width="120px" />
        <SkeletonLoader variant="heading" width="300px" style="margin-top: 16px" />
        <SkeletonLoader variant="text" width="200px" style="margin-top: 8px" />
        <div class="detail-loading__actions">
          <SkeletonLoader variant="button" width="140px" height="40px" />
          <SkeletonLoader variant="button" width="140px" height="40px" />
        </div>
        <div class="detail-loading__stats">
          <SkeletonLoader v-for="i in 3" :key="i" variant="card" height="72px" />
        </div>
        <SkeletonLoader variant="card" height="56px" style="margin-top: 24px" />
        <SkeletonLoader variant="card" height="56px" />
        <SkeletonLoader variant="card" height="56px" />
      </div>
    </template>

    <!-- ══════ POPULATED ══════ -->
    <template v-else-if="course">
      <!-- Breadcrumb -->
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <RouterLink to="/courses" class="breadcrumb__link">Courses</RouterLink>
        <span class="breadcrumb__sep" aria-hidden="true">/</span>
        <span class="breadcrumb__current" aria-current="page">{{ course.name }}</span>
      </nav>

      <!-- Header -->
      <PageHeader :title="course.name" :description="courseHeaderDesc">
        <template #actions>
          <BaseButton variant="ghost" size="sm" @click="showEditModal = true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Edit
          </BaseButton>
          <BaseButton variant="ghost" size="sm" @click="showDeleteConfirm = true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 4.5h10M6 4.5V3.5a1 1 0 011-1h2a1 1 0 011 1v1M5 4.5v8a1 1 0 001 1h4a1 1 0 001-1v-8"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Delete
          </BaseButton>
          <RouterLink to="/lectures">
            <BaseButton variant="primary" size="sm">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5" />
                <path
                  d="M8 5.5v5M5.5 8h5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </svg>
              Record Lecture
            </BaseButton>
          </RouterLink>
        </template>
      </PageHeader>

      <!-- Stats row -->
      <div class="detail-stats">
        <BaseCard padding="sm" class="detail-stat">
          <span class="detail-stat__value">{{ lectures.length }}</span>
          <span class="detail-stat__label">Lectures</span>
        </BaseCard>
        <BaseCard padding="sm" class="detail-stat">
          <span class="detail-stat__value">{{ totalDurationFormatted }}</span>
          <span class="detail-stat__label">Total time</span>
        </BaseCard>
        <BaseCard padding="sm" class="detail-stat">
          <span class="detail-stat__value">{{
            lectures.filter((l) => l.status === 'ready').length
          }}</span>
          <span class="detail-stat__label">Ready</span>
        </BaseCard>
      </div>

      <!-- Description -->
      <p v-if="course.description" class="detail-description">{{ course.description }}</p>

      <!-- Tabs -->
      <BaseTabs v-model="activeTab" :tabs="tabs" />

      <!-- Tab content -->
      <div class="tab-content">
        <!-- ── Lectures tab ── -->
        <div v-if="activeTab === 'lectures'">
          <template v-if="lecturesLoading">
            <div class="lecture-skeletons">
              <SkeletonLoader v-for="i in 3" :key="i" variant="card" height="64px" />
            </div>
          </template>

          <ErrorState
            v-else-if="lecturesError"
            title="Couldn't load lectures"
            :description="lecturesError"
          >
            <template #action>
              <BaseButton variant="primary" size="sm" @click="fetchLectures">
                Try again
              </BaseButton>
            </template>
          </ErrorState>

          <EmptyState
            v-else-if="!lectures.length"
            title="No lectures yet"
            description="Record or upload your first lecture for this course."
          >
            <template #icon>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
                <path
                  d="M24 16v8M20 20h8"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </template>
            <template #action>
              <RouterLink to="/lectures">
                <BaseButton variant="primary" size="sm">Record Lecture</BaseButton>
              </RouterLink>
            </template>
          </EmptyState>

          <div v-else class="lecture-list">
            <RouterLink
              v-for="lecture in lectures"
              :key="lecture.id"
              :to="`/lectures/${lecture.id}`"
              class="lecture-item"
            >
              <BaseCard padding="md" hoverable clickable>
                <div class="lecture-item__content">
                  <div class="lecture-item__info">
                    <h3 class="lecture-item__title">{{ lecture.title }}</h3>
                    <p class="lecture-item__meta">
                      <span v-if="lecture.lecture_date">{{
                        formatDate(lecture.lecture_date)
                      }}</span>
                      <span
                        v-if="lecture.lecture_date && lecture.duration_seconds"
                        class="lecture-item__dot"
                        >·</span
                      >
                      <span v-if="lecture.duration_seconds">{{
                        formatDuration(lecture.duration_seconds)
                      }}</span>
                    </p>
                  </div>
                  <BaseBadge :variant="statusBadgeVariant(lecture.status)" size="sm">
                    {{ statusLabel(lecture.status) }}
                  </BaseBadge>
                </div>
              </BaseCard>
            </RouterLink>
          </div>
        </div>

        <!-- ── Materials tab ── -->
        <div v-else-if="activeTab === 'materials'">
          <MaterialUpload
            :course-id="courseId"
            :upload-queue="uploadQueue"
            :uploading="uploading"
            :supported-types="SUPPORTED_TYPES"
            :max-size="MAX_FILE_SIZE"
            @upload="handleUpload"
            @retry="handleRetryProcess"
            @clear-completed="clearCompleted"
          />

          <div style="margin-top: var(--space-6)">
            <MaterialList
              :materials="materials"
              :loading="materialsLoading"
              :error="materialsError"
              @retry="handleRetryProcess"
              @delete="handleDeleteMaterial"
              @view-text="handleViewText"
              @view="handleViewMaterial"
            />
          </div>
        </div>

        <!-- ── Notes tab ── -->
        <div v-else-if="activeTab === 'notes'">
          <EmptyState
            title="No notes yet"
            description="Notes will appear here once lectures are processed."
          >
            <template #icon>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <rect
                  x="8"
                  y="4"
                  width="32"
                  height="40"
                  rx="4"
                  stroke="currentColor"
                  stroke-width="2"
                />
                <path
                  d="M16 16h16M16 24h16M16 32h8"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </template>
          </EmptyState>
        </div>

        <!-- ── Flashcards tab ── -->
        <div v-else-if="activeTab === 'flashcards'">
          <EmptyState
            title="No flashcards yet"
            description="Flashcards will be generated from your lectures."
          >
            <template #icon>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <rect
                  x="4"
                  y="8"
                  width="40"
                  height="32"
                  rx="4"
                  stroke="currentColor"
                  stroke-width="2"
                />
                <path d="M4 20h40" stroke="currentColor" stroke-width="2" />
              </svg>
            </template>
          </EmptyState>
        </div>
      </div>
    </template>

    <!-- ══════ EDIT MODAL ══════ -->
    <CourseFormModal
      v-model="showEditModal"
      :course="course"
      :loading="submitting"
      @submit="handleEditSubmit"
    />

    <!-- ══════ DELETE CONFIRM ══════ -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete course"
      :message="`Delete \u201c${course?.name}\u201d? All lectures in this course will also be deleted. This cannot be undone.`"
      confirm-label="Delete course"
      :loading="submitting"
      variant="danger"
      @confirm="handleDelete"
    />

    <!-- ══════ TOAST ══════ -->
    <Toast v-model="toastVisible" :message="toastMessage" :variant="toastVariant" />

    <!-- ══════ MATERIAL VIEWER ══════ -->
    <MaterialViewer
      :material="viewingMaterial"
      :visible="showViewer"
      @close="showViewer = false"
    />
  </AppLayout>
</template>

<style scoped>
/* ── Breadcrumb ── */
.breadcrumb {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-6);
  font-size: var(--font-size-sm);
}

.breadcrumb__link {
  color: var(--color-text-secondary);
  text-decoration: none;
}
.breadcrumb__link:hover {
  color: var(--color-primary);
  text-decoration: underline;
}

.breadcrumb__sep {
  color: var(--color-text-tertiary);
}

.breadcrumb__current {
  color: var(--color-text);
  font-weight: var(--font-weight-medium);
}

/* ── Stats ── */
.detail-stats {
  display: flex;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}

.detail-stat {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-5) !important;
}

.detail-stat__value {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  line-height: 1;
}

.detail-stat__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

/* ── Description ── */
.detail-description {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  margin-bottom: var(--space-6);
  max-width: 600px;
}

/* ── Tab content ── */
.tab-content {
  padding-top: var(--space-2);
}

/* ── Lecture list ── */
.lecture-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.lecture-item {
  text-decoration: none;
  color: inherit;
  display: block;
}

.lecture-item__content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.lecture-item__info {
  min-width: 0;
}

.lecture-item__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin-bottom: 2px;
}

.lecture-item__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  display: flex;
  align-items: center;
}

.lecture-item__dot {
  margin: 0 var(--space-1);
}

/* ── Loading ── */
.detail-loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.detail-loading__actions {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.detail-loading__stats {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.lecture-skeletons {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .detail-stats {
    flex-direction: column;
  }

  .detail-stat {
    flex-direction: row;
    gap: var(--space-3);
  }
}
</style>
