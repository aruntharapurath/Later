import { detectSource } from './links'
import { parseProfile, type Profile } from './friends'
import type { GroupStats } from './groups'
import { isCollection } from './boards'
import { BOARD_COLORS, type Board, type Item, type Tag } from './types'

/** Also in firestore.rules. Counts the owner, everyone on the board, and invitations nobody has answered. */
export const PLACES = 10

/** What a board made with friends has on top of an ordinary one. */
export interface Together {
  ownerId: string
  memberIds: string[]
  invitedIds: string[]
  /** Invitation links nobody has used yet. */
  linkIds: string[]
  /** The link used last, so whoever sent it can see it worked. */
  lastLink: string | null
  /** Names and characters of the members and the people invited. */
  people: Record<string, Profile>
}
export type TogetherBoard = Board & { together: Together }

/** How far you are on one board. */
export interface Counts {
  total: number
  done: number
  doneThisWeek: number
}

export const placesTaken = (t: Together): number => t.memberIds.length + t.invitedIds.length + t.linkIds.length

/** "You", their name, or a stand-in for someone who is no longer on the board. */
export const nameOn = (t: Together, uid: string, me: string | undefined): string =>
  uid === me ? 'you' : (t.people[uid]?.name ?? 'someone who left')

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [])
const tagList = (value: unknown): Tag[] =>
  Array.isArray(value) ? value.filter((t) => typeof t?.id === 'string' && typeof t?.name === 'string').map((t) => ({ id: t.id, name: t.name })) : []

/** Other people write these too, so everything is checked. */
export function parseTogether(id: string, d: Record<string, unknown>, createdAt: Date | null): TogetherBoard {
  const people = d.people && typeof d.people === 'object' ? (d.people as Record<string, Record<string, unknown>>) : {}
  return {
    id,
    name: typeof d.name === 'string' ? d.name : '',
    color: BOARD_COLORS[0],
    order: 0,
    groupId: null,
    kind: d.kind === 'collection' ? 'collection' : 'todo',
    tags: tagList(d.tags),
    shareId: null,
    createdAt,
    together: {
      ownerId: String(d.ownerId ?? ''),
      memberIds: strings(d.memberIds),
      invitedIds: strings(d.invitedIds),
      linkIds: strings(d.linkIds),
      lastLink: typeof d.lastLink === 'string' ? d.lastLink : null,
      people: Object.fromEntries(Object.entries(people).map(([uid, p]) => [uid, parseProfile(p)])),
    },
  }
}

export interface Opened {
  at: Date | null
  count: number
}

/** A link on a board together as an ordinary link, with your own tick. Null when its address isn't a web address. */
export function parseTogetherItem(
  id: string,
  boardId: string,
  d: Record<string, unknown>,
  uid: string,
  date: (value: unknown) => Date | null,
  opened: Opened | undefined,
): Item | null {
  const url = typeof d.url === 'string' ? d.url : ''
  if (!/^https?:\/\//i.test(url)) return null
  const doneBy = (d.doneBy ?? {}) as Record<string, unknown>
  return {
    id,
    url,
    source: detectSource(url),
    title: typeof d.title === 'string' ? d.title : '',
    note: typeof d.note === 'string' ? d.note : '',
    boardId,
    tagIds: strings(d.tagIds),
    done: uid in doneBy,
    doneAt: date(doneBy[uid]),
    opened: !!opened,
    lastOpenedAt: opened?.at ?? null,
    openCount: opened?.count ?? 0,
    pinned: false,
    pinnedAt: null,
    createdAt: date(d.createdAt),
    updatedAt: date(d.updatedAt),
    addedBy: typeof d.addedBy === 'string' ? d.addedBy : undefined,
  }
}

export function countsOf(items: Item[], weekStart: Date): Counts {
  const done = items.filter((i) => i.done)
  return { total: items.length, done: done.length, doneThisWeek: done.filter((i) => i.doneAt && i.doneAt >= weekStart).length }
}

/** The same totals a group has, for the Together row. */
export function togetherStats(boards: TogetherBoard[], counts: Record<string, Counts>): GroupStats {
  const sum = (list: TogetherBoard[], key: keyof Counts) => list.reduce((n, b) => n + (counts[b.id]?.[key] ?? 0), 0)
  const lists = boards.filter((b) => !isCollection(b))
  const total = sum(lists, 'total')
  const done = sum(lists, 'done')
  return { boards, todo: Math.max(0, total - done), done, total, links: sum(boards, 'total'), tracksDone: lists.length > 0 }
}
