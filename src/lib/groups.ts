import type { Board, Group, Item } from './types'

export interface GroupStats {
  boards: Board[]
  todo: number
  done: number
  total: number
}

/** Boards in a group (null = "Other boards"), in their saved order. */
export const boardsInGroup = (boards: Board[], groupId: string | null) =>
  boards.filter((b) => b.groupId === groupId)

export function groupStats(boards: Board[], items: Item[], groupId: string | null): GroupStats {
  const own = boardsInGroup(boards, groupId)
  const ids = new Set(own.map((b) => b.id))
  const inGroup = items.filter((i) => ids.has(i.boardId))
  const done = inGroup.filter((i) => i.done).length
  return { boards: own, todo: inGroup.length - done, done, total: inGroup.length }
}

/**
 * Boards sectioned by group for pickers: groups in order, then "Other".
 * Boards whose group was deleted fall into "Other".
 */
export function boardSections(boards: Board[], groups: Group[]): { group: Group | null; boards: Board[] }[] {
  const known = new Set(groups.map((g) => g.id))
  const sections: { group: Group | null; boards: Board[] }[] = groups
    .map((g) => ({ group: g as Group | null, boards: boardsInGroup(boards, g.id) }))
    .filter((s) => s.boards.length > 0)
  const other = boards.filter((b) => !b.groupId || !known.has(b.groupId))
  if (other.length) sections.push({ group: null, boards: other })
  return sections
}

/** The group a board sits in, if that group still exists. */
export const groupOf = (board: Board | undefined, groups: Group[]) =>
  board?.groupId ? groups.find((g) => g.id === board.groupId) : undefined
