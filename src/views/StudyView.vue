<script setup>
import { onMounted } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useStudyCenter } from '@/composables/useStudyCenter'
import { useNeedsReview } from '@/composables/useNeedsReview'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import NeedsReview from '@/components/NeedsReview.vue'

const router = useRouter()

const {
  loading,
  error,
  totalFlashcards,
  flashcardsByDifficulty,
  dueFlashcards,
  totalQuizzes,
  completedQuizzes,
  averageQuizScore,
  totalPractice,
  starredPractice,
  totalLectures,
  readyLectures,
  topicsNeedingReview,
  recentActivity,
  nextActions,
  hasAnyData,
  fetchAll,
} = useStudyCenter()

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const now = new Date()
  const diffMs = now - d
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function activityIcon(type) {
  const map = {
    quiz: '❓',
    flashcards: '🃏',
    practice: '📝',
  }
  return map[type] || '📖'
}

function activityRoute(activity) {
  if (activity.lectureId) return `/lectures/${activity.lectureId}`
  if (activity.type === 'practice') return '/study/practice'
  return '/study'
}

function actionRoute(action) {
  const map = {
    flashcards: '/lectures',
    quizzes: '/lectures',
    practice: '/study/practice',
  }
  return map[action.type] || '/study'
}

function actionIcon(type) {
  const map = {
    flashcards: '🃏',
    quizzes: '❓',
    practice: '📝',
  }
  return map[type] || '📖'
}

function urgencyVariant(urgency) {
  return urgency === 'high' ? 'error' : urgency === 'medium' ? 'warning' : 'default'
}

function urgencyLabel(urgency) {
  return urgency === 'high' ? 'Review now' : urgency === 'medium' ? 'Soon' : 'When you can'
}

const {
  loading: reviewLoading,
  error: reviewError,
  reviewTopics,
  analyze: analyzeReview,
} = useNeedsReview()

onMounted(async () => {
  await fetchAll()
  analyzeReview()
})
</script>

<template>
  <AppLayout>
    <PageHeader title="Study Center" description="Your revision workspace. Pick up where you left off." />

    <!-- Loading -->
    <template v-if="loading">
      <div class="study-loading">
        <LoadingSpinner size="md" />
        <span class="study-loading__text">Loading your study data…</span>
      </div>
    </template>

    <!-- Error -->
    <template v-else-if="error">
      <ErrorState
        title="Couldn't load your study data"
        :description="error.includes('Failed to fetch') ? 'Check your connection and try again.' : error"
      >
        <template #action>
          <BaseButton variant="primary" @click="fetchAll">Try again</BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- Empty state -->
    <EmptyState
      v-else-if="!hasAnyData"
      title="Start your study journey"
      description="Record lectures, generate flashcards, take quizzes, and practice questions to see your study progress here."
    >
      <template #icon>📚</template>
      <template #action>
        <BaseButton variant="primary" @click="router.push('/lectures')">
          Go to Lectures
        </BaseButton>
      </template>
    </EmptyState>

    <!-- ══════ Study Center Content ══════ -->
    <template v-else>
      <!-- Study Plan Banner -->
      <RouterLink to="/study/plan" class="plan-banner">
        <div class="plan-banner__icon">📅</div>
        <div class="plan-banner__info">
          <span class="plan-banner__label">Study Planner</span>
          <span class="plan-banner__desc">AI-generated study plans for your upcoming exams</span>
        </div>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" class="plan-banner__arrow">
          <path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </RouterLink>

      <!-- Next Actions (most prominent) -->
      <div v-if="nextActions.length > 0" class="next-actions">
        <h3 class="section-label">What to do next</h3>
        <div class="actions-grid">
          <button
            v-for="action in nextActions"
            :key="action.label"
            class="action-card"
            @click="router.push(actionRoute(action))"
          >
            <span class="action-card__icon">{{ actionIcon(action.type) }}</span>
            <div class="action-card__info">
              <span class="action-card__label">{{ action.label }}</span>
              <span class="action-card__desc">{{ action.description }}</span>
            </div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" class="action-card__arrow">
              <path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Main grid -->
      <div class="study-grid">
        <!-- Left column: Flashcards + Quizzes + Practice -->
        <div class="study-main">
          <!-- Flashcards -->
          <div class="study-section">
            <div class="study-section__header">
              <h3 class="section-label">Flashcards</h3>
              <span v-if="totalFlashcards > 0" class="section-count">{{ totalFlashcards }} cards</span>
            </div>

            <div v-if="totalFlashcards > 0" class="stat-row">
              <div class="stat-pill stat-pill--new">
                <span class="stat-pill__value">{{ flashcardsByDifficulty.new || 0 }}</span>
                <span class="stat-pill__label">New</span>
              </div>
              <div class="stat-pill stat-pill--easy">
                <span class="stat-pill__value">{{ flashcardsByDifficulty.easy || 0 }}</span>
                <span class="stat-pill__label">Easy</span>
              </div>
              <div class="stat-pill stat-pill--hard">
                <span class="stat-pill__value">{{ flashcardsByDifficulty.hard || 0 }}</span>
                <span class="stat-pill__label">Hard</span>
              </div>
            </div>

            <div v-if="dueFlashcards > 0" class="study-action">
              <BaseButton variant="primary" size="sm" @click="router.push('/lectures')">
                Study {{ dueFlashcards }} due card{{ dueFlashcards !== 1 ? 's' : '' }}
              </BaseButton>
            </div>

            <p v-else-if="totalFlashcards > 0" class="study-section__note">
              All caught up! No flashcards due for review.
            </p>

            <p v-else class="study-section__empty">No flashcards yet. Generate them from a lecture.</p>
          </div>

          <!-- Quizzes -->
          <div class="study-section">
            <div class="study-section__header">
              <h3 class="section-label">Quizzes</h3>
              <span v-if="totalQuizzes > 0" class="section-count">{{ totalQuizzes }} taken</span>
            </div>

            <div v-if="averageQuizScore !== null" class="quiz-score">
              <span class="quiz-score__value" :class="{ 'quiz-score__value--low': averageQuizScore < 50, 'quiz-score__value--mid': averageQuizScore >= 50 && averageQuizScore < 70 }">
                {{ averageQuizScore }}%
              </span>
              <span class="quiz-score__label">Average score</span>
            </div>

            <div v-if="lastQuiz" class="study-section__detail">
              <span class="detail-label">Last quiz:</span>
              <span class="detail-value">
                {{ lastQuiz.total_questions > 0 ? Math.round((lastQuiz.score / lastQuiz.total_questions) * 100) + '%' : '—' }}
                · {{ formatDate(lastQuiz.completed_at || lastQuiz.created_at) }}
              </span>
            </div>

            <p v-else-if="totalQuizzes === 0" class="study-section__empty">No quizzes yet. Take one from a lecture.</p>
          </div>

          <!-- Practice Questions -->
          <div class="study-section">
            <div class="study-section__header">
              <h3 class="section-label">Practice Questions</h3>
              <span v-if="totalPractice > 0" class="section-count">{{ totalPractice }} saved</span>
            </div>

            <div v-if="totalPractice > 0" class="stat-row">
              <div class="stat-pill">
                <span class="stat-pill__value">{{ starredPractice }}</span>
                <span class="stat-pill__label">⭐ Starred</span>
              </div>
              <div class="stat-pill">
                <span class="stat-pill__value">{{ totalPractice - starredPractice }}</span>
                <span class="stat-pill__label">Other</span>
              </div>
            </div>

            <div v-if="totalPractice > 0" class="study-action">
              <BaseButton variant="primary" size="sm" @click="router.push('/study/practice')">
                Open Exam Practice
              </BaseButton>
            </div>

            <p v-else class="study-section__empty">No practice questions yet. Generate them from lectures.</p>
          </div>
        </div>

        <!-- Right column: Needs Review + Activity -->
        <div class="study-sidebar">
          <!-- Needs Review -->
          <div class="study-section">
            <h3 class="section-label">Needs your attention</h3>
            <NeedsReview
              :topics="reviewTopics"
              :loading="reviewLoading"
              :error="reviewError"
            />
          </div>

          <!-- Recent activity -->
          <div v-if="recentActivity.length > 0" class="study-section">
            <h3 class="section-label">Recent activity</h3>
            <div class="activity-list">
              <component
                v-for="(activity, i) in recentActivity"
                :key="i"
                :is="activity.lectureId || activity.type === 'practice' ? 'router-link' : 'div'"
                :to="activityRoute(activity)"
                class="activity-item"
              >
                <span class="activity-item__icon">{{ activityIcon(activity.type) }}</span>
                <div class="activity-item__info">
                  <span class="activity-item__label">{{ activity.label }}</span>
                  <span class="activity-item__date">{{ formatDate(activity.date) }}</span>
                </div>
              </component>
            </div>
          </div>

          <!-- Lecture coverage -->
          <div class="study-section">
            <h3 class="section-label">Lecture coverage</h3>
            <div class="coverage-stat">
              <span class="coverage-stat__value">{{ readyLectures.length }}</span>
              <span class="coverage-stat__label">lectures with content</span>
            </div>
            <div v-if="totalLectures > readyLectures.length" class="coverage-stat">
              <span class="coverage-stat__value">{{ totalLectures - readyLectures.length }}</span>
              <span class="coverage-stat__label">still processing</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </AppLayout>
</template>

<style scoped>
/* ── Loading / Error ── */
.study-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-12);
  gap: var(--space-3);
}

.study-loading__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.study-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-8);
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* ── Next Actions ── */
.next-actions {
  margin-bottom: var(--space-6);
}

.section-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-3);
}

.section-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  font-weight: normal;
  text-transform: none;
  letter-spacing: normal;
}

.actions-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.action-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  text-align: left;
  width: 100%;
}

.action-card:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.action-card__icon {
  font-size: var(--font-size-lg);
  flex-shrink: 0;
}

.action-card__info {
  flex: 1;
  min-width: 0;
}

.action-card__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  display: block;
}

.action-card__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.action-card__arrow {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

/* ── Main grid ── */
.study-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: var(--space-6);
}

@media (max-width: 900px) {
  .study-grid {
    grid-template-columns: 1fr;
  }
}

/* ── Study sections ── */
.study-section {
  margin-bottom: var(--space-6);
}

.study-section__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}

.study-section__header .section-label {
  margin-bottom: 0;
}

.study-section__note,
.study-section__empty {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  line-height: var(--line-height-relaxed);
}

.study-section__detail {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.detail-label {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
}

.detail-value {
  margin-left: var(--space-1);
}

/* ── Stat row ── */
.stat-row {
  display: flex;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.stat-pill {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

.stat-pill__value {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.stat-pill__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.stat-pill--easy .stat-pill__value {
  color: var(--color-success);
}

.stat-pill--hard .stat-pill__value {
  color: var(--color-error);
}

.stat-pill--new .stat-pill__value {
  color: var(--color-primary);
}

.study-action {
  margin-top: var(--space-3);
}

/* ── Quiz score ── */
.quiz-score {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.quiz-score__value {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

.quiz-score__value--mid {
  color: var(--color-warning);
}

.quiz-score__value--low {
  color: var(--color-error);
}

.quiz-score__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Topics list ── */
.topics-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.topic-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.topic-item__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

/* ── Activity list ── */
.activity-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.activity-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  text-decoration: none;
  transition: background-color var(--duration-fast) ease;
}

.activity-item:hover {
  background-color: var(--color-bg-subtle);
}

.activity-item__icon {
  font-size: var(--font-size-sm);
  flex-shrink: 0;
}

.activity-item__info {
  flex: 1;
  min-width: 0;
}

.activity-item__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  display: block;
  text-transform: capitalize;
}

.activity-item__date {
  font-size: 10px;
  color: var(--color-text-tertiary);
}

/* ── Coverage stat ── */
.coverage-stat {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.coverage-stat__value {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.coverage-stat__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Study Plan Banner ── */
.plan-banner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  text-decoration: none;
  color: inherit;
  margin-bottom: var(--space-6);
  transition: all var(--duration-fast) ease;
}

.plan-banner:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.plan-banner__icon {
  font-size: var(--font-size-2xl);
  flex-shrink: 0;
}

.plan-banner__info {
  flex: 1;
  min-width: 0;
}

.plan-banner__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  display: block;
}

.plan-banner__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.plan-banner__arrow {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}
</style>
