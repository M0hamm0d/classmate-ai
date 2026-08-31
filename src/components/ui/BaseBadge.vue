<script setup>
defineProps({
  variant: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'primary', 'success', 'warning', 'error', 'info'].includes(v),
  },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md'].includes(v),
  },
  dot: { type: Boolean, default: false },
})
</script>

<template>
  <span :class="['badge', `badge--${variant}`, `badge--${size}`]">
    <span v-if="dot" class="badge__dot" />
    <slot />
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1\.5);
  font-weight: var(--font-weight-medium);
  border-radius: var(--radius-full);
  white-space: nowrap;
  line-height: var(--line-height-none);
}

/* Sizes */
.badge--sm {
  padding: 2px var(--space-2);
  font-size: var(--font-size-2xs);
}

.badge--md {
  padding: var(--space-0\.5) var(--space-2\.5);
  font-size: var(--font-size-xs);
}

/* Dot indicator */
.badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Variants */
.badge--default {
  background-color: var(--color-bg-subtle);
  color: var(--color-text-secondary);
}
.badge--default .badge__dot {
  background-color: var(--color-text-tertiary);
}

.badge--primary {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
}
.badge--primary .badge__dot {
  background-color: var(--color-primary);
}

.badge--success {
  background-color: var(--color-success-light);
  color: var(--color-success);
}
.badge--success .badge__dot {
  background-color: var(--color-success);
}

.badge--warning {
  background-color: var(--color-warning-light);
  color: var(--color-warning);
}
.badge--warning .badge__dot {
  background-color: var(--color-warning);
}

.badge--error {
  background-color: var(--color-error-light);
  color: var(--color-error);
}
.badge--error .badge__dot {
  background-color: var(--color-error);
}

.badge--info {
  background-color: var(--color-info-light);
  color: var(--color-info);
}
.badge--info .badge__dot {
  background-color: var(--color-info);
}
</style>
