<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useRecording } from '@/composables/useRecording'
import { useAuthStore } from '@/stores/auth'
import { supabase } from '@/lib/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import RecordingConsent from '@/components/RecordingConsent.vue'

const router = useRouter()
const auth = useAuthStore()
const {
  state,
  error,
  durationSeconds,
  isRecording,
  isPaused,
  isUploading,
  isComplete,
  isError,
  isIdle,
  canPauseResume,
  formattedDuration,
  startRecording,
  pauseRecording,
  resumeRecording,
  stopRecording,
  saveRecording,
  cancelRecording,
  reset,
} = useRecording()

// ── Course selection ──
const courses = ref([])
const coursesLoading = ref(true)

const courseOptions = computed(() =>
  courses.value.map((c) => ({
    value: c.id,
    label: c.code ? `${c.code} — ${c.name}` : c.name,
  })),
)

// ── Form ──
const form = reactive({
  courseId: '',
  title: '',
  description: '',
})

const formErrors = reactive({
  courseId: '',
  title: '',
})

// ── Consent ──
const showConsent = ref(false)
const consentRef = ref(null)

// ── Dialogs ──
const showStopConfirm = ref(false)
const showCancelConfirm = ref(false)

// ── Result ──
const savedLectureId = ref(null)

// ── Fetch courses ──
onMounted(async () => {
  coursesLoading.value = true
  const { data } = await supabase
    .from('courses')
    .select('id, name, code')
    .eq('user_id', auth.userId)
    .order('name', { ascending: true })
  courses.value = data ?? []
  coursesLoading.value = false
})

// ── Validation ──
function validateForm() {
  let valid = true
  formErrors.courseId = ''
  formErrors.title = ''

  if (!form.courseId) {
    formErrors.courseId = 'Please select a course'
    valid = false
  }
  if (!form.title.trim()) {
    formErrors.title = 'Lecture title is required'
    valid = false
  }

  return valid
}

// ── Recording flow ──
async function handleStartRecording() {
  if (!validateForm()) return

  // Check consent before first recording
  const consentKey = 'classmate_recording_consent_given'
  if (localStorage.getItem(consentKey) !== 'true') {
    showConsent.value = true
    return
  }

  await startRecording()
}

function handleConsentAcknowledge() {
  showConsent.value = false
  startRecording()
}

function handleConsentCancel() {
  showConsent.value = false
}

function handlePauseResume() {
  if (isPaused.value) {
    resumeRecording()
  } else {
    pauseRecording()
  }
}

function handleStop() {
  showStopConfirm.value = true
}

function confirmStop() {
  showStopConfirm.value = false
  stopRecording()
}

async function handleSave() {
  const result = await saveRecording({
    courseId: form.courseId,
    title: form.title.trim(),
    description: form.description.trim() || null,
  })

  if (result.lectureId) {
    savedLectureId.value = result.lectureId
  }
}

function handleCancelRecording() {
  showCancelConfirm.value = true
}

function confirmCancelRecording() {
  showCancelConfirm.value = false
  cancelRecording()
}

function handleGoToLecture() {
  if (savedLectureId.value) {
    router.push(`/lectures/${savedLectureId.value}`)
  }
}

function handleRecordAnother() {
  savedLectureId.value = null
  form.title = ''
  form.description = ''
  reset()
}

// ── Status label ──
function statusLabel() {
  const map = {
    idle: 'Ready to record',
    requesting: 'Requesting microphone…',
    recording: 'Recording',
    paused: 'Paused',
    stopping: 'Recording complete',
    uploading: 'Uploading…',
    complete: 'Saved',
    error: 'Error',
  }
  return map[state.value] ?? state.value
}

function statusVariant() {
  const map = {
    idle: 'default',
    requesting: 'info',
    recording: 'error',
    paused: 'warning',
    stopping: 'info',
    uploading: 'primary',
    complete: 'success',
    error: 'error',
  }
  return map[state.value] ?? 'default'
}
</script>

<template>
  <AppLayout>
    <PageHeader
      title="Record Lecture"
      description="Capture a lecture recording and save it to your course."
    />

    <!-- ══════ COMPLETE STATE ══════ -->
    <template v-if="isComplete">
      <BaseCard padding="lg" class="record-complete">
        <div class="record-complete__icon">
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
            <circle cx="28" cy="28" r="24" stroke="currentColor" stroke-width="2.5" />
            <path
              d="M20 28l5.5 5.5L36 23"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <h2 class="record-complete__title">Recording saved</h2>
        <p class="record-complete__meta">{{ form.title }} · {{ formattedDuration }}</p>
        <div class="record-complete__actions">
          <BaseButton variant="primary" size="lg" @click="handleGoToLecture">
            View lecture
          </BaseButton>
          <BaseButton variant="secondary" size="lg" @click="handleRecordAnother">
            Record another
          </BaseButton>
        </div>
      </BaseCard>
    </template>

    <!-- ══════ SETUP / RECORDING UI ══════ -->
    <template v-else>
      <!-- Active recording banner -->
      <div v-if="isRecording || isPaused" class="record-active-banner" role="status" aria-live="polite">
        <span class="record-active-banner__dot" />
        <span class="record-active-banner__text">
          {{ isRecording ? 'Recording in progress' : 'Recording paused' }}
        </span>
        <span class="record-active-banner__timer">{{ formattedDuration }}</span>
      </div>

      <!-- Error alert -->
      <BaseAlert
        v-if="error"
        variant="error"
        class="record-alert"
        dismissible
        @dismiss="error = null"
      >
        {{ error }}
      </BaseAlert>

      <!-- ── Setup form (idle state only) ── -->
      <BaseCard v-if="isIdle || isError" padding="lg" class="record-setup">
        <div v-if="!coursesLoading && courses.length === 0" class="record-setup__no-courses">
          <p>You need to create a course before recording a lecture.</p>
          <RouterLink to="/courses">
            <BaseButton variant="primary" size="sm">Create a course</BaseButton>
          </RouterLink>
        </div>
        <div class="record-setup__fields">
          <BaseSelect
            v-model="form.courseId"
            label="Course"
            placeholder="Select a course"
            :options="courseOptions"
            :error="formErrors.courseId"
            :disabled="coursesLoading"
            required
          />
          <BaseInput
            v-model="form.title"
            label="Lecture title"
            placeholder="e.g., Introduction to Neural Networks"
            :error="formErrors.title"
            required
          />
          <BaseInput
            v-model="form.description"
            label="Description"
            placeholder="Optional — topics covered, notes, etc."
            textarea
            :rows="2"
          />
        </div>

        <div class="record-setup__action">
          <BaseButton
            variant="primary"
            size="lg"
            :disabled="!form.courseId || !form.title.trim()"
            @click="handleStartRecording"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="6" fill="currentColor" />
            </svg>
            Start Recording
          </BaseButton>
        </div>
      </BaseCard>

      <!-- ── Recording controls ── -->
      <template v-if="!isIdle && !isComplete">
        <BaseCard padding="lg" class="record-controls">
          <!-- Status bar -->
          <div class="record-controls__status">
            <span :class="['record-controls__dot', `record-controls__dot--${statusVariant}`]" />
            <span class="record-controls__label">{{ statusLabel() }}</span>
          </div>

          <!-- Course & title info -->
          <div class="record-controls__info">
            <p v-if="form.courseId" class="record-controls__course">
              {{ courseOptions.find((c) => c.value === form.courseId)?.label ?? '' }}
            </p>
            <h3 class="record-controls__title">{{ form.title }}</h3>
          </div>

          <!-- Timer -->
          <div class="record-controls__timer">
            <span class="record-controls__time">{{ formattedDuration }}</span>
          </div>

          <!-- Uploading progress -->
          <div v-if="isUploading" class="record-controls__upload">
            <LoadingSpinner size="sm" />
            <span class="record-controls__upload-text">Uploading recording…</span>
          </div>

          <!-- Buttons -->
          <div class="record-controls__buttons">
            <template v-if="isRecording || isPaused">
              <BaseButton variant="secondary" size="lg" @click="handlePauseResume">
                <svg
                  v-if="isPaused"
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M5 3.5v11l10-5.5L5 3.5z" fill="currentColor" />
                </svg>
                <svg
                  v-else
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect x="5" y="4" width="3" height="10" rx="1" fill="currentColor" />
                  <rect x="10" y="4" width="3" height="10" rx="1" fill="currentColor" />
                </svg>
                {{ isPaused ? 'Resume' : 'Pause' }}
              </BaseButton>
              <BaseButton variant="danger" size="lg" @click="handleStop">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <rect x="4" y="4" width="10" height="10" rx="2" fill="currentColor" />
                </svg>
                Stop
              </BaseButton>
            </template>

            <template v-else-if="isUploading">
              <BaseButton variant="ghost" size="lg" disabled> Uploading… </BaseButton>
            </template>

            <template v-else-if="state === 'stopping'">
              <BaseButton variant="primary" size="lg" @click="handleSave">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path
                    d="M14.5 5.5l-7 7L3.5 9"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                Save Recording
              </BaseButton>
              <BaseButton variant="ghost" size="lg" @click="handleCancelRecording">
                Discard
              </BaseButton>
            </template>

            <template v-else-if="state === 'requesting'">
              <BaseButton variant="ghost" size="lg" disabled> Requesting microphone… </BaseButton>
            </template>
          </div>

          <!-- Cancel (only when actively recording) -->
          <div v-if="isRecording || isPaused" class="record-controls__cancel">
            <button class="record-controls__cancel-link" @click="handleCancelRecording">
              Cancel recording
            </button>
          </div>
        </BaseCard>
      </template>
    </template>

    <!-- ══════ STOP CONFIRMATION ══════ -->
    <ConfirmationDialog
      v-model="showStopConfirm"
      title="Stop recording?"
      message="This will end the current recording. You'll be able to review and save it."
      confirm-label="Stop recording"
      variant="info"
      @confirm="confirmStop"
    />

    <!-- ══════ CANCEL CONFIRMATION ══════ -->
    <ConfirmationDialog
      v-model="showCancelConfirm"
      title="Discard recording?"
      message="This recording will be permanently lost. This cannot be undone."
      confirm-label="Discard"
      variant="danger"
      @confirm="confirmCancelRecording"
    />

    <!-- ══════ RECORDING CONSENT ══════ -->
    <RecordingConsent
      ref="consentRef"
      :visible="showConsent"
      @acknowledge="handleConsentAcknowledge"
      @cancel="handleConsentCancel"
    />
  </AppLayout>
</template>

<style scoped>
/* ── Complete state ── */
.record-complete {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-3);
  padding: var(--space-12) var(--space-8) !important;
}

.record-complete__icon {
  color: var(--color-success);
  margin-bottom: var(--space-2);
}

.record-complete__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
}

.record-complete__meta {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.record-complete__actions {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

/* ── Alert ── */
.record-alert {
  margin-bottom: var(--space-4);
}

/* ── Setup ── */
.record-setup {
  max-width: 560px;
}

.record-setup__fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.record-setup__action {
  margin-top: var(--space-6);
}

/* ── Recording controls ── */
.record-controls {
  max-width: 560px;
}

.record-controls__status {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.record-controls__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--color-text-tertiary);
}

.record-controls__dot--error {
  background-color: var(--color-error);
  animation: pulse-dot 1.5s ease-in-out infinite;
}

.record-controls__dot--warning {
  background-color: var(--color-warning);
}

.record-controls__dot--primary {
  background-color: var(--color-primary);
  animation: pulse-dot 1.5s ease-in-out infinite;
}

.record-controls__dot--info {
  background-color: var(--color-info);
}

.record-controls__dot--success {
  background-color: var(--color-success);
}

.record-controls__dot--default {
  background-color: var(--color-text-tertiary);
}

@keyframes pulse-dot {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}

.record-controls__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
}

.record-controls__info {
  margin-bottom: var(--space-4);
}

.record-controls__course {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-1);
}

.record-controls__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.record-controls__timer {
  margin-bottom: var(--space-6);
}

.record-controls__time {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-4xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
}

.record-controls__upload {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  padding: var(--space-3);
  background-color: var(--color-primary-light);
  border-radius: var(--radius-md);
}

.record-controls__upload-text {
  font-size: var(--font-size-sm);
  color: var(--color-primary);
  font-weight: var(--font-weight-medium);
}

.record-controls__buttons {
  display: flex;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.record-controls__cancel {
  text-align: center;
}

.record-controls__cancel-link {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  transition: all var(--duration-fast) ease;
}

.record-controls__cancel-link:hover {
  color: var(--color-error);
  background-color: var(--color-error-light);
}

/* ── Active recording banner ── */
.record-active-banner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-error-light);
  border: 1px solid var(--color-error);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-4);
}

.record-active-banner__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: var(--color-error);
  animation: pulse-dot 1.5s ease-in-out infinite;
  flex-shrink: 0;
}

.record-active-banner__text {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-error);
}

.record-active-banner__timer {
  margin-left: auto;
  font-family: var(--font-family-mono);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-error);
  font-variant-numeric: tabular-nums;
}

/* ── No courses guidance ── */
.record-setup__no-courses {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-4);
}

.record-setup__no-courses p {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .record-complete__title {
    font-size: var(--font-size-xl);
  }

  .record-complete__actions {
    flex-direction: column;
    width: 100%;
  }

  .record-controls__time {
    font-size: var(--font-size-3xl);
  }

  .record-controls__buttons {
    flex-direction: column;
  }
}
</style>
