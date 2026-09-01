<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import MaterialViewer from '@/components/MaterialViewer.vue'

const auth = useAuthStore()

const searchQuery = ref('')
const searchResults = ref([])
const loading = ref(false)
const error = ref(null)
const hasSearched = ref(false)

// Viewer state
const viewingMaterial = ref(null)
const showViewer = ref(false)

// Filters
const filterType = ref('')
const filterCourse = ref('')

const typeOptions = [
  { value: '', label: 'All types' },
  { value: 'pdf', label: '📄 PDF' },
  { value: 'image', label: '🖼️ Images' },
  { value: 'audio', label: '🎵 Audio' },
]

// Available courses for filter
const courses = ref([])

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
    year: 'numeric',
  })
}

// Search materials
async function search() {
  if (!searchQuery.value.trim() && !filterType.value && !filterCourse.value) {
    searchResults.value = []
    hasSearched.value = false
    return
  }

  if (!auth.userId || !isSupabaseConfigured()) return

  loading.value = true
  error.value = null
  hasSearched.value = true

  try {
    let query = supabase
      .from('learning_materials')
      .select('*, courses(name, code)')
      .eq('user_id', auth.userId)
      .eq('status', 'ready')

    // Filter by type
    if (filterType.value) {
      query = query.eq('file_type', filterType.value)
    }

    // Filter by course
    if (filterCourse.value) {
      query = query.eq('course_id', filterCourse.value)
    }

    // Text search (search in file_name and extracted_text)
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.trim()
      // Use ilike for file_name search
      query = query.or(`file_name.ilike.%${q}%,extracted_text.ilike.%${q}%,summary.ilike.%${q}%`)
    }

    query = query.order('created_at', { ascending: false }).limit(50)

    const { data, error: fetchErr } = await query

    if (fetchErr) throw fetchErr
    searchResults.value = data || []
  } catch (err) {
    console.error('Search error:', err)
    error.value = err.message ?? 'Search failed'
  } finally {
    loading.value = false
  }
}

// Debounced search on type
let searchTimeout = null
watch(searchQuery, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    if (searchQuery.value.trim().length >= 2 || !searchQuery.value) {
      search()
    }
  }, 400)
})

watch(filterType, search)
watch(filterCourse, search)

// Highlight matching text
function highlightText(text, query) {
  if (!query || !text) return text
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

// Truncate and show context around match
function getSnippet(text, query, maxLen = 200) {
  if (!text || !query) return text?.substring(0, maxLen) || ''
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return text.substring(0, maxLen)

  const start = Math.max(0, idx - 60)
  const end = Math.min(text.length, idx + query.length + 140)
  let snippet = text.substring(start, end)
  if (start > 0) snippet = '...' + snippet
  if (end < text.length) snippet = snippet + '...'
  return snippet
}

function viewMaterial(material) {
  viewingMaterial.value = material
  showViewer.value = true
}

function goToCourse(courseId) {
  window.location.href = `/courses/${courseId}`
}

// Fetch courses for filter
async function fetchCourses() {
  if (!auth.userId) return
  try {
    const { data } = await supabase
      .from('courses')
      .select('id, name, code')
      .eq('user_id', auth.userId)
      .order('name')
    courses.value = data || []
  } catch {
    // Non-critical
  }
}

onMounted(() => {
  fetchCourses()
})
</script>

<template>
  <AppLayout>
    <PageHeader
      title="Search Materials"
      description="Search across all your uploaded materials — PDFs, images, and audio."
    />

    <!-- Search bar -->
    <div class="search-bar">
      <div class="search-input-wrapper">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" class="search-icon">
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.5" />
          <path d="M12.5 12.5L16 16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <input
          v-model="searchQuery"
          class="search-input"
          placeholder="Search by filename or content..."
          autofocus
        />
        <button v-if="searchQuery" class="search-clear" @click="searchQuery = ''">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <!-- Filters -->
      <div class="search-filters">
        <select v-model="filterType" class="filter-select">
          <option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
        <select v-model="filterCourse" class="filter-select">
          <option value="">All courses</option>
          <option v-for="c in courses" :key="c.id" :value="c.id">
            {{ c.code ? `${c.code} — ${c.name}` : c.name }}
          </option>
        </select>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="search-loading">
      <LoadingSpinner size="md" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="search-error">
      {{ error }}
    </div>

    <!-- Results -->
    <div v-else-if="hasSearched && searchResults.length > 0" class="search-results">
      <p class="search-results__count">
        {{ searchResults.length }} material{{ searchResults.length !== 1 ? 's' : '' }} found
      </p>

      <div class="results-list">
        <div
          v-for="material in searchResults"
          :key="material.id"
          class="result-card"
        >
          <div class="result-card__header">
            <span class="result-card__icon">{{ fileTypeIcon(material.file_type) }}</span>
            <div class="result-card__info">
              <h3
                class="result-card__name"
                v-html="highlightText(material.file_name, searchQuery)"
              />
              <p class="result-card__meta">
                <BaseBadge variant="default" size="sm">{{ material.file_type.toUpperCase() }}</BaseBadge>
                <span>{{ formatSize(material.file_size) }}</span>
                <span>·</span>
                <span>{{ formatDate(material.created_at) }}</span>
                <span v-if="material.courses">
                  · {{ material.courses.code || material.courses.name }}
                </span>
              </p>
            </div>
          </div>

          <!-- Summary preview -->
          <div v-if="material.summary" class="result-card__summary">
            <p v-html="highlightText(material.summary.substring(0, 300), searchQuery)" />
          </div>

          <!-- Content snippet -->
          <div
            v-else-if="material.extracted_text"
            class="result-card__snippet"
          >
            <p v-html="highlightText(getSnippet(material.extracted_text, searchQuery), searchQuery)" />
          </div>

          <!-- Actions -->
          <div class="result-card__actions">
            <button class="result-action" @click="viewMaterial(material)">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M1 7s2.5-4 6-4 6 4 6 4-2.5 4-6 4-6-4-6-4z" stroke="currentColor" stroke-width="1.2" />
                <circle cx="7" cy="7" r="2" stroke="currentColor" stroke-width="1.2" />
              </svg>
              View
            </button>
            <button
              v-if="material.course_id"
              class="result-action"
              @click="goToCourse(material.course_id)"
            >
              Go to course →
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty search -->
    <EmptyState
      v-else-if="hasSearched && searchResults.length === 0"
      title="No materials found"
      description="Try different keywords or adjust your filters."
    >
      <template #icon>🔍</template>
    </EmptyState>

    <!-- Initial state -->
    <EmptyState
      v-else
      title="Search your materials"
      description="Search across all uploaded PDFs, images, and audio files. Content is searchable after processing."
    >
      <template #icon>📚</template>
    </EmptyState>

    <!-- Material Viewer -->
    <MaterialViewer
      :material="viewingMaterial"
      :visible="showViewer"
      @close="showViewer = false"
    />
  </AppLayout>
</template>

<style scoped>
.search-bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}

.search-input-wrapper {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-bg-white);
  transition: border-color var(--duration-fast) ease;
}

.search-input-wrapper:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.search-icon {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background: transparent;
}

.search-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  background: none;
  border: none;
  cursor: pointer;
}

.search-clear:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

.search-filters {
  display: flex;
  gap: var(--space-2);
}

.filter-select {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background-color: var(--color-bg-white);
  cursor: pointer;
}

.search-loading {
  display: flex;
  justify-content: center;
  padding: var(--space-12);
}

.search-error {
  padding: var(--space-4);
  background-color: var(--color-error-light);
  border: 1px solid var(--color-error);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-error);
}

.search-results__count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-4);
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.result-card {
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.result-card__header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.result-card__icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.result-card__info {
  flex: 1;
  min-width: 0;
}

.result-card__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.result-card__name :deep(mark) {
  background-color: var(--color-warning-light);
  color: var(--color-text);
  padding: 0 2px;
  border-radius: 2px;
}

.result-card__meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.result-card__summary,
.result-card__snippet {
  margin-top: var(--space-3);
  padding: var(--space-3);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.result-card__summary :deep(mark),
.result-card__snippet :deep(mark) {
  background-color: var(--color-warning-light);
  color: var(--color-text);
  padding: 0 2px;
  border-radius: 2px;
}

.result-card__actions {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.result-action {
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

.result-action:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

@media (max-width: 640px) {
  .search-filters {
    flex-direction: column;
  }
}
</style>
