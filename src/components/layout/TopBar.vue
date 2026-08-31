<script setup>
import SearchInput from '@/components/ui/SearchInput.vue'
</script>

<template>
  <header class="topbar">
    <div class="topbar__left">
      <slot name="left" />
    </div>
    <div class="topbar__center">
      <SearchInput placeholder="Search lectures, courses, notes…" />
    </div>
    <div class="topbar__right">
      <button class="topbar__icon-btn" aria-label="Notifications">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M15 7a5 5 0 00-10 0c0 5-2 6-2 6h14s-2-1-2-6z"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M8.5 17a1.5 1.5 0 003 0"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  display: none;
  align-items: center;
  gap: var(--space-4);
  height: var(--topbar-height);
  padding: 0 var(--space-6);
  background-color: var(--color-bg-white);
  border-bottom: 1px solid var(--color-border);
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
}

.topbar__left {
  flex-shrink: 0;
}

.topbar__center {
  flex: 1;
  max-width: 480px;
}

.topbar__right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.topbar__icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  transition: all var(--transition-fast);
}

.topbar__icon-btn:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

@media (min-width: 1024px) {
  .topbar {
    display: flex;
  }
}
</style>
