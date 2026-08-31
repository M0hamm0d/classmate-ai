<script setup>
import { watch, nextTick, ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg'].includes(v),
  },
})

const emit = defineEmits(['update:modelValue'])

const modalRef = ref(null)
const previousFocus = ref(null)

function close() {
  emit('update:modelValue', false)
}

function onBackdropClick(e) {
  if (e.target === e.currentTarget) close()
}

function onKeydown(e) {
  if (e.key === 'Escape') close()
  // Focus trap
  if (e.key === 'Tab' && modalRef.value) {
    const focusable = modalRef.value.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last?.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first?.focus()
    }
  }
}

watch(
  () => props.modelValue,
  async (open) => {
    if (open) {
      previousFocus.value = document.activeElement
      document.body.style.overflow = 'hidden'
      await nextTick()
      modalRef.value?.focus()
      document.addEventListener('keydown', onKeydown)
    } else {
      document.body.style.overflow = ''
      previousFocus.value?.focus()
      document.removeEventListener('keydown', onKeydown)
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="modelValue" class="modal-backdrop" @click="onBackdropClick">
        <div
          ref="modalRef"
          :class="['modal', `modal--${size}`]"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          tabindex="-1"
        >
          <div v-if="title" class="modal__header">
            <h3 class="modal__title">{{ title }}</h3>
            <button class="modal__close" @click="close" aria-label="Close dialog">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M15 5L5 15M5 5l10 10"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>
          <div class="modal__body">
            <slot />
          </div>
          <div v-if="$slots.footer" class="modal__footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: var(--color-bg-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  z-index: var(--z-modal-backdrop);
}

.modal {
  background-color: var(--color-bg-white);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  width: 100%;
  z-index: var(--z-modal);
  max-height: 90vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.modal--sm {
  max-width: 400px;
}
.modal--md {
  max-width: 560px;
}
.modal--lg {
  max-width: 720px;
}

.modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-5) var(--space-6);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.modal__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-tight);
}

.modal__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-md);
  transition: all var(--duration-fast) ease;
}
.modal__close:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}
.modal__close:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.modal__body {
  padding: var(--space-6);
  overflow-y: auto;
}

.modal__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
}

/* ── Transitions ── */
.modal-enter-active,
.modal-leave-active {
  transition: opacity var(--duration-normal) ease;
}
.modal-enter-active .modal,
.modal-leave-active .modal {
  transition:
    transform var(--duration-normal) var(--ease-out),
    opacity var(--duration-normal) ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from .modal,
.modal-leave-to .modal {
  transform: scale(0.96) translateY(4px);
  opacity: 0;
}

/* ── Mobile: Bottom Sheet ── */
@media (max-width: 640px) {
  .modal-backdrop {
    align-items: flex-end;
    padding: 0;
  }

  .modal {
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    max-height: 85vh;
    max-width: 100%;
  }

  .modal-enter-from .modal,
  .modal-leave-to .modal {
    transform: translateY(100%);
    opacity: 1;
  }

  /* Drag handle indicator */
  .modal::before {
    content: '';
    display: block;
    width: 36px;
    height: 4px;
    background-color: var(--color-border);
    border-radius: var(--radius-full);
    margin: var(--space-3) auto 0;
    flex-shrink: 0;
  }
}
</style>
