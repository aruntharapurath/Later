import { Link } from 'react-router-dom'
import type { Board, Item } from '../lib/types'
import { IconArrow, IconPlus } from './Icons'

/** Square board tile used on Home ("Other boards") and on group pages. */
export function BoardTile({ board, items }: { board: Board; items: Item[] }) {
  const boardItems = items.filter((i) => i.boardId === board.id)
  const done = boardItems.filter((i) => i.done).length
  const pct = boardItems.length ? (done / boardItems.length) * 100 : 0
  return (
    <Link to={`/board/${board.id}`} className="board-tile raise">
      <span className="tile-top">
        <span className="knob dot-knob" aria-hidden="true">
          <span className="board-dot ringed" style={{ background: board.color, color: board.color }} />
        </span>
        <span className="well tile-arrow" aria-hidden="true">
          <IconArrow size={14} />
        </span>
      </span>
      <span className="tile-count">
        <span className="num tile-number">{boardItems.length - done}</span>
        <span className="muted small">to do</span>
      </span>
      <span className="tile-bottom">
        <span className="tile-name">{board.name}</span>
        <span className="track well" aria-label={`${done} of ${boardItems.length} done`}>
          <span className="track-fill" style={{ width: `${pct}%`, background: board.color }} />
        </span>
      </span>
    </Link>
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
