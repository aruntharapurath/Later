import { isCollection, trackedItems } from './boards'
import type { Board, Group, Item } from './types'

export interface GroupStats {
  boards: Board[]
  /** To do, done and total cover the group's to-do lists only. */
  todo: number
  done: number
  total: number
  /** Every link, collections included. */
  links: number
  /** False when the group holds only collections, so there is nothing to tick off. */
  tracksDone: boolean
}

/** Boards in a group, in their saved order. */
export const boardsInGroup = (boards: Board[], groupId: string) =>
  boards.filter((b) => b.groupId === groupId)

/** Boards in no group are shown together as "Other", which looks like a group but can't be edited. */
export const OTHER_ID = 'other'
export const OTHER = { id: OTHER_ID, name: 'Other', icon: null }

export function otherBoards(boards: Board[], groups: Group[]): Board[] {
  const known = new Set(groups.map((g) => g.id))
  return boards.filter((b) => !b.groupId || !known.has(b.groupId))
}

/** What Home and the side menu list: every group, then Other if any board needs it. Empty when there are no groups. */
export function groupRows(boards: Board[], groups: Group[], items: Item[]) {
  const rows = groups.map((g) => ({ group: g as Pick<Group, 'id' | 'name' | 'icon'>, stats: groupStats(boards, items, g.id) }))
  const other = otherBoards(boards, groups)
  return groups.length && other.length ? [...rows, { group: OTHER, stats: statsFor(other, items) }] : rows
}

export const groupStats = (boards: Board[], items: Item[], groupId: string): GroupStats =>
  statsFor(boardsInGroup(boards, groupId), items)

export function statsFor(own: Board[], items: Item[]): GroupStats {
  const ids = new Set(own.map((b) => b.id))
  const inGroup = items.filter((i) => ids.has(i.boardId))
  const tracked = trackedItems(inGroup, own)
  const done = tracked.filter((i) => i.done).length
  return {
    boards: own,
    todo: tracked.length - done,
    done,
    total: tracked.length,
    links: inGroup.length,
    tracksDone: own.length === 0 || own.some((b) => !isCollection(b)),
  }
}

/**
 * Boards sectioned by group for pickers: groups in order, then "Other".
 * Boards whose group was deleted fall into "Other".
 */
export function boardSections(boards: Board[], groups: Group[]): { group: Group | null; boards: Board[] }[] {
  const sections: { group: Group | null; boards: Board[] }[] = groups
    .map((g) => ({ group: g as Group | null, boards: boardsInGroup(boards, g.id) }))
    .filter((s) => s.boards.length > 0)
  const other = otherBoards(boards, groups)
  if (other.length) sections.push({ group: null, boards: other })
  return sections
}

/** The group a board sits in, if that group still exists. */
export const groupOf = (board: Board | undefined, groups: Group[]) =>
  board?.groupId ? groups.find((g) => g.id === board.groupId) : undefined
