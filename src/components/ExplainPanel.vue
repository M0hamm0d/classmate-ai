<script setup>
/**
 * ExplainPanel — Shows contextual explanations for selected text.
 * Desktop: floating popover near the selection.
 * Mobile: bottom sheet.
 */
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useExplain } from '@/composables/useExplain'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = defineProps({
  lectureId: { type: String, required: true },
  visible: { type: Boolean, default: false },
  selectedText: { type: String, default: '' },
  position: {
    type: Object,
    default: () => ({ x: 0, y: 0 }),
    // { x: number, y: number } — viewport coordinates for popover positioning
  },
})

const emit = defineEmits(['close'])

const { explaining, explanation, error, explanationMode, explanationModes, explain, clear } =
  useExplain(props.lectureId)

const panelRef = ref(null)
const adjustedStyle = ref({})

// ── Position the popover ──
function updatePosition() {
  if (!panelRef.value) return

  const panel = panelRef.value
  const rect = panel.getBoundingClientRect()
  const viewportW = window.innerWidth
  const viewportH = window.innerHeight

  let { x, y } = props.position

  // Desktop popover positioning
  if (viewportW > 768) {
    // Ensure popover doesn't overflow right edge
    if (x + rect.width > viewportW - 16) {
      x = viewportW - rect.width - 16
    }
    // Ensure popover doesn't overflow left edge
    if (x < 16) x = 16
    // Ensure popover doesn't overflow bottom
    if (y + rect.height > viewportH - 16) {
      y = props.position.y - rect.height - 8 // Show above selection
    }
    // Ensure popover doesn't overflow top
    if (y < 16) y = 16

    adjustedStyle.value = {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
    }
  } else {
    // Mobile: full-width bottom sheet
    adjustedStyle.value = {}
  }
}

watch(
  () => props.visible,
  async (val) => {
    if (val) {
      await nextTick()
      updatePosition()
    } else {
      clear()
    }
  },
)

watch(
  () => props.position,
  () => {
    if (props.visible) updatePosition()
  },
)

// ── Close on outside click (desktop) ──
function handleOutsideClick(e) {
  if (!panelRef.value?.contains(e.target)) {
    emit('close')
  }
}

// ── Close on Escape ──
function handleKeydown(e) {
  if (e.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
})

// ── Handle explanation request ──
async function handleExplain(mode) {
  await explain(props.selectedText, mode)
}

// ── Simple markdown rendering ──
function renderMarkdown(text) {
  if (!text) return ''
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code class="explain-code">$1</code>')
    .replace(/^### (.+)$/gm, '<h4 class="explain-h4">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 class="explain-h3">$1</h3>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul class="explain-list">$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
}

// ── Check if mobile ──
const isMobile = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth <= 768
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<template>
  <!-- Backdrop (mobile only) -->
  <div v-if="visible && isMobile" class="explain-backdrop" @click="emit('close')" />

  <!-- Panel -->
  <div
    v-if="visible"
    ref="panelRef"
    :class="['explain-panel', { 'explain-panel--mobile': isMobile }]"
    :style="isMobile ? {} : adjustedStyle"
  >
    <!-- Header -->
    <div class="explain-panel__header">
      <div class="explain-panel__selected">
        <span class="explain-panel__selected-label">Selected:</span>
        <span class="explain-panel__selected-text">"{{ selectedText }}"</span>
      </div>
      <button class="explain-panel__close" @click="emit('close')" aria-label="Close">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M10.5 3.5L3.5 10.5M3.5 3.5l7 7"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>

    <!-- Mode selector (before explanation) -->
    <div v-if="!explanation && !explaining" class="explain-panel__modes">
      <span class="explain-panel__modes-label">How would you like it explained?</span>
      <div class="explain-panel__mode-grid">
        <button
          v-for="mode in explanationModes"
          :key="mode.value"
          class="explain-panel__mode-btn"
          @click="handleExplain(mode.value)"
        >
          <span class="explain-panel__mode-icon">{{ mode.icon }}</span>
          <span class="explain-panel__mode-label">{{ mode.label }}</span>
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="explaining" class="explain-panel__loading">
      <LoadingSpinner size="sm" />
      <span class="explain-panel__loading-text">Explaining...</span>
    </div>

    <!-- Error -->
    <div v-if="error" class="explain-panel__error">
      <p>{{ error }}</p>
      <BaseButton variant="ghost" size="sm" @click="handleExplain(explanationMode)">
        Try again
      </BaseButton>
    </div>

    <!-- Explanation result -->
    <div v-if="explanation && !explaining" class="explain-panel__result">
      <div class="explain-panel__result-content" v-html="renderMarkdown(explanation)" />
    </div>

    <!-- Footer actions -->
    <div v-if="explanation && !explaining" class="explain-panel__footer">
      <span class="explain-panel__mode-current">
        {{ explanationModes.find((m) => m.value === explanationMode)?.label }}
      </span>
      <div class="explain-panel__footer-actions">
        <button
          v-for="mode in explanationModes"
          :key="mode.value"
          :class="[
            'explain-panel__footer-btn',
            { 'explain-panel__footer-btn--active': explanationMode === mode.value },
          ]"
          @click="handleExplain(mode.value)"
        >
          {{ mode.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── Backdrop ── */
.explain-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.3);
  z-index: 100;
}

/* ── Panel (desktop popover) ── */
.explain-panel {
  z-index: 101;
  width: 380px;
  max-height: 480px;
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Panel (mobile bottom sheet) ── */
.explain-panel--mobile {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  width: 100%;
  max-height: 70vh;
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  border-bottom: none;
}

/* ── Header ── */
.explain-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.explain-panel__selected {
  flex: 1;
  min-width: 0;
}

.explain-panel__selected-label {
  display: block;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  margin-bottom: var(--space-1);
}

.explain-panel__selected-text {
  font-size: var(--font-size-sm);
  color: var(--color-text);
  font-style: italic;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: var(--line-height-relaxed);
}

.explain-panel__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  transition: all var(--duration-fast) ease;
}

.explain-panel__close:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

/* ── Modes ── */
.explain-panel__modes {
  padding: var(--space-4);
}

.explain-panel__modes-label {
  display: block;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-3);
}

.explain-panel__mode-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}

.explain-panel__mode-btn {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3);
  background-color: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.explain-panel__mode-btn:hover {
  background-color: var(--color-primary-light);
  border-color: var(--color-primary-muted);
}

.explain-panel__mode-icon {
  font-size: var(--font-size-base);
}

.explain-panel__mode-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

/* ── Loading ── */
.explain-panel__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-8);
}

.explain-panel__loading-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* ── Error ── */
.explain-panel__error {
  padding: var(--space-4);
  text-align: center;
}

.explain-panel__error p {
  font-size: var(--font-size-sm);
  color: var(--color-error);
  margin: 0 0 var(--space-3) 0;
}

/* ── Result ── */
.explain-panel__result {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-4);
}

.explain-panel__result-content {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.explain-panel__result-content :deep(h3),
.explain-panel__result-content :deep(h4) {
  color: var(--color-text);
  font-weight: var(--font-weight-semibold);
  margin: var(--space-3) 0 var(--space-2) 0;
}

.explain-panel__result-content :deep(.explain-code) {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  background-color: var(--color-bg-muted);
  padding: 1px var(--space-1);
  border-radius: var(--radius-sm);
}

.explain-panel__result-content :deep(.explain-list) {
  margin: var(--space-2) 0;
  padding-left: var(--space-5);
  list-style: disc;
}

.explain-panel__result-content :deep(li) {
  margin-bottom: var(--space-1);
}

/* ── Footer ── */
.explain-panel__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg-subtle);
}

.explain-panel__mode-current {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  flex-shrink: 0;
}

.explain-panel__footer-actions {
  display: flex;
  gap: var(--space-1);
  flex-wrap: wrap;
}

.explain-panel__footer-btn {
  padding: var(--space-1) var(--space-2);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  background: none;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.explain-panel__footer-btn:hover {
  color: var(--color-text);
  background-color: var(--color-bg-white);
}

.explain-panel__footer-btn--active {
  color: var(--color-primary);
  background-color: var(--color-primary-light);
  border-color: var(--color-primary-muted);
}
</style>
