<script setup>
/**
 * NoteEditor — Simple text editor for personal notes with autosave.
 * Clean, focused writing experience with clear save status.
 */
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  loading: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
  saved: { type: Boolean, default: true },
  wordCount: { type: Number, default: 0 },
  lastSaved: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'save', 'delete'])

// ── Local state ──
const textareaRef = ref(null)
const localContent = ref(props.modelValue)
const showDeleteConfirm = ref(false)
const isFocused = ref(false)

// ── Autosave ──
let autosaveTimer = null
const AUTOSAVE_DELAY = 2000 // 2 seconds

function handleInput() {
  localContent.value = textareaRef.value?.value ?? ''
  emit('update:modelValue', localContent.value)

  // Debounce autosave
  clearTimeout(autosaveTimer)
  autosaveTimer = setTimeout(() => {
    if (localContent.value.trim()) {
      emit('save', localContent.value)
    }
  }, AUTOSAVE_DELAY)
}

function handleManualSave() {
  clearTimeout(autosaveTimer)
  emit('save', localContent.value)
}

function handleDelete() {
  showDeleteConfirm.value = true
}

function confirmDelete() {
  showDeleteConfirm.value = false
  emit('delete')
}

// ── Sync external changes ──
watch(
  () => props.modelValue,
  (val) => {
    if (val !== localContent.value) {
      localContent.value = val
    }
  },
)

// ── Auto-resize textarea ──
function autoResize() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.max(200, el.scrollHeight)}px`
}

watch(localContent, () => {
  autoResize()
})

// ── Cleanup ──
onBeforeUnmount(() => {
  clearTimeout(autosaveTimer)
})

// ── Save status display ──
const statusText = computed(() => {
  if (props.saving) return 'Saving...'
  if (!props.saved) return 'Unsaved changes'
  if (props.lastSaved) return `Saved ${props.lastSaved}`
  return 'Saved'
})

const statusClass = computed(() => {
  if (props.saving) return 'status--saving'
  if (!props.saved) return 'status--unsaved'
  return 'status--saved'
})
</script>

<template>
  <div class="note-editor">
    <!-- ── Header ── -->
    <div class="note-editor__header">
      <div class="note-editor__status">
        <span :class="['note-editor__status-dot', statusClass]" />
        <span class="note-editor__status-text">{{ statusText }}</span>
      </div>
      <div class="note-editor__meta">
        <span v-if="wordCount" class="note-editor__word-count">
          {{ wordCount }} {{ wordCount === 1 ? 'word' : 'words' }}
        </span>
        <BaseButton variant="ghost" size="sm" :disabled="saving || saved" @click="handleManualSave">
          Save
        </BaseButton>
        <BaseButton variant="ghost" size="sm" @click="handleDelete">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path
              d="M2.5 3.5h9M5 3.5V2.5a1 1 0 011-1h2a1 1 0 011 1v1M4 3.5v7a1 1 0 001 1h4a1 1 0 001-1v-7"
              stroke="currentColor"
              stroke-width="1.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </BaseButton>
      </div>
    </div>

    <!-- ── Editor ── -->
    <div class="note-editor__body" :class="{ 'note-editor__body--focused': isFocused }">
      <textarea
        v-if="!loading"
        ref="textareaRef"
        :value="localContent"
        class="note-editor__textarea"
        placeholder="Start writing your notes here...

These are your personal notes — separate from AI-generated notes. Use this space to:
• Write your own observations
• Add questions to ask later
• Summarize in your own words
• Jot down things to review"
        spellcheck="true"
        @input="handleInput"
        @focus="isFocused = true"
        @blur="isFocused = false"
      />

      <!-- Loading state -->
      <div v-else class="note-editor__loading">
        <LoadingSpinner size="sm" />
        <span>Loading notes...</span>
      </div>
    </div>

    <!-- ── Footer hint ── -->
    <div class="note-editor__footer">
      <span class="note-editor__hint"> Your notes are saved automatically every 2 seconds </span>
    </div>

    <!-- ── Delete confirmation ── -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete your notes?"
      message="This will permanently delete your personal notes for this lecture. AI-generated notes will not be affected."
      confirm-label="Delete notes"
      variant="danger"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.note-editor {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--color-bg-white);
}

/* ── Header ── */
.note-editor__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background-color: var(--color-bg-subtle);
}

.note-editor__status {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.note-editor__status-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.status--saved {
  background-color: var(--color-success);
}

.status--unsaved {
  background-color: var(--color-warning);
  animation: pulse 1.5s ease-in-out infinite;
}

.status--saving {
  background-color: var(--color-primary);
  animation: pulse 1s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}

.note-editor__status-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.note-editor__meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.note-editor__word-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  padding-right: var(--space-2);
  border-right: 1px solid var(--color-border);
}

/* ── Body ── */
.note-editor__body {
  flex: 1;
  min-height: 200px;
  transition: border-color var(--duration-fast) ease;
}

.note-editor__body--focused {
  border-color: var(--color-primary);
}

.note-editor__textarea {
  width: 100%;
  min-height: 200px;
  padding: var(--space-4);
  border: none;
  outline: none;
  resize: vertical;
  font-family: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  line-height: var(--line-height-relaxed);
  background: none;
}

.note-editor__textarea::placeholder {
  color: var(--color-text-tertiary);
}

.note-editor__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: 200px;
  color: var(--color-text-tertiary);
  font-size: var(--font-size-sm);
}

/* ── Footer ── */
.note-editor__footer {
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--color-border);
  background-color: var(--color-bg-subtle);
}

.note-editor__hint {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .note-editor__header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-2);
  }

  .note-editor__meta {
    width: 100%;
    justify-content: space-between;
  }

  .note-editor__textarea {
    padding: var(--space-3);
    font-size: var(--font-size-base); /* Larger touch target on mobile */
  }
}
</style>
