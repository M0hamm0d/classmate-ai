<script setup>
defineProps({
  padding: {
    type: String,
    default: 'md',
    validator: (v) => ['none', 'sm', 'md', 'lg'].includes(v),
  },
  hoverable: { type: Boolean, default: false },
  clickable: { type: Boolean, default: false },
  selected: { type: Boolean, default: false },
  tag: { type: String, default: 'div' },
})
</script>

<template>
  <component
    :is="tag"
    :class="[
      'card',
      `card--padding-${padding}`,
      {
        'card--hoverable': hoverable,
        'card--clickable': clickable,
        'card--selected': selected,
      },
    ]"
  >
    <div v-if="$slots.media" class="card__media">
      <slot name="media" />
    </div>
    <div v-if="$slots.header || $slots.default" class="card__body">
      <div v-if="$slots.header" class="card__header">
        <slot name="header" />
      </div>
      <slot />
    </div>
    <div v-if="$slots.footer" class="card__footer">
      <slot name="footer" />
    </div>
  </component>
</template>

<style scoped>
.card {
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  transition:
    box-shadow var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    background-color var(--duration-fast) ease;
  overflow: hidden;
}

/* Padding */
.card--padding-none {
  padding: 0;
}
.card--padding-sm {
  padding: var(--space-3);
}
.card--padding-md {
  padding: var(--space-5);
}
.card--padding-lg {
  padding: var(--space-8);
}

/* Hoverable */
.card--hoverable:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--color-border-strong);
}

/* Clickable */
.card--clickable {
  cursor: pointer;
}
.card--clickable:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--color-primary-muted);
}
.card--clickable:active {
  box-shadow: var(--shadow-sm);
}

/* Selected */
.card--selected {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

/* Slots */
.card__media {
  overflow: hidden;
}

.card__media img,
.card__media :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card__body {
  display: flex;
  flex-direction: column;
}

.card__header {
  margin-bottom: var(--space-3);
}

.card__footer {
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border-light);
}
</style>
