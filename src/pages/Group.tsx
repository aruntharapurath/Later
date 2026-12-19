import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import { BoardTile, NewBoardTile } from '../components/BoardTile'
import EmptyState from '../components/EmptyState'
import GroupFormSheet, { DeleteGroupSheet } from '../components/GroupFormSheet'
import GroupBadge from '../components/GroupIcon'
import { IconBack, IconMore } from '../components/Icons'
import { useStore } from '../data/store'
import { groupStats } from '../lib/groups'
import { GROUP_COLORS } from '../lib/types'

type SheetKind = 'edit' | 'delete' | 'newBoard'

/** A group's boards, two per row. */
export default function GroupPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { groups, boards, items, dataReady } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [sheet, setSheet] = useState<SheetKind | null>(null)

  const group = groups.find((g) => g.id === id)
  if (!group) {
    return (
      <main className="screen">
        <div className="topbar">
          <Link to="/" className="round-btn knob" aria-label="Back to Home">
            <IconBack size={20} />
          </Link>
        </div>
        {dataReady ? (
          <EmptyState title="This group no longer exists">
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

  const c = GROUP_COLORS[group.color]
  const stats = groupStats(boards, items, group.id)
  const open = (kind: SheetKind) => {
    setMenuOpen(false)
    setSheet(kind)
  }

  return (
    <main className="screen">
      <div className="topbar">
        <Link to="/" className="round-btn knob" aria-label="Back to Home">
          <IconBack size={20} />
        </Link>
        <div className="menu-wrap">
          <button
            type="button"
            className="round-btn knob"
            aria-label="Group options"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <IconMore size={20} />
          </button>
          {menuOpen && (
            <>
              <div className="menu-scrim" onClick={() => setMenuOpen(false)} />
              <div className="menu raise" role="menu">
                <button role="menuitem" type="button" onClick={() => open('edit')}>
                  Edit group
                </button>
                <button role="menuitem" type="button" onClick={() => open('newBoard')}>
                  New board here
                </button>
                <button role="menuitem" type="button" className="menu-danger" onClick={() => open('delete')}>
                  Delete group
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <header className="board-header">
        <div className="board-header-text">
          <span className="board-kicker">
            <GroupBadge group={group} size={22} />
            Group
          </span>
          <h1 className="screen-title" style={{ color: c.text }}>
            {group.name}
          </h1>
        </div>
        <p className="board-count">
          <span className="num">{stats.tracksDone ? stats.todo : stats.links}</span>
          <span className="muted">{stats.tracksDone ? 'to do' : stats.links === 1 ? 'link' : 'links'}</span>
        </p>
      </header>

      <section aria-label={`Boards in ${group.name}`} className="board-grid">
        {stats.boards.map((b) => (
          <BoardTile key={b.id} board={b} items={items} />
        ))}
        <NewBoardTile onClick={() => setSheet('newBoard')} />
      </section>

      {stats.boards.length === 0 && (
        <EmptyState title="No boards in this group yet">
          Create one here, or move a board in from its edit screen.
        </EmptyState>
      )}

      {sheet === 'edit' && <GroupFormSheet group={group} onClose={() => setSheet(null)} />}
      {sheet === 'delete' && (
        <DeleteGroupSheet group={group} onClose={() => setSheet(null)} onDeleted={() => navigate('/', { replace: true })} />
      )}
      {sheet === 'newBoard' && (
        <BoardFormSheet defaultGroupId={group.id} onClose={() => setSheet(null)} onCreated={(bid) => navigate(`/board/${bid}`)} />
      )}
    </main>
  )
}
