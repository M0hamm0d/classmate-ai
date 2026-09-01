<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useReminders } from '@/composables/useReminders'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import { supabase } from '@/lib/supabase'
import ReminderSettings from '@/components/ReminderSettings.vue'
import PrivacyControls from '@/components/PrivacyControls.vue'

const router = useRouter()
const auth = useAuthStore()

// ── Dynamic stats ──
const statsLoading = ref(true)
const stats = ref({ courses: 0, lectures: 0, flashcards: 0, studyTime: '0h' })

async function fetchStats() {
  statsLoading.value = true
  try {
    const [coursesRes, lecturesRes, flashcardsRes] = await Promise.all([
      supabase.from('courses').select('id', { count: 'exact', head: true }).eq('user_id', auth.userId),
      supabase.from('lectures').select('id, duration_seconds').eq('user_id', auth.userId),
      supabase.from('flashcards').select('id', { count: 'exact', head: true }).eq('user_id', auth.userId),
    ])

    const totalMinutes = (lecturesRes.data ?? []).reduce((sum, l) => sum + (l.duration_seconds ?? 0), 0) / 60
    const hours = Math.floor(totalMinutes / 60)
    const mins = Math.round(totalMinutes % 60)

    stats.value = {
      courses: coursesRes.count ?? 0,
      lectures: lecturesRes.data?.length ?? 0,
      flashcards: flashcardsRes.count ?? 0,
      studyTime: hours > 0 ? `${hours}h ${mins}m` : `${mins}m`,
    }
  } catch {
    // Stats are non-critical — keep defaults
  } finally {
    statsLoading.value = false
  }
}

const activeTab = ref('profile')

const tabs = [
  { id: 'profile', label: 'Profile' },
  { id: 'settings', label: 'Settings' },
]

const profile = ref({
  name: auth.user?.user_metadata?.full_name ?? '',
  email: auth.userEmail ?? '',
  university: '',
  major: '',
  year: '',
})

const userInitials = computed(() => {
  return (auth.userEmail ?? 'U').substring(0, 2).toUpperCase()
})

const settings = ref({
  emailNotifications: true,
  weeklyDigest: true,
  autoTranscribe: true,
})

async function handleSignOut() {
  await auth.signOut()
  router.push('/login')
}

const {
  preferences: reminderPrefs,
  loading: reminderLoading,
  notificationPermission,
  fetchPreferences: fetchReminderPrefs,
  updatePreferences: updateReminderPrefs,
  requestNotificationPermission,
} = useReminders()

onMounted(() => {
  fetchReminderPrefs()
  fetchStats()
})

async function handleReminderUpdate(updates) {
  await updateReminderPrefs(updates)
}
</script>

<template>
  <AppLayout>
    <PageHeader title="Profile" description="Manage your account and preferences." />

    <BaseTabs v-model="activeTab" :tabs="tabs" />

    <div class="tab-content">
      <!-- Profile Tab -->
      <div v-if="activeTab === 'profile'">
        <BaseCard padding="lg">
          <div class="profile-section">
            <div class="profile-header">
              <div class="profile-avatar">{{ userInitials }}</div>
              <div class="profile-identity">
                <h3 class="profile-name">{{ profile.name }}</h3>
                <p class="profile-email">{{ profile.email }}</p>
              </div>
            </div>

            <div class="profile-form">
              <div class="form-row">
                <BaseInput v-model="profile.name" label="Full Name" />
                <BaseInput v-model="profile.email" label="Email" type="email" />
              </div>
              <div class="form-row">
                <BaseInput v-model="profile.university" label="University" />
                <BaseInput v-model="profile.major" label="Major" />
              </div>
              <div class="form-row">
                <BaseInput v-model="profile.year" label="Year" />
              </div>
              <div class="form-actions">
                <BaseButton variant="primary">Save Changes</BaseButton>
                <BaseButton variant="ghost">Cancel</BaseButton>
              </div>
            </div>
          </div>
        </BaseCard>

        <!-- Stats -->
        <div class="stats-section">
          <h3 class="section-title">Your Stats</h3>
          <div v-if="statsLoading" class="stats-loading">
            <span class="stats-loading__text">Loading stats…</span>
          </div>
          <div v-else-if="stats.courses === 0 && stats.lectures === 0" class="stats-empty">
            <p class="stats-empty__text">Start recording lectures and adding courses to see your stats here.</p>
          </div>
          <div v-else class="profile-stats">
            <div class="profile-stat">
              <span class="profile-stat__value">{{ stats.courses }}</span>
              <span class="profile-stat__label">Courses</span>
            </div>
            <div class="profile-stat">
              <span class="profile-stat__value">{{ stats.lectures }}</span>
              <span class="profile-stat__label">Lectures</span>
            </div>
            <div class="profile-stat">
              <span class="profile-stat__value">{{ stats.flashcards }}</span>
              <span class="profile-stat__label">Flashcards</span>
            </div>
            <div class="profile-stat">
              <span class="profile-stat__value">{{ stats.studyTime }}</span>
              <span class="profile-stat__label">Study Time</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Settings Tab -->
      <div v-else-if="activeTab === 'settings'">
        <BaseCard padding="lg">
          <h3 class="settings-title">Notifications</h3>
          <div class="settings-list">
            <label class="setting-item">
              <div class="setting-item__info">
                <span class="setting-item__label">Email Notifications</span>
                <span class="setting-item__desc"
                  >Receive email alerts for new lecture summaries</span
                >
              </div>
              <input type="checkbox" v-model="settings.emailNotifications" class="setting-toggle" />
            </label>
            <label class="setting-item">
              <div class="setting-item__info">
                <span class="setting-item__label">Weekly Digest</span>
                <span class="setting-item__desc">Get a weekly summary of your study activity</span>
              </div>
              <input type="checkbox" v-model="settings.weeklyDigest" class="setting-toggle" />
            </label>
            <label class="setting-item">
              <div class="setting-item__info">
                <span class="setting-item__label">Auto-Transcribe</span>
                <span class="setting-item__desc">Automatically transcribe uploaded audio</span>
              </div>
              <input type="checkbox" v-model="settings.autoTranscribe" class="setting-toggle" />
            </label>
          </div>
        </BaseCard>

        <div class="mt-4">
          <ReminderSettings
            :preferences="reminderPrefs"
            :loading="reminderLoading"
            :notification-permission="notificationPermission"
            @update="handleReminderUpdate"
            @request-permission="requestNotificationPermission"
          />
        </div>

        <div class="mt-4">
          <PrivacyControls />
        </div>

        <BaseCard padding="lg" class="mt-4">
          <h3 class="settings-title">Session</h3>
          <p class="danger-desc">Sign out of your ClassMate account on this device.</p>
          <BaseButton variant="secondary" size="sm" @click="handleSignOut">Sign Out</BaseButton>
        </BaseCard>

        <BaseCard padding="lg" class="mt-4">
          <h3 class="settings-title">Danger Zone</h3>
          <p class="danger-desc">Permanently delete your account and all associated data.</p>
          <BaseButton variant="danger" size="sm">Delete Account</BaseButton>
        </BaseCard>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.tab-content {
  padding-top: var(--space-6);
}

.profile-header {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.profile-avatar {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  flex-shrink: 0;
}

.profile-name {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
}

.profile-email {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

@media (max-width: 640px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}

.form-actions {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.stats-section {
  margin-top: var(--space-6);
}

.stats-loading {
  display: flex;
  justify-content: center;
  padding: var(--space-6);
}

.stats-loading__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

.stats-empty {
  padding: var(--space-4);
  text-align: center;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-lg);
}

.stats-empty__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

.section-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--space-4);
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-4);
}

@media (max-width: 640px) {
  .profile-stats {
    grid-template-columns: repeat(2, 1fr);
  }
}

.profile-stat {
  text-align: center;
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.profile-stat__value {
  display: block;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.profile-stat__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  margin-top: var(--space-1);
}

.settings-title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--space-4);
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--color-border-light);
  cursor: pointer;
}

.setting-item:last-child {
  border-bottom: none;
}

.setting-item__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  display: block;
}

.setting-item__desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-top: 2px;
}

.setting-toggle {
  width: 40px;
  height: 22px;
  appearance: none;
  background-color: var(--color-border);
  border-radius: var(--radius-full);
  position: relative;
  cursor: pointer;
  transition: background-color var(--transition-fast);
  flex-shrink: 0;
}

.setting-toggle::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  background-color: white;
  border-radius: 50%;
  transition: transform var(--transition-fast);
}

.setting-toggle:checked {
  background-color: var(--color-primary);
}

.setting-toggle:checked::after {
  transform: translateX(18px);
}

.danger-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-4);
}

.mt-4 {
  margin-top: var(--space-4);
}
</style>
