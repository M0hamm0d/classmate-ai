<script setup>
import { watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

function close() {
  emit('update:modelValue', false)
}

function onBackdropClick(e) {
  if (e.target === e.currentTarget) close()
}

watch(
  () => props.modelValue,
  (open) => {
    document.body.style.overflow = open ? 'hidden' : ''
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
})

function onKeydown(e) {
  if (e.key === 'Escape') close()
}
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="modelValue" class="sheet-backdrop" @click="onBackdropClick" @keydown="onKeydown">
        <div class="sheet" role="dialog" aria-modal="true" :aria-label="title">
          <div class="sheet__handle" />
          <div v-if="title" class="sheet__header">
            <h3 class="sheet__title">{{ title }}</h3>
            <button class="sheet__close" @click="close" aria-label="Close">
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
          <div class="sheet__body">
            <slot />
          </div>
          <div v-if="$slots.footer" class="sheet__footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sheet-backdrop {
  position: fixed;
  inset: 0;
  background-color: var(--color-bg-overlay);
  z-index: var(--z-modal-backdrop);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.sheet {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: var(--color-bg-white);
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  box-shadow: var(--shadow-xl);
  z-index: var(--z-modal);
  max-height: 85vh;
  display: flex;
  flex-direction: column;
}

.sheet__handle {
  width: 36px;
  height: 4px;
  background-color: var(--color-border);
  border-radius: var(--radius-full);
  margin: var(--space-3) auto 0;
  flex-shrink: 0;
}

.sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.sheet__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
}

.sheet__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-md);
  transition: all var(--duration-fast) ease;
}
.sheet__close:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

.sheet__body {
  padding: var(--space-5);
  overflow-y: auto;
}

.sheet__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  border-top: 1px solid var(--color-border);
  flex-shrink: 0;
  padding-bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0));
}

/* ── Transitions ── */
.sheet-enter-active,
.sheet-leave-active {
  transition: opacity var(--duration-normal) ease;
}
.sheet-enter-active .sheet,
.sheet-leave-active .sheet {
  transition: transform var(--duration-slow) var(--ease-out);
}
.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}
.sheet-enter-from .sheet,
.sheet-leave-to .sheet {
  transform: translateY(100%);
}
</style>
