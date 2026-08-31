<script setup>
defineProps({
  variant: {
    type: String,
    default: 'text',
    validator: (v) => ['text', 'heading', 'avatar', 'image', 'card', 'button'].includes(v),
  },
  width: { type: String, default: '' },
  height: { type: String, default: '' },
  lines: { type: Number, default: 3 },
  rounded: { type: Boolean, default: false },
})
</script>

<template>
  <div
    v-if="variant === 'text' || variant === 'heading'"
    :class="['skeleton', `skeleton--${variant}`, { 'skeleton--rounded': rounded }]"
    :style="{ width: width || undefined, height: height || undefined }"
    aria-hidden="true"
  >
    <div v-if="variant === 'text' && lines > 1" class="skeleton__lines">
      <div
        v-for="i in lines"
        :key="i"
        class="skeleton__line"
        :class="{ 'skeleton__line--short': i === lines }"
      />
    </div>
  </div>

  <div
    v-else-if="variant === 'avatar'"
    :class="['skeleton', 'skeleton--avatar', { 'skeleton--rounded': rounded }]"
    :style="{ width: width || '40px', height: height || '40px' }"
    aria-hidden="true"
  />

  <div
    v-else-if="variant === 'image'"
    :class="['skeleton', 'skeleton--image', { 'skeleton--rounded': rounded }]"
    :style="{ width: width || '100%', height: height || '200px' }"
    aria-hidden="true"
  />

  <div
    v-else-if="variant === 'card'"
    :class="['skeleton', 'skeleton--card', { 'skeleton--rounded': rounded }]"
    :style="{ width: width || '100%', height: height || '120px' }"
    aria-hidden="true"
  />

  <div
    v-else-if="variant === 'button'"
    :class="['skeleton', 'skeleton--button', { 'skeleton--rounded': rounded }]"
    :style="{ width: width || '100px', height: height || '40px' }"
    aria-hidden="true"
  />
</template>

<style scoped>
.skeleton {
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-md);
  position: relative;
  overflow: hidden;
}

.skeleton::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, var(--color-bg-muted) 50%, transparent 100%);
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
}

.skeleton--rounded {
  border-radius: var(--radius-full);
}

/* Text skeleton */
.skeleton--text {
  height: 14px;
}

.skeleton__lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.skeleton__line {
  height: 14px;
  background-color: var(--color-bg-subtle);
  border-radius: var(--radius-sm);
  position: relative;
  overflow: hidden;
}

.skeleton__line::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, var(--color-bg-muted) 50%, transparent 100%);
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
}

.skeleton__line--short {
  width: 66%;
}

/* Heading skeleton */
.skeleton--heading {
  height: 24px;
}

/* Avatar skeleton */
.skeleton--avatar {
  border-radius: var(--radius-full);
}

/* Image skeleton */
.skeleton--image {
  border-radius: var(--radius-lg);
}

/* Card skeleton */
.skeleton--card {
  border-radius: var(--radius-lg);
}

/* Button skeleton */
.skeleton--button {
  border-radius: var(--radius-md);
}

@keyframes skeleton-shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}
</style>
