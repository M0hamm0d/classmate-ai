<script setup>
import { ref } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import SearchInput from '@/components/ui/SearchInput.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const query = ref('')

const recentSearches = ref([
  'neural network architectures',
  'bias variance tradeoff',
  'linear regression',
])

const mockResults = ref([
  { type: 'lecture', title: 'Neural Network Architectures', context: 'CS 4820 · Aug 26', id: 2 },
  { type: 'concept', title: 'Neural Network', context: 'Key concept from ML Fundamentals', id: 1 },
  {
    type: 'flashcard',
    title: 'Neural Network Flashcard Set',
    context: '38 cards · CS 4820',
    id: 3,
  },
])

function selectRecent(term) {
  query.value = term
}
</script>

<template>
  <AppLayout>
    <PageHeader
      title="Search"
      description="Search across all your lectures, notes, and study materials."
    />

    <div class="search-page">
      <div class="search-hero">
        <SearchInput v-model="query" placeholder="Search lectures, concepts, notes, flashcards…" />
      </div>

      <!-- Recent searches -->
      <div v-if="!query" class="recent-section">
        <h3 class="section-label">Recent Searches</h3>
        <div class="recent-list">
          <button
            v-for="term in recentSearches"
            :key="term"
            class="recent-item"
            @click="selectRecent(term)"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5" />
              <path
                d="M8 5v3.5l2 1"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            {{ term }}
          </button>
        </div>
      </div>

      <!-- Search results -->
      <div v-else class="results-section">
        <h3 class="section-label">Results</h3>
        <div v-if="mockResults.length" class="results-list">
          <BaseCard v-for="result in mockResults" :key="result.id" padding="md" hoverable clickable>
            <div class="result-item">
              <BaseBadge variant="default" size="sm">{{ result.type }}</BaseBadge>
              <h4 class="result-item__title">{{ result.title }}</h4>
              <p class="result-item__context">{{ result.context }}</p>
            </div>
          </BaseCard>
        </div>
        <EmptyState
          v-else
          icon="🔍"
          title="No results found"
          description="Try a different search term."
        />
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.search-page {
  max-width: 720px;
}

.search-hero {
  margin-bottom: var(--space-8);
}

.section-label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: var(--space-3);
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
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
  transition: all var(--transition-fast);
}

.recent-item:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.result-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.result-item__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.result-item__context {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}
</style>
