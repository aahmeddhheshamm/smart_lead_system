import type { OrganizationRole } from '@/types/domain'

// UI capabilities, derived from the backend authorization matrix
// (smart_lead_crm_backend/docs/authorization-matrix.md). The database enforces every rule through
// RLS, triggers and RPC checks; these keys only decide what the UI offers. Check them with
// `can(P.x)` (useAuthorization / auth store) — never compare role names in components.
export const P = {
  // leads: agents see only leads assigned to them or created by them and still unassigned (D1)
  leadsViewAll: 'leads.view_all',
  leadsCreate: 'leads.create',
  leadsUpdate: 'leads.update',
  leadsAssign: 'leads.assign',
  leadsArchive: 'leads.archive',
  // tasks
  tasksViewAll: 'tasks.view_all',
  tasksAssignOthers: 'tasks.assign_others',
  tasksDeleteAny: 'tasks.delete_any',
  // notes written by someone else
  notesDeleteAny: 'notes.delete_any',
  // configuration
  stagesManage: 'stages.manage',
  sourcesManage: 'sources.manage',
  orgSettings: 'org.settings',
  // team
  teamView: 'team.view',
  invitationsView: 'invitations.view',
  inviteAgent: 'team.invite_agent',
  inviteManager: 'team.invite_manager',
  manageAgents: 'team.manage_agents',
  manageManagers: 'team.manage_managers',
  changeRole: 'team.change_role',
  // reports
  dashboardByAgent: 'dashboard.by_agent',
  auditView: 'audit.view',
  // automation (n8n): owners and managers see the settings and run log; owners change them
  automationsView: 'automations.view',
  automationsManage: 'automations.manage',
} as const

export type Permission = (typeof P)[keyof typeof P]

const ALL = Object.values(P) as Permission[]

const MANAGER: Permission[] = [
  P.leadsViewAll, P.leadsCreate, P.leadsUpdate, P.leadsAssign, P.leadsArchive,
  P.tasksViewAll, P.tasksAssignOthers, P.tasksDeleteAny, P.notesDeleteAny,
  P.sourcesManage,
  P.teamView, P.invitationsView, P.inviteAgent, P.manageAgents,
  P.dashboardByAgent,
  P.automationsView,
]

const AGENT: Permission[] = [P.leadsCreate, P.leadsUpdate, P.teamView]

export const ROLE_PERMISSIONS: Record<OrganizationRole, readonly Permission[]> = {
  owner: ALL,
  manager: MANAGER,
  agent: AGENT,
}

export function permissionsFor(role: OrganizationRole | null | undefined): readonly Permission[] {
  return role ? ROLE_PERMISSIONS[role] ?? [] : []
}

// Roles a member may invite / manage (owners manage everyone; managers manage agents only — D2)
export function manageableRoles(role: OrganizationRole | null | undefined): OrganizationRole[] {
  if (role === 'owner') return ['owner', 'manager', 'agent']
  if (role === 'manager') return ['agent']
  return []
}

export function invitableRoles(role: OrganizationRole | null | undefined): Array<'manager' | 'agent'> {
  if (role === 'owner') return ['manager', 'agent']
  if (role === 'manager') return ['agent']
  return []
}
