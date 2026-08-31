<script setup>
import { reactive, watch } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  course: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'submit'])

const form = reactive({
  name: '',
  code: '',
  lecturer_name: '',
  description: '',
})

const errors = reactive({
  name: '',
})

const isEditing = () => !!props.course

watch(
  () => props.modelValue,
  (open) => {
    if (open && props.course) {
      form.name = props.course.name ?? ''
      form.code = props.course.code ?? ''
      form.lecturer_name = props.course.lecturer_name ?? ''
      form.description = props.course.description ?? ''
    } else if (open) {
      form.name = ''
      form.code = ''
      form.lecturer_name = ''
      form.description = ''
    }
    errors.name = ''
  },
)

function validate() {
  errors.name = ''
  if (!form.name.trim()) {
    errors.name = 'Course name is required'
    return false
  }
  return true
}

function handleSubmit() {
  if (!validate()) return
  emit('submit', {
    name: form.name.trim(),
    code: form.code.trim() || null,
    lecturer_name: form.lecturer_name.trim() || null,
    description: form.description.trim() || null,
  })
}
</script>

<template>
  <BaseModal
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    :title="isEditing() ? 'Edit course' : 'Add course'"
    size="md"
  >
    <form class="course-form" @submit.prevent="handleSubmit" novalidate>
      <BaseInput
        v-model="form.name"
        label="Course name"
        placeholder="e.g., Machine Learning"
        :error="errors.name"
        :disabled="loading"
        required
        autocomplete="off"
      />

      <div class="course-form__row">
        <BaseInput
          v-model="form.code"
          label="Course code"
          placeholder="e.g., CS 4820"
          :disabled="loading"
          autocomplete="off"
        />
        <BaseInput
          v-model="form.lecturer_name"
          label="Lecturer"
          placeholder="e.g., Dr. Chen"
          :disabled="loading"
          autocomplete="off"
        />
      </div>

      <BaseInput
        v-model="form.description"
        label="Description"
        placeholder="Optional course description"
        :disabled="loading"
        textarea
        :rows="3"
      />
    </form>

    <template #footer>
      <BaseButton variant="ghost" :disabled="loading" @click="emit('update:modelValue', false)">
        Cancel
      </BaseButton>
      <BaseButton variant="primary" :loading="loading" @click="handleSubmit">
        {{ isEditing() ? 'Save changes' : 'Add course' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.course-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.course-form__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-4);
}

@media (max-width: 640px) {
  .course-form__row {
    grid-template-columns: 1fr;
  }
}
</style>
