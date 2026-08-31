<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  text: { type: String, default: '' },
  side: {
    type: String,
    default: 'top',
    validator: (v) => ['top', 'bottom', 'left', 'right'].includes(v),
  },
})

const visible = ref(false)
let showTimer = null
let hideTimer = null

function show() {
  clearTimeout(hideTimer)
  showTimer = setTimeout(() => (visible.value = true), 400)
}

function hide() {
  clearTimeout(showTimer)
  hideTimer = setTimeout(() => (visible.value = false), 100)
}

function showImmediate() {
  clearTimeout(hideTimer)
  visible.value = true
}

function hideImmediate() {
  clearTimeout(showTimer)
  visible.value = false
}
</script>

<template>
  <div
    class="tooltip-wrapper"
    @mouseenter="show"
    @mouseleave="hide"
    @focusin="showImmediate"
    @focusout="hideImmediate"
  >
    <slot />
    <Teleport to="body">
      <Transition name="tooltip">
        <div v-if="visible && text" :class="['tooltip', `tooltip--${side}`]" role="tooltip">
          {{ text }}
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.tooltip-wrapper {
  display: inline-flex;
  position: relative;
}

.tooltip {
  position: fixed;
  z-index: var(--z-tooltip);
  padding: var(--space-1\.5) var(--space-2\.5);
  background-color: var(--color-text);
  color: var(--color-text-inverse);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-tight);
  border-radius: var(--radius-sm);
  white-space: nowrap;
  pointer-events: none;
  box-shadow: var(--shadow-md);
}

.tooltip--top {
  transform: translateX(-50%);
  bottom: 100%;
  margin-bottom: 6px;
}
.tooltip--bottom {
  transform: translateX(-50%);
  top: 100%;
  margin-top: 6px;
}
.tooltip--left {
  transform: translateY(-50%);
  right: 100%;
  margin-right: 6px;
}
.tooltip--right {
  transform: translateY(-50%);
  left: 100%;
  margin-left: 6px;
}

.tooltip-enter-active,
.tooltip-leave-active {
  transition: opacity var(--duration-fast) ease;
}
.tooltip-enter-from,
.tooltip-leave-to {
  opacity: 0;
}
</style>
