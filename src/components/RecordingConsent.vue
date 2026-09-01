<script setup>
import { ref, onMounted } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['acknowledge', 'cancel'])

const CONSENT_KEY = 'classmate_recording_consent_given'
const hasConsent = ref(false)
const agreed = ref(false)

onMounted(() => {
  hasConsent.value = localStorage.getItem(CONSENT_KEY) === 'true'
})

function handleAcknowledge() {
  if (!agreed.value) return
  localStorage.setItem(CONSENT_KEY, 'true')
  hasConsent.value = true
  emit('acknowledge')
}

function handleCancel() {
  emit('cancel')
}

// Expose method to check consent externally
function checkConsent() {
  return localStorage.getItem(CONSENT_KEY) === 'true'
}

defineExpose({ checkConsent })
</script>

<template>
  <div v-if="!hasConsent && visible" class="consent-overlay">
    <BaseCard padding="lg" class="consent-card">
      <div class="consent-header">
        <div class="consent-icon">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <circle cx="20" cy="20" r="18" stroke="currentColor" stroke-width="2" />
            <path d="M20 12v8M20 24h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </div>
        <h2 class="consent-title">Recording Notice</h2>
        <p class="consent-subtitle">Please read before recording your first lecture</p>
      </div>

      <div class="consent-body">
        <div class="consent-section">
          <h3 class="consent-section__title">Your Responsibilities</h3>
          <p class="consent-section__text">
            Before recording any lecture, you must:
          </p>
          <ul class="consent-list">
            <li>
              <span class="consent-list__icon">✓</span>
              <span>Follow all applicable laws in your jurisdiction</span>
            </li>
            <li>
              <span class="consent-list__icon">✓</span>
              <span>Comply with your university's recording policies</span>
            </li>
            <li>
              <span class="consent-list__icon">✓</span>
              <span>Obtain required permission from your lecturer</span>
            </li>
            <li>
              <span class="consent-list__icon">✓</span>
              <span>Respect classroom rules about recording</span>
            </li>
          </ul>
        </div>

        <div class="consent-section">
          <h3 class="consent-section__title">What ClassMate Does</h3>
          <p class="consent-section__text">
            ClassMate records audio from your device's microphone, stores it securely in your private account, 
            and uses it to generate transcripts and study materials for your personal use only.
          </p>
          <p class="consent-section__text">
            Recordings are private to your account. They are not shared with lecturers, classmates, or any third party.
          </p>
        </div>

        <div class="consent-section">
          <h3 class="consent-section__title">What You Should Know</h3>
          <ul class="consent-list consent-list--muted">
            <li>
              <span class="consent-list__icon">ℹ</span>
              <span>Recording laws vary by location — some jurisdictions require consent from all parties</span>
            </li>
            <li>
              <span class="consent-list__icon">ℹ</span>
              <span>Many universities require lecturer consent before recording</span>
            </li>
            <li>
              <span class="consent-list__icon">ℹ</span>
              <span>You are responsible for ensuring your recordings comply with applicable rules</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="consent-footer">
        <label class="consent-agree">
          <input
            type="checkbox"
            v-model="agreed"
            class="consent-checkbox"
          />
          <span class="consent-agree__text">
            I understand my responsibilities and will obtain necessary permissions before recording
          </span>
        </label>

        <div class="consent-actions">
          <BaseButton variant="ghost" @click="handleCancel">
            Not now
          </BaseButton>
          <BaseButton
            variant="primary"
            :disabled="!agreed"
            @click="handleAcknowledge"
          >
            I understand — continue
          </BaseButton>
        </div>
      </div>
    </BaseCard>
  </div>
</template>

<style scoped>
.consent-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.consent-card {
  max-width: 520px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
}

.consent-header {
  text-align: center;
  margin-bottom: var(--space-6);
}

.consent-icon {
  color: var(--color-warning);
  margin-bottom: var(--space-3);
}

.consent-title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.consent-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.consent-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.consent-section__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-2);
}

.consent-section__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
  margin-bottom: var(--space-2);
}

.consent-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.consent-list__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-full);
  font-size: 10px;
  font-weight: var(--font-weight-bold);
  flex-shrink: 0;
}

.consent-list li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.consent-list--muted li {
  color: var(--color-text-secondary);
}

.consent-list--muted .consent-list__icon {
  background-color: var(--color-info-light);
  color: var(--color-info);
}

.consent-footer {
  margin-top: var(--space-6);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
}

.consent-agree {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  cursor: pointer;
  margin-bottom: var(--space-5);
}

.consent-checkbox {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  flex-shrink: 0;
  accent-color: var(--color-primary);
}

.consent-agree__text {
  font-size: var(--font-size-sm);
  color: var(--color-text);
  line-height: 1.5;
}

.consent-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
}

@media (max-width: 640px) {
  .consent-overlay {
    align-items: flex-end;
    padding: 0;
  }

  .consent-card {
    max-height: 85vh;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    max-width: 100%;
  }

  .consent-actions {
    flex-direction: column-reverse;
  }

  .consent-actions :deep(.btn) {
    width: 100%;
    justify-content: center;
  }
}
</style>
