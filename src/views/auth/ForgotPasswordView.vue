<script setup>
import { ref, reactive } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'

const auth = useAuthStore()

const email = ref('')
const errors = reactive({ email: '' })
const serverError = ref('')
const emailSent = ref(false)

function validate() {
  errors.email = ''
  if (!email.value) {
    errors.email = 'Email is required'
    return false
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    errors.email = 'Please enter a valid email'
    return false
  }
  return true
}

async function handleSubmit() {
  serverError.value = ''
  if (!validate()) return

  const { error } = await auth.resetPassword(email.value)

  if (error) {
    serverError.value = error
  } else {
    emailSent.value = true
  }
}
</script>

<template>
  <AuthLayout>
    <div class="forgot">
      <!-- Email sent state -->
      <template v-if="emailSent">
        <div class="forgot__success">
          <div class="forgot__success-icon">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <rect
                x="4"
                y="10"
                width="40"
                height="28"
                rx="4"
                stroke="currentColor"
                stroke-width="2"
              />
              <path
                d="M4 14l20 12 20-12"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <h1 class="forgot__title">Check your email</h1>
          <p class="forgot__subtitle">
            We sent a password reset link to<br />
            <strong>{{ email }}</strong>
          </p>
          <p class="forgot__hint">Didn't receive it? Check your spam folder or try again.</p>
          <div class="forgot__actions">
            <BaseButton variant="secondary" size="lg" full-width @click="emailSent = false">
              Try a different email
            </BaseButton>
            <RouterLink to="/login">
              <BaseButton variant="ghost" size="lg" full-width> Back to sign in </BaseButton>
            </RouterLink>
          </div>
        </div>
      </template>

      <!-- Request form -->
      <template v-else>
        <div class="forgot__header">
          <h1 class="forgot__title">Forgot password?</h1>
          <p class="forgot__subtitle">Enter your email and we'll send you a reset link</p>
        </div>

        <BaseAlert
          v-if="serverError"
          variant="error"
          :dismissible="true"
          class="forgot__alert"
          @dismiss="serverError = ''"
        >
          {{ serverError }}
        </BaseAlert>

        <form class="forgot__form" @submit.prevent="handleSubmit" novalidate>
          <BaseInput
            v-model="email"
            label="Email"
            type="email"
            placeholder="you@university.edu"
            :error="errors.email"
            :disabled="auth.loading"
            required
            autocomplete="email"
          />

          <BaseButton type="submit" variant="primary" size="lg" :loading="auth.loading" full-width>
            Send reset link
          </BaseButton>
        </form>

        <p class="forgot__back">
          Remember your password?
          <RouterLink to="/login" class="forgot__back-link">Sign in</RouterLink>
        </p>
      </template>
    </div>
  </AuthLayout>
</template>

<style scoped>
.forgot {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.forgot__header {
  text-align: center;
}

.forgot__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.forgot__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.forgot__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.forgot__back {
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.forgot__back-link {
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
}

/* Success state */
.forgot__success {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-3);
  padding: var(--space-4) 0;
}

.forgot__success-icon {
  color: var(--color-primary);
  margin-bottom: var(--space-2);
}

.forgot__success .forgot__title {
  font-size: var(--font-size-2xl);
}

.forgot__hint {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  max-width: 300px;
}

.forgot__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
  margin-top: var(--space-2);
}
</style>
