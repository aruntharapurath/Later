import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { NewBoardTile } from '../components/BoardTile'
import EmptyState from '../components/EmptyState'
import Faces from '../components/Faces'
import GroupBadge from '../components/GroupIcon'
import { IconBack, IconMore } from '../components/Icons'
import PageLink from '../components/PageLink'
import { DeleteTogetherSheet, EditTogetherGroupSheet, LeaveSheet, NewTogetherSheet, PeopleSheet } from '../components/TogetherSheets'
import TogetherTile from '../components/TogetherTile'
import { useStore } from '../data/store'
import { useTogether, useTogetherCounts } from '../data/together'
import { useArrive } from '../lib/motion'
import { boardCount, togetherRows } from '../lib/together'
import { useMoment } from '../lib/useMoment'

type SheetKind = 'people' | 'edit' | 'newBoard' | 'leave' | 'delete'

/** A group made with friends (/together/group/:id). Everyone in it is on all its boards. */
export default function TogetherGroupPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useStore()
  const together = useTogether()
  useTogetherCounts()
  const waited = useMoment()
  const [menuOpen, setMenuOpen] = useState(false)
  const [sheet, setSheet] = useState<SheetKind | null>(null)
  const row = togetherRows(together).find((r) => r.group.id === id)
  const grid = useArrive<HTMLElement>(`together/${id}`, together.ready && !!row)

  if (!row) {
    return (
      <main className="screen">
        <div className="topbar">
          <Link to="/" className="round-btn knob" aria-label="Back to Home">
            <IconBack size={20} />
          </Link>
        </div>
        {together.ready && waited ? (
          <EmptyState title="You can’t open this group">
            It was deleted, or you’re not in it.
            <Link to="/" className="btn knob">
              Back to Home
            </Link>
          </EmptyState>
        ) : (
          <p className="muted empty">Loading…</p>
        )}
      </main>
    )
  }

  const { group, stats, pending } = row
  const owner = group.together.ownerId === user?.uid
  const count = stats.tracksDone ? stats.todo : stats.links
  const goHome = () => navigate('/', { replace: true })
  const open = (kind: SheetKind) => {
    setMenuOpen(false)
    setSheet(kind)
  }
  const item = (kind: SheetKind, label: string, danger = false) => (
    <button role="menuitem" type="button" className={danger ? 'menu-danger' : undefined} onClick={() => open(kind)}>
      {label}
    </button>
  )
  const close = () => setSheet(null)

  return (
    <main className="screen">
      <div className="topbar">
        <PageLink kind="close" to="/" className="round-btn knob" aria-label="Back to Home">
          <IconBack size={20} />
        </PageLink>
        <div className="topbar-end">
          <button type="button" className="faces-btn" aria-label={`People in this group: ${group.together.memberIds.length}`} onClick={() => open('people')}>
            <Faces together={group.together} />
          </button>
          <div className="menu-wrap">
            <button type="button" className="round-btn knob" aria-label="Group options" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              <IconMore size={20} />
            </button>
            {menuOpen && (
              <>
                <div className="menu-scrim" onClick={() => setMenuOpen(false)} />
                <div className="menu raise" role="menu">
                  {item('people', 'People')}
                  {owner && item('edit', 'Edit group')}
                  {item('newBoard', 'New board here')}
                  {item('leave', 'Leave group', !owner)}
                  {owner && item('delete', 'Delete group', true)}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <header className="board-header">
        <div className="board-header-text">
          <span className="board-kicker">
            <GroupBadge group={group} size={22} /> Group with friends
          </span>
          <h1 className="screen-title">{group.name}</h1>
        </div>
        <p className="board-count">
          <span className="num">{pending ? '–' : count}</span>
          <span className="muted">{stats.tracksDone ? 'to do' : count === 1 ? 'link' : 'links'}</span>
        </p>
      </header>

      <section ref={grid} aria-label={`Boards in ${group.name}`} className="board-grid">
        {together.boards
          .filter((b) => b.together.groupId === group.id)
          .map((b) => (
            <TogetherTile key={b.id} board={b} counts={together.counts[b.id]} />
          ))}
        <NewBoardTile onClick={() => setSheet('newBoard')} />
      </section>
      {together.ready && stats.boards.length === 0 ? (
        <EmptyState title="No boards in this group yet">Anyone here can add one, empty or as a copy of their own.</EmptyState>
      ) : (
        <p className="muted small hint">Anyone here can add a board.</p>
      )}

      {sheet === 'people' && <PeopleSheet shared={group} onClose={close} />}
      {sheet === 'edit' && <EditTogetherGroupSheet group={group} onClose={close} />}
      {sheet === 'newBoard' && <NewTogetherSheet group={group} onClose={close} onCreated={(bid) => navigate(`/together/${bid}`)} />}
      {sheet === 'leave' && <LeaveSheet shared={group} onClose={close} onLeft={goHome} />}
      {sheet === 'delete' && (
        <DeleteTogetherSheet shared={group} inside={stats.boards.length ? `${boardCount(stats.boards.length)} with all their links` : null} onClose={close} onDeleted={goHome} />
      )}
    </main>
  )
}
