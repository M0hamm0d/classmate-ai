<script setup>
import { computed } from 'vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'

const props = defineProps({
  courses: { type: Array, default: () => [] },
  generating: { type: Boolean, default: false },
  examName: { type: String, default: '' },
  examDate: { type: String, default: '' },
  courseIds: { type: Array, default: () => [] },
  dailyHours: { type: Number, default: 2.0 },
  studyDays: { type: Array, default: () => [] },
  preferredTime: { type: String, default: 'any' },
})

const emit = defineEmits([
  'update:examName',
  'update:examDate',
  'update:courseIds',
  'update:dailyHours',
  'update:studyDays',
  'update:preferredTime',
  'generate',
])

const dayOptions = [
  { value: 'monday', label: 'Mon' },
  { value: 'tuesday', label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday', label: 'Thu' },
  { value: 'friday', label: 'Fri' },
  { value: 'saturday', label: 'Sat' },
  { value: 'sunday', label: 'Sun' },
]

const timeOptions = [
  { value: 'any', label: 'Any time' },
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
]

const hoursOptions = [
  { value: 1.0, label: '1 hour' },
  { value: 1.5, label: '1.5 hours' },
  { value: 2.0, label: '2 hours' },
  { value: 2.5, label: '2.5 hours' },
  { value: 3.0, label: '3 hours' },
  { value: 4.0, label: '4 hours' },
]

const courseOptions = computed(() =>
  props.courses.map((c) => ({
    value: c.id,
    label: c.code ? `${c.code}: ${c.name}` : c.name,
  }))
)

const daysUntilExam = computed(() => {
  if (!props.examDate) return null
  const exam = new Date(props.examDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.max(0, Math.ceil((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)))
})

const isValid = computed(() =>
  props.examName.trim() &&
  props.examDate &&
  props.courseIds.length > 0 &&
  daysUntilExam.value > 0
)

function toggleDay(day) {
  const days = [...props.studyDays]
  const idx = days.indexOf(day)
  if (idx >= 0) {
    days.splice(idx, 1)
  } else {
    days.push(day)
  }
  emit('update:studyDays', days)
}

function toggleCourse(courseId) {
  const ids = [...props.courseIds]
  const idx = ids.indexOf(courseId)
  if (idx >= 0) {
    ids.splice(idx, 1)
  } else {
    ids.push(courseId)
  }
  emit('update:courseIds', ids)
}

function selectAllDays() {
  emit('update:studyDays', dayOptions.map((d) => d.value))
}

function selectWeekdays() {
  emit('update:studyDays', ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'])
}

function selectAllCourses() {
  emit(
    'update:courseIds',
    props.courses.map((c) => c.id)
  )
}
</script>

<template>
  <BaseCard padding="lg">
    <div class="generator">
      <h3 class="generator__title">Create Study Plan</h3>
      <p class="generator__subtitle">
        Tell us about your upcoming exam and we'll create a personalized plan.
      </p>

      <!-- Exam Details -->
      <div class="generator__section">
        <label class="generator__label">Exam / Test Name</label>
        <BaseInput
          :model-value="examName"
          placeholder="e.g., Final Exam, Midterm, Chapter 5 Test"
          @update:model-value="emit('update:examName', $event)"
        />
      </div>

      <div class="generator__row">
        <div class="generator__section generator__section--half">
          <label class="generator__label">Exam Date</label>
          <BaseInput
            type="date"
            :model-value="examDate"
            :min="new Date().toISOString().split('T')[0]"
            @update:model-value="emit('update:examDate', $event)"
          />
          <span v-if="daysUntilExam !== null" class="generator__hint">
            {{ daysUntilExam }} days from now
          </span>
        </div>

        <div class="generator__section generator__section--half">
          <label class="generator__label">Study Hours per Day</label>
          <BaseSelect
            :model-value="dailyHours"
            :options="hoursOptions"
            @update:model-value="emit('update:dailyHours', Number($event))"
          />
        </div>
      </div>

      <!-- Courses -->
      <div class="generator__section">
        <div class="generator__label-row">
          <label class="generator__label">Courses to Study</label>
          <button
            v-if="courses.length > 1"
            class="generator__link"
            @click="selectAllCourses"
          >
            Select all
          </button>
        </div>

        <div v-if="courses.length === 0" class="generator__empty">
          No courses yet. Add courses first.
        </div>

        <div v-else class="generator__chips">
          <button
            v-for="course in courses"
            :key="course.id"
            :class="['chip', { 'chip--selected': courseIds.includes(course.id) }]"
            @click="toggleCourse(course.id)"
          >
            {{ course.code ? `${course.code}` : course.name }}
          </button>
        </div>
      </div>

      <!-- Study Days -->
      <div class="generator__section">
        <div class="generator__label-row">
          <label class="generator__label">Study Days</label>
          <div class="generator__link-group">
            <button class="generator__link" @click="selectAllDays">All</button>
            <span class="generator__link-sep">·</span>
            <button class="generator__link" @click="selectWeekdays">Weekdays</button>
          </div>
        </div>

        <div class="generator__days">
          <button
            v-for="day in dayOptions"
            :key="day.value"
            :class="['day-btn', { 'day-btn--selected': studyDays.includes(day.value) }]"
            @click="toggleDay(day.value)"
          >
            {{ day.label }}
          </button>
        </div>
      </div>

      <!-- Preferred Time -->
      <div class="generator__section">
        <label class="generator__label">Preferred Study Time</label>
        <div class="generator__time-options">
          <button
            v-for="opt in timeOptions"
            :key="opt.value"
            :class="['time-btn', { 'time-btn--selected': preferredTime === opt.value }]"
            @click="emit('update:preferredTime', opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <!-- Generate -->
      <div class="generator__actions">
        <BaseButton
          variant="primary"
          size="lg"
          :disabled="!isValid || generating"
          :loading="generating"
          @click="emit('generate')"
        >
          {{ generating ? 'Generating plan...' : 'Generate Study Plan' }}
        </BaseButton>
      </div>

      <p class="generator__disclaimer">
        This is an AI-generated recommendation. Review and adjust the plan to fit your needs.
      </p>
    </div>
  </BaseCard>
</template>

<style scoped>
.generator {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.generator__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.generator__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: calc(-1 * var(--space-2));
}

.generator__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.generator__section--half {
  flex: 1;
}

.generator__row {
  display: flex;
  gap: var(--space-4);
}

.generator__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.generator__label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.generator__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.generator__link {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
  background: none;
  border: none;
  cursor: pointer;
}

.generator__link:hover {
  text-decoration: underline;
}

.generator__link-group {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.generator__link-sep {
  color: var(--color-border);
}

.generator__empty {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  padding: var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
  text-align: center;
}

.generator__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.chip {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.chip:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.chip--selected {
  background-color: var(--color-primary-light);
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.generator__days {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.day-btn {
  width: 48px;
  height: 40px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.day-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.day-btn--selected {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.generator__time-options {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.time-btn {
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

.time-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.time-btn--selected {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.generator__actions {
  padding-top: var(--space-2);
}

.generator__disclaimer {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  text-align: center;
}

@media (max-width: 640px) {
  .generator__row {
    flex-direction: column;
  }

  .generator__days {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: var(--space-1);
  }

  .day-btn {
    width: 100%;
  }
}
</style>
