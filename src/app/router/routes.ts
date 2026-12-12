import type { RouteRecordRaw } from 'vue-router'
import { P, type Permission } from '@/config/permissions'

declare module 'vue-router' {
  interface RouteMeta {
    // locale key for the page title (document title + top bar)
    titleKey?: string
    // reachable signed in or out (reset password, invitation)
    public?: boolean
    // only for signed-out users (login, register)
    guestOnly?: boolean
    // signed in, but no organization needed (onboarding)
    noOrg?: boolean
    // any of these capabilities is required
    permission?: Permission[]
  }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/auth/Index.vue'),
    children: [
      { path: 'login', name: 'login', component: () => import('@/modules/auth/login/Index.vue'), meta: { titleKey: 'auth.login.title', guestOnly: true } },
      { path: 'register', name: 'register', component: () => import('@/modules/auth/register/Index.vue'), meta: { titleKey: 'auth.register.title', guestOnly: true } },
      { path: 'forgot-password', name: 'forgotPassword', component: () => import('@/modules/auth/forgotPassword/Index.vue'), meta: { titleKey: 'auth.forgot.title', guestOnly: true } },
      // the recovery link signs the user in, so this page is open to both states
      { path: 'reset-password', name: 'resetPassword', component: () => import('@/modules/auth/resetPassword/Index.vue'), meta: { titleKey: 'auth.reset.title', public: true } },
      // backend invitation link: {APP_URL}/invite/accept?token=<64 hex>
      { path: 'invite/accept', name: 'acceptInvite', component: () => import('@/modules/auth/acceptInvite/Index.vue'), meta: { titleKey: 'auth.invite.title', public: true } },
      { path: 'onboarding', name: 'onboarding', component: () => import('@/modules/onboarding/Index.vue'), meta: { titleKey: 'onboarding.title', noOrg: true } },
    ],
  },
  {
    path: '/',
    component: () => import('@/layouts/dashboard/index.vue'),
    children: [
      { path: '', redirect: { name: 'dashboard' } },
      { path: 'dashboard', name: 'dashboard', component: () => import('@/modules/dashboard/Index.vue'), meta: { titleKey: 'nav.dashboard' } },
      { path: 'leads', name: 'leads', component: () => import('@/modules/leads/Index.vue'), meta: { titleKey: 'nav.leads' } },
      { path: 'leads/:id', name: 'leadDetails', component: () => import('@/modules/leads/LeadDetails.vue'), meta: { titleKey: 'leads.details' } },
      { path: 'pipeline', name: 'pipeline', component: () => import('@/modules/pipeline/Index.vue'), meta: { titleKey: 'nav.pipeline' } },
      { path: 'tasks', name: 'tasks', component: () => import('@/modules/tasks/Index.vue'), meta: { titleKey: 'nav.tasks' } },
      { path: 'team', name: 'team', component: () => import('@/modules/team/Index.vue'), meta: { titleKey: 'nav.team', permission: [P.teamView] } },
      // each tab checks its own capability; the page is open to every member (profile, language)
      { path: 'settings/:tab?', name: 'settings', component: () => import('@/modules/settings/Index.vue'), meta: { titleKey: 'nav.settings' } },
      { path: 'forbidden', name: 'forbidden', component: () => import('@/Forbidden.vue'), meta: { titleKey: 'states.forbidden.title' } },
    ],
  },
  { path: '/offline', name: 'offline', component: () => import('@/Offline.vue'), meta: { titleKey: 'states.offline.title' } },
  { path: '/:pathMatch(.*)*', name: 'notfound', component: () => import('@/NotFound.vue'), meta: { titleKey: 'states.notFound.title', public: true } },
]
