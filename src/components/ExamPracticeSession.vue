<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'

const props = defineProps({
  questions: { type: Array, default: () => [] },
  currentIndex: { type: Number, default: 0 },
  showAnswer: { type: Boolean, default: false },
  sessionComplete: { type: Boolean, default: false },
})

const emit = defineEmits(['reveal', 'hide', 'next', 'previous', 'go-to', 'star', 'reset', 'review'])

// Short answer / theory user input
const userAnswer = ref('')
const showModelAnswer = ref(false)

const currentQuestion = computed(() => props.questions[props.currentIndex] ?? null)

const typeLabels = {
  multiple_choice: { label: 'Multiple Choice', icon: '🔘', color: 'primary' },
  short_answer: { label: 'Short Answer', icon: '✍️', color: 'warning' },
  theory: { label: 'Theory / Essay', icon: '📝', color: 'info' },
}

const categoryLabels = {
  definition: '📖 Definition',
  concept: '💡 Concept',
  formula: '📐 Formula',
  process: '🔄 Process',
  fact: '📌 Fact',
  relationship: '🔗 Relationship',
}

// Keyboard
function handleKeydown(e) {
  // Ignore if modifier keys are pressed (Ctrl, Alt, Meta)
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.key === ' ' || e.key === 'Enter') {
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return
    e.preventDefault()
    if (props.showAnswer) {
      emit('next')
    } else {
      emit('reveal')
    }
  } else if (e.key === 'ArrowRight') {
    emit('next')
  } else if (e.key === 'ArrowLeft') {
    emit('previous')
  } else if (e.key === 's') {
    emit('star', currentQuestion.value?.id)
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})

// Reset user answer when question changes
function resetForQuestion() {
  userAnswer.value = ''
  showModelAnswer.value = false
}

function handleReveal() {
  emit('reveal')
}

function handleNext() {
  resetForQuestion()
  emit('next')
}

function handlePrevious() {
  resetForQuestion()
  emit('previous')
}

function handleGoTo(index) {
  resetForQuestion()
  emit('go-to', index)
}
</script>

<template>
  <div class="practice-session">
    <!-- AI-generated practice notice -->
    <div class="practice-notice">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5" />
        <path d="M8 5v3.5M8 10.5h.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
      </svg>
      AI-generated practice — not actual exam questions
    </div>

    <!-- Session complete -->
    <div v-if="sessionComplete" class="session-complete">
      <div class="session-complete__icon">✅</div>
      <h3 class="session-complete__title">Session Complete!</h3>
      <p class="session-complete__desc">
        You've reviewed all {{ questions.length }} practice questions.
      </p>
      <div class="session-complete__actions">
        <BaseButton variant="primary" @click="emit('reset')">Review Again</BaseButton>
        <BaseButton variant="secondary" @click="emit('review')">Back to Questions</BaseButton>
      </div>
    </div>

    <template v-else-if="currentQuestion">
      <!-- Progress -->
      <div class="practice-progress">
        <div class="practice-progress__info">
          <span class="practice-progress__count">
            Question {{ currentIndex + 1 }} of {{ questions.length }}
          </span>
          <div class="practice-progress__badges">
            <BaseBadge :variant="typeLabels[currentQuestion.question_type]?.color || 'default'" size="sm">
              {{ typeLabels[currentQuestion.question_type]?.icon || '❓' }}
              {{ typeLabels[currentQuestion.question_type]?.label || 'Question' }}
            </BaseBadge>
            <span class="practice-progress__category">
              {{ categoryLabels[currentQuestion.category] || '' }}
            </span>
          </div>
        </div>
        <div class="practice-progress__bar">
          <div class="practice-progress__fill" :style="{ width: ((currentIndex + 1) / questions.length * 100) + '%' }" />
        </div>
      </div>

      <!-- Navigator dots -->
      <div class="practice-navigator">
        <button
          v-for="(q, i) in questions"
          :key="q.id"
          :class="['practice-dot', { 'practice-dot--current': i === currentIndex }]"
          @click="handleGoTo(i)"
          :aria-label="`Question ${i + 1}`"
        >
          {{ i + 1 }}
        </button>
      </div>

      <!-- Question -->
      <div class="practice-question">
        <div class="practice-question__header">
          <span class="practice-question__number">Q{{ currentIndex + 1 }}</span>
          <button
            class="star-btn"
            :class="{ 'star-btn--active': currentQuestion.is_starred }"
            @click="emit('star', currentQuestion.id)"
            :aria-label="currentQuestion.is_starred ? 'Unstar' : 'Star'"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" :fill="currentQuestion.is_starred ? 'currentColor' : 'none'">
              <path
                d="M8 1.5l1.85 3.75 4.15.6-3 2.93.71 4.12L8 10.88l-3.71 1.95.71-4.12-3-2.93 4.15-.6L8 1.5z"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </div>

        <h3 class="practice-question__text">{{ currentQuestion.question }}</h3>

        <!-- ═══ Multiple Choice ═══ -->
        <div v-if="currentQuestion.question_type === 'multiple_choice' && showAnswer" class="mc-review">
          <div
            v-for="(opt, i) in (currentQuestion.options || [])"
            :key="i"
            :class="[
              'mc-option',
              {
                'mc-option--correct': opt.startsWith(currentQuestion.correct_answer),
              }
            ]"
          >
            <span class="mc-option__letter">{{ ['A', 'B', 'C', 'D'][i] }}</span>
            <span class="mc-option__text">{{ opt.replace(/^[A-D]\)\s*/, '') }}</span>
            <span v-if="opt.startsWith(currentQuestion.correct_answer)" class="mc-option__icon">✓</span>
          </div>
        </div>

        <!-- ═══ Short Answer ═══ -->
        <div v-if="currentQuestion.question_type === 'short_answer'" class="sa-area">
          <div v-if="!showAnswer" class="sa-input">
            <label class="sa-input__label">Your answer</label>
            <textarea
              v-model="userAnswer"
              class="sa-input__field"
              rows="4"
              placeholder="Write your answer here..."
            />
          </div>
          <div v-else class="sa-model">
            <h4 class="sa-model__title">Model Answer</h4>
            <p class="sa-model__text">{{ currentQuestion.correct_answer }}</p>
          </div>
        </div>

        <!-- ═══ Theory / Essay ═══ -->
        <div v-if="currentQuestion.question_type === 'theory'" class="theory-area">
          <div v-if="!showAnswer" class="sa-input">
            <label class="sa-input__label">Your answer</label>
            <textarea
              v-model="userAnswer"
              class="sa-input__field sa-input__field--tall"
              rows="6"
              placeholder="Write your essay-style answer here..."
            />
          </div>
          <div v-else class="sa-model">
            <h4 class="sa-model__title">Model Answer</h4>
            <p class="sa-model__text">{{ currentQuestion.correct_answer }}</p>
          </div>
        </div>

        <!-- Explanation (shown after reveal) -->
        <div v-if="showAnswer && currentQuestion.explanation" class="practice-explanation">
          <strong>Explanation:</strong> {{ currentQuestion.explanation }}
        </div>

        <!-- Lecture source -->
        <div v-if="currentQuestion.lecture_names" class="practice-source">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <circle cx="6" cy="6" r="5" stroke="currentColor" stroke-width="1.2" />
            <path d="M6 3.5v3l2 1" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
          </svg>
          Source: {{ Array.isArray(currentQuestion.lecture_names) ? currentQuestion.lecture_names.join(', ') : currentQuestion.lecture_names }}
        </div>
      </div>

      <!-- Controls -->
      <div class="practice-controls">
        <button class="nav-btn" :disabled="currentIndex === 0" @click="handlePrevious">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 4L6 8l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          Previous
        </button>

        <div class="practice-controls__center">
          <button
            v-if="!showAnswer"
            class="reveal-btn"
            @click="handleReveal"
          >
            Show Answer
          </button>
          <span v-else class="practice-controls__hint">
            Press Space or → for next
          </span>
        </div>

        <button
          v-if="currentIndex < questions.length - 1"
          class="nav-btn nav-btn--primary"
          @click="handleNext"
        >
          Next
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <button
          v-else
          class="nav-btn nav-btn--primary"
          @click="emit('next')"
        >
          Finish
        </button>
      </div>

      <!-- Shortcuts -->
      <div class="practice-shortcuts">
        <span>Space: reveal/next</span>
        <span>← →: navigate</span>
        <span>S: star</span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.practice-session {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 700px;
  margin: 0 auto;
}

/* ── Notice ── */
.practice-notice {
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

/* ── Session complete ── */
.session-complete {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-12) var(--space-4);
  text-align: center;
  gap: var(--space-3);
}

.session-complete__icon {
  font-size: 48px;
}

.session-complete__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.session-complete__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.session-complete__actions {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

/* ── Progress ── */
.practice-progress {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.practice-progress__info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.practice-progress__count {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.practice-progress__badges {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.practice-progress__category {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.practice-progress__bar {
  height: 4px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.practice-progress__fill {
  height: 100%;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  transition: width var(--duration-normal) var(--ease-out);
}

/* ── Navigator ── */
.practice-navigator {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.practice-dot {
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

.practice-dot--current {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background-color: var(--color-primary-light);
}

/* ── Question ── */
.practice-question {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.practice-question__header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.practice-question__number {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-primary);
}

.star-btn {
  margin-left: auto;
  color: var(--color-text-tertiary);
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--space-1);
  transition: color var(--duration-fast) ease;
}

.star-btn:hover,
.star-btn--active {
  color: var(--color-warning);
}

.practice-question__text {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  line-height: var(--line-height-relaxed);
}

/* ── Multiple Choice ── */
.mc-review {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.mc-option {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
}

.mc-option--correct {
  border-color: var(--color-success);
  background-color: var(--color-success-light);
}

.mc-option__letter {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  background-color: var(--color-bg-subtle);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.mc-option--correct .mc-option__letter {
  background-color: var(--color-success);
  color: var(--color-text-inverse);
}

.mc-option__text {
  flex: 1;
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.mc-option__icon {
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

/* ── Short Answer / Theory ── */
.sa-input {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.sa-input__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.sa-input__field {
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background-color: var(--color-bg-white);
  resize: vertical;
  font-family: inherit;
  line-height: var(--line-height-relaxed);
}

.sa-input__field:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.sa-input__field--tall {
  min-height: 140px;
}

.sa-model {
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-primary);
}

.sa-model__title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-2);
}

.sa-model__text {
  font-size: var(--font-size-sm);
  color: var(--color-text);
  line-height: var(--line-height-relaxed);
  white-space: pre-wrap;
}

/* ── Explanation ── */
.practice-explanation {
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

/* ── Source ── */
.practice-source {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Controls ── */
.practice-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-3);
}

.practice-controls__center {
  display: flex;
  align-items: center;
}

.practice-controls__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.nav-btn {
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

.nav-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-text);
}

.nav-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.nav-btn--primary {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.nav-btn--primary:hover:not(:disabled) {
  background-color: var(--color-primary-dark);
}

.reveal-btn {
  padding: var(--space-2) var(--space-6);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  background-color: var(--color-primary-light);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.reveal-btn:hover {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
}

/* ── Shortcuts ── */
.practice-shortcuts {
  display: flex;
  justify-content: center;
  gap: var(--space-4);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

@media (max-width: 640px) {
  .practice-navigator {
    justify-content: center;
  }

  .practice-shortcuts {
    display: none;
  }

  .practice-controls {
    flex-direction: column;
    gap: var(--space-2);
  }

  .practice-controls__center {
    width: 100%;
    justify-content: center;
  }

  .nav-btn {
    min-height: var(--touch-target-md);
    justify-content: center;
    flex: 1;
  }

  .reveal-btn {
    width: 100%;
    min-height: var(--touch-target-md);
  }

  .session-complete__actions {
    flex-direction: column;
    width: 100%;
  }

  .practice-progress__badges {
    flex-wrap: wrap;
  }
}
</style>
