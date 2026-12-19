import { tagsOf } from '../lib/tags'
import type { Board, Item } from '../lib/types'

/** A link's tags as small lime labels. */
export default function TagLabels({ item, board }: { item: Item; board: Board | undefined }) {
  const tags = tagsOf(item, board)
  if (tags.length === 0) return null
  return (
    <p className="tag-labels">
      <span className="sr-only">Tags:</span>
      {tags.map((t) => (
        <span key={t.id} className="tag-label">
          {t.name}
        </span>
      ))}
    </p>
  )
}
