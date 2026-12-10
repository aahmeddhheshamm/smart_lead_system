import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'
import type { Permission } from '@/config/permissions'

export interface GuardContext {
  // a saved session exists but the organization context could not load (no connection)
  offline?: boolean
  isAuthenticated: boolean
  hasOrganization: boolean
  can: (...anyOf: Permission[]) => boolean
}

// Only same-app paths are accepted as a post-login redirect (no open redirects)
export function safeRedirect(value: unknown): string | null {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : null
}

// Pure navigation rules, unit-tested in tests/unit/guards.spec.ts. The UI guard is a convenience:
// tenant data is protected by RLS, never by a route.
export function resolveNavigation(to: Pick<RouteLocationNormalized, 'name' | 'meta' | 'fullPath' | 'query'>, ctx: GuardContext): true | RouteLocationRaw {
  if (to.meta.public || to.name === 'notfound') return true
  if (ctx.offline) return to.name === 'offline' ? true : { name: 'offline', query: { redirect: to.fullPath } }

  if (!ctx.isAuthenticated) {
    if (to.meta.guestOnly) return true
    return { name: 'login', query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : {} }
  }

  if (to.meta.guestOnly) {
    return safeRedirect(to.query.redirect) ?? { name: ctx.hasOrganization ? 'dashboard' : 'onboarding' }
  }

  // no active membership: never render tenant pages, finish onboarding (or accept an invitation) first
  if (!to.meta.noOrg && !ctx.hasOrganization) return { name: 'onboarding' }

  if (to.meta.permission?.length && !ctx.can(...to.meta.permission)) return { name: 'forbidden' }

  return true
}
