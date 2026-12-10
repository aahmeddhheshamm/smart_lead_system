import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { i18n, applyLocale } from '@/plugins/i18n'
import StateBlock from '@/components/feedback/StateBlock.vue'
import QuickActions from '@/modules/leads/components/QuickActions.vue'
import { useAuthStore } from '@/store/auth'
import { P } from '@/config/permissions'

const global = { plugins: [i18n] }

describe('StateBlock', () => {
  beforeEach(() => applyLocale('en'))

  it('shows a translated error with a retry button', async () => {
    const w = mount(StateBlock, { props: { kind: 'error' }, global })
    expect(w.attributes('role')).toBe('alert')
    expect(w.text()).toContain('Something went wrong')
    await w.get('button').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })

  it('maps a backend error code to a friendly message', () => {
    const w = mount(StateBlock, { props: { kind: 'error', error: { message: 'SUBSCRIPTION_INACTIVE' } }, global })
    expect(w.text()).toContain('The subscription is inactive')
  })

  it('renders Arabic copy when the language is Arabic', () => {
    applyLocale('ar')
    const w = mount(StateBlock, { props: { kind: 'forbidden' }, global })
    expect(w.text()).toContain('ليس لديك صلاحية')
  })
})

describe('QuickActions', () => {
  it('links call and WhatsApp from the normalised number and hides edit actions when read-only', () => {
    const w = mount(QuickActions, { props: { lead: { phone: '0100 123 4567', phone_normalized: '+201001234567' } }, global })
    const links = w.findAll('a').map((a) => a.attributes('href'))
    expect(links).toEqual(['tel:01001234567', 'https://wa.me/201001234567'])
    expect(w.findAll('button')).toHaveLength(0)
  })

  it('hides WhatsApp when the backend could not normalise the number', () => {
    const w = mount(QuickActions, { props: { lead: { phone: '12345678', phone_normalized: '12345678' }, canEdit: true }, global })
    expect(w.findAll('a')).toHaveLength(1)
    expect(w.findAll('button')).toHaveLength(2)
  })
})

describe('auth store permissions', () => {
  beforeEach(() => setActivePinia(createPinia()))

  const withRole = (role: 'owner' | 'manager' | 'agent', status = 'active') => {
    const auth = useAuthStore()
    auth.organization = { id: 'org-1', name: 'Org', default_locale: 'en', timezone: 'Africa/Cairo' } as any
    auth.organizations = [{ role, organization: auth.organization } as any]
    auth.subscription = { status, current_period_end: new Date(Date.now() + 864e5).toISOString() } as any
    return auth
  }

  it('derives permissions from the role in the active organization', () => {
    expect(withRole('agent').can(P.leadsViewAll)).toBe(false)
    expect(withRole('manager').can(P.leadsViewAll)).toBe(true)
    expect(withRole('manager').can(P.auditView)).toBe(false)
  })

  it('turns the workspace read-only when the subscription has expired', () => {
    expect(withRole('owner').canWrite).toBe(true)
    expect(withRole('owner', 'expired').canWrite).toBe(false)
  })

  it('clears tenant state and session-scoped data on reset', () => {
    const auth = withRole('owner')
    sessionStorage.setItem('smartlead.leads.filters', '{"search":"Mona"}')
    localStorage.setItem('smartlead.activeOrg', 'org-1')
    auth.clearClientState()
    expect(sessionStorage.getItem('smartlead.leads.filters')).toBeNull()
    expect(localStorage.getItem('smartlead.activeOrg')).toBeNull()
  })
})
