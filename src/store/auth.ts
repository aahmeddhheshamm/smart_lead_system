import { defineStore } from 'pinia'
import type { User } from '@supabase/supabase-js'
import { queryClient } from '@/app/queryClient'
import { permissionsFor, type Permission } from '@/config/permissions'
import {
  authService,
  organizationService,
  profileService,
  subscriptionAllowsWrites,
  subscriptionService,
  toAppError,
} from '@/services/api'
import type { Locale, Organization, OrganizationRole, Plan, Profile, Subscription, UserOrganization } from '@/types/domain'
import { applyLocale, storedLocale } from '@/plugins/i18n'
import { setDisplayTimeZone } from '@/utils'

export const ACTIVE_ORG_KEY = 'smartlead.activeOrg'

interface AuthState {
  user: Pick<User, 'id' | 'email'> | null
  profile: Profile | null
  organizations: UserOrganization[]
  organization: Organization | null
  subscription: (Subscription & { plan: Plan | null }) | null
  // true once the session (and the organization context, if signed in) has been resolved
  ready: boolean
  // signed in on this device, but the organization context could not be loaded (no connection)
  offline: boolean
}

let initPromise: Promise<void> | null = null

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    profile: null,
    organizations: [],
    organization: null,
    subscription: null,
    ready: false,
    offline: false,
  }),

  getters: {
    isAuthenticated: (s) => !!s.user,
    userId: (s) => s.user?.id ?? null,
    email: (s) => s.user?.email ?? '',
    displayName: (s) => s.profile?.full_name || s.user?.email || '',
    organizationId: (s) => s.organization?.id ?? null,
    hasOrganization: (s) => !!s.organization,
    role(s): OrganizationRole | null {
      return s.organizations.find((o) => o.organization.id === s.organization?.id)?.role ?? null
    },
    permissions(): readonly Permission[] {
      return permissionsFor(this.role)
    },
    // anyOf: true when the member holds at least one of the given capabilities
    can() {
      return (...anyOf: string[]) => !anyOf.length || anyOf.some((p) => this.permissions.includes(p as Permission))
    },
    // false when the subscription has lapsed and the organization is read-only
    canWrite: (s) => subscriptionAllowsWrites(s.subscription),
    timezone: (s) => s.organization?.timezone || 'Africa/Cairo',
  },

  actions: {
    // Resolves the session once per page load; the router guard awaits it
    init(): Promise<void> {
      if (!initPromise) {
        initPromise = (async () => {
          let session: Awaited<ReturnType<typeof authService.getSession>> = null
          try {
            session = await authService.getSession()
            if (session?.user) await this.loadContext(session.user)
            this.offline = false
          } catch (e) {
            // keep a saved session when only the network failed; the offline screen offers a retry
            if (session?.user && toAppError(e).code === 'NETWORK_ERROR') this.offline = true
            else this.reset()
          } finally {
            this.ready = true
          }
        })()
      }
      return initPromise
    },

    async loadContext(user: Pick<User, 'id' | 'email'>) {
      this.user = { id: user.id, email: user.email }
      const [profile, organizations] = await Promise.all([
        profileService.get(user.id),
        organizationService.listMine(user.id),
      ])
      this.profile = profile
      this.organizations = organizations

      // the user's saved language wins over the device default once they sign in
      const pref = profile?.preferred_locale as Locale | undefined
      if (pref && pref !== storedLocale()) applyLocale(pref)

      const saved = localStorage.getItem(ACTIVE_ORG_KEY)
      const active = organizations.find((o) => o.organization.id === saved) ?? organizations[0]
      if (active) await this.activateOrganization(active.organization.id)
      else {
        this.organization = null
        this.subscription = null
      }
    },

    async activateOrganization(id: string) {
      const [organization, subscription] = await Promise.all([
        organizationService.get(id),
        subscriptionService.get(id).catch(() => null),
      ])
      this.organization = organization
      this.subscription = subscription
      setDisplayTimeZone(organization.timezone)
      localStorage.setItem(ACTIVE_ORG_KEY, id)
    },

    // Offline screen "retry": resolve the session again
    async retryInit() {
      initPromise = null
      this.ready = false
      await this.init()
    },

    async signIn(email: string, password: string) {
      await this.startSession(await authService.signIn(email, password))
    },

    // A session that began outside signIn (sign-up without e-mail confirmation): drop anything
    // cached for a previous user, then load this user's profile and organizations
    async startSession(user: Pick<User, 'id' | 'email'>) {
      queryClient.clear()
      this.offline = false
      await this.loadContext(user)
      this.ready = true
    },

    // Re-reads memberships (after creating or joining an organization) and opens `preferId`
    async refreshOrganizations(preferId?: string) {
      if (!this.user) return
      if (preferId) localStorage.setItem(ACTIVE_ORG_KEY, preferId)
      await this.loadContext(this.user)
    },

    async switchOrganization(id: string) {
      if (id === this.organization?.id) return
      // never render one organization's cached rows inside another
      queryClient.clear()
      await this.activateOrganization(id)
    },

    async refreshSubscription() {
      if (this.organization) this.subscription = await subscriptionService.get(this.organization.id).catch(() => this.subscription)
    },

    async updateProfile(patch: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferred_locale'>>) {
      if (!this.user) return
      this.profile = await profileService.update(this.user.id, patch)
    },

    async signOut() {
      try {
        await authService.signOut()
      } finally {
        this.clearClientState()
        this.$router?.push({ name: 'login' })
      }
    },

    // Called on sign-out and when the session ends elsewhere (expired / revoked)
    clearClientState() {
      queryClient.clear()
      localStorage.removeItem(ACTIVE_ORG_KEY)
      try {
        Object.keys(sessionStorage)
          .filter((k) => k.startsWith('smartlead.'))
          .forEach((k) => sessionStorage.removeItem(k))
      } catch {
        /* storage unavailable */
      }
      this.reset()
    },

    reset() {
      this.user = null
      this.profile = null
      this.organizations = []
      this.organization = null
      this.subscription = null
    },
  },
})
