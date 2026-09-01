<script setup>
import { ref, onMounted, watch } from 'vue'
import { useExamPractice } from '@/composables/useExamPractice'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import Toast from '@/components/ui/Toast.vue'
import ExamPracticeGenerator from '@/components/ExamPracticeGenerator.vue'
import ExamPracticeSession from '@/components/ExamPracticeSession.vue'

const {
  questions,
  lectures,
  loading,
  generating,
  error,
  configTypes,
  configDifficulty,
  configCount,
  configLectureIds,
  filterType,
  filterDifficulty,
  filterStarred,
  searchQuery,
  filteredQuestions,
  currentIndex,
  showAnswer,
  sessionComplete,
  sessionQuestions,
  currentQuestion,
  totalSession,
  hasQuestions,
  typeCounts,
  starredCount,
  fetchQuestions,
  fetchLectures,
  generate,
  toggleStar,
  markReviewed,
  deleteQuestion,
  startSession,
  revealAnswer,
  hideAnswer,
  nextQuestion,
  previousQuestion,
  goToQuestion,
  resetSession,
} = useExamPractice()

const activeTab = ref('generate')
const viewMode = ref('list') // list | session

// Delete confirmation
const showDeleteConfirm = ref(false)
const deleteTarget = ref(null)

// Toast
const toastVisible = ref(false)
const toastMessage = ref('')
const toastVariant = ref('success')

function showToast(message, variant = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
  toastVisible.value = true
}

const tabs = [
  { id: 'generate', label: 'Generate' },
  { id: 'saved', label: 'Saved Questions' },
  { id: 'starred', label: 'Starred' },
]

const typeOptions = [
  { value: '', label: 'All Types' },
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'theory', label: 'Theory' },
]

const diffOptions = [
  { value: '', label: 'All Levels' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
]

// Lecture name helper
function formatLectureName(q) {
  if (q.lecture_names && Array.isArray(q.lecture_names)) {
    return q.lecture_names.join(', ')
  }
  return ''
}

async function handleGenerate() {
  const result = await generate()
  if (error.value) {
    showToast(error.value, 'error')
  } else if (result) {
    showToast(`Generated ${result.count} practice questions`)
    activeTab.value = 'saved'
  }
}

function handleStartSession(qs) {
  startSession(qs)
  viewMode.value = 'session'
}

function handleEndSession() {
  viewMode.value = 'list'
}

async function handleStar(id) {
  await toggleStar(id)
}

function confirmDelete(q) {
  deleteTarget.value = q
  showDeleteConfirm.value = true
}

async function handleDelete() {
  if (!deleteTarget.value) return
  const ok = await deleteQuestion(deleteTarget.value.id)
  showDeleteConfirm.value = false
  deleteTarget.value = null
  if (ok) {
    showToast('Question deleted')
  } else {
    showToast('Failed to delete question', 'error')
  }
}

function handleSessionNext() {
  // Mark reviewed when moving forward
  if (currentQuestion.value) {
    markReviewed(currentQuestion.value.id)
  }
  nextQuestion()
}

onMounted(() => {
  fetchQuestions()
  fetchLectures()
})
</script>

<template>
  <AppLayout>
    <PageHeader
      title="Exam Practice"
      description="AI-generated practice questions from your lectures."
    >
      <template #actions>
        <BaseBadge v-if="hasQuestions" variant="default" size="sm">
          {{ questions.length }} saved
        </BaseBadge>
        <BaseBadge v-if="starredCount > 0" variant="warning" size="sm">
          {{ starredCount }} starred
        </BaseBadge>
      </template>
    </PageHeader>

    <!-- Session mode -->
    <template v-if="viewMode === 'session'">
      <button class="back-btn" @click="handleEndSession">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 4L6 8l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        Back to questions
      </button>

      <ExamPracticeSession
        :questions="sessionQuestions"
        :current-index="currentIndex"
        :show-answer="showAnswer"
        :session-complete="sessionComplete"
        @reveal="revealAnswer"
        @hide="hideAnswer"
        @next="handleSessionNext"
        @previous="previousQuestion"
        @go-to="goToQuestion"
        @star="handleStar"
        @reset="resetSession"
        @review="handleEndSession"
      />
    </template>

    <!-- List mode -->
    <template v-else>
      <BaseTabs v-model="activeTab" :tabs="tabs" />

      <!-- ═══ Generate Tab ═══ -->
      <div v-if="activeTab === 'generate'" class="tab-content">
        <ExamPracticeGenerator
          :lectures="lectures"
          :selected-lecture-ids="configLectureIds"
          :selected-types="configTypes"
          :difficulty="configDifficulty"
          :question-count="configCount"
          :generating="generating"
          @update:selected-lecture-ids="configLectureIds = $event"
          @update:selected-types="configTypes = $event"
          @update:difficulty="configDifficulty = $event"
          @update:question-count="configCount = $event"
          @generate="handleGenerate"
        />
      </div>

      <!-- ═══ Saved Questions Tab ═══ -->
      <div v-if="activeTab === 'saved'" class="tab-content">
        <!-- Loading -->
        <div v-if="loading" class="list-loading">
          <LoadingSpinner size="md" />
        </div>

        <!-- Filters -->
        <div v-else-if="hasQuestions" class="questions-toolbar">
          <input
            v-model="searchQuery"
            class="search-input"
            placeholder="Search questions..."
          />
          <select v-model="filterType" class="filter-select">
            <option v-for="opt in typeOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
          <select v-model="filterDifficulty" class="filter-select">
            <option v-for="opt in diffOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
          <BaseButton
            v-if="filteredQuestions.length > 0"
            variant="primary"
            size="sm"
            @click="handleStartSession(filteredQuestions)"
          >
            Study ({{ filteredQuestions.length }})
          </BaseButton>
        </div>

        <!-- Question list -->
        <div v-if="!loading && filteredQuestions.length > 0" class="questions-list">
          <div
            v-for="q in filteredQuestions"
            :key="q.id"
            class="question-card"
          >
            <div class="question-card__header">
              <BaseBadge
                :variant="q.question_type === 'multiple_choice' ? 'primary' : q.question_type === 'short_answer' ? 'warning' : 'info'"
                size="sm"
              >
                {{ q.question_type === 'multiple_choice' ? '🔘 MC' : q.question_type === 'short_answer' ? '✍️ SA' : '📝 Theory' }}
              </BaseBadge>
              <BaseBadge :variant="q.difficulty === 'hard' ? 'error' : q.difficulty === 'easy' ? 'success' : 'default'" size="sm">
                {{ q.difficulty }}
              </BaseBadge>
              <span class="question-card__source">{{ formatLectureName(q) }}</span>
              <div class="question-card__actions">
                <button
                  class="icon-btn"
                  :class="{ 'icon-btn--active': q.is_starred }"
                  @click="toggleStar(q.id)"
                  :aria-label="q.is_starred ? 'Unstar' : 'Star'"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" :fill="q.is_starred ? 'currentColor' : 'none'">
                    <path
                      d="M7 1l1.6 3.27 3.6.52-2.6 2.55.62 3.58L7 9.27l-3.22 1.65.62-3.58L1.8 4.79l3.6-.52L7 1z"
                      stroke="currentColor"
                      stroke-width="1.2"
                      stroke-linejoin="round"
                    />
                  </svg>
                </button>
                <button class="icon-btn icon-btn--danger" @click="confirmDelete(q)" aria-label="Delete">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M3 3.5h8M5 3.5V2.5h4v1M3.5 3.5v7a1 1 0 001 1h5a1 1 0 001-1v-7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
            <p class="question-card__text">{{ q.question }}</p>
          </div>
        </div>

        <!-- Empty -->
        <EmptyState
          v-else-if="!loading && !hasQuestions"
          title="No saved questions"
          description="Generate practice questions from your lectures to start building your question bank."
        >
          <template #icon>📝</template>
          <template #action>
            <BaseButton variant="primary" @click="activeTab = 'generate'">Generate Questions</BaseButton>
          </template>
        </EmptyState>

        <EmptyState
          v-else-if="!loading && hasQuestions && filteredQuestions.length === 0"
          title="No matching questions"
          description="No questions match your current filters. Try broadening your search or resetting filters."
        />
      </div>

      <!-- ═══ Starred Tab ═══ -->
      <div v-if="activeTab === 'starred'" class="tab-content">
        <div v-if="loading" class="list-loading">
          <LoadingSpinner size="md" />
        </div>

        <template v-else-if="starredCount > 0">
          <div class="questions-toolbar">
            <BaseButton
              variant="primary"
              size="sm"
              @click="handleStartSession(questions.filter(q => q.is_starred))"
            >
              Study starred ({{ starredCount }})
            </BaseButton>
          </div>

          <div class="questions-list">
            <div
              v-for="q in questions.filter(q => q.is_starred)"
              :key="q.id"
              class="question-card"
            >
              <div class="question-card__header">
                <BaseBadge
                  :variant="q.question_type === 'multiple_choice' ? 'primary' : q.question_type === 'short_answer' ? 'warning' : 'info'"
                  size="sm"
                >
                  {{ q.question_type === 'multiple_choice' ? '🔘 MC' : q.question_type === 'short_answer' ? '✍️ SA' : '📝 Theory' }}
                </BaseBadge>
                <span class="question-card__source">{{ formatLectureName(q) }}</span>
                <button class="icon-btn icon-btn--active" @click="toggleStar(q.id)">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                    <path d="M7 1l1.6 3.27 3.6.52-2.6 2.55.62 3.58L7 9.27l-3.22 1.65.62-3.58L1.8 4.79l3.6-.52L7 1z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
                  </svg>
                </button>
              </div>
              <p class="question-card__text">{{ q.question }}</p>
            </div>
          </div>
        </template>

        <EmptyState
          v-else
          title="No starred questions"
          description="Star questions while studying to save them here for quick review."
        >
          <template #icon>⭐</template>
        </EmptyState>
      </div>
    </template>

    <!-- Delete confirmation -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete question"
      message="This question will be permanently deleted. This cannot be undone."
      confirm-label="Delete"
      variant="danger"
      @confirm="handleDelete"
    />

    <!-- Toast -->
    <Toast v-model="toastVisible" :message="toastMessage" :variant="toastVariant" />
  </AppLayout>
</template>

<style scoped>
.tab-content {
  padding-top: var(--space-4);
}

.back-btn {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  background: none;
  border: none;
  cursor: pointer;
  margin-bottom: var(--space-4);
}

.back-btn:hover {
  color: var(--color-text);
}

/* ── Toolbar ── */
.questions-toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 200px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background-color: var(--color-bg-white);
}

.search-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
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

/* ── Question list ── */
.questions-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.question-card {
  padding: var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.question-card__header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
  flex-wrap: wrap;
}

.question-card__source {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-left: auto;
}

.question-card__actions {
  display: flex;
  gap: var(--space-1);
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  background: none;
  border: none;
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.icon-btn:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

.icon-btn--active {
  color: var(--color-warning);
}

.icon-btn--danger:hover {
  color: var(--color-error);
  background-color: var(--color-error-light);
}

.question-card__text {
  font-size: var(--font-size-sm);
  color: var(--color-text);
  line-height: var(--line-height-relaxed);
}

.list-loading {
  display: flex;
  justify-content: center;
  padding: var(--space-12);
}

@media (max-width: 640px) {
  .questions-toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input {
    min-width: 0;
  }

  .question-card__source {
    margin-left: 0;
  }
}
</style>
