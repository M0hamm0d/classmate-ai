<script setup>
defineProps({
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['xs', 'sm', 'md', 'lg'].includes(v),
  },
  label: { type: String, default: 'Loading…' },
  color: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'current'].includes(v),
  },
})

const sizeMap = { xs: 14, sm: 20, md: 32, lg: 48 }
</script>

<template>
  <div class="loading" role="status" :aria-label="label">
    <div
      :class="['spinner', `spinner--${size}`, `spinner--${color}`]"
      :style="{ width: `${sizeMap[size]}px`, height: `${sizeMap[size]}px` }"
    />
    <span v-if="$slots.default" class="loading__text">
      <slot />
    </span>
  </div>
</template>

<style scoped>
.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-10);
}

.spinner {
  border-radius: 50%;
  border-style: solid;
  border-color: var(--color-border);
  border-top-color: var(--color-primary);
  animation: spin 0.7s linear infinite;
}

.spinner--primary {
  border-top-color: var(--color-primary);
}

.spinner--current {
  border-top-color: currentColor;
}

.loading__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
    border-top-color: var(--color-primary);
    opacity: 0.5;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
