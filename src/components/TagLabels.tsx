import { tagsOf } from '../lib/tags'
import type { Board, Item } from '../lib/types'

/** A link's tags as small labels in the board's colour. */
export default function TagLabels({ item, board }: { item: Item; board: Board | undefined }) {
  const tags = tagsOf(item, board)
  if (!board || tags.length === 0) return null
  return (
    <p className="tag-labels" style={{ color: board.color }}>
      <span className="sr-only">Tags:</span>
      {tags.map((t) => (
        <span key={t.id} className="tag-label">
          <span>{t.name}</span>
        </span>
      ))}
    </p>
  )
}
