import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { resolveNavigation } from './guards'
import i18n from '@/plugins/i18n'
import { useAuthStore } from '@/store/auth'

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.init()
  return resolveNavigation(to, {
    offline: auth.offline,
    isAuthenticated: auth.isAuthenticated,
    hasOrganization: auth.hasOrganization,
    can: (...p) => auth.can(...p),
  })
})

router.afterEach((to) => {
  const t = i18n.global.t
  const name = t('app.name')
  document.title = to.meta.titleKey ? `${t(to.meta.titleKey)} · ${name}` : name
})

export default router
