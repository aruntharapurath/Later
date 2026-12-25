import { GROUP_ICON_KEYS } from '../components/GroupIcon'
import { HOSTING_DOMAINS } from '../firebase'
import { linkCount } from './boards'
import { boardsInGroup } from './groups'
import { detectSource, normalizeUrl } from './links'
import { sortForBoard } from './stats'
import type { Board, BoardKind, Group, GroupIconKey, Item, Source, Tag } from './types'

export interface SharedLink {
  url: string
  title: string
  note: string
  tagIds: string[]
}

/** One board's contents, with nothing about who shared it or what they've done. */
export interface SharedContent {
  name: string
  kind: BoardKind
  tags: Tag[]
  links: SharedLink[]
}

/** What a shared link opens: a copy of a board, or of a group with its boards. */
export type SharedBoard = SharedContent & { type: 'board'; withNotes: boolean }
export interface SharedGroup {
  type: 'group'
  name: string
  icon: GroupIconKey | null
  withNotes: boolean
  boards: SharedContent[]
}
export type Shared = SharedBoard | SharedGroup

/** Your own board or group that a share is made from. */
export type ShareTarget = { type: 'board'; board: Board } | { type: 'group'; group: Group }

/** Also in firestore.rules. */
export const SHARE_MAX = 1000

/** Always the short address, even when shared from the old one. */
export const shareUrl = (id: string) => {
  const { hostname, origin } = window.location
  return `${HOSTING_DOMAINS.includes(hostname) ? `https://${HOSTING_DOMAINS[0]}` : origin}/shared/${id}`
}

/** The shared boards: one, or a group's. */
export const sharedBoards = (s: Shared): SharedContent[] => (s.type === 'group' ? s.boards : [s])

const contentOf = (board: Board, items: Item[], withNotes: boolean) => ({
  name: board.name,
  kind: board.kind,
  tags: board.tags,
  links: sortForBoard(items.filter((i) => i.boardId === board.id)).map((i) => ({
    url: i.url,
    title: i.title,
    note: withNotes ? i.note : '',
    tagIds: i.tagIds,
  })),
})

/** The board or group as it would be shared now. Only the fields listed here ever leave your account. */
export function buildShare(target: ShareTarget, boards: Board[], items: Item[], withNotes: boolean): Shared {
  if (target.type === 'board') return parseShare({ type: 'board', withNotes, ...contentOf(target.board, items, withNotes) })
  const { name, icon, id } = target.group
  // Empty boards would only be clutter for whoever opens it.
  const own = boardsInGroup(boards, id).map((b) => contentOf(b, items, withNotes)).filter((b) => b.links.length)
  return parseShare({ type: 'group', name, icon, withNotes, boards: own })
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((x) => x && typeof x === 'object') : [])

function parseContent(d: Record<string, unknown>, maxLinks: number): SharedContent {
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
    links: list(d.links).slice(0, maxLinks).flatMap((l) => {
      const url = normalizeUrl(text(l.url, 4000))
      if (!url) return []
      const tagIds = Array.isArray(l.tagIds) ? [...new Set(l.tagIds)].filter((t): t is string => known.has(t)) : []
      return [{ url, title: text(l.title, 500), note: text(l.note, 5000), tagIds }]
    }),
  }
}

/** Reads a share. Someone else may have written it, so everything is checked and only web links are kept. */
export function parseShare(d: Record<string, unknown>): Shared {
  const withNotes = d.withNotes === true
  if (d.type !== 'group') return { type: 'board', withNotes, ...parseContent(d, SHARE_MAX) }
  let left = SHARE_MAX
  const boards = list(d.boards)
    .slice(0, 100)
    .map((b) => {
      const board = parseContent(b, left)
      left -= board.links.length
      return board
    })
    .filter((b) => b.links.length)
  return {
    type: 'group',
    name: text(d.name, 100) || 'Shared group',
    icon: GROUP_ICON_KEYS.find((key) => key === d.icon) ?? null,
    withNotes,
    boards,
  }
}

export const sharedSource = (link: SharedLink): Source => detectSource(link.url)

/** The same share with its notes added (taken from `full`) or removed. Nothing else changes. */
export function setShareNotes(shared: Shared, full: Shared, withNotes: boolean): Shared {
  // Boards are matched by name. For one renamed since, any note on the same link will do.
  const notes = new Map<string, string>()
  for (const b of sharedBoards(full)) for (const l of b.links) notes.set(`${b.name}\n${l.url}`, l.note).set(l.url, l.note)
  const change = <T extends SharedContent>(b: T): T => ({
    ...b,
    links: b.links.map((l) => ({ ...l, note: withNotes ? (notes.get(`${b.name}\n${l.url}`) ?? notes.get(l.url) ?? '') : '' })),
  })
  return shared.type === 'group' ? { ...shared, withNotes, boards: shared.boards.map(change) } : { ...change(shared), withNotes }
}

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
export const boardCount = (n: number) => plural(n, 'board')
export const tagCount = (n: number) => plural(n, 'tag')

/** What an update would change in the shared copy, or null when it is up to date. */
export function shareChanges(shared: Shared, now: Shared): string | null {
  if (JSON.stringify(shared) === JSON.stringify(now)) return null
  const count = (from: Set<string>, to: Set<string>) => [...to].filter((x) => !from.has(x)).length
  const names = (s: Shared) => new Set(s.type === 'group' ? s.boards.map((b) => b.name) : [])
  const [oldNames, newNames] = [names(shared), names(now)]
  // Links of a board that came or went are already covered by the board itself.
  const links = (s: Shared) =>
    new Set(
      sharedBoards(s)
        .filter((b) => s.type === 'board' || (oldNames.has(b.name) && newNames.has(b.name)))
        .flatMap((b) => b.links.map((l) => (s.type === 'group' ? `${b.name}\n${l.url}` : l.url))),
    )
  const [before, after] = [links(shared), links(now)]
  const parts = [
    [count(oldNames, newNames), boardCount, 'added'],
    [count(newNames, oldNames), boardCount, 'removed'],
    [count(before, after), linkCount, 'added'],
    [count(after, before), linkCount, 'removed'],
  ] as const
  const said = parts.filter(([n]) => n).map(([n, name, what]) => `${name(n)} ${what}`)
  return said.length ? `${said.join(', ')} since you shared` : 'Changed since you shared'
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

/** A free name for each board, also avoiding each other. */
export function freeNames(names: string[], taken: (name: string) => boolean): string[] {
  const used = new Set<string>()
  return names.map((name) => {
    const free = freeName(name, (n) => taken(n) || used.has(n.toLocaleLowerCase()))
    used.add(free.toLocaleLowerCase())
    return free
  })
}
