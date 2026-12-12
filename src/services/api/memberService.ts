import { supabase } from '@/services/supabase/client'
import { unwrap, unwrapFunction } from './errors'
import type { Invitation, InvitationPreview, InviteResult, Locale, Member, OrganizationRole } from '@/types/domain'

export const memberService = {
  // Every membership of the organization (any status) with the member's public profile
  async list(orgId: string): Promise<Member[]> {
    const rows = unwrap(
      await supabase
        .from('memberships')
        .select('*, profile:profiles!memberships_user_id_fkey(id, full_name, phone)')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: true }),
    )
    return (rows ?? []) as unknown as Member[]
  },

  async changeRole(orgId: string, userId: string, role: OrganizationRole) {
    unwrap(await supabase.rpc('change_member_role', { p_organization_id: orgId, p_user_id: userId, p_role: role }))
  },

  // VALIDATION_ERROR with details {"leads":n,"open_tasks":n} when the member still owns work and no reassignee was given
  async deactivate(orgId: string, userId: string, reassignTo?: string | null): Promise<{ reassigned_leads: number; reassigned_tasks: number }> {
    return unwrap(
      await supabase.rpc('deactivate_member', {
        p_organization_id: orgId,
        p_user_id: userId,
        ...(reassignTo ? { p_reassign_to: reassignTo } : {}),
      }),
    ) as any
  },

  async reactivate(orgId: string, userId: string) {
    unwrap(await supabase.rpc('reactivate_member', { p_organization_id: orgId, p_user_id: userId }))
  },

  async reassignWork(orgId: string, fromUserId: string, toUserId: string) {
    return unwrap(await supabase.rpc('reassign_member_work', { p_organization_id: orgId, p_from_user_id: fromUserId, p_to_user_id: toUserId }))
  },
}

export const invitationService = {
  // owner / manager only (RLS); token_hash is never readable
  async list(orgId: string): Promise<Invitation[]> {
    const rows = unwrap(
      await supabase
        .from('invitations')
        .select('id, organization_id, email, role, status, expires_at, invited_by, accepted_at, accepted_by, created_at')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false }),
    )
    return (rows ?? []) as Invitation[]
  },

  // Edge Function: creates the invitation and e-mails it when the backend has e-mail configured.
  // `accept_url` is always returned so the inviter can share it manually.
  async invite(input: { organizationId: string; email: string; role: 'manager' | 'agent'; locale: Locale }): Promise<InviteResult> {
    const res = await supabase.functions.invoke('invite-member', {
      body: { organization_id: input.organizationId, email: input.email.trim().toLowerCase(), role: input.role, locale: input.locale },
    })
    return unwrapFunction<InviteResult>(res)
  },

  async revoke(invitationId: string) {
    unwrap(await supabase.rpc('revoke_invitation', { p_invitation_id: invitationId }))
  },

  async preview(token: string): Promise<InvitationPreview> {
    return unwrap(await supabase.rpc('preview_invitation', { p_token: token })) as unknown as InvitationPreview
  },

  async accept(token: string): Promise<{ organization_id: string; role: OrganizationRole; already_accepted: boolean }> {
    return unwrap(await supabase.rpc('accept_invitation', { p_token: token })) as any
  },
}
