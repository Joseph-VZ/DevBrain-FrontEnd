import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue'),
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue'),
    },
    {
      path: '/check-email',
      name: 'check-email',
      component: () => import('@/views/auth/CheckEmailView.vue'),
    },
    {
      path: '/verify-email/:token',
      name: 'verify-email',
      component: () => import('@/views/auth/VerifyEmailView.vue'),
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/projects/ProjectsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/projects',
      name: 'projects',
      component: () => import('@/views/projects/ProjectsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/projects/new',
      name: 'project-create',
      component: () => import('@/views/projects/ProjectFormView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/projects/:projectId/timeline',
      name: 'project-timeline',
      component: () => import('@/views/decisions/TimelineView.vue'),
      meta: { requiresAuth: true },
    },

    {
      path: '/projects/:projectId/edit',
      name: 'project-edit',
      component: () => import('@/views/projects/ProjectFormView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/projects/:projectId/decisions/new',
      name: 'decision-create',
      component: () => import('@/views/decisions/DecisionFormView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/projects/:projectId/decisions/:decisionId',
      name: 'decision-detail',
      component: () => import('@/views/decisions/DecisionDetailView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/projects/:projectId/kanban',
      name: 'project-kanban',
      component: () => import('@/views/kanban/KanbanView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/projects/:projectId/radar',
      name: 'project-radar',
      component: () => import('@/views/radar/RadarView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/invitations/accept',
      name: 'invitation-accept',
      component: () => import('@/views/invitations/AcceptInvitationView.vue'),
      meta: { requiresAuth: true },
    },
    {
    path: '/projects/:projectId/ai',
    name: 'project-ai',
    component: () => import('@/views/ai/AiChatView.vue'),
    meta: { requiresAuth: true },
    },
  ],
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

 if (
  (
    to.name === 'login' ||
    to.name === 'register' ||
    to.name === 'check-email' ||
    to.name === 'verify-email'
  ) &&
  authStore.isAuthenticated
) {
  return { name: 'dashboard' }
}

  return true
})

export default router
