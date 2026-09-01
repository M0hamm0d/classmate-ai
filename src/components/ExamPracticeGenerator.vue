<script setup>
import { ref, computed } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'

const props = defineProps({
  lectures: { type: Array, default: () => [] },
  selectedLectureIds: { type: Array, default: () => [] },
  selectedTypes: { type: Array, default: () => ['multiple_choice', 'short_answer', 'theory'] },
  difficulty: { type: String, default: 'medium' },
  questionCount: { type: Number, default: 10 },
  generating: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:selectedLectureIds',
  'update:selectedTypes',
  'update:difficulty',
  'update:questionCount',
  'generate',
])

const difficulties = [
  { value: 'easy', label: 'Easy', desc: 'Recall & recognition' },
  { value: 'medium', label: 'Medium', desc: 'Understanding & application' },
  { value: 'hard', label: 'Hard', desc: 'Analysis & synthesis' },
  { value: 'mixed', label: 'Mixed', desc: 'Variety of levels' },
]

const questionTypes = [
  { value: 'multiple_choice', label: 'Multiple Choice', icon: '🔘', desc: '4 options, pick one' },
  { value: 'short_answer', label: 'Short Answer', icon: '✍️', desc: 'Brief written response' },
  { value: 'theory', label: 'Theory / Essay', icon: '📝', desc: 'In-depth explanation' },
]

const countOptions = [5, 10, 15, 20]

// Lecture selection
const searchLecture = ref('')

const filteredLectures = computed(() => {
  if (!searchLecture.value.trim()) return props.lectures
  const q = searchLecture.value.toLowerCase()
  return props.lectures.filter((l) => {
    const name = (l.title || '').toLowerCase()
    const course = (l.courses?.code || l.courses?.name || '').toLowerCase()
    return name.includes(q) || course.includes(q)
  })
})

function toggleLecture(id) {
  const current = [...props.selectedLectureIds]
  const idx = current.indexOf(id)
  if (idx === -1) {
    current.push(id)
  } else {
    current.splice(idx, 1)
  }
  emit('update:selectedLectureIds', current)
}

function selectAll() {
  emit('update:selectedLectureIds', filteredLectures.value.map((l) => l.id))
}

function clearAll() {
  emit('update:selectedLectureIds', [])
}

function toggleType(type) {
  const current = [...props.selectedTypes]
  const idx = current.indexOf(type)
  if (idx === -1) {
    current.push(type)
  } else if (current.length > 1) {
    current.splice(idx, 1)
  }
  emit('update:selectedTypes', current)
}

function formatLectureName(lecture) {
  const code = lecture.courses?.code || ''
  const name = lecture.title || 'Untitled'
  return code ? `${code} — ${name}` : name
}

const hasSelection = computed(() => props.selectedLectureIds.length > 0)
const hasTypes = computed(() => props.selectedTypes.length > 0)
const canGenerate = computed(() => hasSelection.value && hasTypes.value && !props.generating)
</script>

<template>
  <div class="generator">
    <div class="generator__header">
      <h3 class="generator__title">Exam Practice Questions</h3>
      <p class="generator__desc">
        Generate AI-powered practice questions from your lectures.
        Select one or more lectures and configure your preferences.
      </p>
      <p class="generator__note">These are AI-generated practice questions — not actual exam questions.</p>
    </div>

    <!-- Lecture selector -->
    <div class="generator__section">
      <div class="generator__section-header">
        <label class="generator__label">Select lectures</label>
        <div class="generator__section-actions">
          <button class="link-btn" @click="selectAll">Select all</button>
          <button class="link-btn" @click="clearAll">Clear</button>
        </div>
      </div>

      <div class="lecture-search">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" class="lecture-search__icon">
          <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.5" />
          <path d="M11 11l3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <input
          v-model="searchLecture"
          class="lecture-search__input"
          placeholder="Search lectures..."
        />
      </div>

      <div class="lecture-list">
        <button
          v-for="lecture in filteredLectures"
          :key="lecture.id"
          :class="['lecture-item', { 'lecture-item--selected': selectedLectureIds.includes(lecture.id) }]"
          @click="toggleLecture(lecture.id)"
        >
          <span class="lecture-item__check">
            <svg v-if="selectedLectureIds.includes(lecture.id)" width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 7l3 3 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <span class="lecture-item__name">{{ formatLectureName(lecture) }}</span>
        </button>

        <div v-if="filteredLectures.length === 0" class="lecture-list__empty">
          No ready lectures found
        </div>
      </div>

      <p v-if="selectedLectureIds.length > 0" class="generator__selection-count">
        {{ selectedLectureIds.length }} lecture{{ selectedLectureIds.length !== 1 ? 's' : '' }} selected
      </p>
    </div>

    <!-- Question types -->
    <div class="generator__section">
      <label class="generator__label">Question types</label>
      <div class="type-grid">
        <button
          v-for="qt in questionTypes"
          :key="qt.value"
          :class="['type-btn', { 'type-btn--active': selectedTypes.includes(qt.value) }]"
          @click="toggleType(qt.value)"
        >
          <span class="type-btn__icon">{{ qt.icon }}</span>
          <span class="type-btn__label">{{ qt.label }}</span>
          <span class="type-btn__desc">{{ qt.desc }}</span>
        </button>
      </div>
    </div>

    <!-- Difficulty -->
    <div class="generator__section">
      <label class="generator__label">Difficulty</label>
      <div class="difficulty-grid">
        <button
          v-for="d in difficulties"
          :key="d.value"
          :class="['diff-btn', { 'diff-btn--active': difficulty === d.value }]"
          @click="emit('update:difficulty', d.value)"
        >
          <span class="diff-btn__label">{{ d.label }}</span>
          <span class="diff-btn__desc">{{ d.desc }}</span>
        </button>
      </div>
    </div>

    <!-- Question count -->
    <div class="generator__section">
      <label class="generator__label">Number of questions</label>
      <div class="count-grid">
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
    <div class="generator__action">
      <BaseButton
        variant="primary"
        size="lg"
        :disabled="!canGenerate"
        @click="emit('generate')"
      >
        {{ generating ? 'Generating...' : `Generate ${questionCount} Questions` }}
      </BaseButton>
      <p v-if="generating" class="generator__generating">
        AI is creating practice questions from your lectures...
      </p>
      <p v-if="!hasSelection" class="generator__hint">Select at least one lecture to generate questions</p>
    </div>
  </div>
</template>

<style scoped>
.generator {
  max-width: 640px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.generator__header {
  text-align: center;
}

.generator__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-2);
}

.generator__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-2);
}

.generator__note {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  font-style: italic;
}

.generator__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.generator__section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.generator__section-actions {
  display: flex;
  gap: var(--space-3);
}

.link-btn {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  background: none;
  border: none;
  cursor: pointer;
  font-weight: var(--font-weight-medium);
}

.link-btn:hover {
  text-decoration: underline;
}

.generator__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.generator__selection-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Lecture search ── */
.lecture-search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
}

.lecture-search__icon {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.lecture-search__input {
  flex: 1;
  border: none;
  outline: none;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background: transparent;
}

/* ── Lecture list ── */
.lecture-list {
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
}

.lecture-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: none;
  border-bottom: 1px solid var(--color-border-light);
  background-color: var(--color-bg-white);
  cursor: pointer;
  text-align: left;
  transition: background-color var(--duration-fast) ease;
}

.lecture-item:last-child {
  border-bottom: none;
}

.lecture-item:hover {
  background-color: var(--color-bg-subtle);
}

.lecture-item--selected {
  background-color: var(--color-primary-light);
}

.lecture-item__check {
  width: 18px;
  height: 18px;
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--color-primary);
  transition: all var(--duration-fast) ease;
}

.lecture-item--selected .lecture-item__check {
  border-color: var(--color-primary);
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.lecture-item__name {
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.lecture-list__empty {
  padding: var(--space-4);
  text-align: center;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Type grid ── */
.type-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-2);
}

.type-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  text-align: center;
}

.type-btn:hover {
  border-color: var(--color-primary);
}

.type-btn--active {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.type-btn__icon {
  font-size: var(--font-size-lg);
}

.type-btn__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.type-btn__desc {
  font-size: 10px;
  color: var(--color-text-tertiary);
}

/* ── Difficulty ── */
.difficulty-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-2);
}

.diff-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  text-align: center;
}

.diff-btn:hover {
  border-color: var(--color-primary);
}

.diff-btn--active {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.diff-btn__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.diff-btn__desc {
  font-size: 10px;
  color: var(--color-text-tertiary);
}

/* ── Count ── */
.count-grid {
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

/* ── Action ── */
.generator__action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.generator__generating,
.generator__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

@media (max-width: 640px) {
  .type-grid,
  .difficulty-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .count-grid {
    flex-wrap: wrap;
  }

  .lecture-item__name {
    font-size: var(--font-size-xs);
  }
}
</style>
