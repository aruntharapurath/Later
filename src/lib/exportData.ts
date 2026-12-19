import { dayKey } from './dates'
import type { Board, Item } from './types'

const iso = (d: Date | null) => (d ? d.toISOString() : null)

/** Everything you saved, as readable JSON. */
export function buildExport(boards: Board[], items: Item[]): string {
  return JSON.stringify(
    {
      app: 'Later',
      exportedAt: new Date().toISOString(),
      boards: boards.map((b) => ({ id: b.id, name: b.name, color: b.color, order: b.order, createdAt: iso(b.createdAt) })),
      items: items.map((i) => ({
        id: i.id,
        url: i.url,
        source: i.source,
        title: i.title,
        note: i.note,
        boardId: i.boardId,
        board: boards.find((b) => b.id === i.boardId)?.name ?? null,
        done: i.done,
        doneAt: iso(i.doneAt),
        opened: i.opened,
        lastOpenedAt: iso(i.lastOpenedAt),
        pinned: i.pinned,
        createdAt: iso(i.createdAt),
        updatedAt: iso(i.updatedAt),
      })),
    },
    null,
    2,
  )
}

export function downloadExport(boards: Board[], items: Item[]): void {
  const blob = new Blob([buildExport(boards, items)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `later-export-${dayKey(new Date())}.json`
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
