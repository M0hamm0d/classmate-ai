<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['timeupdate', 'ended'])

const audioEl = ref(null)
const isPlaying = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const loading = ref(false)

function togglePlay() {
  if (!audioEl.value) return
  if (isPlaying.value) {
    audioEl.value.pause()
  } else {
    audioEl.value.play().catch(() => {})
  }
}

function onPlay() {
  isPlaying.value = true
}

function onPause() {
  isPlaying.value = false
}

function onTimeUpdate() {
  if (!audioEl.value) return
  currentTime.value = audioEl.value.currentTime
  emit('timeupdate', currentTime.value)
}

function onLoadedMetadata() {
  if (!audioEl.value) return
  duration.value = audioEl.value.duration
  loading.value = false
}

function onWaiting() {
  loading.value = true
}

function onCanPlay() {
  loading.value = false
}

function onEnded() {
  isPlaying.value = false
  emit('ended')
}

function seekTo(e) {
  if (!audioEl.value || !duration.value) return
  const rect = e.currentTarget.getBoundingClientRect()
  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  audioEl.value.currentTime = pct * duration.value
}

function seekToTime(time) {
  if (!audioEl.value) return
  audioEl.value.currentTime = Math.max(0, Math.min(time, duration.value))
  audioEl.value.play().catch(() => {})
}

function formatTime(seconds) {
  if (!seconds || !isFinite(seconds)) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const progressPct = computed(() => {
  if (!duration.value) return 0
  return (currentTime.value / duration.value) * 100
})

// Expose seekToTime for parent
defineExpose({ seekToTime })

// Watch src changes
watch(
  () => props.src,
  () => {
    if (audioEl.value) {
      isPlaying.value = false
      currentTime.value = 0
      duration.value = 0
      loading.value = !!props.src
    }
  },
)

onBeforeUnmount(() => {
  if (audioEl.value) {
    audioEl.value.pause()
  }
})
</script>

<template>
  <div :class="['player', { 'player--disabled': disabled }]">
    <audio
      ref="audioEl"
      :src="src"
      preload="metadata"
      @play="onPlay"
      @pause="onPause"
      @timeupdate="onTimeUpdate"
      @loadedmetadata="onLoadedMetadata"
      @waiting="onWaiting"
      @canplay="onCanPlay"
      @ended="onEnded"
    />

    <!-- Play/Pause button -->
    <button
      class="player__play"
      :disabled="disabled || !src"
      :aria-label="isPlaying ? 'Pause' : 'Play'"
      @click="togglePlay"
    >
      <svg
        v-if="loading"
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        class="player__spinner"
      >
        <circle
          cx="9"
          cy="9"
          r="7"
          stroke="currentColor"
          stroke-width="2"
          stroke-dasharray="30 14"
        />
      </svg>
      <svg v-else-if="isPlaying" width="18" height="18" viewBox="0 0 18 18" fill="none">
        <rect x="5" y="4" width="3" height="10" rx="1" fill="currentColor" />
        <rect x="10" y="4" width="3" height="10" rx="1" fill="currentColor" />
      </svg>
      <svg v-else width="18" height="18" viewBox="0 0 18 18" fill="none">
        <path d="M5 3.5v11l10-5.5L5 3.5z" fill="currentColor" />
      </svg>
    </button>

    <!-- Progress bar -->
    <div class="player__progress" @click="seekTo">
      <div class="player__track">
        <div class="player__fill" :style="{ width: `${progressPct}%` }" />
      </div>
    </div>

    <!-- Time display -->
    <span class="player__time"> {{ formatTime(currentTime) }} / {{ formatTime(duration) }} </span>
  </div>
</template>

<style scoped>
.player {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-lg);
}

.player--disabled {
  opacity: 0.5;
  pointer-events: none;
}

.player__play {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  flex-shrink: 0;
  transition: background-color var(--duration-fast) ease;
}

.player__play:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
}

.player__play:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.player__spinner {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.player__progress {
  flex: 1;
  cursor: pointer;
  padding: var(--space-2) 0;
}

.player__track {
  height: 4px;
  background-color: var(--color-border);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.player__fill {
  height: 100%;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  transition: width 0.1s linear;
}

.player__time {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  min-width: 80px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 640px) {
  .player__time {
    font-size: var(--font-size-2xs);
    min-width: 65px;
  }
}
</style>
