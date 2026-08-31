<script setup>
defineProps({
  modelValue: { type: [String, Number], default: '' },
  label: { type: String, default: '' },
  placeholder: { type: String, default: 'Select…' },
  options: {
    type: Array,
    default: () => [],
    // Each: { value: string|number, label: string, disabled?: boolean }
  },
  error: { type: String, default: '' },
  helper: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])
</script>

<template>
  <div
    :class="['select-group', { 'select-group--error': error, 'select-group--disabled': disabled }]"
  >
    <label v-if="label" class="select-label">
      {{ label }}
      <span v-if="required" class="select-required" aria-label="required">*</span>
    </label>
    <div class="select-wrapper">
      <select
        :value="modelValue"
        :disabled="disabled"
        :required="required"
        :aria-invalid="!!error || undefined"
        class="select-field"
        @change="$emit('update:modelValue', $event.target.value)"
      >
        <option value="" disabled>{{ placeholder }}</option>
        <option v-for="opt in options" :key="opt.value" :value="opt.value" :disabled="opt.disabled">
          {{ opt.label }}
        </option>
      </select>
      <svg
        class="select-chevron"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 6l4 4 4-4"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>
    <p v-if="error" class="select-error" role="alert">{{ error }}</p>
    <p v-else-if="helper" class="select-helper">{{ helper }}</p>
  </div>
</template>

<style scoped>
.select-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-1\.5);
}

.select-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.select-required {
  color: var(--color-error);
  margin-left: 1px;
}

.select-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.select-field {
  width: 100%;
  height: var(--touch-target-md);
  padding: 0 var(--space-8) 0 var(--space-3);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  appearance: none;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) ease,
    box-shadow var(--duration-fast) ease;
}

.select-field:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-ring);
}

.select-field:disabled {
  background-color: var(--color-bg-subtle);
  opacity: 0.6;
  cursor: not-allowed;
}

.select-group--error .select-field {
  border-color: var(--color-error);
}
.select-group--error .select-field:focus {
  box-shadow: var(--shadow-focus-ring-error);
}

.select-chevron {
  position: absolute;
  right: var(--space-3);
  color: var(--color-text-tertiary);
  pointer-events: none;
}

.select-error {
  font-size: var(--font-size-xs);
  color: var(--color-error);
}

.select-helper {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}
</style>
