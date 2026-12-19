import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import DeleteBoardSheet from '../components/DeleteBoardSheet'
import { IconBack, IconMore } from '../components/Icons'
import ItemCard from '../components/ItemCard'
import { useStore } from '../data/store'
import type { Source } from '../lib/types'

type Filter = 'all' | Source
const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'youtube_short', label: 'Shorts' },
]

type SheetKind = 'rename' | 'colour' | 'delete'

export default function BoardPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { boards, items, dataReady } = useStore()
  const [tab, setTab] = useState<'todo' | 'done'>(params.get('show') === 'done' ? 'done' : 'todo')
  const [filter, setFilter] = useState<Filter>('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [sheet, setSheet] = useState<SheetKind | null>(null)

  const board = boards.find((b) => b.id === id)
  if (!board) {
    return (
      <main className="screen">
        <div className="topbar">
          <Link to="/" className="round-btn knob" aria-label="Back to Home">
            <IconBack size={22} />
          </Link>
        </div>
        <p className="muted empty">{dataReady ? 'This board no longer exists.' : 'Loading…'}</p>
      </main>
    )
  }

  const boardItems = items.filter((i) => i.boardId === board.id)
  const doneCount = boardItems.filter((i) => i.done).length
  const visible = boardItems
    .filter((i) => i.done === (tab === 'done'))
    .filter((i) => filter === 'all' || i.source === filter)
  if (tab === 'done') visible.sort((a, b) => (b.doneAt?.getTime() ?? 0) - (a.doneAt?.getTime() ?? 0))

  const openSheet = (kind: SheetKind) => {
    setMenuOpen(false)
    setSheet(kind)
  }

  return (
    <main className="screen">
      <div className="topbar">
        <Link to="/" className="round-btn knob" aria-label="Back to Home">
          <IconBack size={22} />
        </Link>
        <div className="menu-wrap">
          <button
            type="button"
            className="round-btn knob"
            aria-label="Board options"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <IconMore size={22} />
          </button>
          {menuOpen && (
            <div className="menu raise" role="menu">
              <button role="menuitem" type="button" onClick={() => openSheet('rename')}>
                Rename
              </button>
              <button role="menuitem" type="button" onClick={() => openSheet('colour')}>
                Change colour
              </button>
              <button role="menuitem" type="button" className="menu-danger" onClick={() => openSheet('delete')}>
                Delete board
              </button>
            </div>
          )}
        </div>
      </div>

      <header className="board-header">
        <span className="board-dot" style={{ background: board.color }} aria-hidden="true" />
        <h1 className="screen-title">{board.name}</h1>
        <p className="muted">
          {doneCount} / {boardItems.length} done
        </p>
      </header>

      <div className="segmented well" role="tablist" aria-label="Show">
        {(['todo', 'done'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? 'segment knob' : 'segment'}
            onClick={() => setTab(t)}
          >
            {t === 'todo' ? `To do · ${boardItems.length - doneCount}` : `Done · ${doneCount}`}
          </button>
        ))}
      </div>

      <div className="chips" role="group" aria-label="Filter by source">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            className={filter === f.value ? 'chip ink' : 'chip knob'}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <section className="item-list" aria-label={tab === 'todo' ? 'To do' : 'Done'}>
        {visible.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
        {visible.length === 0 && (
          <p className="muted empty">
            {boardItems.length === 0
              ? 'Nothing here yet. Tap + to add a link.'
              : tab === 'todo'
                ? 'All done here.'
                : 'Nothing marked done yet.'}
          </p>
        )}
      </section>

      {(sheet === 'rename' || sheet === 'colour') && (
        <BoardFormSheet
          board={board}
          title={sheet === 'rename' ? 'Rename board' : 'Change colour'}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'delete' && (
        <DeleteBoardSheet board={board} onClose={() => setSheet(null)} onDeleted={() => navigate('/', { replace: true })} />
      )}
    </main>
  )
}
