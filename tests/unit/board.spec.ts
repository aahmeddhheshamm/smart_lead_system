import { describe, expect, it } from 'vitest'
import { applyMove, findCard, needsDialog, rollbackMove, type BoardColumn } from '@/modules/pipeline/board'

const stage = (id: string) => ({ id, key: id, name: id, is_won: false, is_lost: false, is_active: true, sort_order: 0 }) as any
const lead = (id: string, stageId: string) => ({ id, stage_id: stageId, full_name: id }) as any

const board = (): BoardColumn[] => [
  { stage: stage('new'), total: 3, leads: [lead('a', 'new'), lead('b', 'new'), lead('c', 'new')] },
  { stage: stage('contacted'), total: 1, leads: [lead('d', 'contacted')] },
]

describe('pipeline board', () => {
  it('moves a card and keeps totals in step', () => {
    const cols = board()
    applyMove(cols, { leadId: 'b', fromStageId: 'new', toStageId: 'contacted', fromIndex: 1 })
    expect(cols[0]!.leads.map((l) => l.id)).toEqual(['a', 'c'])
    expect(cols[1]!.leads[0]).toMatchObject({ id: 'b', stage_id: 'contacted' })
    expect([cols[0]!.total, cols[1]!.total]).toEqual([2, 2])
  })

  it('rolls a refused move back to the exact original position', () => {
    const cols = board()
    const move = { leadId: 'b', fromStageId: 'new', toStageId: 'contacted', fromIndex: 1 }
    applyMove(cols, move)
    rollbackMove(cols, move)
    expect(cols[0]!.leads.map((l) => l.id)).toEqual(['a', 'b', 'c'])
    expect(cols[0]!.leads[1]!.stage_id).toBe('new')
    expect([cols[0]!.total, cols[1]!.total]).toEqual([3, 1])
  })

  it('ignores a rollback for a card that is not in the target column', () => {
    const cols = board()
    rollbackMove(cols, { leadId: 'zzz', fromStageId: 'new', toStageId: 'contacted', fromIndex: 0 })
    expect(cols).toEqual(board())
  })

  it('finds cards', () => {
    expect(findCard(board(), 'd')?.column.stage.id).toBe('contacted')
    expect(findCard(board(), 'x')).toBeNull()
  })

  it('asks for details before closing a lead as Won or Lost', () => {
    expect(needsDialog({ is_won: false, is_lost: true })).toBe(true)
    expect(needsDialog({ is_won: true, is_lost: false })).toBe(true)
    expect(needsDialog({ is_won: false, is_lost: false })).toBe(false)
  })
})
