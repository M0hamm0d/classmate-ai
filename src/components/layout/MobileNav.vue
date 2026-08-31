<script setup>
import { RouterLink, useRoute } from 'vue-router'

const route = useRoute()

const navItems = [
  { to: '/dashboard', label: 'Home', icon: 'home' },
  { to: '/courses', label: 'Courses', icon: 'courses' },
  { to: '/lectures', label: 'Lectures', icon: 'lectures' },
  { to: '/study', label: 'Study', icon: 'study' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
]

function isActive(path) {
  return route.path.startsWith(path)
}
</script>

<template>
  <nav class="mobile-nav" aria-label="Main navigation">
    <RouterLink
      v-for="item in navItems"
      :key="item.to"
      :to="item.to"
      :class="['mobile-nav__item', { 'mobile-nav__item--active': isActive(item.to) }]"
    >
      <svg
        v-if="item.icon === 'home'"
        class="mobile-nav__icon"
        width="22"
        height="22"
        viewBox="0 0 22 22"
        fill="none"
      >
        <path
          d="M3 8.5L8 3.5h6l5 5v9a1 1 0 01-1 1H4a1 1 0 01-1-1v-9z"
          stroke="currentColor"
          stroke-width="1.5"
        />
        <path d="M8.5 18.5v-6h5v6" stroke="currentColor" stroke-width="1.5" />
      </svg>
      <svg
        v-else-if="item.icon === 'courses'"
        class="mobile-nav__icon"
        width="22"
        height="22"
        viewBox="0 0 22 22"
        fill="none"
      >
        <path
          d="M3 5.5C3 4.67 3.67 4 4.5 4H9l2 2h6.5C18.33 6 19 6.67 19 7.5V16c0 .83-.67 1.5-1.5 1.5H4.5C3.67 17.5 3 16.83 3 16V5.5Z"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
      <svg
        v-else-if="item.icon === 'lectures'"
        class="mobile-nav__icon"
        width="22"
        height="22"
        viewBox="0 0 22 22"
        fill="none"
      >
        <circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="1.5" />
        <path
          d="M11 6.5v5l3.5 1.5"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
      <svg
        v-else-if="item.icon === 'study'"
        class="mobile-nav__icon"
        width="22"
        height="22"
        viewBox="0 0 22 22"
        fill="none"
      >
        <path d="M4 5h14v12H4z" stroke="currentColor" stroke-width="1.5" />
        <path
          d="M8 3.5v3M14 3.5v3"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        />
        <path d="M4 10h14" stroke="currentColor" stroke-width="1.5" />
      </svg>
      <svg
        v-else-if="item.icon === 'profile'"
        class="mobile-nav__icon"
        width="22"
        height="22"
        viewBox="0 0 22 22"
        fill="none"
      >
        <circle cx="11" cy="8" r="3.5" stroke="currentColor" stroke-width="1.5" />
        <path
          d="M4 19c0-3.31 3.13-6 7-6s7 2.69 7 6"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
      <span class="mobile-nav__label">{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.mobile-nav {
  display: flex;
  align-items: center;
  justify-content: space-around;
  height: var(--mobile-nav-height);
  background-color: var(--color-bg-white);
  border-top: 1px solid var(--color-border);
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: var(--z-mobile-nav);
  padding-bottom: env(safe-area-inset-bottom, 0);
}

@media (min-width: 1024px) {
  .mobile-nav {
    display: none;
  }
}

.mobile-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--space-1) var(--space-3);
  color: var(--color-text-tertiary);
  text-decoration: none;
  border-radius: var(--radius-md);
  transition: color var(--transition-fast);
  min-width: 56px;
}

.mobile-nav__item--active {
  color: var(--color-primary);
}

.mobile-nav__icon {
  width: 22px;
  height: 22px;
}

.mobile-nav__label {
  font-size: 10px;
  font-weight: var(--font-weight-medium);
  line-height: 1;
}
</style>
