import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import DeleteBoardSheet from '../components/DeleteBoardSheet'
import EmptyState from '../components/EmptyState'
import { IconBack, IconCheck, IconDown, IconMore, IconPlus } from '../components/Icons'
import ItemCard from '../components/ItemCard'
import TagsSheet from '../components/TagsSheet'
import { useStore } from '../data/store'
import { isCollection } from '../lib/boards'
import { readBoardView, saveBoardView, type BoardView } from '../lib/boardView'
import { groupOf } from '../lib/groups'
import { sortForBoard } from '../lib/stats'
import { tagsByUse, tagsOf } from '../lib/tags'
import { GROUP_COLORS, type Source } from '../lib/types'

type Filter = 'all' | Source
const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'youtube_short', label: 'Shorts' },
  // Everything else: articles, PDFs, any other site.
  { value: 'other', label: 'Others' },
]

type SheetKind = 'edit' | 'delete' | 'tags'

const NO_TAG = 'none'

export default function BoardPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { boards, groups, items, dataReady } = useStore()
  const [tab, setTab] = useState<'todo' | 'done'>(params.get('show') === 'done' ? 'done' : 'todo')
  const [filter, setFilter] = useState<Filter>('all')
  const [tagId, setTagId] = useState<string | null>(null)
  const [view, setView] = useState<BoardView>(() => readBoardView(id ?? ''))
  const [sourceOpen, setSourceOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [sheet, setSheet] = useState<SheetKind | null>(null)

  const board = boards.find((b) => b.id === id)
  if (!board) {
    return (
      <main className="screen">
        <div className="topbar">
          <Link to="/" className="round-btn knob" aria-label="Back to Home">
            <IconBack size={20} />
          </Link>
        </div>
        {dataReady ? (
          <EmptyState title="This board no longer exists">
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

  const boardItems = items.filter((i) => i.boardId === board.id)
  const doneCount = boardItems.filter((i) => i.done).length
  // A collection is one list: each link keeps its done value, but nothing here uses it.
  const collection = isCollection(board)
  const showDone = !collection && tab === 'done'
  const inTab = collection ? boardItems : boardItems.filter((i) => i.done === showDone)
  const filtered = inTab.filter((i) => filter === 'all' || i.source === filter)
  const sorted =
    showDone
      ? filtered.sort((a, b) => (b.doneAt?.getTime() ?? 0) - (a.doneAt?.getTime() ?? 0))
      : sortForBoard(filtered)

  // Tags: chips filter the list, or Group by tag splits it into sections. Never both.
  const tags = tagsByUse(board, boardItems)
  const hasTags = tags.length > 0
  const grouped = hasTags && view.grouped
  const activeTag = grouped ? undefined : tags.find((t) => t.id === tagId)
  const withTag = (t: string) => sorted.filter((i) => i.tagIds.includes(t))
  const visible = activeTag ? withTag(activeTag.id) : sorted
  const sections = grouped
    ? [
        ...tags.map((t) => ({ id: t.id, name: t.name, items: withTag(t.id) })),
        { id: NO_TAG, name: 'No tag', items: sorted.filter((i) => tagsOf(i, board).length === 0) },
      ].filter((s) => s.items.length > 0)
    : []
  // Until you open or close one, the first section is open.
  const openIds = view.open ?? sections.slice(0, 1).map((s) => s.id)
  const changeView = (next: BoardView) => {
    setView(next)
    saveBoardView(board.id, next)
  }
  const toggleSection = (sid: string) =>
    changeView({ ...view, open: openIds.includes(sid) ? openIds.filter((x) => x !== sid) : [...openIds, sid] })

  const group = groupOf(board, groups)
  const backTo = group ? `/group/${group.id}` : '/'

  const filterLabel = filter === 'all' ? 'All sources' : FILTERS.find((f) => f.value === filter)!.label

  const openSheet = (kind: SheetKind) => {
    setMenuOpen(false)
    setSheet(kind)
  }

  const emptyState = () => {
    if (boardItems.length === 0)
      return (
        <EmptyState title="Nothing saved here yet">
          Share a reel or video to Later, or{' '}
          <Link to={`/save?board=${board.id}`} className="text-link">
            add a link
          </Link>
          .
        </EmptyState>
      )
    if (activeTag) return <EmptyState title={`Nothing in ${activeTag.name} here`}>Pick another tag{filter !== 'all' ? ' or source' : ''}.</EmptyState>
    if (inTab.length > 0) return <EmptyState title="No links from this source">Pick another filter.</EmptyState>
    if (tab === 'todo') return <EmptyState title="All done here">Everything on this board is ticked off.</EmptyState>
    return <EmptyState title="Nothing done yet">Tick a link when you’ve watched or read it.</EmptyState>
  }

  return (
    <main className="screen">
      <div className="topbar">
        <Link to={backTo} className="round-btn knob" aria-label={group ? `Back to ${group.name}` : 'Back to Home'}>
          <IconBack size={20} />
        </Link>
        <div className="menu-wrap">
          <button
            type="button"
            className="round-btn knob"
            aria-label="Board options"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <IconMore size={20} />
          </button>
          {menuOpen && (
            <>
              <div className="menu-scrim" onClick={() => setMenuOpen(false)} />
              <div className="menu raise" role="menu">
                <button role="menuitem" type="button" onClick={() => openSheet('edit')}>
                  Edit board
                </button>
                <button role="menuitem" type="button" onClick={() => openSheet('tags')}>
                  {hasTags ? 'Manage tags' : 'Add tags'}
                </button>
                <button role="menuitem" type="button" className="menu-danger" onClick={() => openSheet('delete')}>
                  Delete board
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <header className="board-header">
        <div className="board-header-text">
          <span className="board-kicker">
            <span className="board-dot ringed small" style={{ background: board.color, color: board.color }} aria-hidden="true" />
            {group ? (
              <>
                <Link to={backTo} className="kicker-link" style={{ color: GROUP_COLORS[group.color].text }}>
                  {group.name}
                </Link>
                <span aria-hidden="true">›</span> Board
              </>
            ) : (
              'Board'
            )}
          </span>
          <h1 className="screen-title">{board.name}</h1>
        </div>
        <p className="board-count">
          <span className="num">{collection ? boardItems.length : doneCount}</span>
          <span className="muted">{!collection ? `/ ${boardItems.length} done` : boardItems.length === 1 ? 'link' : 'links'}</span>
        </p>
      </header>

      {!collection && (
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
      )}

      {hasTags ? (
        <>
          {!grouped && (
            <div className="tag-scroll" role="group" aria-label="Filter by tag">
              <button type="button" aria-pressed={!activeTag} className={activeTag ? 'chip chip-sm well' : 'chip chip-sm ink'} onClick={() => setTagId(null)}>
                All <span className="chip-count">{sorted.length}</span>
              </button>
              {tags.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={activeTag?.id === t.id}
                  className={activeTag?.id === t.id ? 'chip chip-sm ink' : 'chip chip-sm well'}
                  onClick={() => setTagId(activeTag?.id === t.id ? null : t.id)}
                >
                  {t.name} <span className="chip-count">{withTag(t.id).length}</span>
                </button>
              ))}
              <button type="button" className="chip chip-sm chip-dashed chip-icon" aria-label="Add a tag" onClick={() => openSheet('tags')}>
                <IconPlus size={16} />
              </button>
            </div>
          )}
          <div className="view-row">
            <button
              type="button"
              role="switch"
              aria-checked={grouped}
              className={grouped ? 'chip chip-sm ink' : 'chip chip-sm knob'}
              onClick={() => changeView({ ...view, grouped: !grouped })}
            >
              {grouped && <IconCheck size={14} />}
              Group by tag
            </button>
            <div className="menu-wrap">
              <button
                type="button"
                className={filter === 'all' ? 'chip chip-sm knob' : 'chip chip-sm ink'}
                aria-label={`Source: ${filterLabel}`}
                aria-expanded={sourceOpen}
                onClick={() => setSourceOpen((o) => !o)}
              >
                {filterLabel}
                <IconDown size={14} />
              </button>
              {sourceOpen && (
                <>
                  <div className="menu-scrim" onClick={() => setSourceOpen(false)} />
                  <div className="menu raise source-menu" role="menu">
                    {FILTERS.map((f) => (
                      <button
                        key={f.value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={filter === f.value}
                        onClick={() => {
                          setFilter(f.value)
                          setSourceOpen(false)
                        }}
                      >
                        {f.value === 'all' ? 'All sources' : f.label}
                        {filter === f.value && <IconCheck size={16} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="chips source-chips" role="group" aria-label="Filter by source">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              className={filter === f.value ? 'chip chip-sm ink' : 'chip chip-sm well'}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      <section className="item-list" aria-label={collection ? 'Links' : showDone ? 'Done' : 'To do'}>
        {grouped
          ? sections.map((s) => {
              const open = openIds.includes(s.id)
              return (
                <div key={s.id} className="tag-section">
                  <button type="button" className="tag-section-head" aria-expanded={open} onClick={() => toggleSection(s.id)}>
                    <IconDown size={18} />
                    <span className="tag-section-name">{s.name}</span>
                    <span className="well tag-section-count">{s.items.length}</span>
                  </button>
                  {open && s.items.map((item) => <ItemCard key={item.id} item={item} />)}
                </div>
              )
            })
          : visible.map((item) => <ItemCard key={item.id} item={item} />)}
        {visible.length === 0 && emptyState()}
        {visible.length > 0 && <p className="muted small hint">Long-press a link to edit, move or delete it.</p>}
      </section>

      {sheet === 'edit' && <BoardFormSheet board={board} onClose={() => setSheet(null)} />}
      {sheet === 'tags' && <TagsSheet board={board} onClose={() => setSheet(null)} />}
      {sheet === 'delete' && (
        <DeleteBoardSheet board={board} onClose={() => setSheet(null)} onDeleted={() => navigate(backTo, { replace: true })} />
      )}
    </main>
  )
}
