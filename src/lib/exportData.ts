import { dayKey } from './dates'
import { opensOf } from './stats'
import { tagsOf } from './tags'
import type { Board, Group, Item } from './types'

const iso = (d: Date | null) => (d ? d.toISOString() : null)

/** Everything you saved, as readable JSON. */
export function buildExport(boards: Board[], items: Item[], groups: Group[] = []): string {
  return JSON.stringify(
    {
      app: 'Later',
      exportedAt: new Date().toISOString(),
      groups: groups.map((g) => ({ id: g.id, name: g.name, color: g.color, icon: g.icon, order: g.order, createdAt: iso(g.createdAt) })),
      boards: boards.map((b) => ({
        id: b.id,
        name: b.name,
        color: b.color,
        kind: b.kind,
        tags: b.tags,
        order: b.order,
        groupId: b.groupId,
        group: groups.find((g) => g.id === b.groupId)?.name ?? null,
        createdAt: iso(b.createdAt),
      })),
      items: items.map((i) => ({
        id: i.id,
        url: i.url,
        source: i.source,
        title: i.title,
        note: i.note,
        boardId: i.boardId,
        board: boards.find((b) => b.id === i.boardId)?.name ?? null,
        tagIds: i.tagIds,
        tags: tagsOf(i, boards.find((b) => b.id === i.boardId)).map((t) => t.name),
        done: i.done,
        doneAt: iso(i.doneAt),
        opened: i.opened,
        lastOpenedAt: iso(i.lastOpenedAt),
        openCount: opensOf(i),
        pinned: i.pinned,
        createdAt: iso(i.createdAt),
        updatedAt: iso(i.updatedAt),
      })),
    },
    null,
    2,
  )
}

export function downloadExport(boards: Board[], items: Item[], groups: Group[] = []): void {
  const blob = new Blob([buildExport(boards, items, groups)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `later-export-${dayKey(new Date())}.json`
  document.body.append(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
