import { addDays, dayKey, sameMonth, startOfDay } from './dates'
import type { Item } from './types'

export interface MonthSummary {
  /** Items saved in the month, newest first. */
  saved: Item[]
  /** Items saved in the month, keyed by day of month (1–31), newest first. */
  byDay: Map<number, Item[]>
  /** Boards that got at least one item this month. */
  boardCount: number
  /** To-do list items marked done during the month (whenever they were saved). */
  doneInMonth: number
  /** Of this month's saves, how many went to to-do lists, and how many of those are done now. */
  savedTracked: number
  savedAndDone: number
}

/** `tracked` is the items that count as to do or done (see trackedItems). */
export function summarizeMonth(items: Item[], tracked: Item[], monthStart: Date): MonthSummary {
  const saved = items
    .filter((i) => i.createdAt && sameMonth(i.createdAt, monthStart))
    .sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime())
  const byDay = new Map<number, Item[]>()
  for (const item of saved) {
    const day = item.createdAt!.getDate()
    byDay.set(day, [...(byDay.get(day) ?? []), item])
  }
  const savedTracked = tracked.filter((i) => i.createdAt && sameMonth(i.createdAt, monthStart))
  return {
    saved,
    byDay,
    boardCount: new Set(saved.map((i) => i.boardId)).size,
    doneInMonth: tracked.filter((i) => i.done && i.doneAt && sameMonth(i.doneAt, monthStart)).length,
    savedTracked: savedTracked.length,
    savedAndDone: savedTracked.filter((i) => i.done).length,
  }
}

/** Links saved on each of the last `days` days, oldest first, ending today. */
export function savedPerDay(items: Item[], days = 30, now = new Date()): Array<{ date: Date; count: number }> {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (item.createdAt) counts.set(dayKey(item.createdAt), (counts.get(dayKey(item.createdAt)) ?? 0) + 1)
  }
  const today = startOfDay(now)
  return Array.from({ length: days }, (_, k) => {
    const date = addDays(today, k - (days - 1))
    return { date, count: counts.get(dayKey(date)) ?? 0 }
  })
}

/** Board "To do" order: pinned first (most recently pinned on top), then newest saved. */
export function sortForBoard(items: Item[]): Item[] {
  const time = (d: Date | null) => d?.getTime() ?? 0
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    if (a.pinned) return time(b.pinnedAt) - time(a.pinnedAt)
    return time(b.createdAt) - time(a.createdAt)
  })
}

/** How often a link was opened. Before opens were counted Later only knew whether it had been: that is 1. */
export const opensOf = (item: Item): number => item.openCount ?? (item.opened ? 1 : 0)

/** "Most opened" order for collections: pinned first, then most opens, latest opened, newest saved. */
export function sortByOpens(items: Item[]): Item[] {
  const time = (d: Date | null) => d?.getTime() ?? 0
  const ordered = sortForBoard(items)
  return [
    ...ordered.filter((i) => i.pinned),
    ...ordered
      .filter((i) => !i.pinned)
      .sort((a, b) => opensOf(b) - opensOf(a) || time(b.lastOpenedAt) - time(a.lastOpenedAt)),
  ]
}

/** Items whose title (or link, when untitled), note and tags contain every word of the query. */
export function searchItems(items: Item[], query: string, titleOf: (item: Item) => string, tagText: (item: Item) => string): Item[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return items.filter((item) => {
    const haystack = `${titleOf(item)} ${item.note} ${tagText(item)}`.toLocaleLowerCase()
    return words.every((w) => haystack.includes(w))
  })
}
