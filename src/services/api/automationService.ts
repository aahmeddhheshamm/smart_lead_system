import { supabase } from '@/services/supabase/client'
import { toAppError, unwrap } from './errors'
import {
  AUTOMATION_SETTINGS_COLUMNS,
  type AutomationRun,
  type AutomationSettings,
  type AutomationSettingsPatch,
  type LeadInsight,
  type Page,
} from '@/types/domain'

const env = (import.meta as any).env ?? {}

// Public n8n endpoint that website forms post to (Settings → Automations shows it with the key).
export const INTAKE_URL: string = env.VITE_N8N_INTAKE_URL ?? ''

// n8n does the background work (assignment, follow-ups, scoring, e-mail, reports); the browser
// never talks to n8n. It changes settings and reads results here, under RLS.
export const automationService = {
  // owner and manager (RLS); null for agents
  async settings(orgId: string): Promise<AutomationSettings | null> {
    const row = unwrap(
      await supabase.from('automation_settings').select(AUTOMATION_SETTINGS_COLUMNS).eq('organization_id', orgId).maybeSingle(),
    )
    return (row as unknown as AutomationSettings) ?? null
  },

  // owner only
  async update(orgId: string, patch: AutomationSettingsPatch): Promise<AutomationSettings> {
    return unwrap(
      await supabase.from('automation_settings').update(patch).eq('organization_id', orgId).select(AUTOMATION_SETTINGS_COLUMNS).single(),
    ) as unknown as AutomationSettings
  },

  // owner only. The full key is returned once; only its hash is stored.
  async rotateIntakeKey(orgId: string): Promise<{ intake_key: string; hint: string }> {
    return unwrap(await supabase.rpc('rotate_intake_key', { p_organization_id: orgId })) as { intake_key: string; hint: string }
  },

  async runs(orgId: string, page = 1, pageSize = 20): Promise<Page<AutomationRun>> {
    const from = (page - 1) * pageSize
    const { data, count, error } = await supabase
      .from('automation_runs')
      .select('*', { count: 'exact' })
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1)
    if (error) throw toAppError(error)
    return { data: (data ?? []) as AutomationRun[], total: count ?? 0, page, pageSize }
  },

  async latestInsight(leadId: string): Promise<LeadInsight | null> {
    const row = unwrap(
      await supabase.from('lead_insights').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    )
    return (row as unknown as LeadInsight | null) ?? null
  },

  // any member who can see the lead; n8n scores it within seconds
  async requestScoring(leadId: string): Promise<{ queued: boolean; reason?: string }> {
    return unwrap(await supabase.rpc('request_lead_scoring', { p_lead_id: leadId })) as { queued: boolean; reason?: string }
  },
}
