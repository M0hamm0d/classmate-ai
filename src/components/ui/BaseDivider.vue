<script setup>
defineProps({
  spacing: {
    type: String,
    default: 'md',
    validator: (v) => ['none', 'sm', 'md', 'lg'].includes(v),
  },
  label: { type: String, default: '' },
})
</script>

<template>
  <div :class="['divider', `divider--${spacing}`, { 'divider--labeled': label }]">
    <template v-if="label">
      <span class="divider__line" />
      <span class="divider__label">{{ label }}</span>
      <span class="divider__line" />
    </template>
    <hr v-else class="divider__hr" />
  </div>
</template>

<style scoped>
.divider {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.divider--none {
  margin: 0;
}
.divider--sm {
  margin: var(--space-2) 0;
}
.divider--md {
  margin: var(--space-4) 0;
}
.divider--lg {
  margin: var(--space-6) 0;
}

.divider__hr {
  width: 100%;
  height: 1px;
  border: none;
  background-color: var(--color-border);
}

.divider__line {
  flex: 1;
  height: 1px;
  background-color: var(--color-border);
}

.divider__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  white-space: nowrap;
}
</style>
