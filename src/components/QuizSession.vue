<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'

const props = defineProps({
  questions: { type: Array, default: () => [] },
  currentIndex: { type: Number, default: 0 },
  answers: { type: Object, default: () => ({}) },
  progress: { type: Number, default: 0 },
  answeredCount: { type: Number, default: 0 },
  unansweredCount: { type: Number, default: 0 },
  submitting: { type: Boolean, default: false },
})

const emit = defineEmits(['select-answer', 'go-to', 'next', 'previous', 'submit'])

const showSubmitConfirm = ref(false)

const currentQuestion = computed(() => props.questions[props.currentIndex] ?? null)

const hasAllAnswered = computed(() => props.unansweredCount === 0)

// Category labels
const categoryLabels = {
  definition: '📖 Definition',
  concept: '💡 Concept',
  formula: '📐 Formula',
  process: '🔄 Process',
  fact: '📌 Fact',
  relationship: '🔗 Relationship',
}

// Keyboard navigation
function handleKeydown(e) {
  // Ignore if modifier keys are pressed (Ctrl, Alt, Meta)
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.key === 'ArrowRight' || e.key === 'n') {
    e.preventDefault()
    emit('next')
  } else if (e.key === 'ArrowLeft' || e.key === 'p') {
    e.preventDefault()
    emit('previous')
  } else if (e.key >= '1' && e.key <= '4') {
    const idx = parseInt(e.key) - 1
    if (currentQuestion.value && idx < (currentQuestion.value.options?.length || 0)) {
      emit('select-answer', currentQuestion.value.id, idx)
    }
  } else if (e.key === 'Enter' && hasAllAnswered.value) {
    showSubmitConfirm.value = true
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})

function selectOption(index) {
  emit('select-answer', currentQuestion.value.id, index)
}

function handleSubmit() {
  showSubmitConfirm.value = true
}

function confirmSubmit() {
  showSubmitConfirm.value = false
  emit('submit')
}
</script>

<template>
  <div class="quiz-session">
    <!-- Practice notice -->
    <div class="quiz-notice">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5" />
        <path d="M8 5v3.5M8 10.5h.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
      </svg>
      Practice questions — not actual exam questions
    </div>

    <!-- Progress -->
    <div class="quiz-progress">
      <div class="quiz-progress__info">
        <span class="quiz-progress__count">
          Question {{ currentIndex + 1 }} of {{ questions.length }}
        </span>
        <span class="quiz-progress__answered">
          {{ answeredCount }} answered
        </span>
      </div>
      <div class="quiz-progress__bar">
        <div class="quiz-progress__fill" :style="{ width: ((currentIndex + 1) / questions.length * 100) + '%' }" />
      </div>
    </div>

    <!-- Question navigator dots -->
    <div class="quiz-navigator">
      <button
        v-for="(q, i) in questions"
        :key="q.id"
        :class="[
          'quiz-dot',
          {
            'quiz-dot--current': i === currentIndex,
            'quiz-dot--answered': answers[q.id] !== undefined,
          }
        ]"
        @click="emit('go-to', i)"
        :aria-label="`Question ${i + 1}`"
      >
        {{ i + 1 }}
      </button>
    </div>

    <!-- Current question -->
    <div v-if="currentQuestion" class="quiz-question">
      <div class="quiz-question__header">
        <span class="quiz-question__number">Q{{ currentIndex + 1 }}</span>
        <span class="quiz-question__category">
          {{ categoryLabels[currentQuestion.category] || 'Question' }}
        </span>
      </div>

      <h3 class="quiz-question__text">{{ currentQuestion.question }}</h3>

      <!-- Options -->
      <div class="quiz-options">
        <button
          v-for="(option, i) in (currentQuestion.options || [])"
          :key="i"
          :class="[
            'quiz-option',
            { 'quiz-option--selected': answers[currentQuestion.id] === i }
          ]"
          @click="selectOption(i)"
        >
          <span class="quiz-option__letter">{{ ['A', 'B', 'C', 'D'][i] }}</span>
          <span class="quiz-option__text">{{ option }}</span>
          <span v-if="answers[currentQuestion.id] === i" class="quiz-option__check">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 8l3 3 5-5"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
        </button>
      </div>
    </div>

    <!-- Navigation -->
    <div class="quiz-nav">
      <button
        class="quiz-nav__btn"
        :disabled="currentIndex === 0"
        @click="emit('previous')"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 4L6 8l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        Previous
      </button>

      <button
        v-if="currentIndex < questions.length - 1"
        class="quiz-nav__btn quiz-nav__btn--primary"
        @click="emit('next')"
      >
        Next
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <BaseButton
        v-else
        variant="primary"
        :disabled="submitting"
        @click="handleSubmit"
      >
        {{ submitting ? 'Submitting...' : 'Submit Quiz' }}
      </BaseButton>
    </div>

    <!-- Keyboard hint -->
    <div class="quiz-shortcuts">
      <span>← → navigate</span>
      <span>1-4 select answer</span>
      <span>Enter submit</span>
    </div>

    <!-- Submit confirmation -->
    <ConfirmationDialog
      v-model="showSubmitConfirm"
      title="Submit quiz?"
      :message="unansweredCount > 0
        ? `You have ${unansweredCount} unanswered question${unansweredCount > 1 ? 's' : ''}. Submit anyway?`
        : 'Ready to submit your quiz?'"
      confirm-label="Submit"
      variant="primary"
      @confirm="confirmSubmit"
    />
  </div>
</template>

<style scoped>
.quiz-session {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 680px;
  margin: 0 auto;
}

/* ── Notice ── */
.quiz-notice {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  text-align: center;
  justify-content: center;
}

/* ── Progress ── */
.quiz-progress {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.quiz-progress__info {
  display: flex;
  justify-content: space-between;
}

.quiz-progress__count {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.quiz-progress__answered {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.quiz-progress__bar {
  height: 4px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.quiz-progress__fill {
  height: 100%;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  transition: width var(--duration-normal) var(--ease-out);
}

/* ── Navigator dots ── */
.quiz-navigator {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
  max-width: 100%;
  overflow-x: auto;
}

.quiz-dot {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  background-color: var(--color-bg-subtle);
  border: 1px solid transparent;
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.quiz-dot--current {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.quiz-dot--answered {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  border-color: var(--color-primary);
}

.quiz-dot--answered.quiz-dot--current {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
}

/* ── Question ── */
.quiz-question {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.quiz-question__header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.quiz-question__number {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.quiz-question__category {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.quiz-question__text {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  line-height: var(--line-height-relaxed);
}

/* ── Options ── */
.quiz-options {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.quiz-option {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  text-align: left;
}

.quiz-option:hover {
  border-color: var(--color-primary);
  background-color: var(--color-bg-subtle);
}

.quiz-option--selected {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.quiz-option__letter {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  background-color: var(--color-bg-subtle);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.quiz-option--selected .quiz-option__letter {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.quiz-option__text {
  flex: 1;
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.quiz-option__check {
  color: var(--color-primary);
  flex-shrink: 0;
}

/* ── Navigation ── */
.quiz-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-3);
}

.quiz-nav__btn {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.quiz-nav__btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-text);
}

.quiz-nav__btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.quiz-nav__btn--primary {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.quiz-nav__btn--primary:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

/* ── Shortcuts ── */
.quiz-shortcuts {
  display: flex;
  justify-content: center;
  gap: var(--space-4);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .quiz-navigator {
    justify-content: center;
    overflow-x: auto;
    flex-wrap: nowrap;
    padding-bottom: var(--space-1);
  }

  .quiz-shortcuts {
    display: none;
  }

  .quiz-option {
    min-height: var(--touch-target-md);
  }

  .quiz-nav {
    flex-direction: column;
    gap: var(--space-2);
  }

  .quiz-nav__btn {
    width: 100%;
    justify-content: center;
    min-height: var(--touch-target-md);
  }
}
</style>
