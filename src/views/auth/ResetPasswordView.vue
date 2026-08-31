<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { supabase } from '@/lib/supabase'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'

const router = useRouter()
const auth = useAuthStore()

const password = ref('')
const confirmPassword = ref('')
const errors = reactive({ password: '', confirmPassword: '' })
const serverError = ref('')
const loading = ref(true)
const resetComplete = ref(false)
const invalidLink = ref(false)

/**
 * When the user arrives from the email link, Supabase stores a temporary
 * session in the URL hash. We detect this and mark the page as ready.
 */
onMounted(async () => {
  const hash = window.location.hash
  if (hash && hash.includes('access_token')) {
    // Supabase will have parsed the hash and set the session
    const { data } = await supabase.auth.getSession()
    if (data.session) {
      loading.value = false
    } else {
      invalidLink.value = true
      loading.value = false
    }
  } else {
    invalidLink.value = true
    loading.value = false
  }
})

function validate() {
  let valid = true
  errors.password = ''
  errors.confirmPassword = ''

  if (!password.value) {
    errors.password = 'New password is required'
    valid = false
  } else if (password.value.length < 6) {
    errors.password = 'Password must be at least 6 characters'
    valid = false
  }

  if (!confirmPassword.value) {
    errors.confirmPassword = 'Please confirm your password'
    valid = false
  } else if (password.value !== confirmPassword.value) {
    errors.confirmPassword = 'Passwords do not match'
    valid = false
  }

  return valid
}

async function handleSubmit() {
  serverError.value = ''
  if (!validate()) return

  const { error } = await auth.updatePassword(password.value)

  if (error) {
    serverError.value = error
  } else {
    resetComplete.value = true
  }
}
</script>

<template>
  <AuthLayout>
    <div class="reset">
      <!-- Loading state -->
      <template v-if="loading">
        <div class="reset__loading">
          <LoadingSpinner size="md" label="Verifying reset link…" />
        </div>
      </template>

      <!-- Invalid link -->
      <template v-else-if="invalidLink">
        <div class="reset__invalid">
          <div class="reset__invalid-icon">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
              <path
                d="M16 16l16 16M32 16L16 32"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <h1 class="reset__title">Invalid or expired link</h1>
          <p class="reset__subtitle">
            This password reset link is no longer valid.<br />
            Please request a new one.
          </p>
          <BaseButton
            variant="primary"
            size="lg"
            full-width
            @click="$router.push('/forgot-password')"
          >
            Request new link
          </BaseButton>
          <RouterLink to="/login" class="reset__back-link"> Back to sign in </RouterLink>
        </div>
      </template>

      <!-- Reset complete -->
      <template v-else-if="resetComplete">
        <div class="reset__complete">
          <div class="reset__complete-icon">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
              <path
                d="M16 24l5.5 5.5L32 19"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <h1 class="reset__title">Password updated</h1>
          <p class="reset__subtitle">Your password has been changed successfully.</p>
          <BaseButton variant="primary" size="lg" full-width @click="router.push('/dashboard')">
            Go to dashboard
          </BaseButton>
        </div>
      </template>

      <!-- New password form -->
      <template v-else>
        <div class="reset__header">
          <h1 class="reset__title">Set new password</h1>
          <p class="reset__subtitle">Choose a strong password for your account</p>
        </div>

        <BaseAlert
          v-if="serverError"
          variant="error"
          :dismissible="true"
          class="reset__alert"
          @dismiss="serverError = ''"
        >
          {{ serverError }}
        </BaseAlert>

        <form class="reset__form" @submit.prevent="handleSubmit" novalidate>
          <BaseInput
            v-model="password"
            label="New password"
            type="password"
            placeholder="At least 6 characters"
            :error="errors.password"
            :disabled="auth.loading"
            required
            autocomplete="new-password"
          />

          <BaseInput
            v-model="confirmPassword"
            label="Confirm password"
            type="password"
            placeholder="Re-enter your password"
            :error="errors.confirmPassword"
            :disabled="auth.loading"
            required
            autocomplete="new-password"
          />

          <BaseButton type="submit" variant="primary" size="lg" :loading="auth.loading" full-width>
            Update password
          </BaseButton>
        </form>
      </template>
    </div>
  </AuthLayout>
</template>

<style scoped>
.reset {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.reset__header {
  text-align: center;
}

.reset__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.reset__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.reset__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* Loading */
.reset__loading {
  display: flex;
  justify-content: center;
  padding: var(--space-8) 0;
}

/* Invalid link */
.reset__invalid,
.reset__complete {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-3);
  padding: var(--space-4) 0;
}

.reset__invalid-icon {
  color: var(--color-error);
  opacity: 0.6;
  margin-bottom: var(--space-2);
}

.reset__complete-icon {
  color: var(--color-success);
  margin-bottom: var(--space-2);
}

.reset__back-link {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
  margin-top: var(--space-2);
}
</style>
