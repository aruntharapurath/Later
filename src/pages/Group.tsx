import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import { BoardTile, NewBoardTile } from '../components/BoardTile'
import EmptyState from '../components/EmptyState'
import GroupFormSheet, { DeleteGroupSheet } from '../components/GroupFormSheet'
import GroupBadge from '../components/GroupIcon'
import { IconBack, IconMore } from '../components/Icons'
import PageLink from '../components/PageLink'
import ShareSheet from '../components/ShareSheet'
import { useStore } from '../data/store'
import { OTHER, OTHER_ID, groupStats, otherBoards, statsFor } from '../lib/groups'
import { useArrive } from '../lib/motion'

type SheetKind = 'edit' | 'delete' | 'newBoard' | 'share'

/** A group's boards. Also shows the boards in no group, as "Other" (/group/other). */
export default function GroupPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { groups, boards, items, dataReady } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [sheet, setSheet] = useState<SheetKind | null>(null)

  const saved = groups.find((g) => g.id === id)
  const group = saved ?? (id === OTHER_ID ? OTHER : undefined)
  const grid = useArrive<HTMLElement>(`group/${id}`, dataReady && !!group)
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

  const stats = saved ? groupStats(boards, items, saved.id) : statsFor(otherBoards(boards, groups), items)
  const open = (kind: SheetKind) => {
    setMenuOpen(false)
    setSheet(kind)
  }

  return (
    <main className="screen">
      <div className="topbar">
        <PageLink kind="close" to="/" className="round-btn knob" aria-label="Back to Home">
          <IconBack size={20} />
        </PageLink>
        {saved && <div className="menu-wrap">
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
                <button role="menuitem" type="button" onClick={() => open('share')}>
                  Share group
                </button>
                <button role="menuitem" type="button" className="menu-danger" onClick={() => open('delete')}>
                  Delete group
                </button>
              </div>
            </>
          )}
        </div>}
      </div>

      <header className="board-header">
        <div className="board-header-text">
          <span className="board-kicker">
            <GroupBadge group={group} size={22} />
            {saved ? 'Group' : 'Not in a group'}
            {saved?.shareId && <span className="shared-mark">· Shared</span>}
          </span>
          <h1 className="screen-title">{group.name}</h1>
        </div>
        <p className="board-count">
          <span className="num">{stats.tracksDone ? stats.todo : stats.links}</span>
          <span className="muted">{stats.tracksDone ? 'to do' : stats.links === 1 ? 'link' : 'links'}</span>
        </p>
      </header>

      <section ref={grid} aria-label={`Boards in ${group.name}`} className="board-grid">
        {stats.boards.map((b) => (
          <BoardTile key={b.id} board={b} items={items} />
        ))}
        <NewBoardTile onClick={() => setSheet('newBoard')} />
      </section>

      {stats.boards.length === 0 && (
        <EmptyState title={saved ? 'No boards in this group yet' : 'Every board is in a group'}>
          {saved ? 'Create one here, or move a board in from its edit screen.' : 'Boards without a group show up here.'}
        </EmptyState>
      )}

      {sheet === 'edit' && saved && <GroupFormSheet group={saved} onClose={() => setSheet(null)} />}
      {sheet === 'share' && saved && <ShareSheet target={{ type: 'group', group: saved }} onClose={() => setSheet(null)} />}
      {sheet === 'delete' && saved && (
        <DeleteGroupSheet group={saved} onClose={() => setSheet(null)} onDeleted={() => navigate('/', { replace: true })} />
      )}
      {sheet === 'newBoard' && (
        <BoardFormSheet defaultGroupId={saved?.id} onClose={() => setSheet(null)} onCreated={(bid) => navigate(`/board/${bid}`)} />
      )}
    </main>
  )
}
