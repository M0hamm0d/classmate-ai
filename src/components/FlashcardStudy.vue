<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'
import Toast from '@/components/ui/Toast.vue'

const props = defineProps({
  lectureId: { type: String, required: true },
  flashcards: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  generating: { type: Boolean, default: false },
  error: { type: String, default: null },
  currentIndex: { type: Number, default: 0 },
  isRevealed: { type: Boolean, default: false },
  sessionComplete: { type: Boolean, default: false },
  currentCard: { type: Object, default: null },
  totalCards: { type: Number, default: 0 },
  progress: { type: Number, default: 0 },
  categoryCounts: { type: Object, default: () => ({}) },
  difficultyCounts: { type: Object, default: () => ({}) },
})

const emit = defineEmits([
  'generate',
  'reveal',
  'hide',
  'next',
  'previous',
  'mark-difficulty',
  'reset-session',
  'update-card',
  'delete-card',
])

// ── Edit mode ──
const isEditing = ref(false)
const editFront = ref('')
const editBack = ref('')
const editCategory = ref('concept')

// ── Delete confirmation ──
const showDeleteConfirm = ref(false)
const deleteTarget = ref(null)

// ── Toast ──
const toastVisible = ref(false)
const toastMessage = ref('')
const toastVariant = ref('success')

function showToast(message, variant = 'success') {
  toastMessage.value = message
  toastVariant.value = variant
  toastVisible.value = true
}

// ── Category labels ──
const categoryLabels = {
  definition: 'Definition',
  concept: 'Concept',
  formula: 'Formula',
  process: 'Process',
  fact: 'Fact',
  relationship: 'Relationship',
}

const categoryIcons = {
  definition: '📖',
  concept: '💡',
  formula: '📐',
  process: '🔄',
  fact: '📌',
  relationship: '🔗',
}

const categoryOptions = Object.entries(categoryLabels).map(([value, label]) => ({
  value,
  label: `${categoryIcons[value]} ${label}`,
}))

// ── Keyboard shortcuts ──
function handleKeydown(e) {
  // Ignore if modifier keys are pressed (Ctrl, Alt, Meta)
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (isEditing.value) {
    if (e.key === 'Escape') cancelEdit()
    return
  }
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault()
    if (props.isRevealed) {
      emit('next')
    } else {
      emit('reveal')
    }
  } else if (e.key === 'ArrowRight' || e.key === 'n') {
    if (props.isRevealed) emit('next')
  } else if (e.key === 'ArrowLeft' || e.key === 'p') {
    emit('previous')
  } else if (e.key === '1' && props.isRevealed) {
    emit('mark-difficulty', 'hard')
  } else if (e.key === '2' && props.isRevealed) {
    emit('mark-difficulty', 'easy')
  } else if (e.key === 'e') {
    startEdit()
  } else if (e.key === 'Escape') {
    if (isEditing.value) cancelEdit()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})

// ── Edit handlers ──
function startEdit() {
  if (!props.currentCard) return
  editFront.value = props.currentCard.front
  editBack.value = props.currentCard.back
  editCategory.value = props.currentCard.category
  isEditing.value = true
}

function cancelEdit() {
  isEditing.value = false
  editFront.value = ''
  editBack.value = ''
}

async function saveEdit() {
  if (!editFront.value.trim() || !editBack.value.trim()) return
  await emit('update-card', props.currentCard.id, {
    front: editFront.value.trim(),
    back: editBack.value.trim(),
    category: editCategory.value,
  })
  isEditing.value = false
  showToast('Flashcard updated')
}

// ── Delete handler ──
function confirmDelete(card) {
  deleteTarget.value = card
  showDeleteConfirm.value = true
}

async function handleDelete() {
  if (!deleteTarget.value) return
  await emit('delete-card', deleteTarget.value.id)
  showDeleteConfirm.value = false
  deleteTarget.value = null
  showToast('Flashcard deleted')
}

// ── Format ──
function formatDifficulty(count) {
  return count === 1 ? '1 card' : `${count} cards`
}
</script>

<template>
  <div class="flashcard-study">
    <!-- ══════ LOADING ══════ -->
    <div v-if="loading" class="flashcard-loading">
      <LoadingSpinner size="md" />
      <p class="flashcard-loading__text">Loading flashcards...</p>
    </div>

    <!-- ══════ GENERATING ══════ -->
    <div v-else-if="generating" class="flashcard-loading">
      <LoadingSpinner size="md" />
      <p class="flashcard-loading__text">Generating flashcards from your lecture...</p>
      <p class="flashcard-loading__sub">This may take a moment</p>
    </div>

    <!-- ══════ ERROR ══════ -->
    <div v-else-if="error" class="flashcard-error">
      <div class="flashcard-error__icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" />
          <path d="M12 8v4M12 16h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </div>
      <p class="flashcard-error__text">{{ error }}</p>
      <BaseButton variant="secondary" size="sm" @click="emit('generate')">Try again</BaseButton>
    </div>

    <!-- ══════ EMPTY ══════ -->
    <EmptyState
      v-else-if="!loading && !generating && !error && flashcards.length === 0"
      title="No flashcards yet"
      description="Generate AI-powered flashcards from your lecture to help you study and review."
    >
      <template #icon>
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <rect x="4" y="8" width="40" height="28" rx="4" stroke="currentColor" stroke-width="2" />
          <path d="M4 20h40" stroke="currentColor" stroke-width="2" />
          <path d="M18 36v4M30 36v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </template>
      <template #action>
        <BaseButton variant="primary" @click="emit('generate')">Generate Flashcards</BaseButton>
      </template>
    </EmptyState>

    <!-- ══════ STUDY SESSION ══════ -->
    <template v-else>
      <!-- Session complete -->
      <div v-if="sessionComplete" class="session-complete">
        <div class="session-complete__icon">🎉</div>
        <h3 class="session-complete__title">Session Complete!</h3>
        <p class="session-complete__desc">You've reviewed all {{ totalCards }} flashcards.</p>

        <div class="session-complete__stats">
          <div class="stat">
            <span class="stat__value stat__value--new">{{ difficultyCounts.new || 0 }}</span>
            <span class="stat__label">New</span>
          </div>
          <div class="stat">
            <span class="stat__value stat__value--easy">{{ difficultyCounts.easy || 0 }}</span>
            <span class="stat__label">Easy</span>
          </div>
          <div class="stat">
            <span class="stat__value stat__value--hard">{{ difficultyCounts.hard || 0 }}</span>
            <span class="stat__label">Hard</span>
          </div>
        </div>

        <div class="session-complete__actions">
          <BaseButton variant="primary" @click="emit('reset-session')">Study Again</BaseButton>
          <BaseButton variant="secondary" @click="emit('generate')">Regenerate</BaseButton>
        </div>
      </div>

      <!-- Active study -->
      <template v-else>
        <!-- Progress bar -->
        <div class="flashcard-progress">
          <div class="flashcard-progress__info">
            <span class="flashcard-progress__count">
              {{ currentIndex + 1 }} / {{ totalCards }}
            </span>
            <span class="flashcard-progress__category" v-if="currentCard">
              {{ categoryIcons[currentCard.category] || '💡' }}
              {{ categoryLabels[currentCard.category] || 'Card' }}
            </span>
          </div>
          <div class="flashcard-progress__bar">
            <div
              class="flashcard-progress__fill"
              :style="{ width: progress + '%' }"
            />
          </div>
        </div>

        <!-- Card -->
        <div class="flashcard-wrapper">
          <div
            :class="['flashcard', { 'flashcard--revealed': isRevealed }]"
            @click="isRevealed ? emit('hide') : emit('reveal')"
          >
            <!-- Front -->
            <div class="flashcard__face flashcard__front">
              <div class="flashcard__label">Question</div>
              <div class="flashcard__content">{{ currentCard?.front }}</div>
              <div class="flashcard__hint">Click or press Space to reveal answer</div>
            </div>

            <!-- Back -->
            <div class="flashcard__face flashcard__back">
              <div class="flashcard__label">Answer</div>
              <div class="flashcard__content">{{ currentCard?.back }}</div>
              <div class="flashcard__hint">Click or press Space to see question</div>
            </div>
          </div>
        </div>

        <!-- Edit mode overlay -->
        <div v-if="isEditing" class="edit-overlay">
          <BaseCard padding="lg" class="edit-card">
            <h4 class="edit-card__title">Edit Flashcard</h4>
            <div class="edit-field">
              <label class="edit-field__label">Front (Question)</label>
              <textarea
                v-model="editFront"
                class="edit-field__input"
                rows="3"
                placeholder="Enter the question..."
              />
            </div>
            <div class="edit-field">
              <label class="edit-field__label">Back (Answer)</label>
              <textarea
                v-model="editBack"
                class="edit-field__input"
                rows="3"
                placeholder="Enter the answer..."
              />
            </div>
            <div class="edit-field">
              <label class="edit-field__label">Category</label>
              <select v-model="editCategory" class="edit-field__select">
                <option v-for="opt in categoryOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </div>
            <div class="edit-actions">
              <BaseButton variant="ghost" size="sm" @click="cancelEdit">Cancel</BaseButton>
              <BaseButton
                variant="primary"
                size="sm"
                :disabled="!editFront.trim() || !editBack.trim()"
                @click="saveEdit"
              >
                Save
              </BaseButton>
            </div>
          </BaseCard>
        </div>

        <!-- Controls: revealed state (rate difficulty) -->
        <div v-if="isRevealed" class="flashcard-controls">
          <div class="difficulty-buttons">
            <button
              class="difficulty-btn difficulty-btn--hard"
              @click="emit('mark-difficulty', 'hard')"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M4.5 7.5L9 12l4.5-4.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  style="transform: rotate(180deg); transform-origin: center"
                />
              </svg>
              Hard
              <span class="difficulty-btn__key">1</span>
            </button>
            <button
              class="difficulty-btn difficulty-btn--easy"
              @click="emit('mark-difficulty', 'easy')"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M4.5 7.5L9 12l4.5-4.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              Easy
              <span class="difficulty-btn__key">2</span>
            </button>
          </div>

          <div class="nav-buttons">
            <button
              class="nav-btn"
              :disabled="currentIndex === 0"
              @click="emit('previous')"
              aria-label="Previous card"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M11 4.5L6.5 9l4.5 4.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
            <button
              class="nav-btn"
              :disabled="currentIndex >= totalCards - 1"
              @click="emit('next')"
              aria-label="Next card"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M7 4.5L11.5 9 7 13.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <!-- Controls: hidden state (reveal + actions) -->
        <div v-else class="flashcard-controls">
          <div class="reveal-buttons">
            <BaseButton variant="primary" size="lg" @click="emit('reveal')">
              Reveal Answer
            </BaseButton>
          </div>

          <div class="nav-buttons">
            <button
              class="nav-btn"
              :disabled="currentIndex === 0"
              @click="emit('previous')"
              aria-label="Previous card"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M11 4.5L6.5 9l4.5 4.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
            <button
              class="nav-btn"
              :disabled="currentIndex >= totalCards - 1"
              @click="emit('next')"
              aria-label="Skip to next"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M7 4.5L11.5 9 7 13.5"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <!-- Card actions -->
        <div class="card-actions">
          <button class="card-action" @click="startEdit" :disabled="isEditing">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M10.5 1.5l2 2-8 8H2.5v-2l8-8z"
                stroke="currentColor"
                stroke-width="1.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Edit
          </button>
          <button class="card-action card-action--danger" @click="confirmDelete(currentCard)">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M2.5 4h9M5 4V2.5h4V4M3.5 4v7a1 1 0 001 1h5a1 1 0 001-1V4"
                stroke="currentColor"
                stroke-width="1.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            Delete
          </button>
        </div>

        <!-- Keyboard shortcuts hint -->
        <div class="shortcuts-hint">
          <span>Space: reveal/next</span>
          <span>← →: navigate</span>
          <span>1/2: hard/easy</span>
          <span>E: edit</span>
        </div>
      </template>
    </template>

    <!-- ══════ DELETE CONFIRM ══════ -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete flashcard"
      message="This flashcard will be permanently deleted. This cannot be undone."
      confirm-label="Delete"
      variant="danger"
      @confirm="handleDelete"
    />

    <!-- ══════ TOAST ══════ -->
    <Toast v-model="toastVisible" :message="toastMessage" :variant="toastVariant" />
  </div>
</template>

<style scoped>
.flashcard-study {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ── Loading / Error ── */
.flashcard-loading,
.flashcard-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-12) var(--space-4);
  text-align: center;
  gap: var(--space-3);
}

.flashcard-loading__text,
.flashcard-error__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.flashcard-loading__sub {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.flashcard-error__icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  background-color: var(--color-error-light);
  color: var(--color-error);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ── Session complete ── */
.session-complete {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-8) var(--space-4);
  text-align: center;
  gap: var(--space-4);
}

.session-complete__icon {
  font-size: 48px;
}

.session-complete__title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
}

.session-complete__desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.session-complete__stats {
  display: flex;
  gap: var(--space-8);
  margin: var(--space-4) 0;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}

.stat__value {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
}

.stat__value--new {
  color: var(--color-text-secondary);
}

.stat__value--easy {
  color: var(--color-success);
}

.stat__value--hard {
  color: var(--color-error);
}

.stat__label {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  font-weight: var(--font-weight-medium);
}

.session-complete__actions {
  display: flex;
  gap: var(--space-3);
}

/* ── Progress ── */
.flashcard-progress {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.flashcard-progress__info {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.flashcard-progress__count {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.flashcard-progress__category {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.flashcard-progress__bar {
  height: 4px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.flashcard-progress__fill {
  height: 100%;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  transition: width var(--duration-normal) var(--ease-out);
}

/* ── Flashcard ── */
.flashcard-wrapper {
  perspective: 1200px;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
}

.flashcard {
  position: relative;
  width: 100%;
  min-height: 280px;
  cursor: pointer;
  transform-style: preserve-3d;
  transition: transform 0.5s var(--ease-out);
}

.flashcard--revealed {
  transform: rotateY(180deg);
}

.flashcard__face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: var(--space-8) var(--space-6);
  background-color: var(--color-bg-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-md);
  text-align: center;
}

.flashcard__back {
  transform: rotateY(180deg);
}

.flashcard__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-4);
}

.flashcard__content {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  line-height: var(--line-height-relaxed);
  max-width: 480px;
}

.flashcard__hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-top: var(--space-6);
}

/* ── Controls ── */
.flashcard-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 600px;
  margin: 0 auto;
  width: 100%;
}

.difficulty-buttons {
  display: flex;
  gap: var(--space-2);
}

.difficulty-btn {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.difficulty-btn:hover {
  background-color: var(--color-bg-subtle);
}

.difficulty-btn--hard {
  border-color: var(--color-error);
  color: var(--color-error);
}

.difficulty-btn--hard:hover {
  background-color: var(--color-error-light);
}

.difficulty-btn--easy {
  border-color: var(--color-success);
  color: var(--color-success);
}

.difficulty-btn--easy:hover {
  background-color: var(--color-success-light);
}

.difficulty-btn__key {
  font-size: var(--font-size-xs);
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  background-color: var(--color-bg-subtle);
  color: var(--color-text-tertiary);
}

.reveal-buttons {
  flex: 1;
  display: flex;
  justify-content: center;
}

.nav-buttons {
  display: flex;
  gap: var(--space-1);
}

.nav-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
  background-color: var(--color-bg-white);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.nav-btn:hover:not(:disabled) {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

.nav-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* ── Card actions ── */
.card-actions {
  display: flex;
  justify-content: center;
  gap: var(--space-4);
}

.card-action {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  background: none;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.card-action:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

.card-action--danger:hover {
  color: var(--color-error);
  background-color: var(--color-error-light);
}

/* ── Shortcuts hint ── */
.shortcuts-hint {
  display: flex;
  justify-content: center;
  gap: var(--space-4);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.shortcuts-hint span {
  white-space: nowrap;
}

/* ── Edit overlay ── */
.edit-overlay {
  position: fixed;
  inset: 0;
  background-color: var(--color-bg-overlay);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  z-index: var(--z-modal);
  padding: var(--space-4);
  overflow-y: auto;
}

@media (min-width: 641px) {
  .edit-overlay {
    align-items: center;
  }
}

.edit-card {
  width: 100%;
  max-width: 480px;
  margin-bottom: var(--space-4);
}

@media (max-width: 640px) {
  .edit-overlay {
    padding: 0;
  }

  .edit-card {
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    margin-bottom: 0;
  }
}

.edit-card__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin-bottom: var(--space-4);
}

.edit-field {
  margin-bottom: var(--space-3);
}

.edit-field__label {
  display: block;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.edit-field__input,
.edit-field__select {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background-color: var(--color-bg-white);
  resize: vertical;
  font-family: inherit;
}

.edit-field__input:focus,
.edit-field__select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

/* ── Responsive ── */
@media (max-width: 640px) {
  .flashcard {
    min-height: 240px;
  }

  .flashcard__face {
    padding: var(--space-6) var(--space-4);
  }

  .flashcard__content {
    font-size: var(--font-size-base);
  }

  .flashcard-controls {
    flex-direction: column;
    gap: var(--space-3);
  }

  .difficulty-buttons {
    width: 100%;
    justify-content: center;
  }

  .difficulty-btn {
    min-height: var(--touch-target-md);
    flex: 1;
    justify-content: center;
  }

  .nav-buttons {
    width: 100%;
    justify-content: center;
  }

  .nav-btn {
    min-height: var(--touch-target-md);
    min-width: var(--touch-target-md);
  }

  .reveal-buttons {
    width: 100%;
  }

  .shortcuts-hint {
    display: none;
  }

  .session-complete__stats {
    gap: var(--space-6);
  }

  .session-complete__actions {
    flex-direction: column;
    width: 100%;
  }

  .card-action {
    min-height: var(--touch-target-sm);
    min-width: var(--touch-target-sm);
    justify-content: center;
  }
}
</style>
