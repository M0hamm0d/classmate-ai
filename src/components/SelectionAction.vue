<script setup>
/**
 * SelectionAction — Small floating action button that appears
 * when the user selects text. Shows "Explain this" action.
 */
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  position: {
    type: Object,
    default: () => ({ x: 0, y: 0 }),
  },
})

const emit = defineEmits(['explain', 'close'])

const btnRef = ref(null)
const adjustedStyle = ref({})

function updatePosition() {
  if (!btnRef.value) return

  const btn = btnRef.value
  const rect = btn.getBoundingClientRect()
  const viewportW = window.innerWidth
  const viewportH = window.innerHeight

  let { x, y } = props.position

  // Center horizontally above the selection
  x = x - rect.width / 2

  // Ensure doesn't overflow edges
  if (x + rect.width > viewportW - 8) x = viewportW - rect.width - 8
  if (x < 8) x = 8

  // Position above selection
  y = y - rect.height - 8

  // If would overflow top, position below
  if (y < 8) {
    y = props.position.y + 8
  }

  adjustedStyle.value = {
    left: `${x}px`,
    top: `${y}px`,
  }
}

watch(
  () => props.visible,
  async (val) => {
    if (val) {
      await nextTick()
      updatePosition()
    }
  },
)

watch(
  () => props.position,
  () => {
    if (props.visible) updatePosition()
  },
)

onMounted(() => {
  window.addEventListener('resize', updatePosition)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updatePosition)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="action-fade">
      <button
        v-if="visible"
        ref="btnRef"
        class="selection-action"
        :style="adjustedStyle"
        @click.stop="emit('explain')"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2" />
          <path
            d="M5.5 5.5a1.5 1.5 0 1 1 1.5 1.5v.5M7 9.5h.01"
            stroke="currentColor"
            stroke-width="1.2"
            stroke-linecap="round"
          />
        </svg>
        Explain this
      </button>
    </Transition>
  </Teleport>
</template>

<style scoped>
.selection-action {
  position: fixed;
  z-index: 99;
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  background-color: var(--color-bg-white);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-muted);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-md);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  white-space: nowrap;
}

.selection-action:hover {
  background-color: var(--color-primary-light);
  border-color: var(--color-primary);
  box-shadow: var(--shadow-lg);
}

/* Transition */
.action-fade-enter-active,
.action-fade-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.action-fade-enter-from,
.action-fade-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
</style>
