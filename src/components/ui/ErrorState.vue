<script setup>
defineProps({
  title: { type: String, default: 'Something went wrong' },
  description: { type: String, default: 'An unexpected error occurred. Please try again.' },
})
</script>

<template>
  <div class="error-state" role="alert">
    <div class="error-state__icon">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
        <path d="M24 16v10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="24" cy="32" r="1.5" fill="currentColor" />
      </svg>
    </div>
    <h3 class="error-state__title">{{ title }}</h3>
    <p class="error-state__description">{{ description }}</p>
    <div v-if="$slots.action" class="error-state__action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--space-16) var(--space-6);
  gap: var(--space-3);
}

.error-state__icon {
  color: var(--color-error);
  opacity: 0.6;
  margin-bottom: var(--space-2);
}

.error-state__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.error-state__description {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  max-width: 360px;
  line-height: var(--line-height-relaxed);
}

.error-state__action {
  margin-top: var(--space-2);
}
</style>
