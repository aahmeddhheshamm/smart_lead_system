import { supabase } from '@/services/supabase/client'
import { toAppError, unwrap } from './errors'
import { MAX_PAGE_SIZE } from './leadService'
import type { Page, Task, TaskInput, TaskStatus, TaskWithLead } from '@/types/domain'

export const TASK_VIEWS = ['today', 'overdue', 'upcoming', 'completed', 'all_open'] as const
export type TaskView = (typeof TASK_VIEWS)[number]

export interface TaskListQuery {
  view: TaskView
  // a user id; omit for everything the caller may see (RLS limits agents)
  assignedTo?: string | null
  page?: number
  pageSize?: number
  now?: Date
}

const TASK_SELECT = '*, lead:leads!tasks_lead_fk(id, full_name, phone)'

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)

// Date window per view, in the browser's timezone
export function taskViewRange(view: TaskView, now = new Date()) {
  switch (view) {
    case 'today':
      return { from: startOfDay(now).toISOString(), to: endOfDay(now).toISOString(), open: true }
    case 'overdue':
      return { from: null, to: now.toISOString(), open: true, strictTo: true }
    case 'upcoming':
      return { from: new Date(endOfDay(now).getTime() + 1).toISOString(), to: null, open: true }
    case 'completed':
      return { from: null, to: null, open: false }
    default:
      return { from: null, to: null, open: true }
  }
}

function scoped(q: any, orgId: string, query: Pick<TaskListQuery, 'view' | 'assignedTo' | 'now'>) {
  const r = taskViewRange(query.view, query.now)
  q = q.eq('organization_id', orgId)
  q = r.open ? q.neq('status', 'completed') : q.eq('status', 'completed')
  if (r.from) q = q.gte('due_at', r.from)
  if (r.to) q = r.strictTo ? q.lt('due_at', r.to) : q.lte('due_at', r.to)
  if (query.assignedTo) q = q.eq('assigned_to', query.assignedTo)
  return q
}

export const taskService = {
  async list(orgId: string, query: TaskListQuery): Promise<Page<TaskWithLead>> {
    const page = Math.max(1, query.page ?? 1)
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, query.pageSize ?? 20))
    const from = (page - 1) * pageSize
    const completed = query.view === 'completed'
    const { data, count, error } = await scoped(supabase.from('tasks').select(TASK_SELECT, { count: 'exact' }), orgId, query)
      .order(completed ? 'completed_at' : 'due_at', { ascending: !completed })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1)
    if (error) throw toAppError(error)
    return { data: (data ?? []) as TaskWithLead[], total: count ?? 0, page, pageSize }
  },

  // Badge counts for the tab bar
  async counts(orgId: string, assignedTo?: string | null): Promise<Record<'today' | 'overdue' | 'upcoming', number>> {
    const now = new Date()
    const views = ['today', 'overdue', 'upcoming'] as const
    const results = await Promise.all(
      views.map(async (view) => {
        const { count, error } = await scoped(supabase.from('tasks').select('id', { count: 'exact', head: true }), orgId, { view, assignedTo, now })
        if (error) throw toAppError(error)
        return count ?? 0
      }),
    )
    return { today: results[0], overdue: results[1], upcoming: results[2] }
  },

  async forLead(leadId: string): Promise<Task[]> {
    return unwrap(
      await supabase.from('tasks').select('*').eq('lead_id', leadId).order('status').order('due_at').order('id'),
    ) as Task[]
  },

  async create(orgId: string, input: TaskInput): Promise<Task> {
    return unwrap(
      await supabase
        .from('tasks')
        // created_by is set by a trigger from auth.uid(); clients have no grant on that column,
        // although the generated Insert type marks it required (docs/INTEGRATION.md, mismatch M2)
        .insert({ organization_id: orgId, ...input, title: input.title.trim(), description: input.description?.trim() || null } as any)
        .select('*')
        .single(),
    ) as Task
  },

  // organization and lead cannot change; agents cannot reassign (trigger)
  async update(id: string, patch: Partial<Omit<TaskInput, 'lead_id'>>): Promise<Task> {
    const clean: Record<string, unknown> = { ...patch }
    if (typeof patch.title === 'string') clean.title = patch.title.trim()
    if (patch.description !== undefined) clean.description = patch.description?.trim() || null
    return unwrap(await supabase.from('tasks').update(clean as any).eq('id', id).select('*').single()) as Task
  },

  // completed_at is set/cleared by the server; activity + next_follow_up_at are recomputed
  async setStatus(id: string, status: TaskStatus): Promise<Task> {
    return this.update(id, { status })
  },

  async reschedule(id: string, dueAt: string): Promise<Task> {
    return this.update(id, { due_at: dueAt })
  },

  async remove(id: string) {
    unwrap(await supabase.from('tasks').delete().eq('id', id))
  },
}
