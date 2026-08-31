<script setup>
defineProps({
  variant: {
    type: String,
    default: 'info',
    validator: (v) => ['info', 'success', 'warning', 'error'].includes(v),
  },
  title: { type: String, default: '' },
  dismissible: { type: Boolean, default: false },
})

const emit = defineEmits(['dismiss'])

const icons = {
  info: 'M12 8v4M12 16h.01',
  success: 'M9 12l2 2 4-4',
  warning: 'M12 9v4M12 17h.01',
  error: 'M12 8v4M12 16h.01',
}
</script>

<template>
  <div :class="['alert', `alert--${variant}`]" role="alert">
    <svg
      class="alert__icon"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.5" />
      <path :d="icons[variant]" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </svg>
    <div class="alert__content">
      <p v-if="title" class="alert__title">{{ title }}</p>
      <div class="alert__message">
        <slot />
      </div>
    </div>
    <button v-if="dismissible" class="alert__close" @click="emit('dismiss')" aria-label="Dismiss">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path
          d="M12 4L4 12M4 4l8 8"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.alert {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-relaxed);
}

.alert__icon {
  flex-shrink: 0;
  margin-top: 1px;
}

.alert__content {
  flex: 1;
  min-width: 0;
}

.alert__title {
  font-weight: var(--font-weight-semibold);
  color: inherit;
  margin-bottom: var(--space-0\.5);
}

.alert__message {
  color: inherit;
  opacity: 0.9;
}

.alert__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: inherit;
  opacity: 0.5;
  border-radius: var(--radius-sm);
  flex-shrink: 0;
  transition: opacity var(--duration-fast) ease;
}
.alert__close:hover {
  opacity: 1;
}
.alert__close:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* ── Variants ── */
.alert--info {
  background-color: var(--color-info-light);
  color: var(--color-info);
  border: 1px solid var(--color-info-subtle);
}

.alert--success {
  background-color: var(--color-success-light);
  color: var(--color-success);
  border: 1px solid var(--color-success-subtle);
}

.alert--warning {
  background-color: var(--color-warning-light);
  color: var(--color-warning);
  border: 1px solid var(--color-warning-subtle);
}

.alert--error {
  background-color: var(--color-error-light);
  color: var(--color-error);
  border: 1px solid var(--color-error-subtle);
}
</style>
