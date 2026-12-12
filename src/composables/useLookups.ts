import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useAuthStore } from '@/store/auth'
import { useLocaleSettings } from '@/composables/useLocaleSettings'
import { memberService, pipelineService, sourceService } from '@/services/api'
import type { LeadSource, Member, PipelineStage } from '@/types/domain'

// Cached, organization-scoped option lists shared by forms, filters, cards and the board.
// Every key includes the organization id, and the cache is cleared on organization switch.

const LOOKUP_STALE = 60_000

export function useOrgId() {
  const auth = useAuthStore()
  return computed(() => auth.organizationId ?? '')
}

export function useStages() {
  const orgId = useOrgId()
  const { seededLabel } = useLocaleSettings()
  const q = useQuery({
    queryKey: computed(() => ['pipeline-stages', orgId.value]),
    queryFn: () => pipelineService.stages(orgId.value),
    enabled: computed(() => !!orgId.value),
    staleTime: LOOKUP_STALE,
  })
  const all = computed<PipelineStage[]>(() => q.data.value ?? [])
  const stages = computed(() => all.value.filter((s) => s.is_active))
  const byId = computed(() => new Map(all.value.map((s) => [s.id, s])))
  // unrenamed default stages follow the UI language; custom or renamed ones show their stored name
  const stageName = (s: Pick<PipelineStage, 'key' | 'name'> | null | undefined) => (s ? seededLabel('stages', s.key, s.name) : '—')
  const stageOptions = computed(() => stages.value.map((s) => ({ id: s.id, name: stageName(s) })))
  return { ...q, all, stages, byId, stageName, stageOptions }
}

export function useSources() {
  const orgId = useOrgId()
  const { seededLabel } = useLocaleSettings()
  const q = useQuery({
    queryKey: computed(() => ['lead-sources', orgId.value]),
    queryFn: () => sourceService.list(orgId.value),
    enabled: computed(() => !!orgId.value),
    staleTime: LOOKUP_STALE,
  })
  const all = computed<LeadSource[]>(() => q.data.value ?? [])
  const byId = computed(() => new Map(all.value.map((s) => [s.id, s])))
  const sourceName = (s: Pick<LeadSource, 'key' | 'name'> | null | undefined) => (s ? seededLabel('sources', s.key, s.name) : '—')
  const sourceOptions = computed(() => all.value.filter((s) => s.is_active).map((s) => ({ id: s.id, name: sourceName(s) })))
  return { ...q, all, byId, sourceName, sourceOptions }
}

// Members of the active organization. Only active members can be assigned leads or tasks.
export function useMembers() {
  const orgId = useOrgId()
  const { t } = useLocaleSettings()
  const q = useQuery({
    queryKey: computed(() => ['members', orgId.value]),
    queryFn: () => memberService.list(orgId.value),
    enabled: computed(() => !!orgId.value),
    staleTime: LOOKUP_STALE,
  })
  const members = computed<Member[]>(() => q.data.value ?? [])
  const active = computed(() => members.value.filter((m) => m.status === 'active'))
  const byUserId = computed(() => new Map(members.value.map((m) => [m.user_id, m])))
  const memberName = (userId: string | null | undefined) => {
    if (!userId) return t('leads.unassigned')
    return byUserId.value.get(userId)?.profile?.full_name || t('team.unnamed')
  }
  const memberOptions = computed(() => active.value.map((m) => ({ id: m.user_id, name: m.profile?.full_name || t('team.unnamed'), role: m.role })))
  return { ...q, members, active, byUserId, memberName, memberOptions }
}

// Translated option list for an enum: <group>.<key>
export function useOptions(group: string, keys: readonly string[]) {
  const { t } = useLocaleSettings()
  return computed(() => keys.map((id) => ({ id, name: t(`${group}.${id}`) })))
}
