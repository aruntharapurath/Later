import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import BoardInvitations from '../components/BoardInvitations'
import { NewBoardTile } from '../components/BoardTile'
import EmptyState from '../components/EmptyState'
import GroupRow from '../components/GroupRow'
import { IconBack, IconPeople, IconPlus } from '../components/Icons'
import PageLink from '../components/PageLink'
import { NewTogetherGroupSheet, NewTogetherSheet } from '../components/TogetherSheets'
import TogetherTile from '../components/TogetherTile'
import { useTogether, useTogetherCounts } from '../data/together'
import { useArrive } from '../lib/motion'
import { sharedPath, togetherRows, togetherStats } from '../lib/together'

/** The single boards made with friends, like a group, and the groups made with them (/together). */
export default function TogetherPage() {
  const together = useTogether()
  const { singles: boards, counts, ready } = together
  useTogetherCounts()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState<'board' | 'group' | null>(params.get('new') === '1' ? 'board' : params.get('new') === 'group' ? 'group' : null)
  const grid = useArrive<HTMLElement>('together', ready)
  const stats = togetherStats(boards, counts)
  const groups = togetherRows(together)
  const n = stats.tracksDone ? stats.todo : stats.links

  const close = () => {
    setCreating(null)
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

      {groups.length > 0 && (
        <>
          <h2 className="section-title">Groups</h2>
          <section aria-label="Groups together" className="group-list">
            {groups.map(({ group, ...row }) => (
              <GroupRow key={group.id} group={group} together={group.together} {...row} />
            ))}
          </section>
          <h2 className="section-title">Boards</h2>
        </>
      )}

      <section ref={grid} aria-label="Boards together" className="board-grid">
        {boards.map((b) => (
          <TogetherTile key={b.id} board={b} counts={counts[b.id]} />
        ))}
        <NewBoardTile onClick={() => setCreating('board')} />
      </section>

      {ready && boards.length === 0 && groups.length === 0 && (
        <EmptyState title="No boards together yet">Make one and invite friends. Everyone adds links, and each ticks off their own.</EmptyState>
      )}
      <button type="button" className="group-row-new" onClick={() => setCreating('group')}>
        <IconPlus size={18} /> New group together
      </button>
      {creating === 'group' && <NewTogetherGroupSheet onClose={close} onCreated={(id) => navigate(sharedPath(id, true), { replace: params.has('new') })} />}
      {creating === 'board' && <NewTogetherSheet onClose={close} onCreated={(id) => navigate(`/together/${id}`, { replace: params.has('new') })} />}
    </main>
  )
}
