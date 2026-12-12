import { computed, reactive, watch } from 'vue'
import type { LeadListQuery, LeadSort } from '@/services/api'
import type { LeadPurpose, PropertyType } from '@/types/domain'

// Filter state for the leads list. Kept in sessionStorage (this tab only, cleared on logout) and
// never in the URL: a search term can be a customer's name or phone number.
export const LEAD_FILTERS_KEY = 'smartlead.leads.filters'

export interface LeadFilterState {
  search: string
  stageIds: string[]
  sourceIds: string[]
  assignedTo: string
  purpose: LeadPurpose | ''
  propertyTypes: PropertyType[]
  budgetFrom: number | null
  budgetTo: number | null
  createdFrom: string
  createdTo: string
  archived: boolean
  sort: LeadSort
  ascending: boolean
}

export const emptyLeadFilters = (): LeadFilterState => ({
  search: '',
  stageIds: [],
  sourceIds: [],
  assignedTo: '',
  purpose: '',
  propertyTypes: [],
  budgetFrom: null,
  budgetTo: null,
  createdFrom: '',
  createdTo: '',
  archived: false,
  sort: 'created_at',
  ascending: false,
})

function restore(): LeadFilterState {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LEAD_FILTERS_KEY) || 'null')
    return saved ? { ...emptyLeadFilters(), ...saved } : emptyLeadFilters()
  } catch {
    return emptyLeadFilters()
  }
}

// Date inputs give local calendar days; the API filters timestamptz, so widen to whole days
const dayStart = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : null)
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : null)

export function toLeadQuery(f: LeadFilterState): LeadListQuery {
  return {
    search: f.search.trim() || undefined,
    stageIds: f.stageIds,
    sourceIds: f.sourceIds,
    assignedTo: f.assignedTo || null,
    purpose: f.purpose || null,
    propertyTypes: f.propertyTypes,
    budgetFrom: f.budgetFrom,
    budgetTo: f.budgetTo,
    createdFrom: dayStart(f.createdFrom),
    createdTo: dayEnd(f.createdTo),
    archived: f.archived,
    sort: f.sort,
    ascending: f.ascending,
  }
}

// Number of narrowing filters (search, sort and the archived view are not counted)
export function countActiveFilters(f: LeadFilterState): number {
  return [
    f.stageIds.length,
    f.sourceIds.length,
    f.assignedTo,
    f.purpose,
    f.propertyTypes.length,
    f.budgetFrom != null,
    f.budgetTo != null,
    f.createdFrom,
    f.createdTo,
  ].filter(Boolean).length
}

export function useLeadFilters() {
  const filters = reactive<LeadFilterState>(restore())

  watch(
    filters,
    (v) => {
      try {
        sessionStorage.setItem(LEAD_FILTERS_KEY, JSON.stringify(v))
      } catch {
        /* storage unavailable: filters just won't persist */
      }
    },
    { deep: true },
  )

  const reset = () => {
    const { search, sort, ascending, archived } = filters
    Object.assign(filters, emptyLeadFilters(), { search, sort, ascending, archived })
  }

  const toggleSort = (column: LeadSort) => {
    if (filters.sort === column) filters.ascending = !filters.ascending
    else Object.assign(filters, { sort: column, ascending: column === 'full_name' })
  }

  return { filters, reset, toggleSort, activeCount: computed(() => countActiveFilters(filters)), query: computed(() => toLeadQuery(filters)) }
}
