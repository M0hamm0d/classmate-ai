<script setup>
import { ref, computed } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = defineProps({
  courseId: { type: String, required: true },
  lectureId: { type: String, default: null },
  uploadQueue: { type: Array, default: () => [] },
  uploading: { type: Boolean, default: false },
  supportedTypes: { type: Object, default: () => ({}) },
  maxSize: { type: Number, default: 50 * 1024 * 1024 },
})

const emit = defineEmits(['upload', 'retry', 'clear-completed'])

const isDragOver = ref(false)
const fileInput = ref(null)
const validationError = ref('')

const acceptedExtensions = '.pdf,.jpg,.jpeg,.png,.webp,.gif,.webm,.ogg,.wav,.mp3,.mp4'

function handleDragOver(e) {
  e.preventDefault()
  isDragOver.value = true
}

function handleDragLeave() {
  isDragOver.value = false
}

function handleDrop(e) {
  e.preventDefault()
  isDragOver.value = false
  const files = Array.from(e.dataTransfer.files)
  if (files.length > 0) {
    emit('upload', files)
  }
}

function handleFileSelect(e) {
  const files = Array.from(e.target.files)
  if (files.length > 0) {
    emit('upload', files)
  }
  // Reset input so same file can be re-selected
  e.target.value = ''
}

function openFilePicker() {
  fileInput.value?.click()
}

const hasCompleted = computed(() =>
  props.uploadQueue.some((item) => item.status === 'completed')
)

const activeUploads = computed(() =>
  props.uploadQueue.filter(
    (item) => item.status === 'uploading' || item.status === 'processing'
  )
)

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function statusIcon(status) {
  const map = {
    uploading: '⏳',
    processing: '⚙️',
    completed: '✅',
    failed: '❌',
  }
  return map[status] || '📄'
}

function statusLabel(status) {
  const map = {
    uploading: 'Uploading',
    processing: 'Processing',
    completed: 'Done',
    failed: 'Failed',
  }
  return map[status] || status
}

function fileTypeIcon(fileType) {
  const map = {
    pdf: '📄',
    image: '🖼️',
    audio: '🎵',
  }
  return map[fileType] || '📁'
}
</script>

<template>
  <div class="material-upload">
    <!-- Drop zone -->
    <div
      :class="['drop-zone', { 'drop-zone--active': isDragOver, 'drop-zone--uploading': uploading }]"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @drop="handleDrop"
      @click="openFilePicker"
    >
      <input
        ref="fileInput"
        type="file"
        :accept="acceptedExtensions"
        multiple
        class="drop-zone__input"
        @change="handleFileSelect"
      />

      <div class="drop-zone__content">
        <div class="drop-zone__icon">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path
              d="M16 4v16M10 14l6-6 6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M4 22v4a2 2 0 002 2h20a2 2 0 002-2v-4"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </div>
        <p class="drop-zone__text">
          <span v-if="isDragOver">Drop files here</span>
          <span v-else-if="uploading">Uploading files...</span>
          <span v-else>Drag files here or <strong>click to browse</strong></span>
        </p>
        <p class="drop-zone__hint">
          PDF, images (JPEG, PNG, WebP, GIF), audio (WebM, OGG, WAV, MP3, MP4) — max 50MB
        </p>
      </div>
    </div>

    <!-- Validation error -->
    <div v-if="validationError" class="upload-error">
      {{ validationError }}
    </div>

    <!-- Upload queue -->
    <div v-if="uploadQueue.length > 0" class="upload-queue">
      <div class="upload-queue__header">
        <h4 class="upload-queue__title">Uploads</h4>
        <button
          v-if="hasCompleted"
          class="upload-queue__clear"
          @click="emit('clear-completed')"
        >
          Clear completed
        </button>
      </div>

      <div class="upload-list">
        <div
          v-for="item in uploadQueue"
          :key="item.id"
          :class="['upload-item', `upload-item--${item.status}`]"
        >
          <span class="upload-item__icon">{{ fileTypeIcon(item.fileType) }}</span>
          <div class="upload-item__info">
            <span class="upload-item__name">{{ item.fileName }}</span>
            <span class="upload-item__status">
              {{ statusIcon(item.status) }} {{ statusLabel(item.status) }}
              <span v-if="item.file" class="upload-item__size">
                · {{ formatSize(item.file.size) }}
              </span>
            </span>
            <!-- Progress bar -->
            <div v-if="item.status === 'uploading'" class="upload-item__progress">
              <div class="upload-item__progress-bar" :style="{ width: item.progress + '%' }" />
            </div>
          </div>
          <button
            v-if="item.status === 'failed'"
            class="upload-item__retry"
            @click="emit('retry', item.id)"
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.material-upload {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ── Drop zone ── */
.drop-zone {
  position: relative;
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-8) var(--space-4);
  text-align: center;
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  background-color: var(--color-bg-white);
}

.drop-zone:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.drop-zone--active {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
  border-style: solid;
}

.drop-zone--uploading {
  opacity: 0.6;
  cursor: default;
}

.drop-zone__input {
  display: none;
}

.drop-zone__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.drop-zone__icon {
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-2);
}

.drop-zone--active .drop-zone__icon {
  color: var(--color-primary);
}

.drop-zone__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  max-width: 100%;
  word-break: break-word;
}

.drop-zone__text strong {
  color: var(--color-primary);
}

.drop-zone__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  max-width: 100%;
  word-break: break-word;
}

/* ── Error ── */
.upload-error {
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-error-light);
  border: 1px solid var(--color-error);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: var(--color-error);
}

/* ── Queue ── */
.upload-queue {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.upload-queue__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.upload-queue__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.upload-queue__clear {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  background: none;
  border: none;
  cursor: pointer;
  font-weight: var(--font-weight-medium);
}

.upload-queue__clear:hover {
  text-decoration: underline;
}

.upload-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.upload-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
}

.upload-item--completed {
  border-color: var(--color-success);
  background-color: var(--color-success-light);
}

.upload-item--failed {
  border-color: var(--color-error);
  background-color: var(--color-error-light);
}

.upload-item__icon {
  font-size: var(--font-size-lg);
  flex-shrink: 0;
}

.upload-item__info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.upload-item__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.upload-item__status {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.upload-item__size {
  color: var(--color-text-tertiary);
}

.upload-item__progress {
  height: 3px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-full);
  overflow: hidden;
  margin-top: 2px;
}

.upload-item__progress-bar {
  height: 100%;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  transition: width 0.3s ease;
}

.upload-item__retry {
  font-size: var(--font-size-xs);
  color: var(--color-error);
  background: none;
  border: 1px solid var(--color-error);
  border-radius: var(--radius-sm);
  padding: var(--space-1) var(--space-2);
  cursor: pointer;
  flex-shrink: 0;
  font-weight: var(--font-weight-medium);
}

.upload-item__retry:hover {
  background-color: var(--color-error);
  color: var(--color-text-inverse);
}
</style>
