import { isCollection } from '../lib/boards'
import type { Counts, TogetherBoard } from '../lib/together'
import Faces from './Faces'
import { IconArrow } from './Icons'
import PageLink from './PageLink'
import Track from './Track'

/** A board made with friends. In a group everyone is on every board, so only single boards show who. */
export default function TogetherTile({ board, counts }: { board: TogetherBoard; counts: Counts | undefined }) {
  const collection = isCollection(board)
  const n = counts ? (collection ? counts.total : counts.total - counts.done) : null
  return (
    <PageLink kind="open" to={`/together/${board.id}`} className="board-tile raise">
      <span className="tile-top">
        <span className="tile-name">{board.name}</span>
        <span className="well tile-arrow" aria-hidden="true">
          <IconArrow size={14} />
        </span>
      </span>
      {!board.together.groupId && <Faces together={board.together} size={26} />}
      <span className="tile-count">
        <span className="num tile-number">{n ?? '–'}</span>
        <span className="muted small">{!collection ? 'to do' : n === 1 ? 'link' : 'links'}</span>
      </span>
      {!collection && counts && <Track pct={counts.total ? (counts.done / counts.total) * 100 : 0} label={`${counts.done} of ${counts.total} done`} />}
    </PageLink>
  )
}
