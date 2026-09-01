<script setup>
import { computed, ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'

const props = defineProps({
  questions: { type: Array, default: () => [] },
  result: { type: Object, default: null },
  quiz: { type: Object, default: null },
})

const emit = defineEmits(['new-quiz', 'generate'])

const showAllQuestions = ref(false)
const filterMode = ref('all') // all | correct | incorrect

const categoryLabels = {
  definition: '📖 Definition',
  concept: '💡 Concept',
  formula: '📐 Formula',
  process: '🔄 Process',
  fact: '📌 Fact',
  relationship: '🔗 Relationship',
}

const filteredQuestions = computed(() => {
  if (filterMode.value === 'correct') return props.questions.filter((q) => q.is_correct)
  if (filterMode.value === 'incorrect') return props.questions.filter((q) => !q.is_correct)
  return props.questions
})

const scoreMessage = computed(() => {
  if (!props.result) return ''
  const p = props.result.percentage
  if (p >= 90) return 'Excellent work! 🎉'
  if (p >= 70) return 'Good job! 👍'
  if (p >= 50) return 'Not bad — keep practicing! 💪'
  return 'Keep studying — you\'ll get there! 📚'
})

const topicsNeedingReview = computed(() => {
  if (!props.result?.topicsNeedingReview) return []
  return Object.entries(props.result.topicsNeedingReview).map(([category, qs]) => ({
    category,
    label: categoryLabels[category] || category,
    count: qs.length,
    questions: qs,
  }))
})

const dateStr = computed(() => {
  if (!props.quiz?.completed_at && !props.quiz?.created_at) return ''
  const d = new Date(props.quiz.completed_at || props.quiz.created_at)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
})
</script>

<template>
  <div class="quiz-results">
    <!-- Score card -->
    <div class="score-card">
      <div class="score-card__circle" :class="{
        'score-card__circle--high': result?.percentage >= 70,
        'score-card__circle--low': result?.percentage < 50,
      }">
        <span class="score-card__percentage">{{ result?.percentage ?? 0 }}%</span>
      </div>
      <div class="score-card__info">
        <h3 class="score-card__message">{{ scoreMessage }}</h3>
        <p class="score-card__detail">
          {{ result?.score ?? 0 }} of {{ result?.total ?? 0 }} correct
        </p>
        <p v-if="dateStr" class="score-card__date">{{ dateStr }}</p>
      </div>
    </div>

    <!-- Topics needing review -->
    <div v-if="topicsNeedingReview.length > 0" class="review-section">
      <h4 class="review-section__title">Topics to review</h4>
      <div class="review-topics">
        <div v-for="topic in topicsNeedingReview" :key="topic.category" class="review-topic">
          <span class="review-topic__label">{{ topic.label }}</span>
          <span class="review-topic__count">{{ topic.count }} incorrect</span>
        </div>
      </div>
    </div>

    <!-- Filter tabs -->
    <div class="results-filter">
      <button
        :class="['filter-btn', { 'filter-btn--active': filterMode === 'all' }]"
        @click="filterMode = 'all'"
      >
        All ({{ questions.length }})
      </button>
      <button
        :class="['filter-btn', { 'filter-btn--active': filterMode === 'correct' }]"
        @click="filterMode = 'correct'"
      >
        ✓ Correct ({{ result?.score ?? 0 }})
      </button>
      <button
        :class="['filter-btn', { 'filter-btn--active': filterMode === 'incorrect' }]"
        @click="filterMode = 'incorrect'"
      >
        ✗ Incorrect ({{ result?.incorrect?.length ?? 0 }})
      </button>
    </div>

    <!-- Questions review -->
    <div class="questions-review">
      <div
        v-for="(q, i) in filteredQuestions"
        :key="q.id"
        :class="['review-item', { 'review-item--correct': q.is_correct, 'review-item--incorrect': !q.is_correct }]"
      >
        <div class="review-item__header">
          <span class="review-item__number">Q{{ questions.indexOf(q) + 1 }}</span>
          <BaseBadge :variant="q.is_correct ? 'success' : 'error'" size="sm">
            {{ q.is_correct ? 'Correct' : 'Incorrect' }}
          </BaseBadge>
          <span class="review-item__category">
            {{ categoryLabels[q.category] || q.category }}
          </span>
        </div>

        <p class="review-item__question">{{ q.question }}</p>

        <!-- Options with correct/incorrect indicators -->
        <div class="review-item__options">
          <div
            v-for="(opt, oi) in (q.options || [])"
            :key="oi"
            :class="[
              'review-option',
              {
                'review-option--correct': oi === q.correct_index,
                'review-option--wrong': oi === q.selected_index && oi !== q.correct_index,
              }
            ]"
          >
            <span class="review-option__letter">{{ ['A', 'B', 'C', 'D'][oi] }}</span>
            <span class="review-option__text">{{ opt }}</span>
            <span v-if="oi === q.correct_index" class="review-option__icon">✓</span>
            <span v-else-if="oi === q.selected_index" class="review-option__icon review-option__icon--wrong">✗</span>
          </div>
        </div>

        <!-- Explanation -->
        <div v-if="q.explanation" class="review-item__explanation">
          <strong>Explanation:</strong> {{ q.explanation }}
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="results-actions">
      <BaseButton variant="primary" @click="emit('new-quiz')">
        Take Another Quiz
      </BaseButton>
      <BaseButton variant="secondary" @click="emit('generate')">
        Regenerate
      </BaseButton>
    </div>
  </div>
</template>

<style scoped>
.quiz-results {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

/* ── Score card ── */
.score-card {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  padding: var(--space-6);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
}

.score-card__circle {
  width: 100px;
  height: 100px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background-color: var(--color-bg-subtle);
  border: 3px solid var(--color-border);
}

.score-card__circle--high {
  border-color: var(--color-success);
  background-color: var(--color-success-light);
}

.score-card__circle--low {
  border-color: var(--color-error);
  background-color: var(--color-error-light);
}

.score-card__percentage {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.score-card__info {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.score-card__message {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.score-card__detail {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.score-card__date {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Review section ── */
.review-section__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-3);
}

.review-topics {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.review-topic {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-error-light);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
}

.review-topic__label {
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.review-topic__count {
  color: var(--color-text-secondary);
}

/* ── Filter ── */
.results-filter {
  display: flex;
  gap: var(--space-1);
  background-color: var(--color-bg-subtle);
  padding: var(--space-1);
  border-radius: var(--radius-md);
}

.filter-btn {
  flex: 1;
  padding: var(--space-2) var(--space-3);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  background: none;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  text-align: center;
}

.filter-btn:hover {
  color: var(--color-text);
}

.filter-btn--active {
  background-color: var(--color-bg-white);
  color: var(--color-text);
  box-shadow: var(--shadow-sm);
}

/* ── Questions review ── */
.questions-review {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.review-item {
  padding: var(--space-5);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  border-left: 3px solid var(--color-border);
}

.review-item--correct {
  border-left-color: var(--color-success);
}

.review-item--incorrect {
  border-left-color: var(--color-error);
}

.review-item__header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.review-item__number {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-secondary);
}

.review-item__category {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-left: auto;
}

.review-item__question {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin-bottom: var(--space-3);
  line-height: var(--line-height-relaxed);
}

.review-item__options {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin-bottom: var(--space-3);
}

.review-option {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.review-option--correct {
  background-color: var(--color-success-light);
  color: var(--color-success);
}

.review-option--wrong {
  background-color: var(--color-error-light);
  color: var(--color-error);
  text-decoration: line-through;
}

.review-option__letter {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background-color: var(--color-bg-subtle);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  flex-shrink: 0;
}

.review-option--correct .review-option__letter {
  background-color: var(--color-success);
  color: var(--color-text-inverse);
}

.review-option--wrong .review-option__letter {
  background-color: var(--color-error);
  color: var(--color-text-inverse);
}

.review-option__text {
  flex: 1;
}

.review-option__icon {
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

.review-option__icon--wrong {
  color: var(--color-error);
}

.review-item__explanation {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  padding: var(--space-3);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

/* ── Actions ── */
.results-actions {
  display: flex;
  justify-content: center;
  gap: var(--space-3);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .score-card {
    flex-direction: column;
    text-align: center;
  }

  .results-actions {
    flex-direction: column;
  }
}
</style>
