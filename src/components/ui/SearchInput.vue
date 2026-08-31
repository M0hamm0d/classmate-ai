<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Search…' },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg'].includes(v),
  },
})

const emit = defineEmits(['update:modelValue', 'search', 'clear'])

const hasValue = computed(() => props.modelValue.length > 0)

function onKeydown(e) {
  if (e.key === 'Enter') emit('search', props.modelValue)
  if (e.key === 'Escape' && hasValue.value) {
    emit('update:modelValue', '')
    emit('clear')
  }
}

function clear() {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<template>
  <div :class="['search', `search--${size}`]">
    <svg
      class="search__icon"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.5" />
      <path d="M12.5 12.5L16 16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
    </svg>
    <input
      type="search"
      :value="modelValue"
      :placeholder="placeholder"
      class="search__field"
      aria-label="Search"
      @input="$emit('update:modelValue', $event.target.value)"
      @keydown="onKeydown"
    />
    <Transition name="fade">
      <button v-if="hasValue" class="search__clear" @click="clear" aria-label="Clear search">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path
            d="M10.5 3.5L3.5 10.5M3.5 3.5l7 7"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </Transition>
    <kbd v-if="!hasValue && size !== 'sm'" class="search__kbd" aria-hidden="true">⌘K</kbd>
  </div>
</template>

<style scoped>
.search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  background-color: var(--color-bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  padding: 0 var(--space-3);
  width: 100%;
  transition:
    background-color var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    box-shadow var(--duration-fast) ease;
}

.search--sm {
  height: 34px;
}
.search--md {
  height: var(--touch-target-md);
}
.search--lg {
  height: var(--touch-target-lg);
}

.search:focus-within {
  background-color: var(--color-bg-white);
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-ring);
}

.search__icon {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.search__field {
  flex: 1;
  border: none;
  outline: none;
  background: none;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  height: 100%;
  padding: 0;
  min-width: 0;
}

.search__field::placeholder {
  color: var(--color-text-tertiary);
}

/* Remove native search clear button */
.search__field::-webkit-search-cancel-button {
  appearance: none;
}

.search__clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--color-text-tertiary);
  border-radius: var(--radius-sm);
  flex-shrink: 0;
  transition: all var(--duration-fast) ease;
}
.search__clear:hover {
  color: var(--color-text);
  background-color: var(--color-bg-muted);
}

.search__kbd {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  padding: 1px var(--space-1\.5);
  flex-shrink: 0;
  line-height: var(--line-height-tight);
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--duration-fast) ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
