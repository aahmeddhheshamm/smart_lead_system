import { supabase } from '@/services/supabase/client'
import { unwrap } from './errors'
import type { Locale, Organization, Profile, UserOrganization } from '@/types/domain'

export const organizationService = {
  // Active memberships of the signed-in user (organization switcher)
  async listMine(userId: string): Promise<UserOrganization[]> {
    const rows = unwrap(
      await supabase
        .from('memberships')
        .select('role, organization:organizations(id, name, default_locale, timezone)')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: true }),
    )
    return (rows ?? [])
      .filter((r: any) => r.organization)
      .map((r: any) => ({ role: r.role, organization: r.organization })) as UserOrganization[]
  },

  async get(id: string): Promise<Organization> {
    return unwrap(await supabase.from('organizations').select('*').eq('id', id).single())
  },

  // Creates the organization, the owner membership, default stages/sources and a 14-day trial
  async create(input: { name: string; locale: Locale; timezone?: string }): Promise<Organization> {
    return unwrap(
      await supabase.rpc('create_organization', {
        p_name: input.name.trim(),
        p_default_locale: input.locale,
        p_timezone: input.timezone ?? 'Africa/Cairo',
      }),
    ) as Organization
  },

  // owner only (RLS + column grant)
  async update(id: string, patch: Partial<Pick<Organization, 'name' | 'slug' | 'default_locale' | 'timezone'>>): Promise<Organization> {
    return unwrap(await supabase.from('organizations').update(patch).eq('id', id).select('*').single())
  },
}

export const profileService = {
  async get(userId: string): Promise<Profile | null> {
    return unwrap(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle())
  },

  async update(userId: string, patch: Partial<Pick<Profile, 'full_name' | 'phone' | 'preferred_locale'>>): Promise<Profile> {
    return unwrap(await supabase.from('profiles').update(patch).eq('id', userId).select('*').single())
  },
}
