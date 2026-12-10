// Timezones offered for an organization. Africa/Cairo is the market default; the others cover
// Gulf branches of Egyptian agencies. Any IANA zone stored by the backend is still rendered.
export const TIMEZONES = ['Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Kuwait', 'Asia/Qatar', 'Europe/London', 'UTC'] as const

// Icons per enum value (labels come from the locale files)
export const TASK_TYPE_ICONS: Record<string, string> = {
  call: 'lucide:phone',
  meeting: 'lucide:calendar-days',
  send_details: 'lucide:send',
  follow_up: 'lucide:repeat',
  other: 'lucide:square-check',
}

export const ACTIVITY_ICONS: Record<string, string> = {
  created: 'lucide:sparkle',
  updated: 'lucide:pencil',
  stage_changed: 'lucide:git-commit-horizontal',
  assigned: 'lucide:user-round-cog',
  archived: 'lucide:archive',
  restored: 'lucide:archive-restore',
  task_created: 'lucide:list-plus',
  task_completed: 'lucide:circle-check',
  task_reopened: 'lucide:rotate-ccw',
  note_added: 'lucide:sticky-note',
  call: 'lucide:phone',
  meeting: 'lucide:calendar-days',
  whatsapp: 'lucide:message-circle',
  email: 'lucide:mail',
  other: 'lucide:dot',
}

// Stage accent colors by default key (the backend has no color column); custom stages use neutral
export const STAGE_COLORS: Record<string, string> = {
  new: '#64748B',
  contacted: '#0EA5E9',
  qualified: '#6366F1',
  interested: '#8B5CF6',
  viewing_scheduled: '#F59E0B',
  negotiation: '#EA580C',
  won: '#16A34A',
  lost: '#DC2626',
}

export const stageColor = (stage: { key?: string | null; is_won?: boolean; is_lost?: boolean } | null | undefined) => {
  if (!stage) return '#94A3B8'
  if (stage.key && STAGE_COLORS[stage.key]) return STAGE_COLORS[stage.key]
  if (stage.is_won) return STAGE_COLORS.won
  if (stage.is_lost) return STAGE_COLORS.lost
  return '#94A3B8'
}
