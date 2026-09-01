<script setup>
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useDashboard } from '@/composables/useDashboard'
import { useAuthStore } from '@/stores/auth'
import { useReminders } from '@/composables/useReminders'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import SearchInput from '@/components/ui/SearchInput.vue'

const auth = useAuthStore()
const {
  courses,
  lectures,
  loading,
  error,
  userName,
  userInitials,
  greeting,
  recentLectures,
  inProgressLecture,
  latestReadyLecture,
  needsReviewLectures,
  stats,
  fetchDashboard,
} = useDashboard()

const {
  dueReminders,
  fetchReminders,
  generateReminders,
  completeReminder,
  dismissReminder,
  typeIcon,
} = useReminders()

onMounted(async () => {
  await fetchDashboard()
  await fetchReminders()
  await generateReminders()
})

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

function courseName(lecture) {
  return lecture.courses?.name ?? ''
}
</script>

<template>
  <AppLayout>
    <template v-if="error && !loading">
      <ErrorState title="Couldn't load your dashboard" :description="error">
        <template #action>
          <BaseButton variant="primary" @click="fetchDashboard"> Try again </BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- ═══════════════════════════════════════
         LOADING STATE
         ═══════════════════════════════════════ -->
    <template v-else-if="loading">
      <div class="dashboard-loading">
        <!-- Header skeleton -->
        <div class="dashboard-loading__header">
          <div>
            <SkeletonLoader variant="heading" width="200px" />
            <SkeletonLoader variant="text" width="320px" style="margin-top: 8px" />
          </div>
        </div>

        <div class="dashboard-loading__actions">
          <SkeletonLoader variant="button" width="160px" height="48px" />
          <SkeletonLoader variant="button" width="160px" height="48px" />
        </div>

        <!-- Stats skeleton -->
        <div class="dashboard-loading__stats">
          <SkeletonLoader v-for="i in 4" :key="i" variant="card" height="80px" />
        </div>

        <!-- Content skeleton -->
        <div class="dashboard-loading__content">
          <SkeletonLoader variant="card" height="60px" />
          <SkeletonLoader variant="card" height="60px" />
          <SkeletonLoader variant="card" height="60px" />
        </div>
      </div>
    </template>

    <template v-else>
      <!-- ── Header ── -->
      <div class="dashboard-header">
        <div class="dashboard-header__text">
          <h1 class="dashboard-header__greeting">
            {{ greeting }}{{ userName ? `, ${userName}` : '' }}
          </h1>
          <p class="dashboard-header__subtitle">Here's what's happening with your learning.</p>
        </div>
        <div class="dashboard-header__avatar">
          {{ userInitials }}
        </div>
      </div>

      <!-- ── Due Reminders ── -->
      <div v-if="dueReminders.length > 0" class="reminders-banner">
        <div class="reminders-banner__header">
          <span class="reminders-banner__icon">🔔</span>
          <span class="reminders-banner__title">Reminders</span>
          <span class="reminders-banner__count">{{ dueReminders.length }}</span>
        </div>
        <div class="reminders-banner__list">
          <div
            v-for="reminder in dueReminders.slice(0, 3)"
            :key="reminder.id"
            class="reminder-banner-item"
          >
            <span class="reminder-banner-item__icon">{{ typeIcon(reminder.reminder_type) }}</span>
            <div class="reminder-banner-item__content">
              <span class="reminder-banner-item__title">{{ reminder.title }}</span>
              <span class="reminder-banner-item__desc">{{ reminder.description }}</span>
            </div>
            <div class="reminder-banner-item__actions">
              <RouterLink
                v-if="reminder.action_route"
                :to="reminder.action_route"
                class="reminder-banner-item__action"
                @click="completeReminder(reminder.id)"
              >
                Go →
              </RouterLink>
              <button class="reminder-banner-item__dismiss" @click="dismissReminder(reminder.id)">
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Quick Actions ── -->
      <div class="quick-actions">
        <RouterLink to="/record" class="quick-actions__link">
          <BaseButton variant="primary" size="lg">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="7" stroke="currentColor" stroke-width="1.5" />
              <path
                d="M9 6v6M6 9h6"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            Record Lecture
          </BaseButton>
        </RouterLink>
        <RouterLink to="/lectures" class="quick-actions__link">
          <BaseButton variant="secondary" size="lg">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path
                d="M3 12.5v1.5a1 1 0 001 1h10a1 1 0 001-1v-1.5M9 3v8M5.5 6.5L9 3l3.5 3.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Upload Material
          </BaseButton>
        </RouterLink>
      </div>

      <!-- ── Stats ── -->
      <div class="stats-grid">
        <div v-for="stat in stats" :key="stat.label" class="stat-card">
          <div class="stat-card__icon">
            <svg
              v-if="stat.icon === 'courses'"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M2 4.5C2 3.67 2.67 3 3.5 3H8L10 5H16.5C17.33 5 18 5.67 18 6.5V14C18 14.83 17.33 15.5 16.5 15.5H3.5C2.67 15.5 2 14.83 2 14V4.5Z"
                stroke="currentColor"
                stroke-width="1.5"
              />
            </svg>
            <svg
              v-else-if="stat.icon === 'lectures'"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5" />
              <path
                d="M10 6v4.5l3 1.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            <svg
              v-else-if="stat.icon === 'clock'"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5" />
              <path
                d="M10 6v4.5l3 1.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            <svg
              v-else-if="stat.icon === 'check'"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5" />
              <path
                d="M7 10l2 2 4-4"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ stat.value }}</span>
            <span class="stat-card__label">{{ stat.label }}</span>
          </div>
        </div>
      </div>

      <!-- ── Continue Learning ── -->
      <section v-if="inProgressLecture || latestReadyLecture" class="section">
        <h2 class="section__title">Continue Learning</h2>
        <RouterLink
          :to="`/lectures/${(inProgressLecture ?? latestReadyLecture).id}`"
          class="continue-card"
        >
          <BaseCard padding="md" hoverable clickable>
            <div class="continue-card__content">
              <div class="continue-card__info">
                <BaseBadge
                  :variant="statusBadgeVariant((inProgressLecture ?? latestReadyLecture).status)"
                  size="sm"
                  dot
                >
                  {{ statusLabel((inProgressLecture ?? latestReadyLecture).status) }}
                </BaseBadge>
                <h3 class="continue-card__title">
                  {{ (inProgressLecture ?? latestReadyLecture).title }}
                </h3>
                <p class="continue-card__meta">
                  {{ courseName(inProgressLecture ?? latestReadyLecture) }}
                  <template v-if="(inProgressLecture ?? latestReadyLecture).lecture_date">
                    · {{ formatDate((inProgressLecture ?? latestReadyLecture).lecture_date) }}
                  </template>
                  <template v-if="(inProgressLecture ?? latestReadyLecture).duration_seconds">
                    ·
                    {{ formatDuration((inProgressLecture ?? latestReadyLecture).duration_seconds) }}
                  </template>
                </p>
              </div>
              <svg
                class="continue-card__arrow"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
              >
                <path
                  d="M7 4l6 6-6 6"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </BaseCard>
        </RouterLink>
      </section>

      <!-- ── Two-column layout (desktop) ── -->
      <div class="dashboard-grid">
        <!-- ── Recent Lectures ── -->
        <section class="section dashboard-grid__main">
          <div class="section__header">
            <h2 class="section__title">Recent Lectures</h2>
            <RouterLink to="/lectures" class="section__link">View all →</RouterLink>
          </div>

          <EmptyState
            v-if="!recentLectures.length"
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
              <RouterLink to="/lectures">
                <BaseButton variant="primary" size="sm">Record Lecture</BaseButton>
              </RouterLink>
            </template>
          </EmptyState>

          <div v-else class="lecture-list">
            <RouterLink
              v-for="lecture in recentLectures"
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
                      <span v-if="lecture.lecture_date" class="lecture-item__dot">·</span>
                      <span v-if="lecture.lecture_date">{{
                        formatDate(lecture.lecture_date)
                      }}</span>
                      <span v-if="lecture.duration_seconds" class="lecture-item__dot">·</span>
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
        </section>

        <!-- ── Sidebar sections ── -->
        <div class="dashboard-grid__side">
          <!-- Courses -->
          <section class="section">
            <div class="section__header">
              <h2 class="section__title">Courses</h2>
              <RouterLink to="/courses" class="section__link">All →</RouterLink>
            </div>

            <EmptyState
              v-if="!courses.length"
              title="No courses yet"
              description="Add your first course to organize lectures."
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
                <RouterLink to="/courses">
                  <BaseButton variant="primary" size="sm">Add Course</BaseButton>
                </RouterLink>
              </template>
            </EmptyState>

            <div v-else class="course-list">
              <RouterLink
                v-for="course in courses.slice(0, 4)"
                :key="course.id"
                :to="`/courses/${course.id}`"
                class="course-item"
              >
                <BaseCard padding="sm" hoverable clickable>
                  <div class="course-item__content">
                    <div class="course-item__info">
                      <span v-if="course.code" class="course-item__code">{{ course.code }}</span>
                      <span class="course-item__name">{{ course.name }}</span>
                    </div>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      class="course-item__arrow"
                    >
                      <path
                        d="M6 4l4 4-4 4"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </div>
                </BaseCard>
              </RouterLink>
            </div>
          </section>

          <!-- Needs Review -->
          <section v-if="needsReviewLectures.length" class="section">
            <div class="section__header">
              <h2 class="section__title">Needs Review</h2>
            </div>
            <div class="review-list">
              <div v-for="lecture in needsReviewLectures" :key="lecture.id" class="review-item">
                <RouterLink :to="`/lectures/${lecture.id}`" class="review-item__link">
                  <span class="review-item__title">{{ lecture.title }}</span>
                  <span class="review-item__course">{{ courseName(lecture) }}</span>
                </RouterLink>
              </div>
            </div>
          </section>
        </div>
      </div>
    </template>
  </AppLayout>
</template>

<style scoped>
/* ── Header ── */
.dashboard-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.dashboard-header__greeting {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
  line-height: var(--line-height-tight);
}

.dashboard-header__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
}

.dashboard-header__avatar {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
}

/* ── Quick Actions ── */
.quick-actions {
  display: flex;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}

.quick-actions__link {
  text-decoration: none;
  flex: 1;
}

.quick-actions__link :deep(.btn) {
  width: 100%;
}

/* ── Stats ── */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-3);
  margin-bottom: var(--space-8);
}

.stat-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.stat-card__icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background-color: var(--color-bg-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.stat-card__content {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.stat-card__value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  line-height: 1;
}

.stat-card__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
}

/* ── Sections ── */
.section {
  margin-bottom: var(--space-6);
}

.section__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}

.section__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.section__link {
  font-size: var(--font-size-sm);
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
}
.section__link:hover {
  text-decoration: underline;
}

/* ── Continue Learning ── */
.continue-card {
  text-decoration: none;
  color: inherit;
  display: block;
}

.continue-card__content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.continue-card__info {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.continue-card__title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.continue-card__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.continue-card__arrow {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

/* ── Dashboard Grid ── */
.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: var(--space-6);
  align-items: start;
}

/* ── Lecture List ── */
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

/* ── Course List ── */
.course-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.course-item {
  text-decoration: none;
  color: inherit;
  display: block;
}

.course-item__content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.course-item__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.course-item__code {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
}

.course-item__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.course-item__arrow {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

/* ── Review List ── */
.review-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.review-item__link {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  text-decoration: none;
  color: inherit;
  transition: background-color var(--duration-fast) ease;
}

.review-item__link:hover {
  background-color: var(--color-bg-subtle);
}

.review-item__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.review-item__course {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Loading Skeleton ── */
.dashboard-loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.dashboard-loading__header {
  display: flex;
  justify-content: space-between;
}

.dashboard-loading__actions {
  display: flex;
  gap: var(--space-3);
}

.dashboard-loading__stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-3);
}

.dashboard-loading__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* ── Reminders Banner ── */
.reminders-banner {
  margin-bottom: var(--space-6);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.reminders-banner__header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-subtle);
  border-bottom: 1px solid var(--color-border-light);
}

.reminders-banner__icon {
  font-size: var(--font-size-base);
}

.reminders-banner__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.reminders-banner__count {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-inverse);
  background-color: var(--color-primary);
  padding: 1px var(--space-2);
  border-radius: var(--radius-full);
  min-width: 20px;
  text-align: center;
}

.reminders-banner__list {
  display: flex;
  flex-direction: column;
}

.reminder-banner-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border-light);
}

.reminder-banner-item:last-child {
  border-bottom: none;
}

.reminder-banner-item__icon {
  font-size: var(--font-size-base);
  flex-shrink: 0;
}

.reminder-banner-item__content {
  flex: 1;
  min-width: 0;
}

.reminder-banner-item__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  display: block;
}

.reminder-banner-item__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.reminder-banner-item__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.reminder-banner-item__action {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
  text-decoration: none;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  transition: background-color var(--duration-fast) ease;
}

.reminder-banner-item__action:hover {
  background-color: var(--color-primary-light);
}

.reminder-banner-item__dismiss {
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  transition: all var(--duration-fast) ease;
}

.reminder-banner-item__dismiss:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

/* ══════════════════════════════════════
   RESPONSIVE
   ══════════════════════════════════════ */

/* Tablet */
@media (max-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

/* Mobile */
@media (max-width: 640px) {
  .dashboard-header__greeting {
    font-size: var(--font-size-2xl);
  }

  .quick-actions {
    flex-direction: column;
  }

  .quick-actions__link :deep(.btn) {
    width: 100%;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .dashboard-loading__stats {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
