<script setup>
import { ref, computed } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'

const props = defineProps({
  materials: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: String, default: null },
})

const emit = defineEmits(['retry', 'delete', 'view', 'view-text'])

const showDeleteConfirm = ref(false)
const deleteTarget = ref(null)
const expandedId = ref(null)

const statusConfig = {
  uploading: { variant: 'warning', label: 'Uploading' },
  processing: { variant: 'warning', label: 'Processing' },
  ready: { variant: 'success', label: 'Ready' },
  failed: { variant: 'error', label: 'Failed' },
}

function fileTypeIcon(fileType) {
  const map = { pdf: '📄', image: '🖼️', audio: '🎵' }
  return map[fileType] || '📁'
}

function formatSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function confirmDelete(material) {
  deleteTarget.value = material
  showDeleteConfirm.value = true
}

function handleDelete() {
  if (!deleteTarget.value) return
  emit('delete', deleteTarget.value.id)
  showDeleteConfirm.value = false
  deleteTarget.value = null
}

function toggleExpand(id) {
  expandedId.value = expandedId.value === id ? null : id
}

function truncateText(text, maxLen = 300) {
  if (!text || text.length <= maxLen) return text
  return text.substring(0, maxLen) + '...'
}
</script>

<template>
  <div class="material-list">
    <!-- Loading -->
    <div v-if="loading" class="material-list__loading">
      <LoadingSpinner size="md" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="material-list__error">
      <p>{{ error }}</p>
    </div>

    <!-- Empty -->
    <EmptyState
      v-else-if="materials.length === 0"
      title="No materials uploaded"
      description="Upload PDFs, images, or audio files to use as study materials."
    >
      <template #icon>📁</template>
    </EmptyState>

    <!-- Materials -->
    <div v-else class="materials">
      <div
        v-for="material in materials"
        :key="material.id"
        :class="['material-card', `material-card--${material.status}`]"
      >
        <div class="material-card__header">
          <span class="material-card__icon">{{ fileTypeIcon(material.file_type) }}</span>
          <div class="material-card__info">
            <h4 class="material-card__name">{{ material.file_name }}</h4>
            <p class="material-card__meta">
              {{ material.file_type.toUpperCase() }} · {{ formatSize(material.file_size) }} · {{ formatDate(material.created_at) }}
            </p>
          </div>
          <BaseBadge
            :variant="statusConfig[material.status]?.variant || 'default'"
            size="sm"
          >
            {{ statusConfig[material.status]?.label || material.status }}
          </BaseBadge>
        </div>

        <!-- Summary preview (ready only) -->
        <div v-if="material.status === 'ready' && material.summary" class="material-card__summary">
          <p class="material-card__summary-text">{{ truncateText(material.summary) }}</p>
        </div>

        <!-- Error message -->
        <div v-if="material.status === 'failed' && material.error_message" class="material-card__error">
          {{ material.error_message }}
        </div>

        <!-- Actions -->
        <div class="material-card__actions">
          <button
            v-if="material.status === 'ready' && material.extracted_text"
            class="material-action"
            @click="emit('view-text', material)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="2" y="1" width="10" height="12" rx="2" stroke="currentColor" stroke-width="1.2" />
              <path d="M5 4h4M5 7h4M5 10h2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
            </svg>
            Read
          </button>
          <button
            v-if="material.status === 'ready'"
            class="material-action"
            @click="emit('view', material)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 7s2.5-4 6-4 6 4 6 4-2.5 4-6 4-6-4-6-4z" stroke="currentColor" stroke-width="1.2" />
              <circle cx="7" cy="7" r="2" stroke="currentColor" stroke-width="1.2" />
            </svg>
            View
          </button>
          <button
            v-if="material.status === 'failed'"
            class="material-action"
            @click="emit('retry', material.id)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1.5 7a5.5 5.5 0 019.9-3.3M12.5 7a5.5 5.5 0 01-9.9 3.3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
              <path d="M11.4 1v2.7H8.7M2.6 13v-2.7h2.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            Retry
          </button>
          <button class="material-action material-action--danger" @click="confirmDelete(material)">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 3.5h8M5 3.5V2.5h4v1M3.5 3.5v7a1 1 0 001 1h5a1 1 0 001-1v-7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            Delete
          </button>
        </div>
      </div>
    </div>

    <!-- Delete confirmation -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete material"
      :message="`Delete \\u201c${deleteTarget?.file_name}\\u201d? This cannot be undone.`"
      confirm-label="Delete"
      variant="danger"
      @confirm="handleDelete"
    />
  </div>
</template>

<style scoped>
.material-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.material-list__loading {
  display: flex;
  justify-content: center;
  padding: var(--space-8);
}

.material-list__error {
  padding: var(--space-4);
  background-color: var(--color-error-light);
  border: 1px solid var(--color-error);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-error);
}

.materials {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.material-card {
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.material-card--failed {
  border-color: var(--color-error);
}

.material-card__header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.material-card__icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.material-card__info {
  flex: 1;
  min-width: 0;
}

.material-card__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.material-card__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.material-card__summary {
  margin-top: var(--space-3);
  padding: var(--space-3);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
}

.material-card__summary-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.material-card__error {
  margin-top: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-error-light);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: var(--color-error);
}

.material-card__actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.material-action {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  background: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.material-action:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.material-action--danger:hover {
  border-color: var(--color-error);
  color: var(--color-error);
  background-color: var(--color-error-light);
}
</style>
