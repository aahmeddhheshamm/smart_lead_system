import { supabase } from '@/services/supabase/client'
import { AppError, toAppError, unwrap } from './errors'
import { phoneSearchDigits } from '@/utils/phone'
import type { DuplicateReport, Lead, LeadInput, LeadPurpose, LostReason, Page, PipelineStage, PropertyType } from '@/types/domain'

export const MAX_PAGE_SIZE = 100

export const LEAD_SORTS = ['created_at', 'updated_at', 'full_name', 'next_follow_up_at', 'budget_max'] as const
export type LeadSort = (typeof LEAD_SORTS)[number]

export interface LeadFilters {
  search?: string
  stageIds?: string[]
  sourceIds?: string[]
  // a user id, or 'unassigned'
  assignedTo?: string | null
  purpose?: LeadPurpose | null
  propertyTypes?: PropertyType[]
  budgetFrom?: number | null
  budgetTo?: number | null
  createdFrom?: string | null
  createdTo?: string | null
  // owners/managers only: show archived leads instead of active ones
  archived?: boolean
}

export interface LeadListQuery extends LeadFilters {
  page?: number
  pageSize?: number
  sort?: LeadSort
  ascending?: boolean
}

// PostgREST `or()` syntax uses , ( ) as separators; strip them (and wildcards) from user input
const sanitize = (value: string) => value.replace(/[,()*%\\:"]/g, ' ').trim()

function applyFilters<Q>(query: Q, orgId: string, f: LeadFilters): Q {
  let q: any = (query as any).eq('organization_id', orgId)
  q = f.archived ? q.not('archived_at', 'is', null) : q.is('archived_at', null)
  if (f.stageIds?.length) q = q.in('stage_id', f.stageIds)
  if (f.sourceIds?.length) q = q.in('source_id', f.sourceIds)
  if (f.assignedTo === 'unassigned') q = q.is('assigned_to', null)
  else if (f.assignedTo) q = q.eq('assigned_to', f.assignedTo)
  if (f.purpose) q = q.eq('purpose', f.purpose)
  if (f.propertyTypes?.length) q = q.in('property_type', f.propertyTypes)
  // budget filters match leads whose range overlaps the requested one
  if (f.budgetFrom != null) q = q.gte('budget_max', f.budgetFrom)
  if (f.budgetTo != null) q = q.lte('budget_min', f.budgetTo)
  if (f.createdFrom) q = q.gte('created_at', f.createdFrom)
  if (f.createdTo) q = q.lte('created_at', f.createdTo)

  const term = sanitize(f.search ?? '')
  if (term) {
    const digits = phoneSearchDigits(term)
    const parts = [`full_name.ilike.%${term}%`, `email.ilike.%${term}%`]
    if (digits.length >= 3) parts.push(`phone_normalized.ilike.%${digits}%`)
    q = q.or(parts.join(','))
  }
  return q as Q
}

const normalizeInput = (input: Partial<LeadInput>): Record<string, unknown> => {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue
    out[k] = typeof v === 'string' ? (v.trim() === '' ? null : v.trim()) : v
  }
  return out
}

export const leadService = {
  async list(orgId: string, query: LeadListQuery = {}): Promise<Page<Lead>> {
    const page = Math.max(1, query.page ?? 1)
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, query.pageSize ?? 20))
    const from = (page - 1) * pageSize
    const sort: LeadSort = LEAD_SORTS.includes(query.sort as LeadSort) ? (query.sort as LeadSort) : 'created_at'

    let q = supabase.from('leads').select('*', { count: 'exact' })
    q = applyFilters(q, orgId, query)
    const { data, count, error } = await q
      .order(sort, { ascending: !!query.ascending, nullsFirst: false })
      .order('id', { ascending: !!query.ascending })
      .range(from, from + pageSize - 1)
    if (error) throw toAppError(error)
    return { data: (data ?? []) as Lead[], total: count ?? 0, page, pageSize }
  },

  async get(id: string): Promise<Lead> {
    return unwrap(await supabase.from('leads').select('*').eq('id', id).single()) as Lead
  },

  // Recommended create path. Throws AppError DUPLICATE_LEAD_WARNING (details = DuplicateReport)
  // unless allowDuplicate is true; the UI shows the warning and retries with true.
  async create(orgId: string, input: LeadInput, allowDuplicate = false): Promise<{ lead: Lead; duplicates: DuplicateReport | null }> {
    const res = unwrap(
      await supabase.rpc('create_lead', {
        p_organization_id: orgId,
        p_lead: normalizeInput(input) as any,
        p_allow_duplicate: allowDuplicate,
      }),
    ) as any
    return { lead: res.lead as Lead, duplicates: (res.duplicates ?? null) as DuplicateReport | null }
  },

  // Field edits. Stage, assignment and archive have their own RPCs.
  async update(id: string, patch: Partial<Omit<LeadInput, 'stage_id' | 'assigned_to'>>): Promise<Lead> {
    return unwrap(await supabase.from('leads').update(normalizeInput(patch) as any).eq('id', id).select('*').single()) as Lead
  },

  async findDuplicates(orgId: string, phone: string, excludeLeadId?: string | null): Promise<DuplicateReport> {
    return unwrap(
      await supabase.rpc('find_duplicate_leads', {
        p_organization_id: orgId,
        p_phone: phone,
        ...(excludeLeadId ? { p_exclude_lead_id: excludeLeadId } : {}),
      }),
    ) as unknown as DuplicateReport
  },

  // Lost requires lostReason (VALIDATION_ERROR otherwise). Won/Lost set closed_at server-side.
  async moveStage(
    leadId: string,
    stageId: string,
    opts: { lostReason?: LostReason | null; lostNote?: string | null; dealValue?: number | null } = {},
  ): Promise<{ lead: Lead; stage: PipelineStage }> {
    return unwrap(
      await supabase.rpc('move_lead_stage', {
        p_lead_id: leadId,
        p_stage_id: stageId,
        ...(opts.lostReason ? { p_lost_reason: opts.lostReason } : {}),
        ...(opts.lostNote?.trim() ? { p_lost_note: opts.lostNote.trim() } : {}),
        ...(opts.dealValue != null ? { p_deal_value: opts.dealValue } : {}),
      }),
    ) as any
  },

  // null unassigns. Open tasks of the previous assignee move with the lead (B6).
  async assign(leadId: string, userId: string | null): Promise<Lead> {
    return unwrap(await supabase.rpc('assign_lead', { p_lead_id: leadId, p_user_id: userId as any })) as unknown as Lead
  },

  async archive(leadId: string): Promise<Lead> {
    return unwrap(await supabase.rpc('archive_lead', { p_lead_id: leadId })) as unknown as Lead
  },

  async restore(leadId: string): Promise<Lead> {
    return unwrap(await supabase.rpc('restore_lead', { p_lead_id: leadId })) as unknown as Lead
  },

  // Kanban: up to `perStage` most recently updated leads per stage, with each stage's total
  async board(orgId: string, stages: PipelineStage[], filters: LeadFilters = {}, perStage = 50) {
    const columns = await Promise.all(
      stages.map(async (stage) => {
        let q = supabase.from('leads').select('*', { count: 'exact' })
        q = applyFilters(q, orgId, { ...filters, stageIds: [stage.id], archived: false })
        const { data, count, error } = await q
          .order('updated_at', { ascending: false })
          .order('id', { ascending: false })
          .range(0, perStage - 1)
        if (error) throw toAppError(error)
        return { stage, total: count ?? 0, leads: (data ?? []) as Lead[] }
      }),
    )
    return columns
  },

  async count(orgId: string): Promise<number> {
    const { count, error } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .is('archived_at', null)
    if (error) throw toAppError(error)
    return count ?? 0
  },
}

export const isDuplicateWarning = (e: unknown): e is AppError => e instanceof AppError && e.code === 'DUPLICATE_LEAD_WARNING'
