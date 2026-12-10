import type { Lead, PipelineStage } from '@/types/domain'

export interface BoardColumn {
  stage: PipelineStage
  total: number
  leads: Lead[]
}

export interface PendingMove {
  leadId: string
  fromStageId: string
  toStageId: string
  // position in the source column, so a rollback puts the card exactly where it was
  fromIndex: number
}

export function findCard(columns: BoardColumn[], leadId: string): { column: BoardColumn; index: number } | null {
  for (const column of columns) {
    const index = column.leads.findIndex((l) => l.id === leadId)
    if (index !== -1) return { column, index }
  }
  return null
}

// Moves a card between columns in place (used for the accessible "Move to…" path; drag-and-drop
// already moved it) and keeps the per-column totals in step.
export function applyMove(columns: BoardColumn[], move: PendingMove, toIndex = 0): void {
  const from = columns.find((c) => c.stage.id === move.fromStageId)
  const to = columns.find((c) => c.stage.id === move.toStageId)
  if (!from || !to) return
  const at = from.leads.findIndex((l) => l.id === move.leadId)
  if (at === -1) return
  const [card] = from.leads.splice(at, 1)
  if (!card) return
  to.leads.splice(Math.min(toIndex, to.leads.length), 0, { ...card, stage_id: move.toStageId })
  from.total = Math.max(0, from.total - 1)
  to.total += 1
}

// Puts the card back after the server refused the move (or the user cancelled the lost-reason
// dialog). Safe to call whether or not the card is currently in the target column.
export function rollbackMove(columns: BoardColumn[], move: PendingMove): void {
  const from = columns.find((c) => c.stage.id === move.fromStageId)
  const to = columns.find((c) => c.stage.id === move.toStageId)
  if (!from || !to) return
  const at = to.leads.findIndex((l) => l.id === move.leadId)
  if (at === -1) return
  const [card] = to.leads.splice(at, 1)
  if (!card) return
  from.leads.splice(Math.min(move.fromIndex, from.leads.length), 0, { ...card, stage_id: move.fromStageId })
  to.total = Math.max(0, to.total - 1)
  from.total += 1
}

// Won and Lost may need more input (lost reason is required; deal value optional) → dialog first
export const needsDialog = (stage: Pick<PipelineStage, 'is_won' | 'is_lost'>) => stage.is_lost || stage.is_won
