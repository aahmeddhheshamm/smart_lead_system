import * as yup from 'yup'
import { LEAD_PURPOSES, PROPERTY_TYPES, type LeadInput } from '@/types/domain'
import { looksLikePhone, toLatinDigits } from '@/utils/phone'

type T = (key: string, params?: Record<string, unknown>) => string

const optionalNumber = () =>
  yup
    .number()
    .transform((v, raw) => (raw === '' || raw === null || raw === undefined || Number.isNaN(v) ? null : v))
    .nullable()

// Mirrors the backend leads constraints (smart_lead_crm_backend migrations 0003) so most mistakes
// are caught before the request. The database still validates everything.
export const leadSchema = (t: T) =>
  yup.object({
    full_name: yup.string().trim().required(t('validation.required')).max(200, t('validation.maxLength', { max: 200 })),
    phone: yup
      .string()
      .trim()
      .required(t('validation.required'))
      .max(32, t('validation.maxLength', { max: 32 }))
      .test('phone', t('validation.phone'), (v) => !v || looksLikePhone(v)),
    // validated only when supplied
    email: yup.string().trim().nullable().max(254).email(t('validation.email')),
    source_id: yup.string().nullable(),
    assigned_to: yup.string().nullable(),
    stage_id: yup.string().nullable(),
    purpose: yup.string().nullable().oneOf([...LEAD_PURPOSES, null, '']),
    property_type: yup.string().nullable().oneOf([...PROPERTY_TYPES, null, '']),
    preferred_locations: yup.array(yup.string().max(100)).max(20, t('validation.maxItems', { max: 20 })),
    budget_min: optionalNumber().min(0, t('validation.nonNegative')),
    budget_max: optionalNumber()
      .min(0, t('validation.nonNegative'))
      .test('range', t('validation.budgetRange'), function (max) {
        const min = this.parent.budget_min
        return max == null || min == null || min === '' || Number(min) <= Number(max)
      }),
    bedrooms: optionalNumber().integer(t('validation.integer')).min(0, t('validation.range', { min: 0, max: 50 })).max(50, t('validation.range', { min: 0, max: 50 })),
    expected_delivery_date: yup.string().nullable(),
    description: yup.string().nullable().max(5000, t('validation.maxLength', { max: 5000 })),
  })

export type LeadFormValues = {
  full_name: string
  phone: string
  email: string | null
  source_id: string | null
  assigned_to: string | null
  stage_id: string | null
  purpose: string | null
  property_type: string | null
  preferred_locations: string[]
  budget_min: number | null
  budget_max: number | null
  bedrooms: number | null
  expected_delivery_date: string | null
  description: string | null
}

const emptyToNull = <V>(v: V | '' | undefined): V | null => (v === '' || v === undefined ? null : (v as V))

// Form values → create_lead / update payload. Strings are trimmed; the phone keeps its
// display form (only Arabic-Indic digits become Latin) — the server normalises it for duplicates.
export function toLeadInput(v: LeadFormValues): LeadInput {
  return {
    full_name: v.full_name.trim(),
    phone: toLatinDigits(v.phone).trim(),
    email: emptyToNull(v.email?.trim().toLowerCase()),
    source_id: emptyToNull(v.source_id),
    assigned_to: emptyToNull(v.assigned_to),
    stage_id: emptyToNull(v.stage_id),
    purpose: emptyToNull(v.purpose) as LeadInput['purpose'],
    property_type: emptyToNull(v.property_type) as LeadInput['property_type'],
    preferred_locations: (v.preferred_locations ?? []).map((x) => x.trim()).filter(Boolean),
    budget_min: v.budget_min ?? null,
    budget_max: v.budget_max ?? null,
    bedrooms: v.bedrooms ?? null,
    expected_delivery_date: emptyToNull(v.expected_delivery_date),
    description: emptyToNull(v.description?.trim()),
  }
}
