<script setup>
import { ref } from 'vue'
import AppSidebar from './AppSidebar.vue'
import TopBar from './TopBar.vue'
import MobileNav from './MobileNav.vue'

const sidebarOpen = ref(false)

function openSidebar() {
  sidebarOpen.value = true
}

function closeSidebar() {
  sidebarOpen.value = false
}
</script>

<template>
  <div class="layout">
    <!-- Mobile header (visible < 1024px) -->
    <header class="mobile-header">
      <button class="mobile-header__menu" aria-label="Open menu" @click="openSidebar">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <path
            d="M3 6h16M3 11h16M3 16h16"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
      </button>
      <div class="mobile-header__brand">
        <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
          <rect width="28" height="28" rx="8" fill="#2563eb" />
          <path
            d="M8 14.5L12 18.5L20 10.5"
            stroke="white"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="mobile-header__title">ClassMate</span>
      </div>
      <div class="mobile-header__right" />
    </header>

    <AppSidebar :mobile-open="sidebarOpen" @close="closeSidebar" />

    <div class="layout__main">
      <TopBar>
        <template #left>
          <slot name="topbar-left" />
        </template>
      </TopBar>
      <main class="layout__content">
        <slot />
      </main>
    </div>
    <MobileNav />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
}

/* ── Mobile header ── */
.mobile-header {
  display: none;
  align-items: center;
  gap: var(--space-3);
  height: var(--topbar-height);
  padding: 0 var(--space-4);
  background-color: var(--color-bg-white);
  border-bottom: 1px solid var(--color-border);
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
}

.mobile-header__menu {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  color: var(--color-text);
  flex-shrink: 0;
  transition: background-color var(--duration-fast) ease;
}

.mobile-header__menu:hover {
  background-color: var(--color-bg-subtle);
}

.mobile-header__brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex: 1;
}

.mobile-header__title {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
}

.mobile-header__right {
  width: 40px;
  flex-shrink: 0;
}

/* ── Main layout ── */
.layout__main {
  flex: 1;
  margin-left: var(--sidebar-width);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.layout__content {
  flex: 1;
  padding: var(--space-6) var(--space-6) calc(var(--space-6) + var(--mobile-nav-height));
}

/* ── Responsive ── */
@media (min-width: 1024px) {
  .layout__content {
    padding: var(--space-8) var(--space-8);
    padding-bottom: var(--space-8);
  }
}

@media (max-width: 1023px) {
  .mobile-header {
    display: flex;
  }

  .layout__main {
    margin-left: 0;
  }

  .layout__content {
    padding: var(--space-4) var(--space-4) calc(var(--space-4) + var(--mobile-nav-height));
  }
}

@media (max-width: 480px) {
  .layout__content {
    padding: var(--space-3) var(--space-3) calc(var(--space-3) + var(--mobile-nav-height));
  }
}
</style>
