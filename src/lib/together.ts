import { detectSource } from './links'
import { parseProfile, type Profile } from './friends'
import type { GroupStats } from './groups'
import { isCollection } from './boards'
import { addDays, dayKey, startOfWeek } from './dates'
import { BOARD_COLORS, type Board, type Group, type GroupIconKey, type Item, type Tag } from './types'
import { GROUP_ICON_KEYS } from '../components/GroupIcon'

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
  /** When people joined, for the weekly streak. Missing for whoever made the board. */
  joined: Record<string, Date | null>
  /** Names and characters of the members and the people invited. */
  people: Record<string, Profile>
  /** Boards in a group together only: the group, whose people these are, and who made the board. */
  groupId?: string
  createdBy?: string
}
export type TogetherBoard = Board & { together: Together }
/** A group made with friends. Everyone in it is on all its boards. */
export type TogetherGroup = Pick<Group, 'id' | 'name' | 'icon' | 'createdAt'> & { together: Together }
/** What people are invited to: a single board, or a group. */
export type Shared = TogetherBoard | TogetherGroup
export const isGroup = (s: Shared): s is TogetherGroup => 'icon' in s
export const wordFor = (s: Shared): 'group' | 'board' => (isGroup(s) ? 'group' : 'board')
export const sharedPath = (id: string, group: boolean): string => (group ? `/together/group/${id}` : `/together/${id}`)
/** May rename and delete the board, and delete any link on it. */
export const manages = (t: Together, uid: string | undefined): boolean => !!uid && (t.ownerId === uid || t.createdBy === uid)

/** How far you are on one board. */
export interface Counts {
  total: number
  done: number
  doneThisWeek: number
}

export const placesTaken = (t: Together): number => t.memberIds.length + t.invitedIds.length + t.linkIds.length

export const boardCount = (n: number): string => `${n} ${n === 1 ? 'board' : 'boards'}`

/** "You", their name, or a stand-in for someone who is no longer on the board. */
export const nameOn = (t: Together, uid: string, me: string | undefined): string =>
  uid === me ? 'you' : (t.people[uid]?.name ?? 'someone who left')

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((x) => typeof x === 'string') : [])
const tagList = (value: unknown): Tag[] =>
  Array.isArray(value) ? value.filter((t) => typeof t?.id === 'string' && typeof t?.name === 'string').map((t) => ({ id: t.id, name: t.name })) : []

type ToDate = (value: unknown) => Date | null

// Other people write these too, so everything is checked.
function parsePeople(d: Record<string, unknown>, date: ToDate): Together {
  const people = d.people && typeof d.people === 'object' ? (d.people as Record<string, Record<string, unknown>>) : {}
  return {
    ownerId: String(d.ownerId ?? ''),
    memberIds: strings(d.memberIds),
    invitedIds: strings(d.invitedIds),
    linkIds: strings(d.linkIds),
    lastLink: typeof d.lastLink === 'string' ? d.lastLink : null,
    joined: Object.fromEntries(Object.entries((d.joined ?? {}) as Record<string, unknown>).map(([uid, at]) => [uid, date(at)])),
    people: Object.fromEntries(Object.entries(people).map(([uid, p]) => [uid, parseProfile(p)])),
  }
}

function parseBoard(id: string, d: Record<string, unknown>, date: ToDate, together: Together): TogetherBoard {
  return {
    id,
    name: typeof d.name === 'string' ? d.name : '',
    color: BOARD_COLORS[0],
    order: 0,
    groupId: null,
    kind: d.kind === 'collection' ? 'collection' : 'todo',
    tags: tagList(d.tags),
    shareId: null,
    createdAt: date(d.createdAt),
    together,
  }
}

export const parseTogether = (id: string, d: Record<string, unknown>, date: ToDate): Shared =>
  d.type === 'group'
    ? {
        id,
        name: typeof d.name === 'string' ? d.name : '',
        icon: GROUP_ICON_KEYS.includes(d.icon as GroupIconKey) ? (d.icon as GroupIconKey) : null,
        createdAt: date(d.createdAt),
        together: parsePeople(d, date),
      }
    : parseBoard(id, d, date, parsePeople(d, date))

/** A board in a group: the people are the group's. */
export const parseGroupBoard = (id: string, d: Record<string, unknown>, date: ToDate, group: TogetherGroup): TogetherBoard =>
  parseBoard(id, d, date, { ...group.together, groupId: group.id, createdBy: typeof d.createdBy === 'string' ? d.createdBy : undefined })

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
    doneBy: Object.fromEntries(Object.entries(doneBy).map(([who, at]) => [who, date(at)])),
    everyone: strings(d.everyone),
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
  return { boards, todo: Math.max(0, total - done), done, total, links: sum(boards, 'total'), tracksDone: boards.length === 0 || lists.length > 0 }
}

/** Groups made with friends, as Home and the side menu list them. */
export const togetherRows = ({ ready, groups, boards, counts }: { ready: boolean; groups: TogetherGroup[]; boards: TogetherBoard[]; counts: Record<string, Counts> }) =>
  groups.map((group) => {
    const own = boards.filter((b) => b.together.groupId === group.id)
    return { group, stats: togetherStats(own, counts), to: sharedPath(group.id, true), pending: !ready || own.some((b) => !counts[b.id]) }
  })

/* Done together. */

/** Members who finished a link, the first one first. */
export const finishersOf = (item: Item, t: Together): string[] =>
  t.memberIds.filter((uid) => t.people[uid] && uid in (item.doneBy ?? {})).sort((a, b) => (item.doneBy![a]?.getTime() ?? 0) - (item.doneBy![b]?.getTime() ?? 0))

/** Every member there is now has finished it. */
export const allFinished = (item: Item, t: Together): boolean => t.memberIds.length > 1 && t.memberIds.every((uid) => uid in (item.doneBy ?? {}))

/** Everyone who was on the board at the time had finished it, and none of them took it back. */
export const wasFinished = (item: Item): boolean => (item.everyone?.length ?? 0) > 1 && item.everyone!.every((uid) => uid in (item.doneBy ?? {}))

/** "Alex", "Alex and you" or "Alex and 3 others". */
export function namesOf(t: Together, uids: string[], me: string | undefined): string {
  const [first, second] = uids.map((uid) => nameOn(t, uid, me))
  return uids.length > 2 ? `${first} and ${uids.length - 1} others` : [first, second].filter(Boolean).join(' and ')
}

export interface Streak {
  /** Weeks in a row, with this one once it counts. */
  weeks: number
  /** Who finished a link this week. */
  thisWeek: string[]
  /** How many more people this week needs. 0 when it counts. */
  needed: number
}

export function streakOf(items: Item[], t: Together, now = new Date()): Streak {
  const byWeek = new Map<string, Set<string>>()
  for (const item of items)
    for (const [uid, at] of Object.entries(item.doneBy ?? {})) {
      if (!at) continue
      const week = dayKey(startOfWeek(at))
      byWeek.set(week, (byWeek.get(week) ?? new Set()).add(uid))
    }
  const neededIn = (week: Date): number => {
    const did = byWeek.get(dayKey(week)) ?? new Set<string>()
    // Half of whoever was there when the week began, or joined in since. People who have left still count for the weeks they helped with.
    const there = new Set([...did, ...t.memberIds.filter((uid) => !t.joined[uid] || t.joined[uid] <= week)])
    return Math.max(0, Math.max(2, Math.ceil(there.size / 2)) - did.size)
  }
  const current = startOfWeek(now)
  const needed = neededIn(current)
  let weeks = needed ? 0 : 1
  // Ends at the first week without enough ticks: a week nobody finished anything in always needs two.
  for (let week = addDays(current, -7); neededIn(week) === 0; week = addDays(week, -7)) weeks++
  const did = byWeek.get(dayKey(current)) ?? new Set()
  return { weeks, thisWeek: t.memberIds.filter((uid) => did.has(uid)), needed }
}
