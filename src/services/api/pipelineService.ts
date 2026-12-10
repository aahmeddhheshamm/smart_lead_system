import { supabase } from '@/services/supabase/client'
import { unwrap } from './errors'
import type { LeadSource, PipelineStage } from '@/types/domain'

export const pipelineService = {
  async stages(orgId: string): Promise<PipelineStage[]> {
    return unwrap(
      await supabase.from('pipeline_stages').select('*').eq('organization_id', orgId).order('sort_order').order('id'),
    ) as PipelineStage[]
  },

  // owner only; stages are never deleted, only deactivated
  async createStage(orgId: string, input: Pick<PipelineStage, 'name' | 'key' | 'sort_order' | 'is_won' | 'is_lost'>): Promise<PipelineStage> {
    return unwrap(
      await supabase
        .from('pipeline_stages')
        .insert({ organization_id: orgId, ...input, name: input.name.trim(), is_active: true })
        .select('*')
        .single(),
    )
  },

  // `key` is immutable
  async updateStage(id: string, patch: Partial<Pick<PipelineStage, 'name' | 'sort_order' | 'is_won' | 'is_lost' | 'is_active'>>): Promise<PipelineStage> {
    return unwrap(await supabase.from('pipeline_stages').update(patch).eq('id', id).select('*').single())
  },
}

export const sourceService = {
  async list(orgId: string): Promise<LeadSource[]> {
    return unwrap(
      await supabase.from('lead_sources').select('*').eq('organization_id', orgId).order('sort_order').order('id'),
    ) as LeadSource[]
  },

  // owner / manager; sources are never deleted, only deactivated
  async create(orgId: string, input: { name: string; sort_order: number }): Promise<LeadSource> {
    return unwrap(
      await supabase
        .from('lead_sources')
        .insert({ organization_id: orgId, name: input.name.trim(), sort_order: input.sort_order, is_active: true })
        .select('*')
        .single(),
    )
  },

  async update(id: string, patch: Partial<Pick<LeadSource, 'name' | 'is_active' | 'sort_order'>>): Promise<LeadSource> {
    return unwrap(await supabase.from('lead_sources').update(patch).eq('id', id).select('*').single())
  },
}
