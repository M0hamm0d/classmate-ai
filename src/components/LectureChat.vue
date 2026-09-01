<script setup>
import { ref, computed, nextTick, watch, onMounted } from 'vue'
import { useChat } from '@/composables/useChat'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ConfirmationDialog from '@/components/ui/ConfirmationDialog.vue'

const props = defineProps({
  lectureId: { type: String, required: true },
  lectureTitle: { type: String, default: '' },
})

const {
  conversations,
  activeConversation,
  messages,
  loading,
  sending,
  error,
  explanationMode,
  explanationModes,
  hasConversations,
  hasMessages,
  isActive,
  fetchConversations,
  createConversation,
  selectConversation,
  sendMessage,
  deleteConversation,
} = useChat(props.lectureId)

// ── Input ──
const inputText = ref('')
const messagesContainer = ref(null)
const inputRef = ref(null)

// ── Delete confirm ──
const showDeleteConfirm = ref(false)
const deleteTargetId = ref(null)

// ── Suggested questions ──
const suggestedQuestions = [
  'Explain the main topic in simple terms.',
  'What are the key takeaways?',
  'Give me an example from this lecture.',
  'What concepts should I review?',
]

// ── Send ──
async function handleSend() {
  if (!inputText.value.trim() || sending.value) return
  const text = inputText.value
  inputText.value = ''
  await sendMessage(text)
  scrollToBottom()
}

function handleKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSend()
  }
}

function handleSuggestion(question) {
  inputText.value = question
  handleSend()
}

// ── Scroll ──
function scrollToBottom() {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

watch(
  () => messages.value.length,
  () => scrollToBottom(),
)

// ── New conversation ──
async function handleNewConversation() {
  await createConversation()
  nextTick(() => inputRef.value?.focus())
}

// ── Delete ──
function confirmDelete(conversationId) {
  deleteTargetId.value = conversationId
  showDeleteConfirm.value = true
}

async function handleDeleteConfirm() {
  if (deleteTargetId.value) {
    await deleteConversation(deleteTargetId.value)
  }
  showDeleteConfirm.value = false
  deleteTargetId.value = null
}

// ── Formatting ──
function formatTime(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatRelative(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const now = new Date()
  const diffMs = now - d
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}

// ── Simple markdown rendering ──
function renderMarkdown(text) {
  if (!text) return ''
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code class="chat-code">$1</code>')
    .replace(/^### (.+)$/gm, '<h4 class="chat-h4">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 class="chat-h3">$1</h3>')
    .replace(/^# (.+)$/gm, '<h2 class="chat-h2">$1</h2>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul class="chat-list">$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
}

// ── Init ──
onMounted(() => {
  fetchConversations()
})
</script>

<template>
  <div class="chat">
    <!-- ── Sidebar: conversation list ── -->
    <div v-if="hasConversations || isActive" class="chat__sidebar">
      <div class="chat__sidebar-header">
        <h3 class="chat__sidebar-title">Conversations</h3>
        <BaseButton variant="ghost" size="sm" @click="handleNewConversation">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M8 3v10M3 8h10"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
          New
        </BaseButton>
      </div>
      <div class="chat__conversation-list">
        <button
          v-for="conv in conversations"
          :key="conv.id"
          :class="[
            'chat__conversation-item',
            { 'chat__conversation-item--active': activeConversation?.id === conv.id },
          ]"
          @click="selectConversation(conv)"
        >
          <span class="chat__conversation-title">{{ conv.title }}</span>
          <span class="chat__conversation-time">{{ formatRelative(conv.updated_at) }}</span>
          <button
            class="chat__conversation-delete"
            title="Delete conversation"
            @click.stop="confirmDelete(conv.id)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M10.5 3.5L3.5 10.5M3.5 3.5l7 7"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </button>
      </div>
    </div>

    <!-- ── Main: chat area ── -->
    <div class="chat__main">
      <!-- No active conversation — show welcome -->
      <div v-if="!isActive && !loading" class="chat__welcome">
        <div class="chat__welcome-icon">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="20" stroke="currentColor" stroke-width="2" />
            <path
              d="M18 20h12M18 28h8"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </div>
        <h3 class="chat__welcome-title">Ask about this lecture</h3>
        <p class="chat__welcome-desc">
          Ask questions about the lecture content. The AI will use your transcript and notes to
          provide accurate answers.
        </p>

        <!-- Suggested questions -->
        <div class="chat__suggestions">
          <button
            v-for="(q, i) in suggestedQuestions"
            :key="i"
            class="chat__suggestion"
            @click="handleSuggestion(q)"
          >
            {{ q }}
          </button>
        </div>

        <BaseButton variant="primary" @click="handleNewConversation">
          Start a conversation
        </BaseButton>
      </div>

      <!-- Loading -->
      <div v-else-if="loading" class="chat__loading">
        <LoadingSpinner size="md" />
      </div>

      <!-- Active conversation -->
      <template v-else-if="isActive">
        <!-- Messages -->
        <div ref="messagesContainer" class="chat__messages">
          <!-- Empty state -->
          <div v-if="!hasMessages" class="chat__empty">
            <p class="chat__empty-text">
              Ask anything about this lecture. The AI has access to your transcript and notes.
            </p>
          </div>

          <!-- Message list -->
          <div
            v-for="msg in messages"
            :key="msg.id"
            :class="['chat__message', `chat__message--${msg.role}`]"
          >
            <!-- User message -->
            <div v-if="msg.role === 'user'" class="chat__bubble chat__bubble--user">
              <p class="chat__bubble-text">{{ msg.content }}</p>
              <span class="chat__bubble-time">{{ formatTime(msg.created_at) }}</span>
            </div>

            <!-- Assistant message -->
            <div v-else class="chat__bubble chat__bubble--assistant">
              <div class="chat__bubble-avatar">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <circle cx="9" cy="9" r="8" stroke="currentColor" stroke-width="1.5" />
                  <path
                    d="M6 8h.01M12 8h.01M6.5 12c.8 1 2.2 1.5 2.5 1.5s1.7-.5 2.5-1.5"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
              <div class="chat__bubble-content">
                <div class="chat__bubble-text" v-html="renderMarkdown(msg.content)" />
                <span class="chat__bubble-time">{{ formatTime(msg.created_at) }}</span>
              </div>
            </div>
          </div>

          <!-- Sending indicator -->
          <div v-if="sending" class="chat__message chat__message--assistant">
            <div class="chat__bubble chat__bubble--assistant">
              <div class="chat__bubble-avatar">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <circle cx="9" cy="9" r="8" stroke="currentColor" stroke-width="1.5" />
                  <path
                    d="M6 8h.01M12 8h.01M6.5 12c.8 1 2.2 1.5 2.5 1.5s1.7-.5 2.5-1.5"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
              <div class="chat__bubble-content">
                <div class="chat__typing">
                  <span class="chat__typing-dot" />
                  <span class="chat__typing-dot" />
                  <span class="chat__typing-dot" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Error -->
        <div v-if="error" class="chat__error">
          <div class="chat__error-content">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.5" />
              <path d="M8 5v3M8 10h.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
            </svg>
            <span>{{ error.includes('Failed') ? 'Failed to get a response. Check your connection and try again.' : error }}</span>
          </div>
          <button class="chat__error-retry" @click="sendMessage(inputText || 'Try again')">
            Retry
          </button>
        </div>

        <!-- Explanation mode selector -->
        <div class="chat__mode-bar">
          <span class="chat__mode-label">Mode:</span>
          <div class="chat__mode-options">
            <button
              v-for="mode in explanationModes"
              :key="mode.value"
              :class="[
                'chat__mode-btn',
                { 'chat__mode-btn--active': explanationMode === mode.value },
              ]"
              :title="mode.description"
              @click="explanationMode = mode.value"
            >
              {{ mode.label }}
            </button>
          </div>
        </div>

        <!-- Input -->
        <div class="chat__input-area">
          <textarea
            ref="inputRef"
            v-model="inputText"
            class="chat__input"
            placeholder="Ask a question about this lecture..."
            rows="1"
            :disabled="sending"
            @keydown="handleKeydown"
          />
          <BaseButton
            variant="primary"
            size="sm"
            :disabled="!inputText.trim() || sending"
            @click="handleSend"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 8l12-6-4 14-3-5-5-3z" fill="currentColor" />
            </svg>
          </BaseButton>
        </div>
      </template>
    </div>

    <!-- Delete confirmation -->
    <ConfirmationDialog
      v-model="showDeleteConfirm"
      title="Delete conversation"
      message="This conversation will be permanently deleted. This cannot be undone."
      confirm-label="Delete"
      variant="danger"
      @confirm="handleDeleteConfirm"
    />
  </div>
</template>

<style scoped>
.chat {
  display: flex;
  gap: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  height: 600px;
}

/* ── Sidebar ── */
.chat__sidebar {
  width: 260px;
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg-subtle);
  flex-shrink: 0;
}

.chat__sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.chat__sidebar-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin: 0;
}

.chat__conversation-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-2);
}

.chat__conversation-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  width: 100%;
  padding: var(--space-3);
  text-align: left;
  background: none;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background-color var(--duration-fast) ease;
  position: relative;
}

.chat__conversation-item:hover {
  background-color: var(--color-bg-white);
}

.chat__conversation-item--active {
  background-color: var(--color-bg-white);
  box-shadow: var(--shadow-sm);
}

.chat__conversation-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-right: var(--space-6);
}

.chat__conversation-time {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
}

.chat__conversation-delete {
  position: absolute;
  top: var(--space-2);
  right: var(--space-2);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  opacity: 0;
  transition: all var(--duration-fast) ease;
}

.chat__conversation-item:hover .chat__conversation-delete {
  opacity: 1;
}

.chat__conversation-delete:hover {
  color: var(--color-error);
  background-color: var(--color-error-light);
}

/* ── Main ── */
.chat__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background-color: var(--color-bg-white);
}

/* ── Welcome ── */
.chat__welcome {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-8);
  text-align: center;
}

.chat__welcome-icon {
  color: var(--color-primary);
  margin-bottom: var(--space-4);
}

.chat__welcome-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  margin: 0 0 var(--space-2) 0;
}

.chat__welcome-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  max-width: 360px;
  margin: 0 0 var(--space-6) 0;
}

.chat__suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  justify-content: center;
  margin-bottom: var(--space-6);
  max-width: 480px;
}

.chat__suggestion {
  padding: var(--space-2) var(--space-3);
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  background-color: var(--color-primary-light);
  border: 1px solid var(--color-primary-muted);
  border-radius: var(--radius-full);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.chat__suggestion:hover {
  background-color: var(--color-primary-subtle);
  border-color: var(--color-primary);
}

/* ── Loading ── */
.chat__loading {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ── Messages ── */
.chat__messages {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.chat__empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chat__empty-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
  text-align: center;
  max-width: 320px;
}

/* ── Message ── */
.chat__message {
  display: flex;
  gap: var(--space-3);
}

.chat__message--user {
  justify-content: flex-end;
}

.chat__message--assistant {
  justify-content: flex-start;
}

/* ── Bubble ── */
.chat__bubble {
  max-width: 80%;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.chat__bubble--user {
  align-items: flex-end;
}

.chat__bubble--assistant {
  align-items: flex-start;
  flex-direction: row;
  gap: var(--space-2);
}

.chat__bubble-avatar {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary-light);
  color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

.chat__bubble-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.chat__bubble--user .chat__bubble-text {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  border-bottom-right-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-relaxed);
}

.chat__bubble--assistant .chat__bubble-text {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  border-bottom-left-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-relaxed);
}

.chat__bubble-text :deep(h2),
.chat__bubble-text :deep(h3),
.chat__bubble-text :deep(h4) {
  margin: var(--space-3) 0 var(--space-2) 0;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
}

.chat__bubble-text :deep(h2) {
  font-size: var(--font-size-base);
}

.chat__bubble-text :deep(h3) {
  font-size: var(--font-size-sm);
}

.chat__bubble-text :deep(h4) {
  font-size: var(--font-size-sm);
}

.chat__bubble-text :deep(.chat-code) {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  background-color: var(--color-bg-muted);
  padding: 1px var(--space-1);
  border-radius: var(--radius-sm);
}

.chat__bubble-text :deep(.chat-list) {
  margin: var(--space-2) 0;
  padding-left: var(--space-5);
  list-style: disc;
}

.chat__bubble-text :deep(li) {
  margin-bottom: var(--space-1);
}

.chat__bubble-time {
  font-size: var(--font-size-2xs);
  color: var(--color-text-tertiary);
}

/* ── Typing indicator ── */
.chat__typing {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-lg);
  border-bottom-left-radius: var(--radius-sm);
}

.chat__typing-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background-color: var(--color-text-tertiary);
  animation: typing 1.4s infinite;
}

.chat__typing-dot:nth-child(2) {
  animation-delay: 0.2s;
}

.chat__typing-dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%,
  60%,
  100% {
    opacity: 0.3;
    transform: scale(0.8);
  }
  30% {
    opacity: 1;
    transform: scale(1);
  }
}

/* ── Error ── */
.chat__error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  margin: 0 var(--space-4);
  font-size: var(--font-size-sm);
  color: var(--color-error);
  background-color: var(--color-error-light);
  border-radius: var(--radius-md);
}

.chat__error-content {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: 1;
}

.chat__error-retry {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-error);
  background: none;
  border: 1px solid var(--color-error);
  border-radius: var(--radius-sm);
  padding: var(--space-1) var(--space-3);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
  flex-shrink: 0;
}

.chat__error-retry:hover {
  background-color: var(--color-error);
  color: var(--color-text-inverse);
}

/* ── Mode bar ── */
.chat__mode-bar {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--color-border);
}

.chat__mode-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  font-weight: var(--font-weight-medium);
}

.chat__mode-options {
  display: flex;
  gap: var(--space-1);
}

.chat__mode-btn {
  padding: var(--space-1) var(--space-2);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-tertiary);
  background: none;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--duration-fast) ease;
}

.chat__mode-btn:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

.chat__mode-btn--active {
  color: var(--color-primary);
  background-color: var(--color-primary-light);
  border-color: var(--color-primary-muted);
}

/* ── Input area ── */
.chat__input-area {
  display: flex;
  align-items: flex-end;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-border);
}

.chat__input {
  flex: 1;
  resize: none;
  padding: var(--space-3);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  outline: none;
  font-family: inherit;
  line-height: var(--line-height-relaxed);
  min-height: 40px;
  max-height: 120px;
  transition: all var(--duration-fast) ease;
}

.chat__input:focus {
  background-color: var(--color-bg-white);
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-ring);
}

.chat__input::placeholder {
  color: var(--color-text-tertiary);
}

.chat__input:disabled {
  opacity: 0.6;
}

/* ── Responsive ── */
@media (max-width: 768px) {
  .chat {
    flex-direction: column;
    height: calc(100vh - 200px);
    min-height: 400px;
  }

  .chat__sidebar {
    width: 100%;
    max-height: 120px;
    border-right: none;
    border-bottom: 1px solid var(--color-border);
  }

  .chat__bubble {
    max-width: 90%;
  }

  .chat__input-area {
    padding: var(--space-2) var(--space-3);
    padding-bottom: max(var(--space-2), env(safe-area-inset-bottom, 0px));
  }

  .chat__input {
    min-height: var(--touch-target-md);
    font-size: var(--font-size-base);
  }

  .chat__conversation-delete {
    opacity: 1;
    width: var(--touch-target-sm);
    height: var(--touch-target-sm);
  }
}
</style>
