import i18n from '@/plugins/i18n'

// Timestamps are stored in UTC (timestamptz) and rendered in the organization's timezone.
// The auth store sets it after loading the organization; Africa/Cairo is the market default.
let displayTimeZone = 'Africa/Cairo'

export function setDisplayTimeZone(tz: string | null | undefined) {
  try {
    if (tz) {
      new Intl.DateTimeFormat('en', { timeZone: tz })
      displayTimeZone = tz
    }
  } catch {
    displayTimeZone = 'Africa/Cairo'
  }
}

export const getDisplayTimeZone = () => displayTimeZone

const intlLocale = () => ((i18n.global.locale as any).value === 'ar' ? 'ar-EG' : 'en-GB')

// Latin digits in both languages keep numbers, phones and amounts easy to read and copy
const NU = { numberingSystem: 'latn' } as const

export type DateStyle = 'datetime' | 'date' | 'time' | 'weekday'

const STYLES: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  datetime: { dateStyle: 'medium', timeStyle: 'short' },
  date: { dateStyle: 'medium' },
  time: { hour: '2-digit', minute: '2-digit' },
  weekday: { weekday: 'short', day: 'numeric' },
}

export function formatDate(value: string | Date | null | undefined, style: DateStyle = 'datetime'): string {
  if (!value) return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(intlLocale(), { ...STYLES[style], timeZone: displayTimeZone, ...NU }).format(d)
}

// A plain calendar date ("2027-03-01", e.g. expected_delivery_date) is not shifted by timezone
export function formatDay(value: string | null | undefined): string {
  if (!value) return '—'
  const [y, m, d] = value.split('-').map(Number)
  if (!y || !m || !d) return value
  return new Intl.DateTimeFormat(intlLocale(), { dateStyle: 'medium', timeZone: 'UTC', ...NU }).format(new Date(Date.UTC(y, m - 1, d)))
}

const UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * 864e5],
  ['month', 30 * 864e5],
  ['week', 7 * 864e5],
  ['day', 864e5],
  ['hour', 36e5],
  ['minute', 6e4],
]

// "5 minutes ago" / "in 2 hours" in the active language
export function fromNow(value: string | Date | null | undefined, now = Date.now()): string {
  if (!value) return '—'
  const t = (value instanceof Date ? value : new Date(value)).getTime()
  if (Number.isNaN(t)) return '—'
  const diff = t - now
  const rtf = new Intl.RelativeTimeFormat(intlLocale(), { numeric: 'auto', ...NU } as any)
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit)
  }
  return rtf.format(0, 'minute')
}

export function isOverdue(iso?: string | null, now = Date.now()) {
  return !!iso && new Date(iso).getTime() < now
}

export function formatNumber(value: number | null | undefined, opts: Intl.NumberFormatOptions = {}) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 0, ...NU, ...opts } as any).format(Number(value))
}

export function formatCompact(value: number | null | undefined) {
  return formatNumber(value, { notation: 'compact', maximumFractionDigits: 1 })
}

// Budgets and deal values are EGP (backend contract)
export function formatMoney(value: number | string | null | undefined, currency = 'EGP') {
  if (value === null || value === undefined || value === '') return '—'
  return formatNumber(Number(value), { style: 'currency', currency, maximumFractionDigits: 0 })
}

export function formatBudget(min: number | null | undefined, max: number | null | undefined) {
  if (min == null && max == null) return '—'
  if (min != null && max != null) return min === max ? formatMoney(min) : `${formatCompact(min)} – ${formatCompact(max)} EGP`
  return min != null ? `≥ ${formatMoney(min)}` : `≤ ${formatMoney(max)}`
}

export const toIsoDate = (d: Date | string | null | undefined) => {
  if (!d) return ''
  const date = new Date(d)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export const initials = (name?: string | null) =>
  (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

// Debounce for search inputs
export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms = 300) {
  let timer: ReturnType<typeof setTimeout> | undefined
  return (...args: A) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}
