import { HOSTING_DOMAINS } from '../firebase'
import { linkCount } from './boards'
import { detectSource, normalizeUrl } from './links'
import { sortForBoard } from './stats'
import type { Board, BoardKind, Item, Source, Tag } from './types'

export interface SharedLink {
  url: string
  title: string
  note: string
  tagIds: string[]
}

/** What a shared link opens: a copy of a board, with nothing about who shared it or what they've done. */
export interface SharedBoard {
  name: string
  kind: BoardKind
  tags: Tag[]
  withNotes: boolean
  links: SharedLink[]
}

/** Also in firestore.rules. */
export const SHARE_MAX = 1000

/** Always the short address, even when shared from the old one. */
export const shareUrl = (id: string) => {
  const { hostname, origin } = window.location
  return `${HOSTING_DOMAINS.includes(hostname) ? `https://${HOSTING_DOMAINS[0]}` : origin}/shared/${id}`
}

/** The board as it would be shared now. Only the fields listed here ever leave your account. */
export function buildShare(board: Board, items: Item[], withNotes: boolean): SharedBoard {
  const links = sortForBoard(items.filter((i) => i.boardId === board.id))
  return parseShare({
    name: board.name,
    kind: board.kind,
    tags: board.tags,
    withNotes,
    links: links.map((i) => ({ url: i.url, title: i.title, note: withNotes ? i.note : '', tagIds: i.tagIds })),
  })
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((x) => x && typeof x === 'object') : [])

/** Reads a shared board. Someone else may have written it, so everything is checked and only web links are kept. */
export function parseShare(d: Record<string, unknown>): SharedBoard {
  const tags: Tag[] = []
  for (const t of list(d.tags).slice(0, 200)) {
    const tag = { id: text(t.id, 60), name: text(t.name, 60) }
    if (tag.id && tag.name && !tags.some((x) => x.id === tag.id)) tags.push(tag)
  }
  const known = new Set(tags.map((t) => t.id))
  return {
    name: text(d.name, 100) || 'Shared board',
    kind: d.kind === 'collection' ? 'collection' : 'todo',
    tags,
    withNotes: d.withNotes === true,
    links: list(d.links).slice(0, SHARE_MAX).flatMap((l) => {
      const url = normalizeUrl(text(l.url, 4000))
      if (!url) return []
      const tagIds = Array.isArray(l.tagIds) ? [...new Set(l.tagIds)].filter((t): t is string => known.has(t)) : []
      return [{ url, title: text(l.title, 500), note: text(l.note, 5000), tagIds }]
    }),
  }
}

export const sharedSource = (link: SharedLink): Source => detectSource(link.url)

/** What an update would change in the shared copy, or null when it is up to date. */
export function shareChanges(shared: SharedBoard, now: SharedBoard): string | null {
  if (JSON.stringify(shared) === JSON.stringify(now)) return null
  const urls = (b: SharedBoard) => new Set(b.links.map((l) => l.url))
  const before = urls(shared)
  const after = urls(now)
  const added = [...after].filter((u) => !before.has(u)).length
  const removed = [...before].filter((u) => !after.has(u)).length
  const parts = [added && `${linkCount(added)} added`, removed && `${linkCount(removed)} removed`].filter(Boolean)
  return parts.length ? `${parts.join(', ')} since you shared` : 'Changed since you shared'
}

/** "Japan", or "Japan 2" when there is already a Japan. */
export function freeName(name: string, taken: (name: string) => boolean): string {
  const base = name.slice(0, 40).trim()
  if (!taken(base)) return base
  for (let n = 2; ; n++) {
    const next = `${base.slice(0, 40 - `${n}`.length - 1).trim()} ${n}`
    if (!taken(next)) return next
  }
}
