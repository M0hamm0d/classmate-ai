<script setup>
import { computed } from 'vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'

const props = defineProps({
  preferences: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  notificationPermission: { type: String, default: 'denied' },
})

const emit = defineEmits([
  'update',
  'request-permission',
])

const reminderTypes = [
  {
    key: 'lecture_review',
    label: 'Lecture Review',
    description: 'Remind me to review lectures I haven\'t studied recently',
    icon: '📖',
  },
  {
    key: 'quiz_completion',
    label: 'Quiz Retake',
    description: 'Remind me to retake quizzes where I scored low',
    icon: '❓',
  },
  {
    key: 'flashcard_review',
    label: 'Flashcard Review',
    description: 'Remind me about flashcards marked as difficult',
    icon: '🃏',
  },
  {
    key: 'study_session',
    label: 'Study Sessions',
    description: 'Remind me about upcoming study plan sessions',
    icon: '📅',
  },
]

function toggleType(key) {
  if (!props.preferences) return
  emit('update', { [key]: !props.preferences[key] })
}

function toggleBrowserNotifications() {
  if (props.notificationPermission !== 'granted') {
    emit('request-permission')
  } else {
    emit('update', { browser_notifications: !props.preferences.browser_notifications })
  }
}

function updateQuietStart(e) {
  emit('update', { quiet_hours_start: e.target.value })
}

function updateQuietEnd(e) {
  emit('update', { quiet_hours_end: e.target.value })
}

function updateDaysBefore(e) {
  emit('update', { reminder_days_before: parseInt(e.target.value) || 1 })
}
</script>

<template>
  <BaseCard padding="lg">
    <div class="reminder-settings">
      <h3 class="reminder-settings__title">Study Reminders</h3>
      <p class="reminder-settings__subtitle">
        Get notified about what matters. No spam — only useful reminders.
      </p>

      <!-- Loading -->
      <div v-if="loading" class="reminder-settings__loading">
        <LoadingSpinner size="sm" />
      </div>

      <template v-else-if="preferences">
        <!-- Reminder Types -->
        <div class="reminder-section">
          <h4 class="reminder-section__title">What to remind me about</h4>
          <div class="reminder-list">
            <label
              v-for="type in reminderTypes"
              :key="type.key"
              class="reminder-item"
            >
              <div class="reminder-item__info">
                <span class="reminder-item__icon">{{ type.icon }}</span>
                <div class="reminder-item__text">
                  <span class="reminder-item__label">{{ type.label }}</span>
                  <span class="reminder-item__desc">{{ type.description }}</span>
                </div>
              </div>
              <input
                type="checkbox"
                :checked="preferences[type.key]"
                class="reminder-toggle"
                @change="toggleType(type.key)"
              />
            </label>
          </div>
        </div>

        <!-- Delivery -->
        <div class="reminder-section">
          <h4 class="reminder-section__title">How to notify me</h4>
          <div class="reminder-list">
            <!-- In-app -->
            <label class="reminder-item">
              <div class="reminder-item__info">
                <span class="reminder-item__icon">🔔</span>
                <div class="reminder-item__text">
                  <span class="reminder-item__label">In-app notifications</span>
                  <span class="reminder-item__desc">Show reminders inside ClassMate</span>
                </div>
              </div>
              <input
                type="checkbox"
                :checked="preferences.in_app_notifications"
                class="reminder-toggle"
                @change="emit('update', { in_app_notifications: !preferences.in_app_notifications })"
              />
            </label>

            <!-- Browser -->
            <label class="reminder-item">
              <div class="reminder-item__info">
                <span class="reminder-item__icon">🌐</span>
                <div class="reminder-item__text">
                  <span class="reminder-item__label">Browser notifications</span>
                  <span class="reminder-item__desc">
                    <template v-if="notificationPermission === 'granted'">
                      Push notifications on your desktop
                    </template>
                    <template v-else-if="notificationPermission === 'denied'">
                      Blocked by browser — enable in browser settings
                    </template>
                    <template v-else>
                      Click to enable browser push notifications
                    </template>
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                :checked="preferences.browser_notifications"
                :disabled="notificationPermission === 'denied'"
                class="reminder-toggle"
                @change="toggleBrowserNotifications"
              />
            </label>
          </div>
        </div>

        <!-- Timing -->
        <div class="reminder-section">
          <h4 class="reminder-section__title">When to remind me</h4>

          <div class="timing-grid">
            <div class="timing-item">
              <label class="timing-label">Quiet hours start</label>
              <input
                type="time"
                :value="preferences.quiet_hours_start"
                class="timing-input"
                @change="updateQuietStart"
              />
            </div>
            <div class="timing-item">
              <label class="timing-label">Quiet hours end</label>
              <input
                type="time"
                :value="preferences.quiet_hours_end"
                class="timing-input"
                @change="updateQuietEnd"
              />
            </div>
            <div class="timing-item">
              <label class="timing-label">Exam reminder (days before)</label>
              <select
                :value="preferences.reminder_days_before"
                class="timing-select"
                @change="updateDaysBefore"
              >
                <option :value="1">1 day</option>
                <option :value="2">2 days</option>
                <option :value="3">3 days</option>
                <option :value="5">5 days</option>
                <option :value="7">7 days</option>
              </select>
            </div>
          </div>
        </div>
      </template>
    </div>
  </BaseCard>
</template>

<style scoped>
.reminder-settings {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.reminder-settings__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.reminder-settings__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: calc(-1 * var(--space-2));
}

.reminder-settings__loading {
  display: flex;
  justify-content: center;
  padding: var(--space-8);
}

.reminder-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.reminder-section__title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
}

.reminder-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.reminder-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--color-border-light);
  cursor: pointer;
}

.reminder-item:last-child {
  border-bottom: none;
}

.reminder-item__info {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.reminder-item__icon {
  font-size: var(--font-size-lg);
  flex-shrink: 0;
}

.reminder-item__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.reminder-item__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.reminder-item__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-top: 1px;
}

.reminder-toggle {
  width: 40px;
  height: 22px;
  appearance: none;
  background-color: var(--color-border);
  border-radius: var(--radius-full);
  position: relative;
  cursor: pointer;
  transition: background-color var(--duration-fast) ease;
  flex-shrink: 0;
}

.reminder-toggle::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  background-color: white;
  border-radius: 50%;
  transition: transform var(--duration-fast) ease;
}

.reminder-toggle:checked {
  background-color: var(--color-primary);
}

.reminder-toggle:checked::after {
  transform: translateX(18px);
}

.reminder-toggle:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Timing */
.timing-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
}

.timing-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.timing-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.timing-input,
.timing-select {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background-color: var(--color-bg-white);
}

.timing-input:focus,
.timing-select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-focus-ring);
}

@media (max-width: 640px) {
  .timing-grid {
    grid-template-columns: 1fr;
  }
}
</style>
