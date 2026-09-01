<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, RouterLink, useRouter, onBeforeRouteUpdate } from 'vue-router'
import { useTranscript } from '@/composables/useTranscript'
import { useAnalysis } from '@/composables/useAnalysis'
import { useTranscription } from '@/composables/useTranscription'
import { useNotes } from '@/composables/useNotes'
import { useFlashcards } from '@/composables/useFlashcards'
import { useQuiz } from '@/composables/useQuiz'
import { useAuthStore } from '@/stores/auth'
import { supabase } from '@/lib/supabase'
import AppLayout from '@/components/layout/AppLayout.vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SkeletonLoader from '@/components/ui/SkeletonLoader.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import AudioPlayer from '@/components/AudioPlayer.vue'
import TranscriptViewer from '@/components/TranscriptViewer.vue'
import LectureAnalysis from '@/components/LectureAnalysis.vue'
import LectureChat from '@/components/LectureChat.vue'
import ExplainPanel from '@/components/ExplainPanel.vue'
import NoteEditor from '@/components/NoteEditor.vue'
import FlashcardStudy from '@/components/FlashcardStudy.vue'
import QuizSetup from '@/components/QuizSetup.vue'
import QuizSession from '@/components/QuizSession.vue'
import QuizResults from '@/components/QuizResults.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import Toast from '@/components/ui/Toast.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const lectureId = computed(() => route.params.id)

// ── Data ──
const lecture = ref(null)
const course = ref(null)
const loading = ref(true)
const lectureError = ref(null)
const activeTab = ref('overview')

// ── Transcript ──
const {
  segments,
  fullContent,
  status: transcriptStatus,
  isProcessing: transcriptProcessing,
  isReady: transcriptReady,
  isFailed: transcriptFailed,
  hasSegments,
  hasRecording,
  recordingUrl,
  loading: transcriptLoading,
  fetchTranscript,
} = useTranscript(lectureId.value)

// ── AI Analysis ──
const {
  loading: analysisLoading,
  analyzing,
  error: analysisError,
  summaryMode,
  hasAnalysis,
  isProcessing: analysisProcessing,
  isFailed: analysisFailed,
  overview,
  mainTopics,
  keyTakeaways,
  definitions,
  concepts,
  examples,
  processes,
  formulas,
  distinctions,
  lecturerEmphasis,
  fetchAnalysis,
  fetchProcessingStatus,
  startAnalysis,
  retryAnalysis,
  changeMode,
} = useAnalysis(lectureId.value)

// ── Manual transcription ──
const { transcribing, error: transcriptionError, transcribe } = useTranscription()

// ── Explain This ──
const showExplainPanel = ref(false)
const explainSelectedText = ref('')
const explainPosition = ref({ x: 0, y: 0 })

function handleExplain(text) {
  explainSelectedText.value = text
  // Get the selection position
  const selection = window.getSelection()
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    explainPosition.value = {
      x: rect.left + rect.width / 2,
      y: rect.top,
    }
  }
  showExplainPanel.value = true
}

function closeExplain() {
  showExplainPanel.value = false
  explainSelectedText.value = ''
}

// ── Delete ──
const showDeleteConfirm = ref(false)

// ── Toast ──
const toastVisible = ref(false)
const toastMessage = ref('')
const toastVariant = ref('success')

function showToast(message, variant = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
  toastVisible.value = true
}

// ── Tabs ──
const tabs = computed(() => [
  { id: 'overview', label: 'Overview' },
  { id: 'transcript', label: 'Transcript' },
  { id: 'ai-notes', label: 'AI Notes' },
  { id: 'my-notes', label: 'My Notes' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'ask', label: 'Ask' },
])

// ── Fetch lecture ──
async function loadLecture() {
  loading.value = true
  lectureError.value = null

  try {
    const { data, error: err } = await supabase
      .from('lectures')
      .select(
        'id, title, description, lecture_date, duration_seconds, status, course_id, created_at',
      )
      .eq('id', lectureId.value)
      .eq('user_id', auth.userId)
      .single()

    if (err) throw err
    lecture.value = data

    // Fetch course
    if (data.course_id) {
      const { data: c } = await supabase
        .from('courses')
        .select('id, name, code')
        .eq('id', data.course_id)
        .single()
      course.value = c
    }
  } catch (err) {
    lectureError.value = err.message ?? 'Failed to load lecture'
  } finally {
    loading.value = false
  }
}

// ── Helpers ──
function formatDuration(seconds) {
  if (!seconds) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const statusVariant = computed(() => {
  const map = {
    ready: 'success',
    processing: 'warning',
    uploading: 'warning',
    recording: 'primary',
    draft: 'default',
    failed: 'error',
  }
  return map[lecture.value?.status] ?? 'default'
})

const statusLabel = computed(() => {
  const map = {
    ready: 'Ready',
    processing: 'Processing',
    uploading: 'Uploading',
    recording: 'Recording',
    draft: 'Draft',
    failed: 'Failed',
  }
  return map[lecture.value?.status] ?? lecture.value?.status ?? ''
})

const headerDesc = computed(() => {
  const parts = []
  if (course.value?.code) parts.push(course.value.code)
  if (course.value?.name) parts.push(course.value.name)
  if (lecture.value?.lecture_date) parts.push(formatDate(lecture.value.lecture_date))
  if (lecture.value?.duration_seconds) parts.push(formatDuration(lecture.value.duration_seconds))
  return parts.join(' · ')
})

// ── Audio player ──
const audioPlayer = ref(null)

function handleSeek(time) {
  audioPlayer.value?.seekToTime(time)
}

// ── Delete ──
async function handleDelete() {
  const { error: delErr } = await supabase
    .from('lectures')
    .delete()
    .eq('id', lectureId.value)
    .eq('user_id', auth.userId)

  showDeleteConfirm.value = false

  if (delErr) {
    showToast(delErr.message, 'error')
  } else {
    showToast('Lecture deleted')
    router.push('/lectures')
  }
}

// ── Summary mode options ──
const summaryModes = [
  { value: 'short', label: 'Short' },
  { value: 'standard', label: 'Standard' },
  { value: 'detailed', label: 'Detailed' },
]

// ── Tab counts ──
const tabCounts = computed(() => ({
  overview: hasAnalysis.value ? 1 : 0,
  transcript: segments.value.length || 0,
  notes: hasAnalysis.value ? 1 : 0,
}))

// ── Polling for transcript processing ──
let pollInterval = null

function startPolling() {
  // Poll every 5 seconds while lecture is in processing state
  pollInterval = setInterval(async () => {
    if (lecture.value?.status === 'processing') {
      await loadLecture()
      await fetchTranscript()
    } else {
      stopPolling()
    }
  }, 5000)
}

function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval)
    pollInterval = null
  }
}

// ── Personal notes ──
const {
  content: noteContent,
  loading: noteLoading,
  saving: noteSaving,
  saved: noteSaved,
  wordCount: noteWordCount,
  formattedLastSaved: noteLastSaved,
  fetchNote,
  saveNote,
  deleteNote,
} = useNotes(lectureId.value)

async function handleSaveNote(content) {
  await saveNote(content)
}

async function handleDeleteNote() {
  const ok = await deleteNote()
  if (ok) {
    showToast('Notes deleted')
  }
}

// ── Flashcards ──
const {
  flashcards,
  loading: flashcardsLoading,
  generating: flashcardsGenerating,
  error: flashcardsError,
  currentIndex: flashcardIndex,
  isRevealed: flashcardRevealed,
  sessionComplete: flashcardSessionComplete,
  currentCard: flashcardCurrent,
  totalCards: flashcardTotal,
  progress: flashcardProgress,
  categoryCounts: flashcardCategoryCounts,
  difficultyCounts: flashcardDifficultyCounts,
  fetchFlashcards,
  generateFlashcards,
  updateFlashcard,
  deleteFlashcard,
  reveal: flashcardReveal,
  hide: flashcardHide,
  next: flashcardNext,
  previous: flashcardPrevious,
  markDifficulty: flashcardMarkDifficulty,
  resetSession: flashcardResetSession,
} = useFlashcards(lectureId.value)

async function handleGenerateFlashcards() {
  await generateFlashcards()
  if (flashcardsError.value) {
    showToast(flashcardsError.value, 'error')
  }
}

async function handleUpdateFlashcard(id, updates) {
  const ok = await updateFlashcard(id, updates)
  if (!ok) showToast('Failed to update flashcard', 'error')
}

async function handleDeleteFlashcard(id) {
  const ok = await deleteFlashcard(id)
  if (!ok) showToast('Failed to delete flashcard', 'error')
}

// ── Quiz ──
const {
  currentQuiz: quizCurrent,
  questions: quizQuestions,
  loading: quizLoading,
  generating: quizGenerating,
  error: quizError,
  submitting: quizSubmitting,
  pastQuizzes: quizPast,
  loadingPast: quizPastLoading,
  configDifficulty: quizDifficulty,
  configCount: quizCount,
  currentIndex: quizIndex,
  answers: quizAnswers,
  quizComplete,
  quizResult,
  currentQuestion: quizCurrentQ,
  totalQuestions: quizTotal,
  answeredCount: quizAnswered,
  unansweredCount: quizUnanswered,
  progress: quizProgress,
  fetchPastQuizzes,
  fetchQuiz,
  generateQuiz,
  selectAnswer: quizSelectAnswer,
  goToQuestion: quizGoTo,
  nextQuestion: quizNext,
  previousQuestion: quizPrevious,
  submitQuiz,
  startNewQuiz: quizStartNew,
} = useQuiz(lectureId.value)

// Quiz view state: 'setup' | 'taking' | 'results' | 'review'
const quizView = ref('setup')

async function handleGenerateQuiz() {
  await generateQuiz()
  if (quizError.value) {
    showToast(quizError.value, 'error')
  } else {
    quizView.value = 'taking'
  }
}

async function handleQuizSubmit() {
  await submitQuiz()
  quizView.value = 'results'
}

function handleQuizNew() {
  quizStartNew()
  quizView.value = 'setup'
}

async function handleQuizGenerate() {
  await generateQuiz()
  if (!quizError.value) {
    quizView.value = 'taking'
  }
}

async function handleReviewPastQuiz(quizId) {
  await fetchQuiz(quizId)
  if (quizComplete.value) {
    quizView.value = 'review'
  } else {
    quizView.value = 'taking'
  }
}

// Fetch past quizzes when quiz tab is selected
watch(activeTab, (tab) => {
  if (tab === 'quiz') {
    fetchPastQuizzes()
  }
})

// ── Retry transcription ──
async function handleRetryTranscription() {
  const result = await transcribe(lectureId.value)
  if (result) {
    showToast('Transcription restarted')
    startPolling() // Resume polling
  }
}

// ── Initialize ──
onMounted(async () => {
  await Promise.all([loadLecture(), fetchTranscript(), fetchNote(), fetchFlashcards()])

  // Fetch analysis and processing status in parallel
  const [existingAnalysis, jobStatus] = await Promise.all([
    fetchAnalysis(),
    fetchProcessingStatus(),
  ])

  // If transcript is ready but no analysis exists and no job is running,
  // auto-select the AI Notes tab to show the "Generate" CTA
  if (!existingAnalysis && !jobStatus && transcriptReady.value) {
    // Stay on overview — user can click "Generate" when ready
  }

  // Start polling if lecture is still processing
  if (lecture.value?.status === 'processing') {
    startPolling()
  }
})

onBeforeUnmount(() => {
  stopPolling()
})

// ── Handle route param changes (navigating between lectures) ──
// Composables capture lectureId at setup time, so we need to force
// a full re-mount when the lecture param changes.
onBeforeRouteUpdate((to, from) => {
  if (to.params.id !== from.params.id) {
    // Force component re-creation by doing a hard navigation
    window.location.href = to.fullPath
  }
})
</script>

<template>
  <AppLayout>
    <!-- ══════ ERROR ══════ -->
    <template v-if="lectureError && !loading">
      <ErrorState title="Couldn't load lecture" :description="lectureError">
        <template #action>
          <BaseButton variant="primary" @click="loadLecture">Try again</BaseButton>
        </template>
      </ErrorState>
    </template>

    <!-- ══════ LOADING ══════ -->
    <template v-else-if="loading">
      <div class="detail-loading">
        <SkeletonLoader variant="text" width="120px" />
        <SkeletonLoader variant="heading" width="350px" style="margin-top: 16px" />
        <SkeletonLoader variant="text" width="250px" style="margin-top: 8px" />
        <SkeletonLoader variant="card" height="56px" style="margin-top: 24px" />
        <SkeletonLoader variant="card" height="200px" />
      </div>
    </template>

    <!-- ══════ POPULATED ══════ -->
    <template v-else-if="lecture">
      <!-- Breadcrumb -->
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <RouterLink to="/lectures" class="breadcrumb__link">Lectures</RouterLink>
        <span class="breadcrumb__sep" aria-hidden="true">/</span>
        <span class="breadcrumb__current" aria-current="page">{{ lecture.title }}</span>
      </nav>

      <!-- Header -->
      <PageHeader :title="lecture.title" :description="headerDesc">
        <template #actions>
          <BaseBadge :variant="statusVariant" dot>{{ statusLabel }}</BaseBadge>
          <BaseButton variant="ghost" size="sm" @click="showDeleteConfirm = true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 4.5h10M6 4.5V3.5a1 1 0 011-1h2a1 1 0 011 1v1M5 4.5v8a1 1 0 001 1h4a1 1 0 001-1v-8"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Delete
          </BaseButton>
        </template>
      </PageHeader>

      <!-- Audio Player -->
      <div v-if="hasRecording" class="audio-section">
        <AudioPlayer ref="audioPlayer" :src="recordingUrl" />
      </div>

      <!-- Tabs -->
      <BaseTabs v-model="activeTab" :tabs="tabs" />

      <!-- ══════ Overview Tab ══════ -->
      <div v-if="activeTab === 'overview'" class="tab-content">
        <!-- Analysis loading -->
        <template v-if="analysisLoading">
          <BaseCard padding="lg">
            <div class="status-card">
              <LoadingSpinner size="md" />
              <div class="status-card__info">
                <h3 class="status-card__title">Loading analysis</h3>
                <p class="status-card__desc">Fetching your lecture analysis...</p>
              </div>
            </div>
          </BaseCard>
        </template>

        <!-- Analysis processing -->
        <template v-else-if="analysisProcessing">
          <BaseCard padding="lg">
            <div class="status-card">
              <LoadingSpinner size="md" />
              <div class="status-card__info">
                <h3 class="status-card__title">Your lecture is being analyzed</h3>
                <p class="status-card__desc">
                  AI is generating structured notes from your transcript. This may take a few
                  minutes for longer recordings.
                </p>
              </div>
            </div>
          </BaseCard>
        </template>

        <!-- Analysis failed -->
        <template v-else-if="analysisFailed">
          <BaseCard padding="lg">
            <div class="status-card status-card--error">
              <div class="status-card__icon status-card__icon--error">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" />
                  <path
                    d="M12 8v4M12 16h.01"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
              <div class="status-card__info">
                <h3 class="status-card__title">Analysis failed</h3>
                <p class="status-card__desc">
                  Something went wrong while analyzing your lecture.
                  {{ analysisError ? `(${analysisError})` : '' }}
                </p>
              </div>
            </div>
            <template #footer>
              <BaseButton variant="primary" size="sm" @click="retryAnalysis">
                Try again
              </BaseButton>
            </template>
          </BaseCard>
        </template>

        <!-- Has analysis -->
        <template v-else-if="hasAnalysis">
          <!-- Mode selector -->
          <div class="mode-selector">
            <span class="mode-selector__label">Detail level:</span>
            <div class="mode-selector__options">
              <button
                v-for="mode in summaryModes"
                :key="mode.value"
                :class="['mode-btn', { 'mode-btn--active': summaryMode === mode.value }]"
                @click="changeMode(mode.value)"
              >
                {{ mode.label }}
              </button>
            </div>
          </div>

          <!-- Analysis content -->
          <LectureAnalysis
            :overview="overview"
            :main-topics="mainTopics"
            :key-takeaways="keyTakeaways"
            :definitions="definitions"
            :concepts="concepts"
            :examples="examples"
            :processes="processes"
            :formulas="formulas"
            :distinctions="distinctions"
            :lecturer-emphasis="lecturerEmphasis"
          />
        </template>

        <!-- Lecture still processing (transcription in progress) -->
        <template v-else-if="lecture?.status === 'processing'">
          <BaseCard padding="lg">
            <div class="status-card">
              <LoadingSpinner size="md" />
              <div class="status-card__info">
                <h3 class="status-card__title">Transcript is being generated</h3>
                <p class="status-card__desc">
                  Your recording is being transcribed. This may take a few minutes for longer
                  recordings. AI notes will be available once transcription completes.
                </p>
              </div>
            </div>
            <template #footer>
              <div class="processing-actions">
                <BaseButton
                  variant="secondary"
                  size="sm"
                  :disabled="transcribing"
                  @click="handleRetryTranscription"
                >
                  {{ transcribing ? 'Retrying...' : 'Retry Transcription' }}
                </BaseButton>
              </div>
            </template>
          </BaseCard>
          <!-- Transcription error -->
          <BaseAlert
            v-if="transcriptionError"
            variant="error"
            class="processing-alert"
            style="margin-top: var(--space-4)"
          >
            {{ transcriptionError }}
          </BaseAlert>
        </template>

        <!-- Transcript ready, no analysis yet -->
        <template v-else-if="transcriptReady && !transcriptProcessing">
          <BaseCard padding="lg">
            <div class="generate-card">
              <div class="generate-card__info">
                <h3 class="generate-card__title">Generate AI Notes</h3>
                <p class="generate-card__desc">
                  Your transcript is ready. Generate structured notes including overview, key
                  takeaways, definitions, and more.
                </p>
              </div>
              <BaseButton variant="primary" @click="startAnalysis('standard')">
                Generate Notes
              </BaseButton>
            </div>
          </BaseCard>
        </template>

        <!-- Transcript not ready -->
        <template v-else>
          <EmptyState
            title="No analysis available"
            description="AI notes will be generated once the transcript is ready."
          >
            <template #icon>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
                <path
                  d="M16 20h16M16 28h10"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </template>
          </EmptyState>
        </template>
      </div>

      <!-- ══════ Transcript Tab ══════ -->
      <div v-else-if="activeTab === 'transcript'" class="tab-content">
        <!-- Processing -->
        <template v-if="transcriptProcessing">
          <BaseCard padding="lg">
            <div class="status-card">
              <LoadingSpinner size="md" />
              <div class="status-card__info">
                <h3 class="status-card__title">Transcript processing</h3>
                <p class="status-card__desc">
                  Your recording is being transcribed. This may take a few minutes.
                </p>
              </div>
            </div>
          </BaseCard>
        </template>

        <!-- Failed -->
        <template v-else-if="transcriptFailed">
          <BaseCard padding="lg">
            <div class="status-card status-card--error">
              <div class="status-card__icon status-card__icon--error">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" />
                  <path
                    d="M12 8v4M12 16h.01"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
              <div class="status-card__info">
                <h3 class="status-card__title">Transcript failed</h3>
                <p class="status-card__desc">
                  Something went wrong while generating the transcript. You can try again later.
                </p>
              </div>
            </div>
          </BaseCard>
        </template>

        <!-- Ready with segments -->
        <template v-else-if="hasSegments">
          <BaseCard padding="none">
            <div class="transcript-wrapper">
              <TranscriptViewer
                :segments="segments"
                :content="fullContent"
                @seek="handleSeek"
                @explain="handleExplain"
              />
            </div>
          </BaseCard>
        </template>

        <!-- Ready with plain content only -->
        <template v-else-if="fullContent">
          <BaseCard padding="lg">
            <TranscriptViewer :segments="[]" :content="fullContent" @explain="handleExplain" />
          </BaseCard>
        </template>

        <!-- Empty transcript -->
        <template v-else>
          <EmptyState
            title="No transcript available"
            description="Transcript will appear here once your recording is processed."
          >
            <template #icon>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <rect
                  x="8"
                  y="4"
                  width="32"
                  height="40"
                  rx="4"
                  stroke="currentColor"
                  stroke-width="2"
                />
                <path
                  d="M16 16h16M16 24h16M16 32h8"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </template>
          </EmptyState>
        </template>
      </div>

      <!-- ══════ AI Notes Tab ══════ -->
      <div v-else-if="activeTab === 'ai-notes'" class="tab-content">
        <!-- Currently analyzing -->
        <template v-if="analyzing">
          <BaseCard padding="lg">
            <div class="status-card">
              <LoadingSpinner size="md" />
              <div class="status-card__info">
                <h3 class="status-card__title">Generating your notes</h3>
                <p class="status-card__desc">
                  AI is analyzing your transcript and creating structured notes. This may take a few
                  minutes for longer recordings. Do not close this page.
                </p>
              </div>
            </div>
          </BaseCard>
        </template>

        <!-- Has analysis — show in notes tab too -->
        <template v-else-if="hasAnalysis">
          <LectureAnalysis
            :overview="overview"
            :main-topics="mainTopics"
            :key-takeaways="keyTakeaways"
            :definitions="definitions"
            :concepts="concepts"
            :examples="examples"
            :processes="processes"
            :formulas="formulas"
            :distinctions="distinctions"
            :lecturer-emphasis="lecturerEmphasis"
          />
        </template>

        <!-- Transcript ready, generate -->
        <template v-else-if="transcriptReady">
          <BaseCard padding="lg">
            <div class="generate-card">
              <div class="generate-card__info">
                <h3 class="generate-card__title">No notes yet</h3>
                <p class="generate-card__desc">
                  Generate AI-powered notes from your lecture transcript. The AI will create an
                  overview, key takeaways, definitions, concepts, and more.
                </p>
              </div>
              <BaseButton variant="primary" @click="startAnalysis('standard')">
                Generate Notes
              </BaseButton>
            </div>
          </BaseCard>
        </template>

        <!-- No transcript -->
        <template v-else>
          <EmptyState
            title="No notes available"
            description="Notes will be generated once the transcript is ready."
          >
            <template #icon>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <rect
                  x="8"
                  y="4"
                  width="32"
                  height="40"
                  rx="4"
                  stroke="currentColor"
                  stroke-width="2"
                />
                <path
                  d="M16 16h16M16 24h16M16 32h8"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </template>
          </EmptyState>
        </template>
      </div>

      <!-- ══════ My Notes Tab ══════ -->
      <div v-else-if="activeTab === 'my-notes'" class="tab-content">
        <div class="notes-label">
          <span class="notes-label__icon">✏️</span>
          <span class="notes-label__text">Your personal notes — separate from AI Notes</span>
        </div>
        <NoteEditor
          :model-value="noteContent"
          :loading="noteLoading"
          :saving="noteSaving"
          :saved="noteSaved"
          :word-count="noteWordCount"
          :last-saved="noteLastSaved"
          @update:model-value="noteContent = $event"
          @save="handleSaveNote"
          @delete="handleDeleteNote"
        />
      </div>

      <!-- ══════ Flashcards Tab ══════ -->
      <div v-else-if="activeTab === 'flashcards'" class="tab-content">
        <FlashcardStudy
          :lecture-id="lecture.id"
          :flashcards="flashcards"
          :loading="flashcardsLoading"
          :generating="flashcardsGenerating"
          :error="flashcardsError"
          :current-index="flashcardIndex"
          :is-revealed="flashcardRevealed"
          :session-complete="flashcardSessionComplete"
          :current-card="flashcardCurrent"
          :total-cards="flashcardTotal"
          :progress="flashcardProgress"
          :category-counts="flashcardCategoryCounts"
          :difficulty-counts="flashcardDifficultyCounts"
          @generate="handleGenerateFlashcards"
          @reveal="flashcardReveal"
          @hide="flashcardHide"
          @next="flashcardNext"
          @previous="flashcardPrevious"
          @mark-difficulty="flashcardMarkDifficulty"
          @reset-session="flashcardResetSession"
          @update-card="handleUpdateFlashcard"
          @delete-card="handleDeleteFlashcard"
        />
      </div>

      <!-- ══════ Quiz Tab ══════ -->
      <div v-else-if="activeTab === 'quiz'" class="tab-content">
        <!-- Quiz Setup -->
        <template v-if="quizView === 'setup'">
          <QuizSetup
            v-model:difficulty="quizDifficulty"
            v-model:question-count="quizCount"
            :generating="quizGenerating"
            @generate="handleGenerateQuiz"
          />

          <!-- Past quizzes -->
          <div v-if="quizPast.length > 0" class="past-quizzes" style="margin-top: var(--space-8)">
            <h4 class="past-quizzes__title">Past Quizzes</h4>
            <div class="past-quizzes__list">
              <button
                v-for="pq in quizPast"
                :key="pq.id"
                class="past-quiz"
                @click="handleReviewPastQuiz(pq.id)"
              >
                <div class="past-quiz__info">
                  <span class="past-quiz__date">
                    {{ new Date(pq.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) }}
                  </span>
                  <span class="past-quiz__meta">
                    {{ pq.question_count }} questions · {{ pq.difficulty }}
                  </span>
                </div>
                <div class="past-quiz__score">
                  <template v-if="pq.status === 'completed'">
                    <span :class="['past-quiz__pct', { 'past-quiz__pct--pass': (pq.score / pq.total_questions * 100) >= 70 }]">
                      {{ Math.round(pq.score / pq.total_questions * 100) }}%
                    </span>
                    <span class="past-quiz__fraction">{{ pq.score }}/{{ pq.total_questions }}</span>
                  </template>
                  <span v-else class="past-quiz__incomplete">In progress</span>
                </div>
              </button>
            </div>
          </div>
        </template>

        <!-- Quiz Loading -->
        <template v-else-if="quizLoading && !quizGenerating">
          <div class="quiz-loading">
            <LoadingSpinner size="md" />
            <p>Loading quiz...</p>
          </div>
        </template>

        <!-- Quiz Error -->
        <template v-else-if="quizError && !quizGenerating">
          <BaseCard padding="lg">
            <div class="status-card status-card--error">
              <div class="status-card__icon status-card__icon--error">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" />
                  <path d="M12 8v4M12 16h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                </svg>
              </div>
              <div class="status-card__info">
                <h3 class="status-card__title">Quiz generation failed</h3>
                <p class="status-card__desc">{{ quizError }}</p>
              </div>
            </div>
            <template #footer>
              <BaseButton variant="primary" size="sm" @click="quizView = 'setup'">Try again</BaseButton>
            </template>
          </BaseCard>
        </template>

        <!-- Quiz Taking -->
        <template v-else-if="quizView === 'taking' && !quizComplete">
          <QuizSession
            :questions="quizQuestions"
            :current-index="quizIndex"
            :answers="quizAnswers"
            :progress="quizProgress"
            :answered-count="quizAnswered"
            :unanswered-count="quizUnanswered"
            :submitting="quizSubmitting"
            @select-answer="quizSelectAnswer"
            @go-to="quizGoTo"
            @next="quizNext"
            @previous="quizPrevious"
            @submit="handleQuizSubmit"
          />
        </template>

        <!-- Quiz Results -->
        <template v-else-if="quizView === 'results' && quizComplete">
          <QuizResults
            :questions="quizQuestions"
            :result="quizResult"
            :quiz="quizCurrent"
            @new-quiz="handleQuizNew"
            @generate="handleQuizGenerate"
          />
        </template>

        <!-- Quiz Review (past quiz) -->
        <template v-else-if="quizView === 'review' && quizComplete">
          <QuizResults
            :questions="quizQuestions"
            :result="quizResult"
            :quiz="quizCurrent"
            @new-quiz="handleQuizNew"
            @generate="handleQuizGenerate"
          />
        </template>
      </div>

      <!-- ══════ Ask Tab ══════ -->
      <div v-else-if="activeTab === 'ask'" class="tab-content">
        <LectureChat v-if="lecture" :lecture-id="lecture.id" :lecture-title="lecture.title" />
      </div>
    </template>

    <!-- ══════ DELETE CONFIRM ══════ -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete lecture"
      :message="`Delete \u201c${lecture?.title}\u201d? The recording and transcript will also be removed. This cannot be undone.`"
      confirm-label="Delete lecture"
      variant="danger"
      @confirm="handleDelete"
    />

    <!-- ══════ TOAST ══════ -->
    <Toast v-model="toastVisible" :message="toastMessage" :variant="toastVariant" />

    <!-- ══════ EXPLAIN PANEL ══════ -->
    <ExplainPanel
      v-if="lecture"
      :visible="showExplainPanel"
      :lecture-id="lecture.id"
      :selected-text="explainSelectedText"
      :position="explainPosition"
      @close="closeExplain"
    />
  </AppLayout>
</template>

<style scoped>
/* ── Breadcrumb ── */
.breadcrumb {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-6);
  font-size: var(--font-size-sm);
}

.breadcrumb__link {
  color: var(--color-text-secondary);
  text-decoration: none;
}
.breadcrumb__link:hover {
  color: var(--color-primary);
  text-decoration: underline;
}

.breadcrumb__sep {
  color: var(--color-text-tertiary);
}

.breadcrumb__current {
  color: var(--color-text);
  font-weight: var(--font-weight-medium);
}

/* ── Audio section ── */
.audio-section {
  margin-bottom: var(--space-6);
}

/* ── Tab content ── */
.tab-content {
  padding-top: var(--space-2);
}

/* ── Transcript wrapper ── */
.transcript-wrapper {
  padding: var(--space-5);
}

/* ── Status card ── */
.status-card {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.status-card__icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.status-card__icon--error {
  background-color: var(--color-error-light);
  color: var(--color-error);
}

.status-card__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.status-card__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* ── Generate card ── */
.generate-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.generate-card__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.generate-card__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* ── Mode selector ── */
.mode-selector {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}

.mode-selector__label {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  font-weight: var(--font-weight-medium);
}

.mode-selector__options {
  display: flex;
  gap: var(--space-1);
  background-color: var(--color-bg-subtle);
  padding: var(--space-1);
  border-radius: var(--radius-md);
}

.mode-btn {
  padding: var(--space-1) var(--space-3);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  background: none;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.mode-btn:hover {
  color: var(--color-text);
}

.mode-btn--active {
  background-color: var(--color-bg-white);
  color: var(--color-text);
  box-shadow: var(--shadow-sm);
}

/* ── Notes label ── */
.notes-label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-4);
}

.notes-label__icon {
  font-size: var(--font-size-base);
}

.notes-label__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

/* ── Loading ── */
.detail-loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ── Responsive ── */
/* ── Past quizzes ── */
.past-quizzes__title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-3);
}

.past-quizzes__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.past-quiz {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  text-align: left;
  width: 100%;
}

.past-quiz:hover {
  border-color: var(--color-primary);
  background-color: var(--color-bg-subtle);
}

.past-quiz__info {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.past-quiz__date {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.past-quiz__meta {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.past-quiz__score {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.past-quiz__pct {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-secondary);
}

.past-quiz__pct--pass {
  color: var(--color-success);
}

.past-quiz__fraction {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.past-quiz__incomplete {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

/* ── Quiz loading ── */
.quiz-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-12) var(--space-4);
  text-align: center;
  gap: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .generate-card {
    flex-direction: column;
    align-items: flex-start;
  }

  .mode-selector {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-2);
  }
}
</style>
