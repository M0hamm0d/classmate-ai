<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useGlobalSearch } from '@/composables/useGlobalSearch'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'

const router = useRouter()

const {
  query,
  results,
  loading,
  error,
  hasSearched,
  totalResults,
  recentSearches,
  groupedResults,
  resultTypes,
  search,
  clearRecent,
  getTypeLabel,
  getTypeIcon,
} = useGlobalSearch()

const searchInput = ref(null)
const expandedTypes = ref(new Set())

// Debounced search
let searchTimeout = null
function handleInput() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    if (query.value.trim().length >= 2) {
      search()
    } else if (query.value.trim().length === 0) {
      results.value = []
      hasSearched.value = false
    }
  }, 350)
}

function handleSearch(e) {
  e?.preventDefault()
  if (query.value.trim().length >= 2) {
    search()
  }
}

function selectRecent(term) {
  query.value = term
  search(term)
}

function navigateTo(result) {
  router.push(result.route)
}

function toggleType(type) {
  if (expandedTypes.value.has(type)) {
    expandedTypes.value.delete(type)
  } else {
    expandedTypes.value.add(type)
  }
}

function isExpanded(type) {
  return expandedTypes.value.has(type)
}

function showAll(type) {
  expandedTypes.value.add(type)
}

// Highlight matching text in snippets
function highlightText(text, q) {
  if (!q || !text) return text || ''
  const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return text.replace(regex, '<mark>$1</mark>')
}

// Focus input on mount
onMounted(() => {
  searchInput.value?.focus()
})

onBeforeUnmount(() => {
  clearTimeout(searchTimeout)
})
</script>

<template>
  <AppLayout>
    <PageHeader
      title="Search"
      description="Search across all your lectures, notes, materials, and study resources."
    />

    <div class="search-page">
      <!-- Search bar -->
      <form class="search-hero" @submit="handleSearch">
        <div class="search-input-wrapper">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" class="search-icon">
            <circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.5" />
            <path d="M12.5 12.5L16 16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
          <input
            ref="searchInput"
            v-model="query"
            class="search-input"
            placeholder="Search lectures, concepts, notes, flashcards, materials..."
            @input="handleInput"
          />
          <button
            v-if="query"
            type="button"
            class="search-clear"
            @click="query = ''; results = []; hasSearched = false"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </form>

      <!-- ══════ Loading ══════ -->
      <div v-if="loading" class="search-loading">
        <LoadingSpinner size="md" />
        <p class="search-loading__text">Searching your library...</p>
      </div>

      <!-- ══════ Error ══════ -->
      <div v-else-if="error" class="search-error">
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
          <path d="M24 16v10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
          <circle cx="24" cy="32" r="1.5" fill="currentColor" />
        </svg>
        <p class="search-error__text">Search couldn't complete. Check your connection and try again.</p>
        <BaseButton variant="primary" size="sm" @click="search">Try again</BaseButton>
      </div>

      <!-- ══════ No query — Recent searches ══════ -->
      <div v-else-if="!hasSearched" class="recent-section">
        <div v-if="recentSearches.length > 0" class="recent-header">
          <h3 class="section-label">Recent Searches</h3>
          <button class="clear-btn" @click="clearRecent">Clear</button>
        </div>
        <div class="recent-list">
          <button
            v-for="term in recentSearches"
            :key="term"
            class="recent-item"
            @click="selectRecent(term)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.2" />
              <path d="M7 4.5v3l1.5 0.75" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
            </svg>
            {{ term }}
          </button>
        </div>

        <div class="search-hints">
          <h3 class="section-label">What you can search</h3>
          <div class="hints-grid">
            <div class="hint-item" @click="query = 'neural network'; search('neural network')">
              <span class="hint-icon">📚</span>
              <span class="hint-text">Courses</span>
            </div>
            <div class="hint-item" @click="query = 'lecture'; search('lecture')">
              <span class="hint-icon">🎙️</span>
              <span class="hint-text">Lectures</span>
            </div>
            <div class="hint-item" @click="query = 'definition'; search('definition')">
              <span class="hint-icon">📝</span>
              <span class="hint-text">Transcripts</span>
            </div>
            <div class="hint-item" @click="query = 'concept'; search('concept')">
              <span class="hint-icon">🤖</span>
              <span class="hint-text">AI Notes</span>
            </div>
            <div class="hint-item" @click="query = 'note'; search('note')">
              <span class="hint-icon">✏️</span>
              <span class="hint-text">My Notes</span>
            </div>
            <div class="hint-item" @click="query = 'pdf'; search('pdf')">
              <span class="hint-icon">📁</span>
              <span class="hint-text">Materials</span>
            </div>
            <div class="hint-item" @click="query = 'formula'; search('formula')">
              <span class="hint-icon">🃏</span>
              <span class="hint-text">Flashcards</span>
            </div>
            <div class="hint-item" @click="query = 'question'; search('question')">
              <span class="hint-icon">❓</span>
              <span class="hint-text">Practice Qs</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ══════ No results ══════ -->
      <EmptyState
        v-else-if="results.length === 0"
        title="No results found"
        :description="`No results for \\u201c${query}\\u201d. Try different keywords or check your spelling.`"
      >
        <template #icon>🔍</template>
      </EmptyState>

      <!-- ══════ Results ══════ -->
      <div v-else class="results-section">
        <p class="results-count">
          {{ totalResults }} result{{ totalResults !== 1 ? 's' : '' }} for "{{ query }}"
        </p>

        <div v-for="type in resultTypes" :key="type" class="result-group">
          <!-- Group header -->
          <button class="group-header" @click="toggleType(type)">
            <span class="group-header__icon">{{ getTypeIcon(type) }}</span>
            <span class="group-header__label">{{ getTypeLabel(type) }}</span>
            <span class="group-header__count">{{ groupedResults[type].length }}</span>
            <svg
              :class="['group-header__chevron', { 'group-header__chevron--open': isExpanded(type) }]"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
            >
              <path d="M4 5.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          <!-- Group results -->
          <div v-if="isExpanded(type) || groupedResults[type].length <= 3" class="group-results">
            <div
              v-for="result in groupedResults[type]"
              :key="`${result.type}-${result.id}`"
              class="result-card"
              @click="navigateTo(result)"
            >
              <div class="result-card__header">
                <h4
                  class="result-card__title"
                  v-html="highlightText(result.title, query)"
                />
              </div>

              <!-- Course breadcrumb -->
              <div v-if="result.course" class="result-card__breadcrumb">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M3 5l2 2 2-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                {{ result.course }}
              </div>

              <!-- Snippet -->
              <p
                v-if="result.snippet"
                class="result-card__snippet"
                v-html="highlightText(result.snippet, query)"
              />
            </div>

            <!-- Show more -->
            <button
              v-if="groupedResults[type].length > 3 && !isExpanded(type)"
              class="show-more"
              @click="showAll(type)"
            >
              Show all {{ groupedResults[type].length }} {{ getTypeLabel(type).toLowerCase() }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.search-page {
  max-width: 720px;
}

/* ── Search bar ── */
.search-hero {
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
  transition: border-color var(--duration-fast) ease, box-shadow var(--duration-fast) ease;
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

/* ── Loading / Error ── */
.search-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-12);
}

.search-loading__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.search-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-8);
  text-align: center;
  color: var(--color-text-tertiary);
}

.search-error__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  max-width: 320px;
}

/* ── Recent searches ── */
.recent-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}

.section-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.clear-btn {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  background: none;
  border: none;
  cursor: pointer;
  font-weight: var(--font-weight-medium);
}

.clear-btn:hover {
  text-decoration: underline;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin-bottom: var(--space-8);
}

.recent-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  text-align: left;
  width: 100%;
  background: none;
  border: none;
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.recent-item:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

/* ── Search hints ── */
.search-hints {
  margin-top: var(--space-4);
}

.search-hints .section-label {
  margin-bottom: var(--space-3);
}

.hints-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-2);
}

.hint-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.hint-item:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.hint-icon {
  font-size: var(--font-size-lg);
}

.hint-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

/* ── Results ── */
.results-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-4);
}

.result-group {
  margin-bottom: var(--space-4);
}

.group-header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-2) 0;
  background: none;
  border: none;
  border-bottom: 1px solid var(--color-border);
  cursor: pointer;
  text-align: left;
  margin-bottom: var(--space-2);
}

.group-header__icon {
  font-size: var(--font-size-sm);
}

.group-header__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  flex: 1;
}

.group-header__count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  padding: 1px 6px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-sm);
}

.group-header__chevron {
  color: var(--color-text-tertiary);
  transition: transform var(--duration-fast) ease;
}

.group-header__chevron--open {
  transform: rotate(180deg);
}

.group-results {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.result-card {
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.result-card:hover {
  border-color: var(--color-primary);
  background-color: var(--color-bg-subtle);
}

.result-card__header {
  margin-bottom: var(--space-1);
}

.result-card__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.result-card__title :deep(mark) {
  background-color: var(--color-warning-light);
  color: var(--color-text);
  padding: 0 2px;
  border-radius: 2px;
}

.result-card__breadcrumb {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-1);
}

.result-card__snippet {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.result-card__snippet :deep(mark) {
  background-color: var(--color-warning-light);
  color: var(--color-text);
  padding: 0 2px;
  border-radius: 2px;
}

.show-more {
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--space-2) 0;
  font-weight: var(--font-weight-medium);
}

.show-more:hover {
  text-decoration: underline;
}

@media (max-width: 640px) {
  .hints-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
