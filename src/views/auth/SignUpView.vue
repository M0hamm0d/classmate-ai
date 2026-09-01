<script setup>
import { ref, reactive, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'

const router = useRouter()
const auth = useAuthStore()

const form = reactive({
  email: '',
  password: '',
  confirmPassword: '',
})

const errors = reactive({
  email: '',
  password: '',
  confirmPassword: '',
})

const serverError = ref('')
const signUpSuccess = ref(false)

function validate() {
  let valid = true
  errors.email = ''
  errors.password = ''
  errors.confirmPassword = ''

  if (!form.email) {
    errors.email = 'Email is required'
    valid = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'Please enter a valid email'
    valid = false
  }

  if (!form.password) {
    errors.password = 'Password is required'
    valid = false
  } else if (form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters'
    valid = false
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password'
    valid = false
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match'
    valid = false
  }

  return valid
}

async function handleSubmit() {
  serverError.value = ''

  if (!validate()) return

  const { error, autoConfirmed } = await auth.signUp(form.email, form.password)

  if (error) {
    serverError.value = error
  } else if (autoConfirmed) {
    // User was auto-confirmed — redirect to dashboard
    router.push('/dashboard')
  } else {
    signUpSuccess.value = true
  }
}
</script>

<template>
  <AuthLayout>
    <div class="signup">
      <!-- Success state -->
      <template v-if="signUpSuccess">
        <div class="signup__success">
          <div class="signup__success-icon">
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
          <h1 class="signup__title">Check your email</h1>
          <p class="signup__subtitle">
            We sent a confirmation link to<br />
            <strong>{{ form.email }}</strong>
          </p>
          <p class="signup__hint">
            Click the link in the email to verify your account, then come back and sign in.
          </p>
          <RouterLink to="/login">
            <BaseButton variant="secondary" size="lg" full-width> Back to sign in </BaseButton>
          </RouterLink>
        </div>
      </template>

      <!-- Sign up form -->
      <template v-else>
        <div class="signup__header">
          <h1 class="signup__title">Create your account</h1>
          <p class="signup__subtitle">Start your learning journey with ClassMate</p>
        </div>

        <BaseAlert
          v-if="serverError"
          variant="error"
          :dismissible="true"
          class="signup__alert"
          @dismiss="serverError = ''"
        >
          {{ serverError }}
        </BaseAlert>

        <form class="signup__form" @submit.prevent="handleSubmit" novalidate>
          <BaseInput
            v-model="form.email"
            label="Email"
            type="email"
            placeholder="you@university.edu"
            :error="errors.email"
            :disabled="auth.loading"
            required
            autocomplete="email"
          />

          <BaseInput
            v-model="form.password"
            label="Password"
            type="password"
            placeholder="At least 6 characters"
            :error="errors.password"
            :disabled="auth.loading"
            required
            autocomplete="new-password"
          />

          <BaseInput
            v-model="form.confirmPassword"
            label="Confirm password"
            type="password"
            placeholder="Re-enter your password"
            :error="errors.confirmPassword"
            :disabled="auth.loading"
            required
            autocomplete="new-password"
          />

          <BaseButton type="submit" variant="primary" size="lg" :loading="auth.loading" full-width>
            Create account
          </BaseButton>
        </form>

        <p class="signup__login">
          Already have an account?
          <RouterLink to="/login" class="signup__login-link">Sign in</RouterLink>
        </p>
      </template>
    </div>
  </AuthLayout>
</template>

<style scoped>
.signup {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.signup__header {
  text-align: center;
}

.signup__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.signup__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.signup__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.signup__login {
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.signup__login-link {
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
}

/* Success state */
.signup__success {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-3);
  padding: var(--space-4) 0;
}

.signup__success-icon {
  color: var(--color-success);
  margin-bottom: var(--space-2);
}

.signup__success .signup__title {
  font-size: var(--font-size-2xl);
}

.signup__hint {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  max-width: 300px;
}
</style>
