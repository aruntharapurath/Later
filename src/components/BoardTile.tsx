import { isCollection } from '../lib/boards'
import type { Board, Item } from '../lib/types'
import { IconArrow, IconPlus } from './Icons'
import PageLink from './PageLink'
import Track from './Track'

/** Square board tile used on group pages, and on Home until there are groups. */
export function BoardTile({ board, items }: { board: Board; items: Item[] }) {
  const boardItems = items.filter((i) => i.boardId === board.id)
  const done = boardItems.filter((i) => i.done).length
  const collection = isCollection(board)
  const pct = boardItems.length ? (done / boardItems.length) * 100 : 0
  return (
    <PageLink kind="open" to={`/board/${board.id}`} className="board-tile raise">
      <span className="tile-top">
        <span className="tile-name">{board.name}</span>
        <span className="well tile-arrow" aria-hidden="true">
          <IconArrow size={14} />
        </span>
      </span>
      <span className="tile-count">
        <span className="num tile-number">{collection ? boardItems.length : boardItems.length - done}</span>
        <span className="muted small">{!collection ? 'to do' : boardItems.length === 1 ? 'link' : 'links'}</span>
      </span>
      {!collection && (
        <Track pct={pct} label={`${done} of ${boardItems.length} done`} />
      )}
    </PageLink>
  )
}

export function NewBoardTile({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="board-tile board-tile-new" onClick={onClick}>
      <span className="round-btn knob" aria-hidden="true">
        <IconPlus size={20} />
      </span>
      New board
    </button>
  )
}
