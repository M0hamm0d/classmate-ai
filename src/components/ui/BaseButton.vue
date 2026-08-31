<script setup>
defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'secondary', 'tertiary', 'ghost', 'danger'].includes(v),
  },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['xs', 'sm', 'md', 'lg'].includes(v),
  },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  fullWidth: { type: Boolean, default: false },
})
</script>

<template>
  <button
    :class="[
      'btn',
      `btn--${variant}`,
      `btn--${size}`,
      {
        'btn--full': fullWidth,
        'btn--loading': loading,
      },
    ]"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
  >
    <span v-if="loading" class="btn__spinner" aria-hidden="true" />
    <span class="btn__content" :class="{ 'btn__content--hidden': loading }">
      <slot />
    </span>
  </button>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  font-weight: var(--font-weight-medium);
  border-radius: var(--radius-md);
  white-space: nowrap;
  cursor: pointer;
  border: 1px solid transparent;
  line-height: var(--line-height-none);
  text-decoration: none;
  position: relative;
  user-select: none;
  transition:
    background-color var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    color var(--duration-fast) ease,
    box-shadow var(--duration-fast) ease;
}

/* Focus ring */
.btn:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.btn--full {
  width: 100%;
}

/* ── Sizes ── */
.btn--xs {
  height: 28px;
  padding: 0 var(--space-2\.5);
  font-size: var(--font-size-2xs);
  border-radius: var(--radius-sm);
}

.btn--sm {
  height: 34px;
  padding: 0 var(--space-3);
  font-size: var(--font-size-sm);
}

.btn--md {
  height: 40px;
  padding: 0 var(--space-5);
  font-size: var(--font-size-sm);
}

.btn--lg {
  height: 48px;
  padding: 0 var(--space-6);
  font-size: var(--font-size-base);
}

/* ── Variants ── */

/* Primary — filled, high emphasis */
.btn--primary {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  box-shadow: var(--shadow-xs);
}
.btn--primary:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
  box-shadow: var(--shadow-sm);
}
.btn--primary:active:not(:disabled) {
  background-color: var(--color-primary-active);
  box-shadow: none;
}

/* Secondary — outlined, medium emphasis */
.btn--secondary {
  background-color: var(--color-bg-white);
  color: var(--color-text);
  border-color: var(--color-border);
  box-shadow: var(--shadow-xs);
}
.btn--secondary:hover:not(:disabled) {
  background-color: var(--color-bg-subtle);
  border-color: var(--color-border-strong);
}
.btn--secondary:active:not(:disabled) {
  background-color: var(--color-bg-muted);
}

/* Tertiary — minimal, text-style with subtle bg on hover */
.btn--tertiary {
  background-color: transparent;
  color: var(--color-primary);
  border-color: transparent;
}
.btn--tertiary:hover:not(:disabled) {
  background-color: var(--color-primary-light);
}
.btn--tertiary:active:not(:disabled) {
  background-color: var(--color-primary-subtle);
}

/* Ghost — no border, low emphasis */
.btn--ghost {
  background-color: transparent;
  color: var(--color-text-secondary);
  border-color: transparent;
}
.btn--ghost:hover:not(:disabled) {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}
.btn--ghost:active:not(:disabled) {
  background-color: var(--color-bg-muted);
}

/* Danger — destructive actions */
.btn--danger {
  background-color: var(--color-error);
  color: var(--color-text-inverse);
  box-shadow: var(--shadow-xs);
}
.btn--danger:hover:not(:disabled) {
  background-color: var(--color-error-hover);
  box-shadow: var(--shadow-sm);
}
.btn--danger:active:not(:disabled) {
  background-color: #991b1b;
  box-shadow: none;
}

/* ── Loading state ── */
.btn--loading {
  pointer-events: none;
}

.btn__content {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.btn__content--hidden {
  visibility: hidden;
}

.btn__spinner {
  position: absolute;
  width: 16px;
  height: 16px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: btn-spin 0.6s linear infinite;
}

@keyframes btn-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
