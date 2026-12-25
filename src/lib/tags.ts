import type { Board, Item, Tag } from './types'

export const TAG_MAX = 24

/** Tag names are compared without case, within one board. */
export const tagKey = (name: string) => name.trim().toLocaleLowerCase()

export const tagNameTaken = (board: Board, name: string, exceptId?: string) =>
  board.tags.some((t) => t.id !== exceptId && tagKey(t.name) === tagKey(name))

/** A link's tags, in the board's order. Ids of deleted tags are ignored. */
export const tagsOf = (item: Pick<Item, 'tagIds'>, board: Pick<Board, 'tags'> | undefined): Tag[] =>
  board && item.tagIds.length ? board.tags.filter((t) => item.tagIds.includes(t.id)) : []

/** Moving a link: keep the tags whose names also exist on the new board. */
export function moveTagIds(tagIds: string[], from: Board | undefined, to: Board | undefined): string[] {
  if (!from || !to) return []
  if (from.id === to.id) return tagIds
  const names = new Set(from.tags.filter((t) => tagIds.includes(t.id)).map((t) => tagKey(t.name)))
  return to.tags.filter((t) => names.has(tagKey(t.name))).map((t) => t.id)
}

/** Most used first (over the whole board, so the order doesn't jump while filtering). */
export function tagsByUse(board: Pick<Board, 'tags'>, boardItems: Pick<Item, 'tagIds'>[]): Tag[] {
  const uses = new Map(board.tags.map((t) => [t.id, boardItems.filter((i) => i.tagIds.includes(t.id)).length]))
  return [...board.tags].sort((a, b) => uses.get(b.id)! - uses.get(a.id)!)
}

/** Whole words, lower case, without a final "s", so "hip" and "Hips" match. */
const words = (text: string) =>
  text
    .toLocaleLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => (w.length > 2 ? w.replace(/s$/, '') : w))

/** Tags whose name appears in the title. */
export function suggestTags(title: string, tags: Tag[]): Tag[] {
  const inTitle = ` ${words(title).join(' ')} `
  return tags.filter((t) => {
    const name = words(t.name).join(' ')
    return name !== '' && inTitle.includes(` ${name} `)
  })
}
