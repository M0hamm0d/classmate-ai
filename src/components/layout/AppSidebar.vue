<script setup>
import { computed, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  mobileOpen: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/courses', label: 'Courses', icon: 'courses' },
  { to: '/lectures', label: 'Lectures', icon: 'lectures' },
  { to: '/progress', label: 'Progress', icon: 'progress' },
  { to: '/study', label: 'Study', icon: 'study' },
  { to: '/reminders', label: 'Reminders', icon: 'reminders' },
  { to: '/materials/search', label: 'Materials', icon: 'materials' },
  { to: '/search', label: 'Search', icon: 'search' },
]

const userInitials = computed(() => {
  const email = auth.userEmail ?? ''
  return email.substring(0, 2).toUpperCase()
})

const displayName = computed(() => {
  return auth.user?.user_metadata?.full_name ?? auth.userEmail ?? 'User'
})

function isActive(path) {
  return route.path.startsWith(path)
}

function handleNavClick() {
  emit('close')
}

async function handleLogout() {
  await auth.signOut()
  emit('close')
  router.push('/login')
}

// Close on route change (mobile)
watch(
  () => route.path,
  () => emit('close'),
)
</script>

<template>
  <!-- Backdrop (mobile only) -->
  <Transition name="fade">
    <div v-if="mobileOpen" class="sidebar-backdrop" aria-hidden="true" @click="emit('close')" />
  </Transition>

  <aside :class="['sidebar', { 'sidebar--mobile-open': mobileOpen }]">
    <div class="sidebar__brand">
      <div class="sidebar__logo">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect width="28" height="28" rx="8" fill="#2563eb" />
          <path
            d="M8 14.5L12 18.5L20 10.5"
            stroke="white"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
      <span class="sidebar__brand-text">ClassMate</span>
      <!-- Close button (mobile only) -->
      <button class="sidebar__close" aria-label="Close menu" @click="emit('close')">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M5 5l10 10M15 5L5 15"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>

    <nav class="sidebar__nav">
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        :class="['sidebar__link', { 'sidebar__link--active': isActive(item.to) }]"
        @click="handleNavClick"
      >
        <svg
          v-if="item.icon === 'dashboard'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <rect x="2" y="2" width="7" height="7" rx="2" stroke="currentColor" stroke-width="1.5" />
          <rect x="11" y="2" width="7" height="4" rx="2" stroke="currentColor" stroke-width="1.5" />
          <rect x="2" y="11" width="7" height="4" rx="2" stroke="currentColor" stroke-width="1.5" />
          <rect x="11" y="8" width="7" height="7" rx="2" stroke="currentColor" stroke-width="1.5" />
        </svg>
        <svg
          v-else-if="item.icon === 'courses'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path
            d="M2 4.5C2 3.67 2.67 3 3.5 3H8L10 5H16.5C17.33 5 18 5.67 18 6.5V14C18 14.83 17.33 15.5 16.5 15.5H3.5C2.67 15.5 2 14.83 2 14V4.5Z"
            stroke="currentColor"
            stroke-width="1.5"
          />
        </svg>
        <svg
          v-else-if="item.icon === 'lectures'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5" />
          <path
            d="M10 6v4.5l3 1.5"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
        <svg
          v-else-if="item.icon === 'progress'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path d="M3 17V7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <path d="M7 17V10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <path d="M11 17V5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <path d="M15 17V3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <svg
          v-else-if="item.icon === 'study'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path d="M3 4.5h14v11H3z" stroke="currentColor" stroke-width="1.5" />
          <path d="M7 3v3M13 3v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <path d="M3 9h14" stroke="currentColor" stroke-width="1.5" />
        </svg>
        <svg
          v-else-if="item.icon === 'reminders'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path d="M15 7a5 5 0 00-10 0c0 5-2 6-2 6h14s-2-1-2-6z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M8.5 17a1.5 1.5 0 003 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <svg
          v-else-if="item.icon === 'materials'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <path d="M4 3h8l4 4v10a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" stroke-width="1.5" />
          <path d="M12 3v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          <path d="M7 10h6M7 13h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <svg
          v-else-if="item.icon === 'search'"
          class="sidebar__icon"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
        >
          <circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.5" />
          <path
            d="M13.5 13.5L17 17"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
        <span class="sidebar__label">{{ item.label }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar__footer">
      <RouterLink
        to="/profile"
        :class="['sidebar__link', { 'sidebar__link--active': isActive('/profile') }]"
        @click="handleNavClick"
      >
        <div class="sidebar__avatar">{{ userInitials }}</div>
        <div class="sidebar__user-info">
          <span class="sidebar__user-name">{{ displayName }}</span>
          <span class="sidebar__user-email">{{ auth.userEmail }}</span>
        </div>
      </RouterLink>
      <button class="sidebar__logout" @click="handleLogout" aria-label="Sign out">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path
            d="M6 16H3.5A1.5 1.5 0 012 14.5v-11A1.5 1.5 0 013.5 2H6"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path
            d="M12 13l4-4-4-4M16 9H7"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>
  </aside>
</template>

<style scoped>
/* ── Backdrop ── */
.sidebar-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background-color: var(--color-bg-overlay);
  z-index: calc(var(--z-sidebar) - 1);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--duration-normal) ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ── Sidebar base ── */
.sidebar {
  width: var(--sidebar-width);
  height: 100vh;
  background-color: var(--color-bg-white);
  border-right: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  z-index: var(--z-sidebar);
}

.sidebar__brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-5) var(--space-5);
  border-bottom: 1px solid var(--color-border-light);
}

.sidebar__brand-text {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text);
  letter-spacing: var(--letter-spacing-tight);
  flex: 1;
}

.sidebar__close {
  display: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.sidebar__close:hover {
  background-color: var(--color-bg-subtle);
  color: var(--color-text);
}

.sidebar__nav {
  flex: 1;
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.sidebar__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  transition: all var(--duration-fast) ease;
  text-decoration: none;
}

.sidebar__link:hover {
  color: var(--color-text);
  background-color: var(--color-bg-subtle);
}

.sidebar__link--active {
  color: var(--color-primary);
  background-color: var(--color-primary-light);
}

.sidebar__icon {
  flex-shrink: 0;
}

.sidebar__label {
  flex: 1;
}

.sidebar__footer {
  padding: var(--space-3);
  border-top: 1px solid var(--color-border-light);
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.sidebar__footer .sidebar__link {
  flex: 1;
  min-width: 0;
  gap: var(--space-3);
}

.sidebar__avatar {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
}

.sidebar__user-info {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

.sidebar__user-name {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.sidebar__user-email {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar__logout {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  color: var(--color-text-tertiary);
  flex-shrink: 0;
  transition: all var(--duration-fast) ease;
}

.sidebar__logout:hover {
  color: var(--color-error);
  background-color: var(--color-error-light);
}

.sidebar__logout:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

/* ══════════════════════════════════════
   MOBILE (slide-out overlay)
   ══════════════════════════════════════ */
@media (max-width: 1023px) {
  .sidebar-backdrop {
    display: block;
  }

  .sidebar {
    transform: translateX(-100%);
    transition: transform var(--duration-slow) var(--ease-out), visibility 0s linear var(--duration-slow);
    visibility: hidden;
    box-shadow: none;
  }

  .sidebar--mobile-open {
    transform: translateX(0);
    visibility: visible;
    transition: transform var(--duration-slow) var(--ease-out), visibility 0s linear 0s;
    box-shadow: var(--shadow-xl);
  }

  .sidebar__close {
    display: flex;
  }
}
</style>
