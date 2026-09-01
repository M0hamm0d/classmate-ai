<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useStudyPlan } from '@/composables/useStudyPlan'
import AppLayout from '@/components/layout/AppLayout.vue'
import StudyPlanGenerator from '@/components/StudyPlanGenerator.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'

const route = useRoute()
const router = useRouter()

const {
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
  completeItem,
  skipItem,
  deletePlan,
  deleteItem,

  // Helpers
  formatTime,
  categoryIcon,
  categoryLabel,
  priorityColor,
} = useStudyPlan()

const showDeleteConfirm = ref(false)
const deleteTarget = ref(null)
const editingItem = ref(null)
const editTitle = ref('')
const editDescription = ref('')

onMounted(async () => {
  if (route.params.id) {
    await Promise.all([fetchPlan(route.params.id), fetchCourses()])
  } else {
    await Promise.all([fetchPlans(), fetchCourses()])
  }
})

// Watch for route param changes
import { watch } from 'vue'
watch(
  () => route.params.id,
  async (newId) => {
    if (newId) {
      await fetchPlan(newId)
    } else {
      currentPlan.value = null
      planItems.value = []
      await fetchPlans()
    }
  }
)

async function handleGenerate() {
  const result = await generate()
  if (result?.plan_id) {
    router.push(`/study/plan/${result.plan_id}`)
  }
}

function confirmDelete(plan) {
  deleteTarget.value = plan
  showDeleteConfirm.value = true
}

async function handleDeleteConfirm() {
  if (deleteTarget.value) {
    const success = await deletePlan(deleteTarget.value.id)
    if (success) {
      showDeleteConfirm.value = false
      deleteTarget.value = null
      if (route.params.id) {
        router.push('/study')
      }
    }
  }
}

function startEdit(item) {
  editingItem.value = item.id
  editTitle.value = item.title
  editDescription.value = item.description
}

function cancelEdit() {
  editingItem.value = null
  editTitle.value = ''
  editDescription.value = ''
}

import { useStudyPlan as _useStudyPlan } from '@/composables/useStudyPlan'
const { updateItem } = _useStudyPlan()

async function saveEdit(item) {
  await updateItem(item.id, {
    title: editTitle.value,
    description: editDescription.value,
  })
  cancelEdit()
}

function toggleComplete(item) {
  if (item.status === 'completed') {
    updateItem(item.id, { status: 'pending', completed_at: null })
  } else {
    completeItem(item.id)
  }
}

function toggleSkip(item) {
  if (item.status === 'skipped') {
    updateItem(item.id, { status: 'pending' })
  } else {
    skipItem(item.id)
  }
}
</script>

<template>
  <AppLayout>
    <!-- ═══════════════════════════════════════
         ERROR STATE
         ═══════════════════════════════════════ -->
    <template v-if="error && !loading">
      <ErrorState
        title="Couldn't load study plans"
        :description="error.includes('Failed to fetch') ? 'Check your connection and try again.' : error"
      >
        <template #action>
          <BaseButton variant="primary" @click="route.params.id ? fetchPlan(route.params.id) : fetchPlans()">
            Try again
          </BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- ═══════════════════════════════════════
         LOADING STATE
         ═══════════════════════════════════════ -->
    <template v-else-if="loading">
      <div class="plan-loading">
        <SkeletonLoader variant="heading" width="200px" />
        <SkeletonLoader variant="card" height="300px" />
        <SkeletonLoader v-for="i in 3" :key="i" variant="card" height="80px" />
      </div>
    </template>

    <!-- ═══════════════════════════════════════
         PLAN DETAIL VIEW
         ═══════════════════════════════════════ -->
    <template v-else-if="currentPlan">
      <!-- Back button -->
      <button class="back-link" @click="router.push('/study')">
        ← Back to Study
      </button>

      <!-- Plan Header -->
      <div class="plan-header">
        <div class="plan-header__info">
          <div class="plan-header__title-row">
            <h1 class="plan-header__title">{{ currentPlan.exam_name }}</h1>
            <BaseBadge :variant="currentPlan.status === 'active' ? 'success' : 'default'" size="sm">
              {{ currentPlan.status }}
            </BaseBadge>
          </div>
          <p class="plan-header__meta">
            Exam: {{ new Date(currentPlan.exam_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) }}
            <template v-if="daysUntilExam !== null">
              · {{ daysUntilExam }} days away
            </template>
          </p>
          <div class="plan-header__courses">
            <span
              v-for="(name, i) in currentPlan.course_names"
              :key="i"
              class="plan-header__course"
            >
              {{ typeof name === 'string' ? name : name }}
            </span>
          </div>
        </div>

        <div class="plan-header__actions">
          <BaseButton
            v-if="currentPlan.status === 'draft'"
            variant="primary"
            size="sm"
            @click="updatePlanStatus(currentPlan.id, 'active')"
          >
            Activate Plan
          </BaseButton>
          <BaseButton
            v-if="currentPlan.status === 'active'"
            variant="secondary"
            size="sm"
            @click="updatePlanStatus(currentPlan.id, 'completed')"
          >
            Mark Complete
          </BaseButton>
          <BaseButton
            variant="ghost"
            size="sm"
            @click="confirmDelete(currentPlan)"
          >
            Delete
          </BaseButton>
        </div>
      </div>

      <!-- Progress Bar -->
      <div class="plan-progress">
        <div class="plan-progress__bar">
          <div
            class="plan-progress__fill"
            :style="{ width: `${planProgress.percent}%` }"
          />
        </div>
        <div class="plan-progress__stats">
          <span>{{ planProgress.completed }} of {{ planProgress.total }} completed</span>
          <span>{{ planProgress.percent }}%</span>
        </div>
      </div>

      <!-- AI Notes -->
      <div v-if="currentPlan.ai_notes" class="plan-notes">
        <BaseCard padding="md">
          <div class="plan-notes__content">
            <span class="plan-notes__icon">🤖</span>
            <div>
              <span class="plan-notes__label">AI Recommendation</span>
              <p class="plan-notes__text">{{ currentPlan.ai_notes }}</p>
            </div>
          </div>
        </BaseCard>
      </div>

      <!-- Plan Items by Date -->
      <div class="plan-timeline">
        <div v-for="group in groupedDates" :key="group.date" class="plan-day">
          <div class="plan-day__header">
            <h3 class="plan-day__date">{{ group.label }}</h3>
            <span class="plan-day__count">
              {{ group.items.length }} session{{ group.items.length !== 1 ? 's' : '' }}
            </span>
          </div>

          <div class="plan-day__items">
            <div
              v-for="item in group.items"
              :key="item.id"
              :class="[
                'plan-item',
                `plan-item--${item.status}`,
                { 'plan-item--editing': editingItem === item.id },
              ]"
            >
              <!-- Time & Category -->
              <div class="plan-item__time">
                <span v-if="item.start_time" class="plan-item__clock">
                  {{ formatTime(item.start_time) }}
                </span>
                <span class="plan-item__duration">{{ item.duration_minutes }}m</span>
              </div>

              <!-- Content -->
              <div class="plan-item__content">
                <div class="plan-item__header">
                  <span class="plan-item__icon">{{ categoryIcon(item.category) }}</span>
                  <span class="plan-item__category">{{ categoryLabel(item.category) }}</span>
                  <BaseBadge v-if="item.priority === 'high'" variant="error" size="sm">Priority</BaseBadge>
                  <span v-if="!item.is_ai_generated" class="plan-item__custom">Custom</span>
                </div>

                <!-- Edit mode -->
                <template v-if="editingItem === item.id">
                  <input
                    v-model="editTitle"
                    class="plan-item__edit-title"
                    placeholder="Session title"
                    @keydown.enter="saveEdit(item)"
                    @keydown.escape="cancelEdit"
                  />
                  <textarea
                    v-model="editDescription"
                    class="plan-item__edit-desc"
                    placeholder="Description (optional)"
                    rows="2"
                  />
                  <div class="plan-item__edit-actions">
                    <BaseButton variant="primary" size="sm" @click="saveEdit(item)">Save</BaseButton>
                    <BaseButton variant="ghost" size="sm" @click="cancelEdit">Cancel</BaseButton>
                  </div>
                </template>

                <!-- View mode -->
                <template v-else>
                  <h4 class="plan-item__title">{{ item.title }}</h4>
                  <p v-if="item.description" class="plan-item__desc">{{ item.description }}</p>
                  <div v-if="item.lecture_names?.length" class="plan-item__refs">
                    <span
                      v-for="(name, i) in item.lecture_names"
                      :key="i"
                      class="plan-item__ref"
                    >
                      🎙️ {{ name }}
                    </span>
                  </div>
                </template>
              </div>

              <!-- Actions -->
              <div class="plan-item__actions">
                <button
                  :class="['action-btn', { 'action-btn--active': item.status === 'completed' }]"
                  title="Mark complete"
                  @click="toggleComplete(item)"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.5" />
                    <path v-if="item.status === 'completed'" d="M5 8l2 2 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </button>
                <button
                  :class="['action-btn', { 'action-btn--active': item.status === 'skipped' }]"
                  title="Skip"
                  @click="toggleSkip(item)"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M4 8h8M8 4v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                  </svg>
                </button>
                <button
                  v-if="editingItem !== item.id"
                  class="action-btn"
                  title="Edit"
                  @click="startEdit(item)"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M9.5 3.5l3 3M3 13l1-4L11.5 1.5a1 1 0 011.4 0l1.6 1.6a1 1 0 010 1.4L6 13l-3 0z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </button>
                <button
                  class="action-btn action-btn--danger"
                  title="Delete"
                  @click="deleteItem(item.id)"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M3 4.5h10M6 4.5V3a1 1 0 011-1h2a1 1 0 011 1v1.5M5 7v4M8 7v4M11 7v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ═══════════════════════════════════════
         GENERATOR VIEW (list or new)
         ═══════════════════════════════════════ -->
    <template v-else>
      <div class="plan-header">
        <div>
          <h1 class="plan-header__title">Study Planner</h1>
          <p class="plan-header__subtitle">
            AI-generated study plans based on your learning data.
          </p>
        </div>
      </div>

      <!-- Generator -->
      <StudyPlanGenerator
        :courses="courses"
        :generating="generating"
        :exam-name="configExamName"
        :exam-date="configExamDate"
        :course-ids="configCourseIds"
        :daily-hours="configDailyHours"
        :study-days="configStudyDays"
        :preferred-time="configPreferredTime"
        @update:exam-name="configExamName = $event"
        @update:exam-date="configExamDate = $event"
        @update:course-ids="configCourseIds = $event"
        @update:daily-hours="configDailyHours = $event"
        @update:study-days="configStudyDays = $event"
        @update:preferred-time="configPreferredTime = $event"
        @generate="handleGenerate"
      />

      <!-- Upcoming Plans -->
      <section v-if="upcomingPlans.length > 0" class="section">
        <h2 class="section__title">Upcoming Plans</h2>
        <div class="plans-list">
          <RouterLink
            v-for="plan in upcomingPlans"
            :key="plan.id"
            :to="`/study/plan/${plan.id}`"
            class="plan-link"
          >
            <BaseCard padding="md" hoverable clickable>
              <div class="plan-card">
                <div class="plan-card__info">
                  <h3 class="plan-card__name">{{ plan.exam_name }}</h3>
                  <p class="plan-card__meta">
                    {{ new Date(plan.exam_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }}
                    · {{ plan.course_names?.length || 0 }} course{{ (plan.course_names?.length || 0) !== 1 ? 's' : '' }}
                  </p>
                </div>
                <div class="plan-card__right">
                  <BaseBadge
                    :variant="plan.status === 'active' ? 'success' : 'default'"
                    size="sm"
                  >
                    {{ plan.status }}
                  </BaseBadge>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </div>
              </div>
            </BaseCard>
          </RouterLink>
        </div>
      </section>

      <!-- Past Plans -->
      <section v-if="pastPlans.length > 0" class="section">
        <h2 class="section__title">Past Plans</h2>
        <div class="plans-list">
          <RouterLink
            v-for="plan in pastPlans"
            :key="plan.id"
            :to="`/study/plan/${plan.id}`"
            class="plan-link"
          >
            <BaseCard padding="md" hoverable clickable>
              <div class="plan-card">
                <div class="plan-card__info">
                  <h3 class="plan-card__name plan-card__name--muted">{{ plan.exam_name }}</h3>
                  <p class="plan-card__meta">
                    {{ new Date(plan.exam_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }}
                  </p>
                </div>
                <div class="plan-card__right">
                  <BaseBadge variant="default" size="sm">{{ plan.status }}</BaseBadge>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </div>
              </div>
            </BaseCard>
          </RouterLink>
        </div>
      </section>

      <!-- Empty state -->
      <section v-if="!loading && plans.length === 0 && !generating" class="section">
        <EmptyState
          title="No study plans yet"
          description="Create your first AI-generated study plan for an upcoming exam."
        >
          <template #icon>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect x="6" y="10" width="36" height="28" rx="4" stroke="currentColor" stroke-width="2" />
              <path d="M6 18h36" stroke="currentColor" stroke-width="2" />
              <path d="M16 10V6M32 10V6" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              <path d="M15 25h6M15 31h10" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </template>
        </EmptyState>
      </section>
    </template>

    <!-- Delete Confirmation -->
    <ConfirmationDialog
      :open="showDeleteConfirm"
      title="Delete study plan?"
      :description="`This will permanently delete the plan for '${deleteTarget?.exam_name}'. This cannot be undone.`"
      confirm-text="Delete"
      variant="danger"
      @confirm="handleDeleteConfirm"
      @cancel="showDeleteConfirm = false"
    />
  </AppLayout>
</template>

<style scoped>
/* ── Back Link ── */
.back-link {
  display: inline-flex;
  align-items: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--space-1) 0;
  margin-bottom: var(--space-4);
}

.back-link:hover {
  color: var(--color-text);
}

/* ── Header ── */
.plan-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.plan-header__title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
}

.plan-header__title-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.plan-header__subtitle,
.plan-header__meta {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
}

.plan-header__courses {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-2);
  flex-wrap: wrap;
}

.plan-header__course {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  background-color: var(--color-primary-light);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  font-weight: var(--font-weight-medium);
}

.plan-header__actions {
  display: flex;
  gap: var(--space-2);
  flex-shrink: 0;
}

/* ── Progress ── */
.plan-progress {
  margin-bottom: var(--space-6);
}

.plan-progress__bar {
  height: 6px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.plan-progress__fill {
  height: 100%;
  background-color: var(--color-success);
  border-radius: var(--radius-full);
  transition: width var(--duration-slow) var(--ease-out);
}

.plan-progress__stats {
  display: flex;
  justify-content: space-between;
  margin-top: var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── AI Notes ── */
.plan-notes {
  margin-bottom: var(--space-6);
}

.plan-notes__content {
  display: flex;
  gap: var(--space-3);
}

.plan-notes__icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.plan-notes__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
}

.plan-notes__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
  line-height: var(--line-height-relaxed);
}

/* ── Timeline ── */
.plan-timeline {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.plan-day__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}

.plan-day__date {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.plan-day__count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.plan-day__items {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

/* ── Plan Item ── */
.plan-item {
  display: flex;
  gap: var(--space-4);
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition: all var(--duration-fast) ease;
}

.plan-item--completed {
  opacity: 0.6;
  background-color: var(--color-bg-subtle);
}

.plan-item--skipped {
  opacity: 0.4;
}

.plan-item--editing {
  border-color: var(--color-primary);
}

.plan-item__time {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  min-width: 60px;
  flex-shrink: 0;
}

.plan-item__clock {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.plan-item__duration {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
  background-color: var(--color-bg-subtle);
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
}

.plan-item__content {
  flex: 1;
  min-width: 0;
}

.plan-item__header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}

.plan-item__icon {
  font-size: var(--font-size-base);
}

.plan-item__category {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  font-weight: var(--font-weight-medium);
}

.plan-item__custom {
  font-size: var(--font-size-2xs);
  color: var(--color-info);
  background-color: var(--color-info-light);
  padding: 1px var(--space-2);
  border-radius: var(--radius-sm);
  font-weight: var(--font-weight-medium);
}

.plan-item__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.plan-item__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
  line-height: var(--line-height-relaxed);
}

.plan-item__refs {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-2);
  flex-wrap: wrap;
}

.plan-item__ref {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
}

/* ── Edit inputs ── */
.plan-item__edit-title {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  background-color: var(--color-bg-white);
}

.plan-item__edit-desc {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  background-color: var(--color-bg-white);
  resize: vertical;
  margin-top: var(--space-2);
}

.plan-item__edit-actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

/* ── Item actions ── */
.plan-item__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  flex-shrink: 0;
}

.action-btn {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-tertiary);
  transition: all var(--duration-fast) ease;
}

.action-btn:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

.action-btn--active {
  color: var(--color-success);
  background-color: var(--color-success-light);
}

.action-btn--danger:hover {
  color: var(--color-error);
  background-color: var(--color-error-light);
}

/* ── Plans list ── */
.section {
  margin-top: var(--space-8);
}

.section__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-3);
}

.plans-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.plan-link {
  text-decoration: none;
  color: inherit;
  display: block;
}

.plan-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.plan-card__info {
  min-width: 0;
}

.plan-card__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.plan-card__name--muted {
  color: var(--color-text-secondary);
}

.plan-card__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-top: 2px;
}

.plan-card__right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

/* ── Loading ── */
.plan-loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ══════════════════════════════════════
   RESPONSIVE
   ══════════════════════════════════════ */

@media (max-width: 768px) {
  .plan-header {
    flex-direction: column;
  }

  .plan-header__title {
    font-size: var(--font-size-2xl);
  }

  .plan-header__actions {
    width: 100%;
    flex-wrap: wrap;
  }

  .plan-item {
    flex-direction: column;
    gap: var(--space-3);
  }

  .plan-item__time {
    flex-direction: row;
    gap: var(--space-2);
  }

  .plan-item__actions {
    flex-direction: row;
  }
}
</style>
