// <input type="datetime-local"> works in the browser's local time without a zone.
// These helpers convert between that value and UTC ISO strings stored by the backend.

const pad = (n: number) => String(n).padStart(2, '0')

export function toLocalInput(iso: string | Date | null | undefined): string {
  if (!iso) return ''
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function fromLocalInput(value: string | null | undefined): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

// Tomorrow at 10:00 local time: the default for a new follow-up
export function tomorrowMorning(now = new Date()): Date {
  const d = new Date(now)
  d.setDate(d.getDate() + 1)
  d.setHours(10, 0, 0, 0)
  return d
}

// Quick reschedule targets
export function plusHours(hours: number, from = new Date()): Date {
  return new Date(Math.max(Date.now(), from.getTime()) + hours * 36e5)
}
