import { tagsOf } from '../lib/tags'
import type { Board, Item } from '../lib/types'

/** A link's tags as small lime labels. */
export default function TagLabels({ item, board }: { item: Pick<Item, 'tagIds'>; board: Pick<Board, 'tags'> | undefined }) {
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
