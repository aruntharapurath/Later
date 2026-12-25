import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import BoardInvitations from '../components/BoardInvitations'
import { NewBoardTile } from '../components/BoardTile'
import EmptyState from '../components/EmptyState'
import Faces from '../components/Faces'
import { IconArrow, IconBack, IconPeople } from '../components/Icons'
import PageLink from '../components/PageLink'
import { NewTogetherSheet } from '../components/TogetherSheets'
import Track from '../components/Track'
import { useTogether, useTogetherCounts } from '../data/together'
import { isCollection } from '../lib/boards'
import { useArrive } from '../lib/motion'
import { togetherStats, type Counts, type TogetherBoard } from '../lib/together'

function Tile({ board, counts }: { board: TogetherBoard; counts: Counts | undefined }) {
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
      <Faces together={board.together} size={26} />
      <span className="tile-count">
        <span className="num tile-number">{n ?? '–'}</span>
        <span className="muted small">{!collection ? 'to do' : n === 1 ? 'link' : 'links'}</span>
      </span>
      {!collection && counts && <Track pct={counts.total ? (counts.done / counts.total) * 100 : 0} label={`${counts.done} of ${counts.total} done`} />}
    </PageLink>
  )
}

/** The boards made with friends (/together). Looks like a group. */
export default function TogetherPage() {
  const { boards, counts, ready } = useTogether()
  useTogetherCounts()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState(params.get('new') === '1')
  const grid = useArrive<HTMLElement>('together', ready)
  const stats = togetherStats(boards, counts)
  const n = stats.tracksDone ? stats.todo : stats.links

  const close = () => {
    setCreating(false)
    if (params.has('new')) setParams({}, { replace: true })
  }

  return (
    <main className="screen">
      <div className="topbar">
        <PageLink kind="close" to="/" className="round-btn knob" aria-label="Back to Home">
          <IconBack size={20} />
        </PageLink>
      </div>
      <header className="board-header">
        <div className="board-header-text">
          <span className="board-kicker">
            <IconPeople size={18} /> With friends
          </span>
          <h1 className="screen-title">Together</h1>
        </div>
        {boards.length > 0 && (
          <p className="board-count">
            <span className="num">{n}</span>
            <span className="muted">{stats.tracksDone ? 'to do' : n === 1 ? 'link' : 'links'}</span>
          </p>
        )}
      </header>

      <BoardInvitations />

      <section ref={grid} aria-label="Boards together" className="board-grid">
        {boards.map((b) => (
          <Tile key={b.id} board={b} counts={counts[b.id]} />
        ))}
        <NewBoardTile onClick={() => setCreating(true)} />
      </section>

      {ready && boards.length === 0 && (
        <EmptyState title="No boards together yet">Make one and invite friends. Everyone adds links, and each ticks off their own.</EmptyState>
      )}
      {creating && <NewTogetherSheet onClose={close} onCreated={(id) => navigate(`/together/${id}`, { replace: params.has('new') })} />}
    </main>
  )
}
