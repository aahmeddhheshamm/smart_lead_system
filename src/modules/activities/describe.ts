import type { Activity } from '@/types/domain'

// Turns a timeline row into a translation key + params. System events record ids and field names
// only (backend rule: never values), so names are resolved from the cached lookups.
export interface DescribeContext {
  stageName: (id: string | null | undefined) => string
  memberName: (userId: string | null | undefined) => string
  sourceName: (id: string | null | undefined) => string
  label: (group: string, key: string | null | undefined) => string
  // joins field names in the reader's language ("a, b" / "أ، ب")
  list?: (items: string[]) => string
}

export function describeActivity(a: Pick<Activity, 'type' | 'metadata'>, ctx: DescribeContext): { key: string; params: Record<string, string> } {
  const m = a.metadata ?? {}
  switch (a.type) {
    case 'created':
      return { key: 'timeline.created', params: { stage: ctx.stageName(m.stage_id), source: m.source_id ? ctx.sourceName(m.source_id) : '—' } }
    case 'stage_changed':
      return m.lost_reason
        ? { key: 'timeline.stageChangedLost', params: { from: ctx.stageName(m.from_stage_id), to: ctx.stageName(m.to_stage_id), reason: ctx.label('lostReasons', m.lost_reason) } }
        : { key: 'timeline.stageChanged', params: { from: ctx.stageName(m.from_stage_id), to: ctx.stageName(m.to_stage_id) } }
    case 'assigned':
      return m.to_user_id
        ? { key: 'timeline.assigned', params: { to: ctx.memberName(m.to_user_id) } }
        : { key: 'timeline.unassigned', params: { from: ctx.memberName(m.from_user_id) } }
    case 'updated': {
      const fields: string[] = Array.isArray(m.fields) ? m.fields : []
      return { key: 'timeline.updated', params: { fields: (ctx.list ?? ((x: string[]) => x.join(', ')))(fields.map((f) => ctx.label('fieldNames', f))) || '—' } }
    }
    case 'task_created':
      return { key: 'timeline.taskCreated', params: { type: ctx.label('taskTypes', m.task_type), assignee: ctx.memberName(m.assigned_to) } }
    case 'task_completed':
      return { key: 'timeline.taskCompleted', params: { type: ctx.label('taskTypes', m.task_type) } }
    case 'task_reopened':
      return { key: 'timeline.taskReopened', params: { type: ctx.label('taskTypes', m.task_type) } }
    case 'note_added':
      return { key: 'timeline.noteAdded', params: {} }
    case 'archived':
      return { key: 'timeline.archived', params: {} }
    case 'restored':
      return { key: 'timeline.restored', params: {} }
    default:
      // manual entries: call, meeting, whatsapp, email, other
      return { key: `timeline.manual.${a.type}`, params: {} }
  }
}
