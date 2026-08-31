<script setup>
import { ref, watch, onBeforeUnmount, nextTick } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  align: {
    type: String,
    default: 'start',
    validator: (v) => ['start', 'center', 'end'].includes(v),
  },
})

const emit = defineEmits(['update:modelValue'])

const triggerRef = ref(null)
const menuRef = ref(null)
const menuStyle = ref({})

function toggle() {
  emit('update:modelValue', !props.modelValue)
}

function close() {
  emit('update:modelValue', false)
}

function positionMenu() {
  if (!triggerRef.value || !menuRef.value) return
  const triggerRect = triggerRef.value.getBoundingClientRect()
  const menuEl = menuRef.value

  let left = 0
  if (props.align === 'center') {
    left = triggerRect.width / 2 - menuEl.offsetWidth / 2
  } else if (props.align === 'end') {
    left = triggerRect.width - menuEl.offsetWidth
  }

  menuStyle.value = {
    position: 'absolute',
    top: `${triggerRect.height + 4}px`,
    left: `${left}px`,
  }
}

watch(
  () => props.modelValue,
  async (open) => {
    if (open) {
      await nextTick()
      positionMenu()
      document.addEventListener('click', onOutsideClick)
      document.addEventListener('keydown', onKeydown)
    } else {
      document.removeEventListener('click', onOutsideClick)
      document.removeEventListener('keydown', onKeydown)
    }
  },
)

onBeforeUnmount(() => {
  document.removeEventListener('click', onOutsideClick)
  document.removeEventListener('keydown', onKeydown)
})

function onOutsideClick(e) {
  if (
    triggerRef.value &&
    !triggerRef.value.contains(e.target) &&
    menuRef.value &&
    !menuRef.value.contains(e.target)
  ) {
    close()
  }
}

function onKeydown(e) {
  if (e.key === 'Escape') close()
}

function onMenuKeydown(e) {
  const items = menuRef.value?.querySelectorAll('[role="menuitem"], [role="menuitemcheckbox"]')
  if (!items) return
  const currentIndex = Array.from(items).indexOf(document.activeElement)

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    const next = currentIndex < items.length - 1 ? currentIndex + 1 : 0
    items[next]?.focus()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    const prev = currentIndex > 0 ? currentIndex - 1 : items.length - 1
    items[prev]?.focus()
  } else if (e.key === 'Home') {
    e.preventDefault()
    items[0]?.focus()
  } else if (e.key === 'End') {
    e.preventDefault()
    items[items.length - 1]?.focus()
  }
}
</script>

<template>
  <div class="dropdown" :class="{ 'dropdown--open': modelValue }">
    <div
      ref="triggerRef"
      class="dropdown__trigger"
      @click="toggle"
      @keydown.enter.prevent="toggle"
      @keydown.space.prevent="toggle"
    >
      <slot name="trigger" :is-open="modelValue" />
    </div>

    <Teleport to="body">
      <Transition name="dropdown">
        <div
          v-if="modelValue"
          ref="menuRef"
          :class="['dropdown__menu', `dropdown__menu--${align}`]"
          role="menu"
          :style="menuStyle"
          @keydown="onMenuKeydown"
        >
          <slot :close="close" />
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.dropdown {
  position: relative;
  display: inline-flex;
}

.dropdown__trigger {
  display: inline-flex;
}

.dropdown__menu {
  z-index: var(--z-dropdown);
  min-width: 180px;
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  padding: var(--space-1);
}

.dropdown__menu--start {
  left: 0;
}
.dropdown__menu--center {
  left: 50%;
  transform: translateX(-50%);
}
.dropdown__menu--end {
  right: 0;
}

/* Transitions */
.dropdown-enter-active,
.dropdown-leave-active {
  transition:
    opacity var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-out);
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
