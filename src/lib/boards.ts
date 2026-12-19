import type { Board, Item } from './types'

/** Collections have no To do / Done: their links are kept to come back to. */
export const isCollection = (board: Board | undefined) => board?.kind === 'collection'

/** Links that count as to do or done: everything except links in collections. */
export function trackedItems(items: Item[], boards: Board[]): Item[] {
  const collections = new Set(boards.filter(isCollection).map((b) => b.id))
  return collections.size ? items.filter((i) => !collections.has(i.boardId)) : items
}

export const linkCount = (n: number) => `${n} ${n === 1 ? 'link' : 'links'}`
