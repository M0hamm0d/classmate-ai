<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="auth-layout">
    <div class="auth-layout__main">
      <RouterLink to="/" class="auth-layout__brand" aria-label="ClassMate home">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect width="32" height="32" rx="8" fill="#2563eb" />
          <path
            d="M9 16.5L13.5 21L23 11.5"
            stroke="white"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="auth-layout__brand-text">ClassMate</span>
      </RouterLink>

      <div class="auth-layout__card">
        <slot />
      </div>

      <p class="auth-layout__footer">AI-powered learning for university students</p>
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
  background-color: var(--color-bg);
}

.auth-layout__main {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 400px;
}

.auth-layout__brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  text-decoration: none;
  margin-bottom: var(--space-8);
}

.auth-layout__brand-text {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
}

.auth-layout__card {
  width: 100%;
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-8);
  box-shadow: var(--shadow-sm);
}

.auth-layout__footer {
  margin-top: var(--space-8);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  text-align: center;
}

@media (max-width: 480px) {
  .auth-layout {
    padding: var(--space-4);
    align-items: flex-start;
    padding-top: var(--space-10);
  }

  .auth-layout__card {
    padding: var(--space-6);
    border-radius: var(--radius-lg);
  }
}
</style>
