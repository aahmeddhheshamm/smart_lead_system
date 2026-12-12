import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { leadSchema, toLeadInput, type LeadFormValues } from '@/modules/leads/schemas'
import { LEAD_FILTERS_KEY, countActiveFilters, emptyLeadFilters, toLeadQuery, useLeadFilters } from '@/modules/leads/composables/useLeadFilters'

const t = (key: string) => key
const base: LeadFormValues = {
  full_name: '  Mona Adel ',
  phone: '٠١٠٠ ١٢٣ ٤٥٦٧',
  email: ' Mona@Example.COM ',
  source_id: '',
  assigned_to: null,
  stage_id: '',
  purpose: 'buy',
  property_type: '',
  preferred_locations: [' New Cairo ', '', 'Sheikh Zayed'],
  budget_min: 2_000_000,
  budget_max: 3_500_000,
  bedrooms: 3,
  expected_delivery_date: '',
  description: '  ',
}

describe('leadSchema', () => {
  it('accepts a valid lead, including Arabic-Indic digits in the phone', async () => {
    await expect(leadSchema(t).validate(base)).resolves.toBeTruthy()
  })

  it('requires name and phone', async () => {
    await expect(leadSchema(t).validateAt('full_name', { ...base, full_name: ' ' })).rejects.toThrow('validation.required')
    await expect(leadSchema(t).validateAt('phone', { ...base, phone: '' })).rejects.toThrow('validation.required')
  })

  it('rejects a phone that cannot be a number', async () => {
    await expect(leadSchema(t).validateAt('phone', { ...base, phone: 'call me' })).rejects.toThrow('validation.phone')
  })

  it('rejects a maximum budget below the minimum (same rule as the database)', async () => {
    await expect(leadSchema(t).validateAt('budget_max', { ...base, budget_min: 5, budget_max: 4 })).rejects.toThrow('validation.budgetRange')
  })

  it('rejects negative budgets and more than 20 areas', async () => {
    await expect(leadSchema(t).validateAt('budget_min', { ...base, budget_min: -1 })).rejects.toThrow('validation.nonNegative')
    await expect(leadSchema(t).validateAt('preferred_locations', { ...base, preferred_locations: Array(21).fill('x') })).rejects.toThrow('validation.maxItems')
  })
})

describe('toLeadInput', () => {
  it('trims, lowercases the email, converts digits and sends nulls for empty fields', () => {
    const input = toLeadInput(base)
    expect(input).toMatchObject({
      full_name: 'Mona Adel',
      phone: '0100 123 4567',
      email: 'mona@example.com',
      source_id: null,
      stage_id: null,
      property_type: null,
      preferred_locations: ['New Cairo', 'Sheikh Zayed'],
      expected_delivery_date: null,
      description: null,
    })
  })
})

describe('lead filters', () => {
  afterEach(() => sessionStorage.clear())

  it('counts only narrowing filters', () => {
    expect(countActiveFilters(emptyLeadFilters())).toBe(0)
    expect(countActiveFilters({ ...emptyLeadFilters(), search: 'x', stageIds: ['a'], budgetFrom: 0 })).toBe(2)
  })

  it('widens date filters to whole local days and drops empty values', () => {
    const q = toLeadQuery({ ...emptyLeadFilters(), search: '  ', createdFrom: '2026-01-01', createdTo: '2026-01-31' })
    expect(q.search).toBeUndefined()
    expect(new Date(q.createdFrom!).getHours()).toBe(0)
    expect(new Date(q.createdTo!).getHours()).toBe(23)
  })

  it('keeps filters in sessionStorage, never in the URL, and reset keeps the search', async () => {
    const { filters, reset } = useLeadFilters()
    filters.search = 'Mona'
    filters.stageIds = ['s1']
    await nextTick()
    expect(JSON.parse(sessionStorage.getItem(LEAD_FILTERS_KEY)!).stageIds).toEqual(['s1'])
    reset()
    expect(filters.stageIds).toEqual([])
    expect(filters.search).toBe('Mona')
  })
})
