<script setup>
import { onMounted, ref, computed } from 'vue'
import { useReminders } from '@/composables/useReminders'
import AppLayout from '@/components/layout/AppLayout.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ReminderSettings from '@/components/ReminderSettings.vue'

const {
  preferences,
  reminders,
  allReminders,
  loading,
  generating,
  error,
  notificationPermission,
  dueReminders,
  upcomingReminders,
  historyReminders,
  dismissedReminders,
  completedReminders,
  fetchPreferences,
  fetchReminders,
  fetchAllReminders,
  generateReminders,
  updatePreferences,
  dismissReminder,
  completeReminder,
  deleteReminder,
  dismissAll,
  requestNotificationPermission,
  typeIcon,
  typeLabel,
  timeUntil,
  formatDate,
} = useReminders()

const activeTab = ref('active')
const tabs = [
  { id: 'active', label: 'Active' },
  { id: 'history', label: 'History' },
  { id: 'settings', label: 'Settings' },
]

const filterType = ref('')
const showDeleteConfirm = ref(false)
const deleteTarget = ref(null)

onMounted(async () => {
  await Promise.all([fetchPreferences(), fetchReminders(), fetchAllReminders()])
})

async function handleGenerate() {
  await generateReminders()
  await fetchAllReminders()
}

function confirmDelete(reminder) {
  deleteTarget.value = reminder
  showDeleteConfirm.value = true
}

async function handleDeleteConfirm() {
  if (deleteTarget.value) {
    await deleteReminder(deleteTarget.value.id)
    showDeleteConfirm.value = false
    deleteTarget.value = null
  }
}

const filteredHistory = computed(() => {
  let result = [...historyReminders.value]
  if (filterType.value) {
    result = result.filter((r) => r.reminder_type === filterType.value)
  }
  return result
})

const activeCount = computed(() => reminders.value.length)
const historyCount = computed(() => historyReminders.value.length)
</script>

<template>
  <AppLayout>
    <!-- Header -->
    <div class="reminders-header">
      <div>
        <h1 class="reminders-header__title">Reminders</h1>
        <p class="reminders-header__subtitle">
          Stay on top of your study activities.
        </p>
      </div>
      <BaseButton
        variant="primary"
        size="sm"
        :disabled="generating"
        :loading="generating"
        @click="handleGenerate"
      >
        {{ generating ? 'Generating...' : 'Check for reminders' }}
      </BaseButton>
    </div>

    <!-- Tabs -->
    <div class="reminders-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        :class="['tab-btn', { 'tab-btn--active': activeTab === tab.id }]"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
        <span v-if="tab.id === 'active' && activeCount > 0" class="tab-count">{{ activeCount }}</span>
        <span v-if="tab.id === 'history' && historyCount > 0" class="tab-count">{{ historyCount }}</span>
      </button>
    </div>

    <!-- ══════ Active Tab ══════ -->
    <template v-if="activeTab === 'active'">
      <!-- Error -->
      <ErrorState
        v-if="error && !loading"
        title="Couldn't load reminders"
        :description="error.includes('Failed to fetch') ? 'Check your connection and try again.' : error"
      >
        <template #action>
          <BaseButton variant="primary" @click="fetchReminders">Try again</BaseButton>
        </template>
      </ErrorState>

      <!-- Loading -->
      <div v-else-if="loading" class="reminders-loading">
        <LoadingSpinner size="md" />
      </div>

      <!-- Due reminders -->
      <template v-else>
        <div v-if="dueReminders.length > 0" class="reminder-section">
          <h2 class="reminder-section__title">
            Due Now
            <span class="reminder-section__badge">{{ dueReminders.length }}</span>
          </h2>
          <div class="reminder-list">
            <div
              v-for="reminder in dueReminders"
              :key="reminder.id"
              class="reminder-card reminder-card--due"
            >
              <span class="reminder-card__icon">{{ typeIcon(reminder.reminder_type) }}</span>
              <div class="reminder-card__content">
                <div class="reminder-card__header">
                  <h3 class="reminder-card__title">{{ reminder.title }}</h3>
                  <BaseBadge :variant="reminder.reminder_type === 'study_session' ? 'primary' : 'warning'" size="sm">
                    {{ typeLabel(reminder.reminder_type) }}
                  </BaseBadge>
                </div>
                <p class="reminder-card__desc">{{ reminder.description }}</p>
                <span class="reminder-card__time">{{ timeUntil(reminder.scheduled_for) }}</span>
              </div>
              <div class="reminder-card__actions">
                <BaseButton
                  v-if="reminder.action_route"
                  :to="reminder.action_route"
                  variant="primary"
                  size="sm"
                  @click="completeReminder(reminder.id)"
                >
                  Go
                </BaseButton>
                <BaseButton variant="ghost" size="sm" @click="dismissReminder(reminder.id)">
                  Dismiss
                </BaseButton>
              </div>
            </div>
          </div>
        </div>

        <!-- Upcoming reminders -->
        <div v-if="upcomingReminders.length > 0" class="reminder-section">
          <h2 class="reminder-section__title">Upcoming</h2>
          <div class="reminder-list">
            <div
              v-for="reminder in upcomingReminders"
              :key="reminder.id"
              class="reminder-card"
            >
              <span class="reminder-card__icon">{{ typeIcon(reminder.reminder_type) }}</span>
              <div class="reminder-card__content">
                <div class="reminder-card__header">
                  <h3 class="reminder-card__title">{{ reminder.title }}</h3>
                  <BaseBadge variant="default" size="sm">
                    {{ typeLabel(reminder.reminder_type) }}
                  </BaseBadge>
                </div>
                <p class="reminder-card__desc">{{ reminder.description }}</p>
                <span class="reminder-card__time">{{ timeUntil(reminder.scheduled_for) }}</span>
              </div>
              <div class="reminder-card__actions">
                <BaseButton variant="ghost" size="sm" @click="dismissReminder(reminder.id)">
                  Dismiss
                </BaseButton>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty state -->
        <EmptyState
          v-if="dueReminders.length === 0 && upcomingReminders.length === 0 && !generating"
          title="No active reminders"
          description="Reminders will appear here based on your study activity. Click the button above to check for new reminders."
        >
          <template #icon>🔔</template>
        </EmptyState>
      </template>
    </template>

    <!-- ══════ History Tab ══════ -->
    <template v-if="activeTab === 'history'">
      <!-- Filters -->
      <div v-if="historyReminders.length > 0" class="history-filters">
        <select v-model="filterType" class="filter-select">
          <option value="">All types</option>
          <option value="lecture_review">Lecture Review</option>
          <option value="quiz_completion">Quiz</option>
          <option value="flashcard_review">Flashcards</option>
          <option value="study_session">Study Session</option>
        </select>
        <span class="filter-count">{{ filteredHistory.length }} reminders</span>
      </div>

      <!-- History list -->
      <div v-if="filteredHistory.length > 0" class="reminder-list">
        <div
          v-for="reminder in filteredHistory"
          :key="reminder.id"
          :class="['reminder-card', { 'reminder-card--completed': reminder.is_completed }]"
        >
          <span class="reminder-card__icon">{{ typeIcon(reminder.reminder_type) }}</span>
          <div class="reminder-card__content">
            <div class="reminder-card__header">
              <h3 class="reminder-card__title">{{ reminder.title }}</h3>
              <div class="reminder-card__badges">
                <BaseBadge
                  :variant="reminder.is_completed ? 'success' : 'default'"
                  size="sm"
                >
                  {{ reminder.is_completed ? 'Completed' : 'Dismissed' }}
                </BaseBadge>
                <BaseBadge variant="default" size="sm">
                  {{ typeLabel(reminder.reminder_type) }}
                </BaseBadge>
              </div>
            </div>
            <p class="reminder-card__desc">{{ reminder.description }}</p>
            <span class="reminder-card__time">
              {{ reminder.is_completed ? formatDate(reminder.completed_at) : formatDate(reminder.dismissed_at) }}
            </span>
          </div>
          <div class="reminder-card__actions">
            <BaseButton
              v-if="reminder.action_route"
              :to="reminder.action_route"
              variant="ghost"
              size="sm"
            >
              View
            </BaseButton>
            <BaseButton variant="ghost" size="sm" @click="confirmDelete(reminder)">
              Delete
            </BaseButton>
          </div>
        </div>
      </div>

      <!-- Empty state -->
      <EmptyState
        v-else
        title="No reminder history"
        description="Completed and dismissed reminders will appear here."
      >
        <template #icon>📋</template>
      </EmptyState>
    </template>

    <!-- ══════ Settings Tab ══════ -->
    <template v-if="activeTab === 'settings'">
      <ReminderSettings
        :preferences="preferences"
        :loading="loading"
        :notification-permission="notificationPermission"
        @update="updatePreferences"
        @request-permission="requestNotificationPermission"
      />
    </template>

    <!-- Delete Confirmation -->
    <ConfirmationDialog
      :open="showDeleteConfirm"
      title="Delete reminder?"
      description="This will permanently remove this reminder from your history."
      confirm-text="Delete"
      variant="danger"
      @confirm="handleDeleteConfirm"
      @cancel="showDeleteConfirm = false"
    />
  </AppLayout>
</template>

<style scoped>
/* ── Header ── */
.reminders-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.reminders-header__title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
}

.reminders-header__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
}

/* ── Tabs ── */
.reminders-tabs {
  display: flex;
  gap: var(--space-1);
  margin-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  margin-bottom: -1px;
}

.tab-btn:hover {
  color: var(--color-text);
}

.tab-btn--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
}

.tab-count {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-inverse);
  background-color: var(--color-primary);
  padding: 1px var(--space-2);
  border-radius: var(--radius-full);
  min-width: 18px;
  text-align: center;
}

/* ── Reminder Sections ── */
.reminder-section {
  margin-bottom: var(--space-6);
}

.reminder-section__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-3);
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.reminder-section__badge {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-inverse);
  background-color: var(--color-warning);
  padding: 1px var(--space-2);
  border-radius: var(--radius-full);
  min-width: 18px;
  text-align: center;
}

/* ── Reminder Card ── */
.reminder-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.reminder-card {
  display: flex;
  gap: var(--space-4);
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition: all var(--duration-fast) ease;
}

.reminder-card--due {
  border-color: var(--color-warning);
  background-color: var(--color-warning-light);
}

.reminder-card--completed {
  opacity: 0.6;
}

.reminder-card__icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
  margin-top: 2px;
}

.reminder-card__content {
  flex: 1;
  min-width: 0;
}

.reminder-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-1);
}

.reminder-card__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.reminder-card__badges {
  display: flex;
  gap: var(--space-2);
  flex-shrink: 0;
}

.reminder-card__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.reminder-card__time {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
  margin-top: var(--space-2);
  display: block;
}

.reminder-card__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  flex-shrink: 0;
}

/* ── History Filters ── */
.history-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-4);
}

.filter-select {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background-color: var(--color-bg-white);
}

.filter-select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-focus-ring);
}

.filter-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Loading ── */
.reminders-loading {
  display: flex;
  justify-content: center;
  padding: var(--space-12);
}

/* ══════════════════════════════════════
   RESPONSIVE
   ══════════════════════════════════════ */

@media (max-width: 640px) {
  .reminders-header {
    flex-direction: column;
  }

  .reminders-header__title {
    font-size: var(--font-size-2xl);
  }

  .reminder-card {
    flex-direction: column;
    gap: var(--space-3);
  }

  .reminder-card__actions {
    flex-direction: row;
  }

  .reminder-card__header {
    flex-direction: column;
  }
}
</style>
