<script setup>
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useProgress } from '@/composables/useProgress'
import AppLayout from '@/components/layout/AppLayout.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'

const {
  loading,
  error,
  fetchAll,
  totalCourses,
  totalLectures,
  studyTimeFormatted,
  totalFlashcards,
  totalQuizzesTaken,
  totalPracticeQuestions,
  totalNotes,
  averageQuizScore,
  quizPerformanceByCategory,
  strongCategories,
  weakCategories,
  flashcardDifficulty,
  masteryPercentage,
  courseProgress,
  recentActivity,
  weeklyActivity,
  maxWeeklyCount,
  currentStreak,
  topicsNeedingAttention,
  learningCoverage,
  timeAgo,
} = useProgress()

onMounted(fetchAll)

function scoreColor(pct) {
  if (pct >= 70) return 'success'
  if (pct >= 50) return 'warning'
  return 'error'
}

function scoreLabel(pct) {
  if (pct >= 80) return 'Strong'
  if (pct >= 70) return 'Good'
  if (pct >= 50) return 'Fair'
  return 'Needs work'
}
</script>

<template>
  <AppLayout>
    <!-- ═══════════════════════════════════════
         ERROR STATE
         ═══════════════════════════════════════ -->
    <template v-if="error && !loading">
      <ErrorState title="Couldn't load your progress" :description="error">
        <template #action>
          <BaseButton variant="primary" @click="fetchAll">Try again</BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- ═══════════════════════════════════════
         LOADING STATE
         ═══════════════════════════════════════ -->
    <template v-else-if="loading">
      <div class="progress-loading">
        <SkeletonLoader variant="heading" width="240px" />
        <div class="progress-loading__grid">
          <SkeletonLoader v-for="i in 4" :key="i" variant="card" height="100px" />
        </div>
        <div class="progress-loading__grid">
          <SkeletonLoader variant="card" height="200px" />
          <SkeletonLoader variant="card" height="200px" />
        </div>
      </div>
    </template>

    <!-- ═══════════════════════════════════════
         EMPTY STATE
         ═══════════════════════════════════════ -->
    <template v-else-if="totalCourses === 0">
      <EmptyState
        title="No learning activity yet"
        description="Start by adding a course and recording your first lecture. Your progress will appear here."
      >
        <template #icon>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
            <path
              d="M16 28l4-8 4 4 4-6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </template>
        <template #action>
          <RouterLink to="/courses">
            <BaseButton variant="primary">Add your first course</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>
    </template>

    <!-- ═══════════════════════════════════════
         POPULATED STATE
         ═══════════════════════════════════════ -->
    <template v-else>
      <!-- Header -->
      <div class="progress-header">
        <div>
          <h1 class="progress-header__title">Progress</h1>
          <p class="progress-header__subtitle">
            Track your learning across all courses.
          </p>
        </div>
      </div>

      <!-- ── Overview Stats ── -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card__icon stat-card__icon--primary">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M2 4.5C2 3.67 2.67 3 3.5 3H8L10 5H16.5C17.33 5 18 5.67 18 6.5V14C18 14.83 17.33 15.5 16.5 15.5H3.5C2.67 15.5 2 14.83 2 14V4.5Z" stroke="currentColor" stroke-width="1.5" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ totalCourses }}</span>
            <span class="stat-card__label">Courses</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card__icon stat-card__icon--info">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5" />
              <path d="M10 6v4.5l3 1.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ studyTimeFormatted }}</span>
            <span class="stat-card__label">Total study time</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card__icon stat-card__icon--success">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M3 4.5h14v11H3z" stroke="currentColor" stroke-width="1.5" />
              <path d="M7 3v3M13 3v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
              <path d="M3 9h14" stroke="currentColor" stroke-width="1.5" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ totalFlashcards }}</span>
            <span class="stat-card__label">Flashcards</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card__icon stat-card__icon--warning">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5" />
              <path d="M7 10l2 2 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <div class="stat-card__content">
            <span class="stat-card__value">{{ totalQuizzesTaken }}</span>
            <span class="stat-card__label">Quizzes taken</span>
          </div>
        </div>
      </div>

      <!-- ── Main Grid ── -->
      <div class="progress-grid">
        <!-- Left: Weekly Activity + Quiz Performance -->
        <div class="progress-grid__main">
          <!-- Weekly Activity Chart -->
          <section class="section">
            <h2 class="section__title">This Week</h2>
            <BaseCard padding="lg">
              <div class="weekly-chart">
                <div
                  v-for="day in weeklyActivity"
                  :key="day.day"
                  class="weekly-chart__day"
                >
                  <div class="weekly-chart__bar-container">
                    <div
                      class="weekly-chart__bar"
                      :style="{
                        height: `${day.count > 0 ? Math.max((day.count / maxWeeklyCount) * 100, 8) : 0}%`,
                      }"
                    >
                      <span v-if="day.count > 0" class="weekly-chart__count">{{ day.count }}</span>
                    </div>
                  </div>
                  <span class="weekly-chart__label">{{ day.day }}</span>
                </div>
              </div>
              <div v-if="currentStreak > 0" class="weekly-streak">
                🔥 {{ currentStreak }} day streak
              </div>
            </BaseCard>
          </section>

          <!-- Quiz Performance by Category -->
          <section v-if="quizPerformanceByCategory.length > 0" class="section">
            <h2 class="section__title">Quiz Performance by Topic</h2>
            <BaseCard padding="lg">
              <div class="category-list">
                <div
                  v-for="cat in quizPerformanceByCategory"
                  :key="cat.category"
                  class="category-item"
                >
                  <div class="category-item__info">
                    <span class="category-item__name">{{ cat.category }}</span>
                    <span class="category-item__detail">{{ cat.correct }}/{{ cat.total }} correct</span>
                  </div>
                  <div class="category-item__bar-wrap">
                    <div class="category-item__bar-track">
                      <div
                        class="category-item__bar"
                        :class="`category-item__bar--${scoreColor(cat.percentage)}`"
                        :style="{ width: `${cat.percentage}%` }"
                      />
                    </div>
                    <span
                      class="category-item__pct"
                      :class="`category-item__pct--${scoreColor(cat.percentage)}`"
                    >{{ cat.percentage }}%</span>
                  </div>
                </div>
              </div>
            </BaseCard>
          </section>

          <!-- Recent Activity -->
          <section v-if="recentActivity.length > 0" class="section">
            <h2 class="section__title">Recent Activity</h2>
            <BaseCard padding="md">
              <div class="activity-list">
                <div v-for="(activity, i) in recentActivity" :key="i" class="activity-item">
                  <span class="activity-item__icon">{{ activity.icon }}</span>
                  <span class="activity-item__label">{{ activity.label }}</span>
                  <span class="activity-item__time">{{ timeAgo(activity.date) }}</span>
                </div>
              </div>
            </BaseCard>
          </section>
        </div>

        <!-- Right: Course Progress + Flashcard Mastery -->
        <div class="progress-grid__side">
          <!-- Flashcard Mastery -->
          <section class="section">
            <h2 class="section__title">Flashcard Mastery</h2>
            <BaseCard padding="lg">
              <div class="mastery-overview">
                <div class="mastery-ring">
                  <svg viewBox="0 0 100 100" class="mastery-ring__svg">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="var(--color-bg-subtle)" stroke-width="8" />
                    <circle
                      cx="50" cy="50" r="42"
                      fill="none"
                      stroke="var(--color-success)"
                      stroke-width="8"
                      stroke-linecap="round"
                      :stroke-dasharray="`${masteryPercentage * 2.64} 264`"
                      transform="rotate(-90 50 50)"
                    />
                  </svg>
                  <span class="mastery-ring__value">{{ masteryPercentage }}%</span>
                </div>
                <div class="mastery-breakdown">
                  <div class="mastery-stat">
                    <span class="mastery-stat__dot mastery-stat__dot--easy" />
                    <span class="mastery-stat__label">Easy</span>
                    <span class="mastery-stat__value">{{ flashcardDifficulty.easy || 0 }}</span>
                  </div>
                  <div class="mastery-stat">
                    <span class="mastery-stat__dot mastery-stat__dot--new" />
                    <span class="mastery-stat__label">New</span>
                    <span class="mastery-stat__value">{{ flashcardDifficulty.new || 0 }}</span>
                  </div>
                  <div class="mastery-stat">
                    <span class="mastery-stat__dot mastery-stat__dot--hard" />
                    <span class="mastery-stat__label">Hard</span>
                    <span class="mastery-stat__value">{{ flashcardDifficulty.hard || 0 }}</span>
                  </div>
                </div>
              </div>
            </BaseCard>
          </section>

          <!-- Learning Coverage -->
          <section class="section">
            <h2 class="section__title">Coverage</h2>
            <BaseCard padding="lg">
              <div class="coverage-list">
                <div class="coverage-item">
                  <span class="coverage-item__label">Lectures processed</span>
                  <span class="coverage-item__value">
                    {{ learningCoverage.ready }} / {{ learningCoverage.total }}
                  </span>
                </div>
                <div class="coverage-item">
                  <span class="coverage-item__label">Lectures with flashcards</span>
                  <span class="coverage-item__value">
                    {{ learningCoverage.withFlashcards }} / {{ learningCoverage.ready }}
                    <span class="coverage-item__pct">({{ learningCoverage.percentWithFlashcards }}%)</span>
                  </span>
                </div>
                <div class="coverage-item">
                  <span class="coverage-item__label">Lectures with quizzes</span>
                  <span class="coverage-item__value">
                    {{ learningCoverage.withQuizzes }} / {{ learningCoverage.ready }}
                    <span class="coverage-item__pct">({{ learningCoverage.percentWithQuizzes }}%)</span>
                  </span>
                </div>
              </div>
            </BaseCard>
          </section>

          <!-- Topics Needing Attention -->
          <section v-if="topicsNeedingAttention.length > 0" class="section">
            <h2 class="section__title">Needs Attention</h2>
            <BaseCard padding="md">
              <div class="attention-list">
                <div
                  v-for="(topic, i) in topicsNeedingAttention"
                  :key="i"
                  class="attention-item"
                >
                  <div class="attention-item__dot" :class="`attention-item__dot--${topic.severity}`" />
                  <div class="attention-item__content">
                    <span class="attention-item__topic">{{ topic.topic }}</span>
                    <span class="attention-item__reason">{{ topic.reason }}</span>
                  </div>
                </div>
              </div>
            </BaseCard>
          </section>

          <!-- Course Progress -->
          <section v-if="courseProgress.length > 0" class="section">
            <h2 class="section__title">Courses</h2>
            <div class="course-progress-list">
              <RouterLink
                v-for="course in courseProgress"
                :key="course.id"
                :to="`/courses/${course.id}`"
                class="course-progress-link"
              >
                <BaseCard padding="md" hoverable clickable>
                  <div class="course-progress-item">
                    <div class="course-progress-item__header">
                      <span v-if="course.code" class="course-progress-item__code">{{ course.code }}</span>
                      <span class="course-progress-item__name">{{ course.name }}</span>
                    </div>
                    <div class="course-progress-item__stats">
                      <span>{{ course.lectureCount }} lectures</span>
                      <span v-if="course.durationFormatted">· {{ course.durationFormatted }}</span>
                    </div>
                    <div v-if="course.avgScore !== null" class="course-progress-item__score">
                      <span class="course-progress-item__score-label">Quiz avg:</span>
                      <BaseBadge :variant="scoreColor(course.avgScore)" size="sm">
                        {{ course.avgScore }}%
                      </BaseBadge>
                    </div>
                  </div>
                </BaseCard>
              </RouterLink>
            </div>
          </section>
        </div>
      </div>
    </template>
  </AppLayout>
</template>

<style scoped>
/* ── Header ── */
.progress-header {
  margin-bottom: var(--space-6);
}

.progress-header__title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
}

.progress-header__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
}

/* ── Stats Grid ── */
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
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-card__icon--primary {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
}

.stat-card__icon--info {
  background-color: var(--color-info-light);
  color: var(--color-info);
}

.stat-card__icon--success {
  background-color: var(--color-success-light);
  color: var(--color-success);
}

.stat-card__icon--warning {
  background-color: var(--color-warning-light);
  color: var(--color-warning);
}

.stat-card__content {
  display: flex;
  flex-direction: column;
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

.section__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-3);
}

/* ── Progress Grid ── */
.progress-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: var(--space-6);
  align-items: start;
}

/* ── Weekly Chart ── */
.weekly-chart {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-2);
  height: 140px;
  padding-top: var(--space-4);
}

.weekly-chart__day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  flex: 1;
}

.weekly-chart__bar-container {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.weekly-chart__bar {
  width: 100%;
  max-width: 36px;
  background-color: var(--color-primary);
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  min-height: 0;
  transition: height var(--duration-slow) var(--ease-out);
  position: relative;
}

.weekly-chart__count {
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.weekly-chart__label {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
}

.weekly-streak {
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border-light);
  margin-top: var(--space-3);
}

/* ── Category Performance ── */
.category-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.category-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.category-item__info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-item__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  text-transform: capitalize;
}

.category-item__detail {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.category-item__bar-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.category-item__bar-track {
  flex: 1;
  height: 6px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.category-item__bar {
  height: 100%;
  border-radius: var(--radius-full);
  transition: width var(--duration-slow) var(--ease-out);
}

.category-item__bar--success {
  background-color: var(--color-success);
}

.category-item__bar--warning {
  background-color: var(--color-warning);
}

.category-item__bar--error {
  background-color: var(--color-error);
}

.category-item__pct {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  min-width: 36px;
  text-align: right;
}

.category-item__pct--success {
  color: var(--color-success);
}

.category-item__pct--warning {
  color: var(--color-warning);
}

.category-item__pct--error {
  color: var(--color-error);
}

/* ── Activity List ── */
.activity-list {
  display: flex;
  flex-direction: column;
}

.activity-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border-light);
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-item__icon {
  font-size: var(--font-size-base);
  flex-shrink: 0;
}

.activity-item__label {
  font-size: var(--font-size-sm);
  color: var(--color-text);
  flex: 1;
  min-width: 0;
}

.activity-item__time {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

/* ── Mastery Ring ── */
.mastery-overview {
  display: flex;
  align-items: center;
  gap: var(--space-6);
}

.mastery-ring {
  position: relative;
  width: 80px;
  height: 80px;
  flex-shrink: 0;
}

.mastery-ring__svg {
  width: 100%;
  height: 100%;
}

.mastery-ring__value {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.mastery-breakdown {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  flex: 1;
}

.mastery-stat {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.mastery-stat__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.mastery-stat__dot--easy {
  background-color: var(--color-success);
}

.mastery-stat__dot--new {
  background-color: var(--color-info);
}

.mastery-stat__dot--hard {
  background-color: var(--color-error);
}

.mastery-stat__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  flex: 1;
}

.mastery-stat__value {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

/* ── Coverage ── */
.coverage-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.coverage-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.coverage-item__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.coverage-item__value {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.coverage-item__pct {
  font-weight: var(--font-weight-normal);
  color: var(--color-text-tertiary);
}

/* ── Attention ── */
.attention-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.attention-item {
  display: flex;
  gap: var(--space-3);
  align-items: flex-start;
}

.attention-item__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  margin-top: 5px;
  flex-shrink: 0;
}

.attention-item__dot--high {
  background-color: var(--color-error);
}

.attention-item__dot--medium {
  background-color: var(--color-warning);
}

.attention-item__content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.attention-item__topic {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.attention-item__reason {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Course Progress ── */
.course-progress-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.course-progress-link {
  text-decoration: none;
  color: inherit;
  display: block;
}

.course-progress-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.course-progress-item__header {
  display: flex;
  flex-direction: column;
}

.course-progress-item__code {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
}

.course-progress-item__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.course-progress-item__stats {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.course-progress-item__score {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.course-progress-item__score-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

/* ── Loading ── */
.progress-loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.progress-loading__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-3);
}

/* ══════════════════════════════════════
   RESPONSIVE
   ══════════════════════════════════════ */

@media (max-width: 1024px) {
  .progress-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .progress-header__title {
    font-size: var(--font-size-2xl);
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .progress-loading__grid {
    grid-template-columns: 1fr;
  }

  .mastery-overview {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-4);
  }
}
</style>
