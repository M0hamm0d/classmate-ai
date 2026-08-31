<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  type: { type: String, default: 'text' },
  error: { type: String, default: '' },
  helper: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  textarea: { type: Boolean, default: false },
  rows: { type: Number, default: 4 },
})

defineEmits(['update:modelValue'])

const describedBy = computed(() => {
  const ids = []
  if (props.error) ids.push(`${props.label}-error`)
  if (props.helper) ids.push(`${props.label}-helper`)
  return ids.length ? ids.join(' ') : undefined
})
</script>

<template>
  <div
    :class="[
      'input-group',
      {
        'input-group--error': error,
        'input-group--disabled': disabled,
        'input-group--textarea': textarea,
      },
    ]"
  >
    <label v-if="label" class="input-label">
      {{ label }}
      <span v-if="required" class="input-required" aria-label="required">*</span>
    </label>

    <div v-if="!textarea" class="input-wrapper">
      <slot name="prefix" />
      <input
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :aria-invalid="!!error || undefined"
        :aria-describedby="describedBy"
        class="input-field"
        @input="$emit('update:modelValue', $event.target.value)"
      />
      <slot name="suffix" />
    </div>

    <textarea
      v-else
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :rows="rows"
      :aria-invalid="!!error || undefined"
      :aria-describedby="describedBy"
      class="input-textarea"
      @input="$emit('update:modelValue', $event.target.value)"
    />

    <p v-if="error" :id="`${label}-error`" class="input-error" role="alert">
      {{ error }}
    </p>
    <p v-else-if="helper" :id="`${label}-helper`" class="input-helper">
      {{ helper }}
    </p>
  </div>
</template>

<style scoped>
.input-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-1\.5);
}

.input-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.input-required {
  color: var(--color-error);
  margin-left: 1px;
}

/* ── Input wrapper ── */
.input-wrapper {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 0 var(--space-3);
  height: var(--touch-target-md);
  transition:
    border-color var(--duration-fast) ease,
    box-shadow var(--duration-fast) ease;
}

.input-wrapper:focus-within {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-ring);
}

.input-group--error .input-wrapper {
  border-color: var(--color-error);
}
.input-group--error .input-wrapper:focus-within {
  box-shadow: var(--shadow-focus-ring-error);
}

.input-group--disabled .input-wrapper {
  background-color: var(--color-bg-subtle);
  opacity: 0.6;
}

/* ── Input field ── */
.input-field {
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

.input-field::placeholder {
  color: var(--color-text-tertiary);
}

.input-field:disabled {
  cursor: not-allowed;
}

/* ── Textarea ── */
.input-textarea {
  width: 100%;
  padding: var(--space-3);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  resize: vertical;
  min-height: 80px;
  transition:
    border-color var(--duration-fast) ease,
    box-shadow var(--duration-fast) ease;
}

.input-textarea:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-ring);
}

.input-textarea::placeholder {
  color: var(--color-text-tertiary);
}

.input-textarea:disabled {
  background-color: var(--color-bg-subtle);
  opacity: 0.6;
  cursor: not-allowed;
}

/* ── Messages ── */
.input-error {
  font-size: var(--font-size-xs);
  color: var(--color-error);
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.input-helper {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}
</style>
