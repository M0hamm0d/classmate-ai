<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'

const props = defineProps({
  topics: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: String, default: null },
})

const router = useRouter()

const urgencyConfig = {
  high: { variant: 'error', label: 'Review now' },
  medium: { variant: 'warning', label: 'Soon' },
  low: { variant: 'default', label: 'When you can' },
}

const sourceLabels = {
  quiz: 'Based on your quiz results',
  flashcards: 'Based on your flashcard activity',
  practice: 'Based on your practice questions',
  lectures: 'Based on your lecture activity',
}

function handleAction(topic) {
  if (topic.lectureId) {
    router.push(`/lectures/${topic.lectureId}`)
  } else if (topic.source === 'practice') {
    router.push('/study/practice')
  }
}
</script>

<template>
  <div class="needs-review">
    <!-- Loading -->
    <div v-if="loading" class="needs-review__loading">
      <LoadingSpinner size="sm" />
      <span>Analyzing your study patterns...</span>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="needs-review__error">
      {{ error }}
    </div>

    <!-- No topics -->
    <div v-else-if="topics.length === 0" class="needs-review__empty">
      <span class="needs-review__empty-icon">✅</span>
      <p class="needs-review__empty-text">
        No topics flagged for review. Keep up the good work!
      </p>
    </div>

    <!-- Topics list -->
    <div v-else class="topics-list">
      <div
        v-for="topic in topics"
        :key="topic.id"
        :class="['topic-card', `topic-card--${topic.urgency}`]"
      >
        <!-- Header row -->
        <div class="topic-card__header">
          <span class="topic-card__icon">{{ topic.icon }}</span>
          <div class="topic-card__title-area">
            <h4 class="topic-card__topic">{{ topic.topic }}</h4>
            <p v-if="topic.course" class="topic-card__course">{{ topic.course }}</p>
          </div>
          <BaseBadge :variant="urgencyConfig[topic.urgency]?.variant || 'default'" size="sm">
            {{ urgencyConfig[topic.urgency]?.label || 'Review' }}
          </BaseBadge>
        </div>

        <!-- Reason -->
        <p class="topic-card__reason">{{ topic.reason }}</p>

        <!-- Footer -->
        <div class="topic-card__footer">
          <span class="topic-card__source">{{ sourceLabels[topic.source] || topic.source }}</span>
          <span v-if="topic.stats" class="topic-card__stats">{{ topic.stats }}</span>
        </div>

        <!-- Action -->
        <button class="topic-card__action" @click="handleAction(topic)">
          {{ topic.action }}
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M4.5 2.5l3.5 3.5-3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.needs-review {
  display: flex;
  flex-direction: column;
}

.needs-review__loading {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-4);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.needs-review__error {
  padding: var(--space-3);
  background-color: var(--color-error-light);
  border: 1px solid var(--color-error);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: var(--color-error);
}

.needs-review__empty {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-4);
}

.needs-review__empty-icon {
  font-size: var(--font-size-lg);
}

.needs-review__empty-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Topics list ── */
.topics-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* ── Topic card ── */
.topic-card {
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-border);
}

.topic-card--high {
  border-left-color: var(--color-error);
}

.topic-card--medium {
  border-left-color: var(--color-warning);
}

.topic-card--low {
  border-left-color: var(--color-text-tertiary);
}

.topic-card__header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.topic-card__icon {
  font-size: var(--font-size-base);
  flex-shrink: 0;
  margin-top: 1px;
}

.topic-card__title-area {
  flex: 1;
  min-width: 0;
}

.topic-card__topic {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  line-height: var(--line-height-tight);
}

.topic-card__course {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-top: 2px;
}

.topic-card__reason {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  margin-bottom: var(--space-2);
}

.topic-card__footer {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}

.topic-card__source {
  font-size: 10px;
  color: var(--color-text-tertiary);
  font-style: italic;
}

.topic-card__stats {
  font-size: 10px;
  color: var(--color-text-tertiary);
  padding: 1px 6px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-sm);
}

.topic-card__action {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
  background: none;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.topic-card__action:hover {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
}
</style>
