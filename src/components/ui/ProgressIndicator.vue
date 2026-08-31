<script setup>
import { computed } from 'vue'

const props = defineProps({
  value: {
    type: Number,
    default: 0,
    validator: (v) => v >= 0 && v <= 100,
  },
  variant: {
    type: String,
    default: 'bar',
    validator: (v) => ['bar', 'circular'].includes(v),
  },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg'].includes(v),
  },
  color: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'success', 'warning', 'error'].includes(v),
  },
  label: { type: String, default: '' },
  showValue: { type: Boolean, default: false },
})

const radius = computed(() => {
  const sizes = { sm: 14, md: 20, lg: 28 }
  return sizes[props.size]
})

const strokeWidth = computed(() => {
  const widths = { sm: 2.5, md: 3, lg: 4 }
  return widths[props.size]
})

const circumference = computed(() => 2 * Math.PI * radius.value)
const dashOffset = computed(() => circumference.value - (props.value / 100) * circumference.value)

const colorMap = {
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
}

const sizeMap = {
  bar: { sm: '4px', md: '6px', lg: '8px' },
  circular: { sm: '32px', md: '48px', lg: '64px' },
}
</script>

<template>
  <!-- Bar variant -->
  <div v-if="variant === 'bar'" class="progress-bar">
    <div v-if="label || showValue" class="progress-bar__header">
      <span v-if="label" class="progress-bar__label">{{ label }}</span>
      <span v-if="showValue" class="progress-bar__value">{{ value }}%</span>
    </div>
    <div
      class="progress-bar__track"
      :style="{ height: sizeMap.bar[size] }"
      role="progressbar"
      :aria-valuenow="value"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="label || `${value}%`"
    >
      <div
        class="progress-bar__fill"
        :style="{
          width: `${value}%`,
          backgroundColor: colorMap[color],
        }"
      />
    </div>
  </div>

  <!-- Circular variant -->
  <div
    v-else
    class="progress-circular"
    :style="{ width: sizeMap.circular[size], height: sizeMap.circular[size] }"
    role="progressbar"
    :aria-valuenow="value"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="label || `${value}%`"
  >
    <svg :viewBox="`0 0 ${(radius + strokeWidth) * 2} ${(radius + strokeWidth) * 2}`">
      <circle
        :cx="radius + strokeWidth"
        :cy="radius + strokeWidth"
        :r="radius"
        fill="none"
        :stroke-width="strokeWidth"
        class="progress-circular__track"
      />
      <circle
        :cx="radius + strokeWidth"
        :cy="radius + strokeWidth"
        :r="radius"
        fill="none"
        :stroke-width="strokeWidth"
        :stroke="colorMap[color]"
        stroke-linecap="round"
        class="progress-circular__fill"
        :style="{
          strokeDasharray: circumference,
          strokeDashoffset: dashOffset,
        }"
      />
    </svg>
    <span v-if="showValue" class="progress-circular__value">{{ value }}%</span>
  </div>
</template>

<style scoped>
/* ── Bar ── */
.progress-bar {
  width: 100%;
}

.progress-bar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-1\.5);
}

.progress-bar__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.progress-bar__value {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.progress-bar__track {
  width: 100%;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.progress-bar__fill {
  height: 100%;
  border-radius: var(--radius-full);
  transition: width var(--duration-slow) var(--ease-out);
}

/* ── Circular ── */
.progress-circular {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.progress-circular svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.progress-circular__track {
  stroke: var(--color-bg-subtle);
}

.progress-circular__fill {
  transition: stroke-dashoffset var(--duration-slow) var(--ease-out);
}

.progress-circular__value {
  position: absolute;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
</style>
