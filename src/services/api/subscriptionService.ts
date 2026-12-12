import { supabase } from '@/services/supabase/client'
import { toAppError, unwrap } from './errors'
import type { AuditLog, Page, Plan, Subscription } from '@/types/domain'

const GRACE_DAYS = 7

// Mirrors the backend write rule (architecture.md D4): trial/active can write; past_due keeps a
// 7-day grace period after current_period_end; cancelled/expired are read-only. The database
// enforces this with SUBSCRIPTION_INACTIVE — the UI only shows a banner and disables actions early.
export function subscriptionAllowsWrites(sub: Pick<Subscription, 'status' | 'current_period_end'> | null, now = new Date()): boolean {
  if (!sub) return true // unknown: let the server decide
  const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : null
  if (sub.status === 'trial' || sub.status === 'active') return end === null || end > now.getTime()
  if (sub.status === 'past_due') return end !== null && end + GRACE_DAYS * 864e5 > now.getTime()
  return false
}

export const subscriptionService = {
  async get(orgId: string): Promise<(Subscription & { plan: Plan | null }) | null> {
    const row = unwrap(
      await supabase.from('subscriptions').select('*, plan:plans(*)').eq('organization_id', orgId).maybeSingle(),
    )
    return (row as any) ?? null
  },

  // Seats count active members + pending, unexpired invitations (B5); leads count non-archived (B4)
  async usage(orgId: string, canSeeInvitations: boolean): Promise<{ users: number; leads: number }> {
    const head = { count: 'exact' as const, head: true }
    const [members, invites, leads] = await Promise.all([
      supabase.from('memberships').select('id', head).eq('organization_id', orgId).eq('status', 'active'),
      canSeeInvitations
        ? supabase.from('invitations').select('id', head).eq('organization_id', orgId).eq('status', 'pending').gt('expires_at', new Date().toISOString())
        : Promise.resolve({ count: 0, error: null }),
      supabase.from('leads').select('id', head).eq('organization_id', orgId).is('archived_at', null),
    ])
    for (const r of [members, invites, leads]) if (r.error) throw toAppError(r.error)
    return { users: (members.count ?? 0) + (invites.count ?? 0), leads: leads.count ?? 0 }
  },
}

export const auditService = {
  // owner only (RLS)
  async list(orgId: string, page = 1, pageSize = 25): Promise<Page<AuditLog>> {
    const from = (page - 1) * pageSize
    const { data, count, error } = await supabase
      .from('audit_logs')
      .select('*', { count: 'exact' })
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1)
    if (error) throw toAppError(error)
    return { data: data ?? [], total: count ?? 0, page, pageSize }
  },
}
