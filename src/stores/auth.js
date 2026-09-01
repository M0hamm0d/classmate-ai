import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'

/**
 * Maps Supabase error codes to human-friendly messages.
 */
function friendlyError(error) {
  const map = {
    'Invalid login credentials': 'Incorrect email or password.',
    'User already registered': 'An account with this email already exists.',
    'Unable to validate email address: invalid format': 'Please enter a valid email address.',
    'Password should be at least 6 characters': 'Password must be at least 6 characters.',
    'Email rate limit exceeded': 'Too many attempts. Please wait a few minutes and try again.',
    'For security purposes, you can only request this once every 60 seconds':
      'Please wait a moment before trying again.',
    'New password should be different from the old password':
      'Your new password must be different from the current one.',
  }
  return map[error.message] ?? error.message ?? 'Something went wrong. Please try again.'
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const session = ref(null)
  const loading = ref(false)
  const initialized = ref(false)

  const isAuthenticated = computed(() => !!user.value)
  const userId = computed(() => user.value?.id ?? null)
  const userEmail = computed(() => user.value?.email ?? null)

  /**
   * Called once at app startup to restore session from storage
   * and subscribe to auth state changes.
   */
  async function init() {
    if (initialized.value) return

    const { data } = await supabase.auth.getSession()
    session.value = data.session
    user.value = data.session?.user ?? null
    initialized.value = true

    supabase.auth.onAuthStateChange((_event, newSession) => {
      session.value = newSession
      user.value = newSession?.user ?? null
    })
  }

  /**
   * Sign up with email and password.
   * Supabase sends a confirmation email by default.
   */
  async function signUp(email, password) {
    loading.value = true
    try {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      // If a session exists, the user was auto-confirmed (no email verification needed)
      const autoConfirmed = !!data.session
      return { error: null, autoConfirmed }
    } catch (error) {
      return { error: friendlyError(error) }
    } finally {
      loading.value = false
    }
  }

  /**
   * Sign in with email and password.
   */
  async function signIn(email, password) {
    loading.value = true
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: friendlyError(error) }
    } finally {
      loading.value = false
    }
  }

  /**
   * Sign out and clear local state.
   */
  async function signOut() {
    await supabase.auth.signOut()
    user.value = null
    session.value = null
  }

  /**
   * Send a password reset email.
   */
  async function resetPassword(email) {
    loading.value = true
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: friendlyError(error) }
    } finally {
      loading.value = false
    }
  }

  /**
   * Update password (called from the reset password page).
   */
  async function updatePassword(newPassword) {
    loading.value = true
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: friendlyError(error) }
    } finally {
      loading.value = false
    }
  }

  return {
    user,
    session,
    loading,
    initialized,
    isAuthenticated,
    userId,
    userEmail,
    init,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
  }
})
