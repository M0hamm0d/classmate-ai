<script setup>
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import SelectionAction from '@/components/SelectionAction.vue'

const props = defineProps({
  segments: {
    type: Array,
    default: () => [],
    // Each: { start: number (seconds), end: number, text: string }
  },
  content: { type: String, default: '' },
})

const emit = defineEmits(['seek', 'explain'])

// ── Search ──
const searchQuery = ref('')
const searchResults = ref([])
const activeResultIndex = ref(-1)
const segmentRefs = ref([])

const hasSearch = computed(() => searchQuery.value.trim().length > 0)

// ── Filtered segments (based on search) ──
const displaySegments = computed(() => {
  if (!hasSearch.value) return props.segments

  const q = searchQuery.value.toLowerCase().trim()
  return props.segments.map((seg, idx) => ({
    ...seg,
    _index: idx,
    _matches: seg.text.toLowerCase().includes(q),
  }))
})

const matchingSegments = computed(() => {
  return displaySegments.value.filter((s) => s._matches)
})

const activeMatchIndex = computed(() => {
  if (activeResultIndex.value < 0 || !matchingSegments.value.length) return -1
  return matchingSegments.value[activeResultIndex.value]?._index ?? -1
})

// ── Search navigation ──
function onSearchInput() {
  activeResultIndex.value = matchingSegments.value.length > 0 ? 0 : -1
  if (activeResultIndex.value >= 0) {
    scrollToSegment(matchingSegments.value[0]._index)
  }
}

function clearSearch() {
  searchQuery.value = ''
  activeResultIndex.value = -1
}

function nextResult() {
  if (!matchingSegments.value.length) return
  activeResultIndex.value = (activeResultIndex.value + 1) % matchingSegments.value.length
  scrollToSegment(matchingSegments.value[activeResultIndex.value]._index)
}

function prevResult() {
  if (!matchingSegments.value.length) return
  activeResultIndex.value =
    (activeResultIndex.value - 1 + matchingSegments.value.length) % matchingSegments.value.length
  scrollToSegment(matchingSegments.value[activeResultIndex.value]._index)
}

function scrollToSegment(index) {
  nextTick(() => {
    const el = segmentRefs.value[index]
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  })
}

// ── Click segment → seek audio ──
function handleSegmentClick(start) {
  emit('seek', start)
}

// ── Highlight matching text ──
function highlightText(text) {
  if (!hasSearch.value) return text
  const q = searchQuery.value.trim()
  if (!q) return text
  const regex = new RegExp(`(${escapeRegex(q)})`, 'gi')
  return text.replace(regex, '<mark class="transcript-highlight">$1</mark>')
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// ── Format timestamp ──
function formatTimestamp(seconds) {
  if (!seconds && seconds !== 0) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// ── Text selection for Explain This ──
const showAction = ref(false)
const actionPosition = ref({ x: 0, y: 0 })
const selectedText = ref('')

function handleTextSelection() {
  const selection = window.getSelection()
  const text = selection?.toString()?.trim()

  if (text && text.length > 2) {
    selectedText.value = text
    const range = selection.getRangeAt(0)
    const rect = range.getBoundingClientRect()

    actionPosition.value = {
      x: rect.left + rect.width / 2,
      y: rect.top,
    }
    showAction.value = true
  } else {
    showAction.value = false
  }
}

function handleExplainClick() {
  emit('explain', selectedText.value)
  showAction.value = false
}

function handleActionClose() {
  showAction.value = false
  selectedText.value = ''
}

// Listen for selection changes
document.addEventListener('selectionchange', handleTextSelection)

onBeforeUnmount(() => {
  document.removeEventListener('selectionchange', handleTextSelection)
})

// ── Reset search when segments change ──
watch(
  () => props.segments,
  () => {
    searchQuery.value = ''
    activeResultIndex.value = -1
  },
)
</script>

<template>
  <div class="transcript">
    <!-- ── Search bar ── -->
    <div v-if="segments.length" class="transcript__search">
      <div class="transcript__search-input">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.5" />
          <path
            d="M10.5 10.5L14 14"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search transcript…"
          class="transcript__search-field"
          @input="onSearchInput"
        />
        <button
          v-if="searchQuery"
          class="transcript__search-clear"
          @click="clearSearch"
          aria-label="Clear search"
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
      </div>
      <div v-if="hasSearch" class="transcript__search-nav">
        <span class="transcript__search-count">
          {{ matchingSegments.length }} of {{ segments.length }}
        </span>
        <button
          class="transcript__nav-btn"
          :disabled="!matchingSegments.length"
          @click="prevResult"
          aria-label="Previous result"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M9 3L5 7l4 4"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <button
          class="transcript__nav-btn"
          :disabled="!matchingSegments.length"
          @click="nextResult"
          aria-label="Next result"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M5 3l4 4-4 4"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>

    <!-- ── Segments ── -->
    <div v-if="segments.length" class="transcript__body">
      <div
        v-for="(segment, idx) in displaySegments"
        :key="idx"
        :ref="
          (el) => {
            if (el) segmentRefs[idx] = el
          }
        "
        :class="[
          'transcript__segment',
          {
            'transcript__segment--highlight': hasSearch && segment._matches,
            'transcript__segment--active': hasSearch && segment._index === activeMatchIndex,
          },
        ]"
        @click="handleSegmentClick(segment.start)"
      >
        <button
          class="transcript__timestamp"
          :title="`Jump to ${formatTimestamp(segment.start)}`"
          @click.stop="handleSegmentClick(segment.start)"
        >
          {{ formatTimestamp(segment.start) }}
        </button>
        <p class="transcript__text" v-html="highlightText(segment.text)" />
      </div>
    </div>

    <!-- ── Fallback: plain content (no segments) ── -->
    <div v-else-if="content" class="transcript__body">
      <div class="transcript__plain">
        <p class="transcript__plain-text">{{ content }}</p>
      </div>
    </div>

    <!-- ── Selection action button ── -->
    <SelectionAction
      :visible="showAction"
      :position="actionPosition"
      @explain="handleExplainClick"
      @close="handleActionClose"
    />
  </div>
</template>

<style scoped>
.transcript {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ── Search ── */
.transcript__search {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.transcript__search-input {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: 1;
  max-width: 320px;
  padding: 0 var(--space-3);
  height: 36px;
  background-color: var(--color-bg-subtle);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  transition: all var(--duration-fast) ease;
}

.transcript__search-input:focus-within {
  background-color: var(--color-bg-white);
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-ring);
}

.transcript__search-input svg {
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.transcript__search-field {
  flex: 1;
  border: none;
  outline: none;
  background: none;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  min-width: 0;
}

.transcript__search-field::placeholder {
  color: var(--color-text-tertiary);
}

.transcript__search-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  flex-shrink: 0;
}

.transcript__search-clear:hover {
  color: var(--color-text);
  background-color: var(--color-bg-muted);
}

.transcript__search-nav {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.transcript__search-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  min-width: 60px;
}

.transcript__nav-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  transition: all var(--duration-fast) ease;
}

.transcript__nav-btn:hover:not(:disabled) {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

.transcript__nav-btn:disabled {
  opacity: 0.3;
}

/* ── Body ── */
.transcript__body {
  display: flex;
  flex-direction: column;
}

/* ── Segment ── */
.transcript__segment {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-3);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background-color var(--duration-fast) ease;
}

.transcript__segment:hover {
  background-color: var(--color-bg-subtle);
}

.transcript__segment--highlight {
  background-color: var(--color-primary-light);
}

.transcript__segment--active {
  background-color: var(--color-primary-subtle);
  box-shadow: inset 3px 0 0 var(--color-primary);
}

.transcript__timestamp {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  color: var(--color-primary);
  flex-shrink: 0;
  padding-top: 2px;
  min-width: 48px;
  text-align: right;
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  transition: all var(--duration-fast) ease;
}

.transcript__timestamp:hover {
  background-color: var(--color-primary-light);
  color: var(--color-primary-hover);
}

.transcript__text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

/* ── Plain content (no segments) ── */
.transcript__plain {
  padding: var(--space-4);
}

.transcript__plain-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
  white-space: pre-wrap;
}

/* ── Highlight ── */
:deep(.transcript-highlight) {
  background-color: var(--color-warning-subtle);
  color: var(--color-text);
  border-radius: 2px;
  padding: 0 1px;
}
</style>
