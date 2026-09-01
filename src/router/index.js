import { createRouter, createWebHistory } from 'vue-router'

/**
 * Auth views are eagerly loaded (small, used frequently).
 * App views are lazy-loaded (larger, only needed after auth).
 */
const LoginView = () => import('../views/auth/LoginView.vue')
const SignUpView = () => import('../views/auth/SignUpView.vue')
const ForgotPasswordView = () => import('../views/auth/ForgotPasswordView.vue')
const ResetPasswordView = () => import('../views/auth/ResetPasswordView.vue')

const routes = [
  // ── Auth routes (public) ──
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { guest: true },
  },
  {
    path: '/sign-up',
    name: 'sign-up',
    component: SignUpView,
    meta: { guest: true },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: ForgotPasswordView,
    meta: { guest: true },
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: ResetPasswordView,
    meta: { guest: true },
  },

  // ── Public landing page ──
  {
    path: '/',
    name: 'landing',
    component: () => import('../views/LandingView.vue'),
    meta: { guest: true },
  },

  // ── Protected application routes ──
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/courses',
    name: 'courses',
    component: () => import('../views/CoursesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/courses/:id',
    name: 'course-detail',
    component: () => import('../views/CourseDetailView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/record',
    name: 'record-lecture',
    component: () => import('../views/RecordLectureView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/lectures',
    name: 'lectures',
    component: () => import('../views/LecturesView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/lectures/:id',
    name: 'lecture-detail',
    component: () => import('../views/LectureDetailView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/progress',
    name: 'progress',
    component: () => import('../views/ProgressView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/study',
    name: 'study',
    component: () => import('../views/StudyView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/study/plan/:id?',
    name: 'study-plan',
    component: () => import('../views/StudyPlanView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/study/practice',
    name: 'exam-practice',
    component: () => import('../views/ExamPracticeView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/materials/search',
    name: 'materials-search',
    component: () => import('../views/MaterialsSearchView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/search',
    name: 'search',
    component: () => import('../views/SearchView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/reminders',
    name: 'reminders',
    component: () => import('../views/RemindersView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/profile',
    name: 'profile',
    component: () => import('../views/ProfileView.vue'),
    meta: { requiresAuth: true },
  },

  // ── Catch-all redirect ──
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

/**
 * Navigation guard:
 * - Waits for auth initialization on first load
 * - Redirects unauthenticated users away from protected routes
 * - Redirects authenticated users away from guest-only routes (login, sign-up)
 */
router.beforeEach(async (to) => {
  const { useAuthStore } = await import('../stores/auth')
  const auth = useAuthStore()

  // Wait for auth to initialize (first load only)
  if (!auth.initialized) {
    await auth.init()
  }

  const isAuth = auth.isAuthenticated

  // Protected route → redirect to login
  if (to.meta.requiresAuth && !isAuth) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  // Guest route (login/signup) → redirect to dashboard if already authed
  if (to.meta.guest && isAuth) {
    return { name: 'dashboard' }
  }
})

export default router
