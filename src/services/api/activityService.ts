import { supabase } from '@/services/supabase/client'
import { unwrap } from './errors'
import type { Activity, ManualActivityType, Note } from '@/types/domain'

export const activityService = {
  // Timeline: system events (stage, assignment, archive, tasks, notes) are written by triggers
  async forLead(leadId: string, limit = 100): Promise<Activity[]> {
    return unwrap(
      await supabase
        .from('activities')
        .select('*')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit),
    ) as Activity[]
  },

  // Only manual types can be inserted; system events cannot be edited or deleted by anyone
  async log(orgId: string, leadId: string, type: ManualActivityType, body: string | null): Promise<Activity> {
    return unwrap(
      await supabase
        .from('activities')
        .insert({ organization_id: orgId, lead_id: leadId, type, body: body?.trim() || null })
        .select('*')
        .single(),
    ) as Activity
  },
}

export const noteService = {
  async forLead(leadId: string): Promise<Note[]> {
    return unwrap(
      await supabase.from('notes').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }).order('id', { ascending: false }),
    )
  },

  async create(orgId: string, leadId: string, body: string): Promise<Note> {
    return unwrap(await supabase.from('notes').insert({ organization_id: orgId, lead_id: leadId, body: body.trim() }).select('*').single())
  },

  // author only (RLS)
  async update(id: string, body: string): Promise<Note> {
    return unwrap(await supabase.from('notes').update({ body: body.trim() }).eq('id', id).select('*').single())
  },

  async remove(id: string) {
    unwrap(await supabase.from('notes').delete().eq('id', id))
  },
}
