<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'

const props = defineProps({
  material: { type: Object, default: null },
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const loading = ref(false)
const signedUrl = ref(null)
const viewerError = ref(null)

// PDF iframe or image src
const isPdf = computed(() => props.material?.file_type === 'pdf')
const isImage = computed(() => props.material?.file_type === 'image')
const isAudio = computed(() => props.material?.file_type === 'audio')

// Fetch signed URL when opened
watch(() => props.visible, async (val) => {
  if (val && props.material && !signedUrl.value) {
    loading.value = true
    viewerError.value = null
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
      const supabase = createClient(supabaseUrl, supabaseAnonKey)

      const { data, error } = await supabase.storage
        .from('materials')
        .createSignedUrl(props.material.storage_path, 3600)

      if (error) throw error
      signedUrl.value = data?.signedUrl
    } catch (err) {
      viewerError.value = err.message || 'Failed to load file'
    } finally {
      loading.value = false
    }
  }
})

// Reset when material changes
watch(() => props.material?.id, () => {
  signedUrl.value = null
  viewerError.value = null
})

// Close on Escape
function handleKeydown(e) {
  if (e.key === 'Escape' && props.visible) {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})

function downloadFile() {
  if (signedUrl.value) {
    const a = document.createElement('a')
    a.href = signedUrl.value
    a.download = props.material?.file_name || 'download'
    a.click()
  }
}

function formatSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
</script>

<template>
  <Teleport to="body">
    <Transition name="viewer">
      <div v-if="visible && material" class="viewer-overlay" @click.self="emit('close')">
        <div class="viewer-panel">
          <!-- Header -->
          <div class="viewer-header">
            <div class="viewer-header__info">
              <h3 class="viewer-header__title">{{ material.file_name }}</h3>
              <span class="viewer-header__meta">
                {{ material.file_type.toUpperCase() }} · {{ formatSize(material.file_size) }}
              </span>
            </div>
            <div class="viewer-header__actions">
              <BaseButton variant="ghost" size="sm" @click="downloadFile">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 2v8M4 7l3 3 3-3M2 11v1h10v-1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                Download
              </BaseButton>
              <button class="viewer-close" @click="emit('close')" aria-label="Close viewer">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Content -->
          <div class="viewer-content">
            <!-- Loading -->
            <div v-if="loading" class="viewer-loading">
              <LoadingSpinner size="md" />
              <p>Loading file...</p>
            </div>

            <!-- Error -->
            <div v-else-if="viewerError" class="viewer-error">
              <p>{{ viewerError }}</p>
            </div>

            <!-- PDF -->
            <iframe
              v-else-if="isPdf && signedUrl"
              :src="signedUrl"
              class="viewer-pdf"
              frameborder="0"
            />

            <!-- Image -->
            <div v-else-if="isImage && signedUrl" class="viewer-image-wrapper">
              <img :src="signedUrl" :alt="material.file_name" class="viewer-image" />
            </div>

            <!-- Audio -->
            <div v-else-if="isAudio && signedUrl" class="viewer-audio">
              <div class="viewer-audio__icon">🎵</div>
              <p class="viewer-audio__name">{{ material.file_name }}</p>
              <audio :src="signedUrl" controls class="viewer-audio__player" />
            </div>
          </div>

          <!-- Extracted text preview -->
          <div v-if="material.extracted_text && !loading" class="viewer-text">
            <h4 class="viewer-text__title">Extracted Text</h4>
            <div class="viewer-text__content">
              {{ material.extracted_text.substring(0, 2000) }}
              <span v-if="material.extracted_text.length > 2000" class="viewer-text__more">
                ... ({{ material.extracted_text.length.toLocaleString() }} characters total)
              </span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* ── Overlay ── */
.viewer-overlay {
  position: fixed;
  inset: 0;
  background-color: var(--color-bg-overlay);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
}

/* ── Panel ── */
.viewer-panel {
  width: 100%;
  max-width: 1000px;
  max-height: 90vh;
  background-color: var(--color-bg-white);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Header ── */
.viewer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.viewer-header__info {
  min-width: 0;
}

.viewer-header__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewer-header__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.viewer-header__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.viewer-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  background: none;
  border: none;
  cursor: pointer;
}

.viewer-close:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

/* ── Content ── */
.viewer-content {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

.viewer-loading,
.viewer-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-12);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

/* PDF */
.viewer-pdf {
  width: 100%;
  height: 60vh;
  border: none;
}

/* Image */
.viewer-image-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  min-height: 300px;
  background-color: var(--color-bg-subtle);
}

.viewer-image {
  max-width: 100%;
  max-height: 60vh;
  object-fit: contain;
  border-radius: var(--radius-md);
}

/* Audio */
.viewer-audio {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-12);
}

.viewer-audio__icon {
  font-size: 48px;
}

.viewer-audio__name {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.viewer-audio__player {
  width: 100%;
  max-width: 400px;
}

/* ── Extracted text ── */
.viewer-text {
  border-top: 1px solid var(--color-border);
  padding: var(--space-4) var(--space-5);
  max-height: 200px;
  overflow-y: auto;
}

.viewer-text__title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-2);
}

.viewer-text__content {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  white-space: pre-wrap;
}

.viewer-text__more {
  color: var(--color-text-tertiary);
  font-style: italic;
}

/* ── Transition ── */
.viewer-enter-active,
.viewer-leave-active {
  transition: opacity var(--duration-normal) ease;
}

.viewer-enter-active .viewer-panel,
.viewer-leave-active .viewer-panel {
  transition: transform var(--duration-normal) var(--ease-out);
}

.viewer-enter-from,
.viewer-leave-to {
  opacity: 0;
}

.viewer-enter-from .viewer-panel {
  transform: scale(0.95);
}

.viewer-leave-to .viewer-panel {
  transform: scale(0.95);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .viewer-overlay {
    padding: 0;
  }

  .viewer-panel {
    max-width: 100%;
    max-height: 100vh;
    border-radius: 0;
    height: 100vh;
  }

  .viewer-pdf {
    height: 50vh;
  }
}
</style>
