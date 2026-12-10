import { supabase } from '@/services/supabase/client'
import { toAppError, unwrap } from './errors'
import type { DashboardSummary, Lead, TaskWithLead } from '@/types/domain'

// Organization-wide numbers come from the get_dashboard_summary RPC (agents get their own scope);
// the client never sums a partial list itself.
export const dashboardService = {
  // Period is at most 366 days and from < to (VALIDATION_ERROR otherwise)
  async summary(orgId: string, from: Date, to: Date): Promise<DashboardSummary> {
    return unwrap(
      await supabase.rpc('get_dashboard_summary', { p_organization_id: orgId, p_from: from.toISOString(), p_to: to.toISOString() }),
    ) as unknown as DashboardSummary
  },

  async recentLeads(orgId: string, limit = 6): Promise<Lead[]> {
    return unwrap(
      await supabase
        .from('leads')
        .select('*')
        .eq('organization_id', orgId)
        .is('archived_at', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit),
    ) as Lead[]
  },

  // Open tasks due from now on; agents only see theirs through RLS, managers can narrow to themselves
  async upcomingFollowUps(orgId: string, assignedTo?: string | null, limit = 6): Promise<TaskWithLead[]> {
    let q = supabase
      .from('tasks')
      .select('*, lead:leads!tasks_lead_fk(id, full_name, phone)')
      .eq('organization_id', orgId)
      .neq('status', 'completed')
      .gte('due_at', new Date().toISOString())
    if (assignedTo) q = q.eq('assigned_to', assignedTo)
    const { data, error } = await q.order('due_at').order('id').limit(limit)
    if (error) throw toAppError(error)
    return (data ?? []) as TaskWithLead[]
  },
}
