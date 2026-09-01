<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import Toast from '@/components/ui/Toast.vue'

const auth = useAuthStore()

// ── State ──
const loading = ref(true)
const recordings = ref([])
const transcripts = ref([])
const materials = ref([])

// Delete confirmation
const showDeleteConfirm = ref(false)
const deleteTarget = ref(null) // { type: 'recording' | 'transcript' | 'material', id, name, storagePath }
const deleting = ref(false)

// Toast
const toastVisible = ref(false)
const toastMessage = ref('')
const toastVariant = ref('success')

function showToast(message, variant = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
  toastVisible.value = true
}

// ── Fetch stored data ──
async function fetchStoredData() {
  loading.value = true
  
  try {
    // Fetch recordings with lecture info
    const { data: recs } = await supabase
      .from('recordings')
      .select(`
        id,
        storage_path,
        duration_seconds,
        file_size,
        created_at,
        lectures:lecture_id (id, title, status)
      `)
      .eq('user_id', auth.userId)
      .order('created_at', { ascending: false })
    
    recordings.value = recs ?? []

    // Fetch lectures with transcripts
    const { data: lecs } = await supabase
      .from('lectures')
      .select('id, title, status, created_at')
      .eq('user_id', auth.userId)
      .not('status', 'eq', 'draft')
      .order('created_at', { ascending: false })
    
    transcripts.value = (lecs ?? []).filter(l => l.status === 'ready')

    // Fetch learning materials
    const { data: mats } = await supabase
      .from('learning_materials')
      .select('id, file_name, file_type, file_size, status, storage_path, created_at')
      .eq('user_id', auth.userId)
      .order('created_at', { ascending: false })
    
    materials.value = mats ?? []
  } catch (err) {
    console.error('Failed to fetch stored data:', err)
  } finally {
    loading.value = false
  }
}

onMounted(fetchStoredData)

// ── Delete actions ──
function requestDelete(type, item) {
  const nameMap = {
    recording: item.lectures?.title ?? 'this recording',
    transcript: item.title ?? 'this transcript',
    material: item.file_name ?? 'this material',
  }
  deleteTarget.value = { type, id: item.id, name: nameMap[type], storagePath: item.storage_path }
  showDeleteConfirm.value = true
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true

  const { type, id, storagePath } = deleteTarget.value

  try {
    if (type === 'recording') {
      // Delete from storage
      if (storagePath) {
        await supabase.storage.from('recordings').remove([storagePath])
      }
      // Delete recording record
      await supabase.from('recordings').delete().eq('id', id)
      recordings.value = recordings.value.filter(r => r.id !== id)
      showToast('Recording deleted')
    } else if (type === 'transcript') {
      // Delete the lecture (cascades to transcript)
      await supabase.from('lectures').delete().eq('id', id).eq('user_id', auth.userId)
      transcripts.value = transcripts.value.filter(t => t.id !== id)
      showToast('Lecture and transcript deleted')
    } else if (type === 'material') {
      // Delete from storage
      if (storagePath) {
        await supabase.storage.from('materials').remove([storagePath])
      }
      // Delete material record
      await supabase.from('learning_materials').delete().eq('id', id)
      materials.value = materials.value.filter(m => m.id !== id)
      showToast('Material deleted')
    }
  } catch (err) {
    showToast(err.message ?? 'Failed to delete', 'error')
  } finally {
    deleting.value = false
    showDeleteConfirm.value = false
    deleteTarget.value = null
  }
}

// ── Helpers ──
function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let size = bytes
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024
    i++
  }
  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

function formatDuration(seconds) {
  if (!seconds) return ''
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const totalStorageSize = ref(0)
</script>

<template>
  <div class="privacy-controls">
    <BaseCard padding="lg" class="privacy-card">
      <div class="privacy-header">
        <div class="privacy-header__icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div>
          <h3 class="privacy-card__title">Your Data</h3>
          <p class="privacy-card__desc">Manage recordings, transcripts, and uploaded materials stored in your account.</p>
        </div>
      </div>

      <div class="privacy-notice">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.5"/>
          <path d="M8 5v3M8 10h.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <span>All data is private to your account. Recordings are used only to generate your personal transcripts and study materials.</span>
      </div>
    </BaseCard>

    <!-- Loading -->
    <div v-if="loading" class="privacy-loading">
      <LoadingSpinner size="md" />
      <span>Loading your stored data…</span>
    </div>

    <template v-else>
      <!-- Recordings -->
      <BaseCard padding="lg" class="privacy-section">
        <div class="section-header">
          <h4 class="section-title">Recordings</h4>
          <BaseBadge variant="default">{{ recordings.length }}</BaseBadge>
        </div>

        <EmptyState
          v-if="recordings.length === 0"
          title="No recordings"
          description="Your lecture recordings will appear here."
        />

        <div v-else class="data-list">
          <div v-for="rec in recordings" :key="rec.id" class="data-item">
            <div class="data-item__info">
              <span class="data-item__name">{{ rec.lectures?.title ?? 'Untitled' }}</span>
              <span class="data-item__meta">
                {{ formatDuration(rec.duration_seconds) }} · {{ formatBytes(rec.file_size) }} · {{ formatDate(rec.created_at) }}
              </span>
            </div>
            <BaseButton
              variant="ghost"
              size="sm"
              class="data-item__delete"
              @click="requestDelete('recording', rec)"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 4.5h10M6 4.5V3.5a1 1 0 011-1h2a1 1 0 011 1v1M5 4.5v8a1 1 0 001 1h4a1 1 0 001-1v-8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- Transcripts -->
      <BaseCard padding="lg" class="privacy-section">
        <div class="section-header">
          <h4 class="section-title">Transcripts</h4>
          <BaseBadge variant="default">{{ transcripts.length }}</BaseBadge>
        </div>

        <EmptyState
          v-if="transcripts.length === 0"
          title="No transcripts"
          description="Transcripts are generated from your recordings."
        />

        <div v-else class="data-list">
          <div v-for="lec in transcripts" :key="lec.id" class="data-item">
            <div class="data-item__info">
              <span class="data-item__name">{{ lec.title }}</span>
              <span class="data-item__meta">Transcript · {{ formatDate(lec.created_at) }}</span>
            </div>
            <BaseButton
              variant="ghost"
              size="sm"
              class="data-item__delete"
              @click="requestDelete('transcript', lec)"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 4.5h10M6 4.5V3.5a1 1 0 011-1h2a1 1 0 011 1v1M5 4.5v8a1 1 0 001 1h4a1 1 0 001-1v-8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- Materials -->
      <BaseCard padding="lg" class="privacy-section">
        <div class="section-header">
          <h4 class="section-title">Uploaded Materials</h4>
          <BaseBadge variant="default">{{ materials.length }}</BaseBadge>
        </div>

        <EmptyState
          v-if="materials.length === 0"
          title="No materials"
          description="Uploaded PDFs, images, and audio files will appear here."
        />

        <div v-else class="data-list">
          <div v-for="mat in materials" :key="mat.id" class="data-item">
            <div class="data-item__info">
              <span class="data-item__name">{{ mat.file_name }}</span>
              <span class="data-item__meta">
                {{ mat.file_type?.toUpperCase() }} · {{ formatBytes(mat.file_size) }} · {{ formatDate(mat.created_at) }}
              </span>
            </div>
            <BaseButton
              variant="ghost"
              size="sm"
              class="data-item__delete"
              @click="requestDelete('material', mat)"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 4.5h10M6 4.5V3.5a1 1 0 011-1h2a1 1 0 011 1v1M5 4.5v8a1 1 0 001 1h4a1 1 0 001-1v-8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </BaseButton>
          </div>
        </div>
      </BaseCard>
    </template>

    <!-- Delete confirmation -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      :title="`Delete ${deleteTarget?.type ?? ''}`"
      :message="`Delete \\u201c${deleteTarget?.name}\\u201d? This cannot be undone.`"
      confirm-label="Delete"
      variant="danger"
      :loading="deleting"
      @confirm="confirmDelete"
    />

    <!-- Toast -->
    <Toast v-model="toastVisible" :message="toastMessage" :variant="toastVariant" />
  </div>
</template>

<style scoped>
.privacy-controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.privacy-header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
}

.privacy-header__icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-lg);
  background-color: var(--color-primary-light);
  color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.privacy-card__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.privacy-card__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.privacy-notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin-top: var(--space-4);
  padding: var(--space-3);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: 1.5;
}

.privacy-notice svg {
  flex-shrink: 0;
  margin-top: 1px;
  color: var(--color-text-tertiary);
}

.privacy-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-8);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-4);
}

.section-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.data-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.data-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-3);
  border-radius: var(--radius-md);
  transition: background-color var(--duration-fast) ease;
}

.data-item:hover {
  background-color: var(--color-bg-subtle);
}

.data-item__info {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.data-item__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.data-item__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.data-item__delete {
  flex-shrink: 0;
  color: var(--color-text-tertiary);
  transition: color var(--duration-fast) ease;
}

.data-item__delete:hover {
  color: var(--color-error);
}
</style>
