<script setup>
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'

const props = defineProps({
  difficulty: { type: String, default: 'medium' },
  questionCount: { type: Number, default: 10 },
  generating: { type: Boolean, default: false },
})

const emit = defineEmits(['update:difficulty', 'update:questionCount', 'generate'])

const difficulties = [
  { value: 'easy', label: 'Easy', desc: 'Basic recall and definitions' },
  { value: 'medium', label: 'Medium', desc: 'Understanding and application' },
  { value: 'hard', label: 'Hard', desc: 'Analysis and synthesis' },
  { value: 'mixed', label: 'Mixed', desc: 'Variety of difficulty levels' },
]

const countOptions = [5, 10, 15, 20]
</script>

<template>
  <div class="quiz-setup">
    <div class="quiz-setup__header">
      <h3 class="quiz-setup__title">Practice Quiz</h3>
      <p class="quiz-setup__desc">
        Test your understanding with AI-generated practice questions based on this lecture.
      </p>
      <p class="quiz-setup__note">These are practice questions — not actual exam questions.</p>
    </div>

    <!-- Difficulty -->
    <div class="quiz-setup__section">
      <label class="quiz-setup__label">Difficulty</label>
      <div class="quiz-setup__options">
        <button
          v-for="d in difficulties"
          :key="d.value"
          :class="['quiz-option', { 'quiz-option--active': difficulty === d.value }]"
          @click="emit('update:difficulty', d.value)"
        >
          <span class="quiz-option__label">{{ d.label }}</span>
          <span class="quiz-option__desc">{{ d.desc }}</span>
        </button>
      </div>
    </div>

    <!-- Question count -->
    <div class="quiz-setup__section">
      <label class="quiz-setup__label">Number of questions</label>
      <div class="quiz-setup__counts">
        <button
          v-for="n in countOptions"
          :key="n"
          :class="['count-btn', { 'count-btn--active': questionCount === n }]"
          @click="emit('update:questionCount', n)"
        >
          {{ n }}
        </button>
      </div>
    </div>

    <!-- Generate -->
    <div class="quiz-setup__action">
      <BaseButton
        variant="primary"
        size="lg"
        :disabled="generating"
        @click="emit('generate')"
      >
        {{ generating ? 'Generating questions...' : 'Start Quiz' }}
      </BaseButton>
      <p v-if="generating" class="quiz-setup__generating">
        AI is creating practice questions from your lecture...
      </p>
    </div>
  </div>
</template>

<style scoped>
.quiz-setup {
  max-width: 520px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.quiz-setup__header {
  text-align: center;
}

.quiz-setup__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-2);
}

.quiz-setup__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-2);
}

.quiz-setup__note {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  font-style: italic;
}

.quiz-setup__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.quiz-setup__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.quiz-setup__options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}

.quiz-option {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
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

.quiz-option--active {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.quiz-option__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.quiz-option__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.quiz-setup__counts {
  display: flex;
  gap: var(--space-2);
}

.count-btn {
  width: 56px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.count-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-text);
}

.count-btn--active {
  border-color: var(--color-primary);
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.quiz-setup__action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.quiz-setup__generating {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

@media (max-width: 480px) {
  .quiz-setup__options {
    grid-template-columns: 1fr;
  }

  .quiz-setup__counts {
    flex-wrap: wrap;
  }
}
</style>
