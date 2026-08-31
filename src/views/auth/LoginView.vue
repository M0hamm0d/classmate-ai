<script setup>
import { ref, reactive } from 'vue'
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
})

const errors = reactive({
  email: '',
  password: '',
})

const serverError = ref('')

function validate() {
  let valid = true
  errors.email = ''
  errors.password = ''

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
  }

  return valid
}

async function handleSubmit() {
  serverError.value = ''

  if (!validate()) return

  const { error } = await auth.signIn(form.email, form.password)

  if (error) {
    serverError.value = error
  } else {
    router.push('/dashboard')
  }
}
</script>

<template>
  <AuthLayout>
    <div class="login">
      <div class="login__header">
        <h1 class="login__title">Welcome back</h1>
        <p class="login__subtitle">Sign in to your ClassMate account</p>
      </div>

      <BaseAlert
        v-if="serverError"
        variant="error"
        :dismissible="true"
        class="login__alert"
        @dismiss="serverError = ''"
      >
        {{ serverError }}
      </BaseAlert>

      <form class="login__form" @submit.prevent="handleSubmit" novalidate>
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
          placeholder="Enter your password"
          :error="errors.password"
          :disabled="auth.loading"
          required
          autocomplete="current-password"
        />

        <div class="login__forgot">
          <RouterLink to="/forgot-password" class="login__forgot-link">
            Forgot password?
          </RouterLink>
        </div>

        <BaseButton type="submit" variant="primary" size="lg" :loading="auth.loading" full-width>
          Sign in
        </BaseButton>
      </form>

      <p class="login__signup">
        Don't have an account?
        <RouterLink to="/sign-up" class="login__signup-link">Create one</RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>

<style scoped>
.login {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.login__header {
  text-align: center;
}

.login__title {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.login__subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.login__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.login__forgot {
  display: flex;
  justify-content: flex-end;
  margin-top: calc(-1 * var(--space-1));
}

.login__forgot-link {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
}

.login__signup {
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.login__signup-link {
  font-weight: var(--font-weight-medium);
  color: var(--color-primary);
}
</style>
