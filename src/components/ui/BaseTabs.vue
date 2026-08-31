<script setup>
import { ref, onMounted, nextTick, watch } from 'vue'

const props = defineProps({
  tabs: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue'])

const tabsRef = ref(null)
const indicatorStyle = ref({})

function updateIndicator() {
  if (!tabsRef.value) return
  const activeTab = tabsRef.value.querySelector('.tab--active')
  if (activeTab) {
    const rect = activeTab.getBoundingClientRect()
    const parentRect = tabsRef.value.getBoundingClientRect()
    indicatorStyle.value = {
      left: `${rect.left - parentRect.left + tabsRef.value.scrollLeft}px`,
      width: `${rect.width}px`,
    }
  }
}

onMounted(() => nextTick(updateIndicator))
watch(
  () => props.modelValue,
  () => nextTick(updateIndicator),
)

function handleKeydown(e) {
  const tabIds = props.tabs.map((t) => t.id)
  const currentIndex = tabIds.indexOf(props.modelValue)
  let nextIndex

  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    e.preventDefault()
    nextIndex = (currentIndex + 1) % tabIds.length
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault()
    nextIndex = (currentIndex - 1 + tabIds.length) % tabIds.length
  } else if (e.key === 'Home') {
    e.preventDefault()
    nextIndex = 0
  } else if (e.key === 'End') {
    e.preventDefault()
    nextIndex = tabIds.length - 1
  }

  if (nextIndex !== undefined) {
    emit('update:modelValue', tabIds[nextIndex])
    // Focus the new tab button
    nextTick(() => {
      const buttons = tabsRef.value?.querySelectorAll('.tab')
      buttons?.[nextIndex]?.focus()
    })
  }
}
</script>

<template>
  <div class="tabs-wrapper">
    <div ref="tabsRef" class="tabs" role="tablist" @keydown="handleKeydown">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        :class="['tab', { 'tab--active': modelValue === tab.id }]"
        role="tab"
        :aria-selected="modelValue === tab.id"
        :tabindex="modelValue === tab.id ? 0 : -1"
        @click="emit('update:modelValue', tab.id)"
      >
        <span class="tab__label">{{ tab.label }}</span>
        <span v-if="tab.count !== undefined" class="tab__count">{{ tab.count }}</span>
      </button>
      <span class="tabs__indicator" :style="indicatorStyle" />
    </div>
  </div>
</template>

<style scoped>
.tabs-wrapper {
  margin-bottom: var(--space-6);
}

.tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid var(--color-border);
  position: relative;
  overflow-x: auto;
  scrollbar-width: none;
}

.tabs::-webkit-scrollbar {
  display: none;
}

.tab {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  border: none;
  background: none;
  white-space: nowrap;
  cursor: pointer;
  position: relative;
  transition: color var(--duration-fast) ease;
}

.tab:hover {
  color: var(--color-text);
}

.tab--active {
  color: var(--color-primary);
}

.tab:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
  border-radius: var(--radius-sm);
}

.tab__count {
  background-color: var(--color-bg-subtle);
  color: var(--color-text-tertiary);
  padding: 1px var(--space-2);
  border-radius: var(--radius-full);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-tight);
}

.tab--active .tab__count {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
}

/* Animated underline indicator */
.tabs__indicator {
  position: absolute;
  bottom: -1px;
  height: 2px;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  transition:
    left var(--duration-normal) var(--ease-out),
    width var(--duration-normal) var(--ease-out);
  pointer-events: none;
}
</style>
