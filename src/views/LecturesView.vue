<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useLectures } from '@/composables/useLectures'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import Toast from '@/components/ui/Toast.vue'

const {
  lectures,
  loading,
  error,
  submitting,
  searchQuery,
  filterCourse,
  filterStatus,
  sortBy,
  courseOptions,
  statusOptions,
  hasActiveFilters,
  clearFilters,
  filteredLectures,
  courseName,
  courseCode,
  courseLabel,
  fetchLectures,
  deleteLecture,
} = useLectures()

// ── Delete ──
const showDeleteConfirm = ref(false)
const deletingLecture = ref(null)

function confirmDelete(lecture, e) {
  e.preventDefault()
  e.stopPropagation()
  deletingLecture.value = lecture
  showDeleteConfirm.value = true
}

async function handleDelete() {
  if (!deletingLecture.value) return
  const result = await deleteLecture(deletingLecture.value.id)
  showDeleteConfirm.value = false
  deletingLecture.value = null

  if (result.error) {
    showToast(result.error, 'error')
  } else {
    showToast('Lecture deleted')
  }
}

// ── Toast ──
const toastVisible = ref(false)
const toastMessage = ref('')
const toastVariant = ref('success')

function showToast(message, variant = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
  toastVisible.value = true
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

const statusVariantMap = {
  ready: 'success',
  processing: 'warning',
  uploading: 'warning',
  recording: 'primary',
  draft: 'default',
  failed: 'error',
}

const statusLabelMap = {
  ready: 'Ready',
  processing: 'Processing',
  uploading: 'Uploading',
  recording: 'Recording',
  draft: 'Draft',
  failed: 'Failed',
}

onMounted(fetchLectures)
</script>

<template>
  <AppLayout>
    <!-- ══════ ERROR ══════ -->
    <template v-if="error && !loading">
      <ErrorState title="Couldn't load lectures" :description="error">
        <template #action>
          <BaseButton variant="primary" @click="fetchLectures">Try again</BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- ══════ LOADING ══════ -->
    <template v-else-if="loading">
      <PageHeader title="Lectures" description="All your recorded and uploaded lectures." />
      <div class="lecture-skeletons">
        <SkeletonLoader v-for="i in 5" :key="i" variant="card" height="72px" />
      </div>
    </template>

    <!-- ══════ POPULATED / EMPTY ══════ -->
    <template v-else>
      <PageHeader title="Lectures" description="All your recorded and uploaded lectures.">
        <template #actions>
          <RouterLink to="/record">
            <BaseButton variant="primary">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 3v10M3 8h10"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </svg>
              New Lecture
            </BaseButton>
          </RouterLink>
        </template>
      </PageHeader>

      <!-- ── Filters bar ── -->
      <div class="filters">
        <div class="filters__search">
          <SearchInput v-model="searchQuery" placeholder="Search lectures…" size="sm" />
        </div>
        <BaseSelect
          v-model="filterCourse"
          :options="courseOptions"
          placeholder="All courses"
          class="filters__select"
        />
        <BaseSelect
          v-model="filterStatus"
          :options="statusOptions"
          placeholder="All statuses"
          class="filters__select"
        />
        <BaseSelect
          v-model="sortBy"
          :options="[
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
          ]"
          class="filters__select filters__select--sort"
        />
        <button v-if="hasActiveFilters" class="filters__clear" @click="clearFilters">
          Clear filters
        </button>
      </div>

      <!-- ── Empty state: no lectures at all ── -->
      <EmptyState
        v-if="!lectures.length"
        title="No lectures yet"
        description="Record or upload your first lecture to get started."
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
          <RouterLink to="/record">
            <BaseButton variant="primary">Record Lecture</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <!-- ── Search/filter empty ── -->
      <EmptyState
        v-else-if="!filteredLectures.length"
        title="No lectures found"
        description="Try adjusting your search or filters."
      >
        <template #icon>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="20" cy="20" r="14" stroke="currentColor" stroke-width="2" />
            <path d="M30 30l10 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </template>
        <template #action>
          <BaseButton variant="secondary" size="sm" @click="clearFilters">Clear filters</BaseButton>
        </template>
      </EmptyState>

      <!-- ── Lecture list ── -->
      <div v-else class="lecture-list">
        <RouterLink
          v-for="lecture in filteredLectures"
          :key="lecture.id"
          :to="`/lectures/${lecture.id}`"
          class="lecture-item"
        >
          <BaseCard padding="md" hoverable clickable>
            <div class="lecture-item__content">
              <div class="lecture-item__info">
                <h3 class="lecture-item__title">{{ lecture.title }}</h3>
                <p class="lecture-item__meta">
                  <span v-if="courseName(lecture)" class="lecture-item__course">
                    {{ courseName(lecture) }}
                  </span>
                  <span v-if="courseName(lecture)" class="lecture-item__dot">·</span>
                  <span v-if="lecture.lecture_date">{{ formatDate(lecture.lecture_date) }}</span>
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
              <div class="lecture-item__right">
                <BaseBadge :variant="statusVariantMap[lecture.status] ?? 'default'" size="sm" dot>
                  {{ statusLabelMap[lecture.status] ?? lecture.status }}
                </BaseBadge>
                <button
                  class="lecture-item__delete"
                  title="Delete lecture"
                  @click="confirmDelete(lecture, $event)"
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
          </BaseCard>
        </RouterLink>
      </div>
    </template>

    <!-- ══════ DELETE CONFIRM ══════ -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete lecture"
      :message="`Delete \u201c${deletingLecture?.title}\u201d? This cannot be undone.`"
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
/* ── Filters ── */
.filters {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
  flex-wrap: wrap;
}

.filters__search {
  flex: 1;
  min-width: 200px;
  max-width: 320px;
}

.filters__select {
  width: 180px;
  flex-shrink: 0;
}

.filters__select--sort {
  width: 160px;
}

.filters__clear {
  font-size: var(--font-size-sm);
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  transition: background-color var(--duration-fast) ease;
}

.filters__clear:hover {
  background-color: var(--color-primary-light);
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
  flex-wrap: wrap;
}

.lecture-item__course {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
}

.lecture-item__dot {
  margin: 0 var(--space-1);
}

.lecture-item__right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.lecture-item__delete {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  opacity: 0;
  transition: all var(--duration-fast) ease;
}

.lecture-item:hover .lecture-item__delete {
  opacity: 1;
}

.lecture-item__delete:hover {
  background-color: var(--color-error-light);
  color: var(--color-error);
}

/* ── Skeletons ── */
.lecture-skeletons {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* ── Responsive ── */
@media (max-width: 768px) {
  .filters {
    flex-direction: column;
    align-items: stretch;
  }

  .filters__search {
    max-width: none;
  }

  .filters__select {
    width: 100%;
  }

  .filters__select--sort {
    width: 100%;
  }
}

@media (max-width: 640px) {
  .lecture-item__delete {
    opacity: 1;
  }
}
</style>
