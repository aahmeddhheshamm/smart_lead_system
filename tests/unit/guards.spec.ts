import { describe, expect, it } from 'vitest'
import { resolveNavigation, safeRedirect, type GuardContext } from '@/app/router/guards'
import { P, permissionsFor, type Permission } from '@/config/permissions'

const route = (name: string, meta: Record<string, unknown> = {}, fullPath = `/${name}`, query = {}) => ({ name, meta, fullPath, query }) as any

const ctx = (over: Partial<GuardContext> & { role?: 'owner' | 'manager' | 'agent' } = {}): GuardContext => {
  const perms = permissionsFor(over.role ?? 'agent')
  return {
    offline: false,
    isAuthenticated: true,
    hasOrganization: true,
    can: (...anyOf: Permission[]) => anyOf.some((p) => perms.includes(p)),
    ...over,
  }
}

describe('resolveNavigation', () => {
  it('lets anyone open public pages (invitation links, password reset)', () => {
    expect(resolveNavigation(route('acceptInvite', { public: true }), ctx({ isAuthenticated: false }))).toBe(true)
  })

  it('sends signed-out users to login and remembers where they were going', () => {
    expect(resolveNavigation(route('leads', {}, '/leads'), ctx({ isAuthenticated: false }))).toEqual({ name: 'login', query: { redirect: '/leads' } })
  })

  it('sends signed-in users away from guest pages to a safe redirect only', () => {
    expect(resolveNavigation(route('login', { guestOnly: true }, '/login', { redirect: '/tasks' }), ctx())).toBe('/tasks')
    expect(resolveNavigation(route('login', { guestOnly: true }, '/login', { redirect: '//evil.example' }), ctx())).toEqual({ name: 'dashboard' })
  })

  it('never renders tenant pages without an organization', () => {
    expect(resolveNavigation(route('dashboard'), ctx({ hasOrganization: false }))).toEqual({ name: 'onboarding' })
    expect(resolveNavigation(route('onboarding', { noOrg: true }), ctx({ hasOrganization: false }))).toBe(true)
  })

  it('redirects to forbidden when the role lacks the route permission', () => {
    const team = route('team', { permission: [P.teamView] })
    expect(resolveNavigation(team, ctx({ role: 'agent' }))).toBe(true)
    const audit = route('audit', { permission: [P.auditView] })
    expect(resolveNavigation(audit, ctx({ role: 'manager' }))).toEqual({ name: 'forbidden' })
    expect(resolveNavigation(audit, ctx({ role: 'owner' }))).toBe(true)
  })

  it('shows the offline page when the session could not be restored without a connection', () => {
    expect(resolveNavigation(route('leads'), ctx({ offline: true }))).toEqual({ name: 'offline', query: { redirect: '/leads' } })
  })
})

describe('safeRedirect', () => {
  it.each([
    ['/leads', '/leads'],
    ['//evil.example', null],
    ['https://evil.example', null],
    [undefined, null],
  ])('%s → %s', (input, expected) => expect(safeRedirect(input)).toBe(expected))
})
