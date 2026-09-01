<script setup>
import { watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  message: { type: String, default: '' },
  variant: {
    type: String,
    default: 'info',
    validator: (v) => ['info', 'success', 'warning', 'error'].includes(v),
  },
  duration: { type: Number, default: 5000 },
})

const emit = defineEmits(['update:modelValue'])

let timer = null

watch(
  () => props.modelValue,
  (open) => {
    clearTimeout(timer)
    if (open && props.duration > 0) {
      timer = setTimeout(() => emit('update:modelValue', false), props.duration)
    }
  },
)

onBeforeUnmount(() => clearTimeout(timer))

const icons = {
  info: '💡',
  success: '✓',
  warning: '⚠',
  error: '✕',
}
</script>

<template>
  <Teleport to="body">
    <Transition name="toast">
      <div
        v-if="modelValue"
        :class="['toast', `toast--${variant}`]"
        role="alert"
        aria-live="polite"
      >
        <span class="toast__icon" aria-hidden="true">{{ icons[variant] }}</span>
        <span class="toast__message">{{ message }}</span>
        <button
          class="toast__close"
          @click="emit('update:modelValue', false)"
          aria-label="Dismiss notification"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M10.5 3.5L3.5 10.5M3.5 3.5l7 7"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.toast {
  position: fixed;
  bottom: var(--space-6);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  z-index: var(--z-toast);
  max-width: 480px;
  width: max-content;
}

.toast__icon {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.toast__message {
  flex: 1;
}

.toast__close {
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
.toast__close:hover {
  opacity: 1;
}
.toast__close:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

/* ── Variants ── */
.toast--info {
  background-color: var(--color-info-light);
  color: var(--color-info);
  border: 1px solid var(--color-info-subtle);
}
.toast--info .toast__icon {
  background-color: var(--color-info-subtle);
}

.toast--success {
  background-color: var(--color-success-light);
  color: var(--color-success);
  border: 1px solid var(--color-success-subtle);
}
.toast--success .toast__icon {
  background-color: var(--color-success-subtle);
}

.toast--warning {
  background-color: var(--color-warning-light);
  color: var(--color-warning);
  border: 1px solid var(--color-warning-subtle);
}
.toast--warning .toast__icon {
  background-color: var(--color-warning-subtle);
}

.toast--error {
  background-color: var(--color-error-light);
  color: var(--color-error);
  border: 1px solid var(--color-error-subtle);
}
.toast--error .toast__icon {
  background-color: var(--color-error-subtle);
}

/* ── Transitions ── */
.toast-enter-active,
.toast-leave-active {
  transition: all var(--duration-slow) var(--ease-out);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(16px);
}

/* ── Mobile ── */
@media (max-width: 640px) {
  .toast {
    left: var(--space-4);
    right: var(--space-4);
    bottom: calc(var(--space-6) + var(--mobile-nav-height));
    transform: none;
    max-width: none;
    width: auto;
  }

  .toast-enter-from,
  .toast-leave-to {
    transform: translateY(16px);
  }
}
</style>
