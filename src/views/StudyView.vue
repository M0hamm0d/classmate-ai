<script setup>
import { ref } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const activeTab = ref('flashcards')

const tabs = [
  { id: 'flashcards', label: 'Flashcards', count: 246 },
  { id: 'quizzes', label: 'Quizzes', count: 0 },
  { id: 'practice', label: 'Practice Questions', count: 0 },
  { id: 'revision', label: 'Revision', count: 0 },
]

const flashcardSets = ref([
  { id: 1, name: 'ML Fundamentals', course: 'CS 4820', cards: 42, lastStudied: 'Today' },
  { id: 2, name: 'Neural Networks', course: 'CS 4820', cards: 38, lastStudied: 'Yesterday' },
  { id: 3, name: 'Data Structures', course: 'CS 2110', cards: 65, lastStudied: '3 days ago' },
  { id: 4, name: 'Linear Algebra', course: 'MATH 2060', cards: 101, lastStudied: '1 week ago' },
])

const upcomingReviews = ref([
  { topic: 'Bias-Variance Tradeoff', course: 'CS 4820', due: 'Today', urgency: 'high' },
  { topic: 'Eigenvalues', course: 'MATH 2060', due: 'Tomorrow', urgency: 'medium' },
  { topic: 'Binary Search Trees', course: 'CS 2110', due: 'In 3 days', urgency: 'low' },
])
</script>

<template>
  <AppLayout>
    <PageHeader title="Study" description="Flashcards, quizzes, and revision tools.">
      <template #actions>
        <BaseButton variant="primary">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 3v10M3 8h10"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
          New Flashcard Set
        </BaseButton>
      </template>
    </PageHeader>

    <BaseTabs v-model="activeTab" :tabs="tabs" />

    <div class="tab-content">
      <!-- Flashcards Tab -->
      <div v-if="activeTab === 'flashcards'">
        <div class="flashcard-layout">
          <div class="flashcard-sets">
            <h3 class="section-title">Your Flashcard Sets</h3>
            <div class="sets-list">
              <BaseCard v-for="set in flashcardSets" :key="set.id" padding="md" hoverable clickable>
                <div class="set-card">
                  <div class="set-card__info">
                    <h4 class="set-card__name">{{ set.name }}</h4>
                    <p class="set-card__meta">
                      {{ set.course }} · {{ set.cards }} cards · {{ set.lastStudied }}
                    </p>
                  </div>
                  <BaseButton variant="secondary" size="sm">Study</BaseButton>
                </div>
              </BaseCard>
            </div>
          </div>

          <div class="review-panel">
            <h3 class="section-title">Due for Review</h3>
            <div class="review-list">
              <BaseCard v-for="item in upcomingReviews" :key="item.topic" padding="sm" hoverable>
                <div class="review-item">
                  <div class="review-item__info">
                    <span class="review-item__topic">{{ item.topic }}</span>
                    <span class="review-item__meta">{{ item.course }} · {{ item.due }}</span>
                  </div>
                  <BaseBadge
                    :variant="
                      item.urgency === 'high'
                        ? 'error'
                        : item.urgency === 'medium'
                          ? 'warning'
                          : 'default'
                    "
                    size="sm"
                  >
                    {{
                      item.urgency === 'high'
                        ? 'Urgent'
                        : item.urgency === 'medium'
                          ? 'Soon'
                          : 'Later'
                    }}
                  </BaseBadge>
                </div>
              </BaseCard>
            </div>
          </div>
        </div>
      </div>

      <!-- Other tabs -->
      <div v-else>
        <EmptyState
          :icon="activeTab === 'quizzes' ? '❓' : activeTab === 'practice' ? '📝' : '🔄'"
          :title="
            activeTab === 'quizzes'
              ? 'No quizzes yet'
              : activeTab === 'practice'
                ? 'No practice questions yet'
                : 'No revision sessions yet'
          "
          description="This feature will be available soon. Complete lectures to generate study materials."
        />
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.tab-content {
  padding-top: var(--space-6);
}

.flashcard-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: var(--space-6);
}

@media (max-width: 900px) {
  .flashcard-layout {
    grid-template-columns: 1fr;
  }
}

.section-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-4);
}

.sets-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.set-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.set-card__name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.set-card__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.review-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.review-item__topic {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  display: block;
}

.review-item__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}
</style>
