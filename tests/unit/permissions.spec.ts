import { describe, expect, it } from 'vitest'
import { P, invitableRoles, manageableRoles, permissionsFor } from '@/config/permissions'

// Mirrors docs/authorization-matrix.md in smart_lead_crm_backend. RLS stays authoritative.
describe('role permissions', () => {
  it('owner can do everything', () => {
    for (const p of Object.values(P)) expect(permissionsFor('owner')).toContain(p)
  })

  it('manager sees all leads and manages agents, but not stages, workspace settings or the audit log', () => {
    const m = permissionsFor('manager')
    expect(m).toEqual(expect.arrayContaining([P.leadsViewAll, P.tasksViewAll, P.sourcesManage, P.inviteAgent, P.manageAgents]))
    for (const p of [P.stagesManage, P.orgSettings, P.auditView, P.inviteManager, P.changeRole]) expect(m).not.toContain(p)
  })

  it('agent only works on their own leads and tasks', () => {
    const a = permissionsFor('agent')
    expect(a).toEqual(expect.arrayContaining([P.leadsCreate, P.leadsUpdate]))
    for (const p of [P.leadsViewAll, P.leadsAssign, P.leadsArchive, P.tasksViewAll, P.sourcesManage, P.invitationsView]) expect(a).not.toContain(p)
  })

  it('no role means no permissions', () => {
    expect(permissionsFor(null)).toEqual([])
  })

  it('limits who can be invited and managed', () => {
    expect(invitableRoles('owner')).toEqual(['manager', 'agent'])
    expect(invitableRoles('manager')).toEqual(['agent'])
    expect(invitableRoles('agent')).toEqual([])
    expect(manageableRoles('manager')).toEqual(['agent'])
  })
})
