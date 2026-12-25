import { useState } from 'react'
import { Link, useMatch, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import DeleteBoardSheet from '../components/DeleteBoardSheet'
import Faces from '../components/Faces'
import { Cheers, StreakCard } from '../components/DoneTogether'
import EmptyState from '../components/EmptyState'
import { IconBack, IconCheck, IconDown, IconMore, IconPeople, IconPlus, IconSort } from '../components/Icons'
import ChipMenu from '../components/ChipMenu'
import GroupBadge from '../components/GroupIcon'
import ItemCard from '../components/ItemCard'
import ShareSheet from '../components/ShareSheet'
import PageLink from '../components/PageLink'
import Track from '../components/Track'
import TagsSheet from '../components/TagsSheet'
import { DeleteTogetherSheet, EditTogetherSheet, LeaveSheet, PeopleSheet } from '../components/TogetherSheets'
import { useStore } from '../data/store'
import { useTogether } from '../data/together'
import { isCollection, linkCount } from '../lib/boards'
import { readBoardView, saveBoardView, type BoardSort, type BoardView } from '../lib/boardView'
import { OTHER, groupOf } from '../lib/groups'
import { useArrive } from '../lib/motion'
import { useMoment } from '../lib/useMoment'
import { sortByOpens, sortForBoard } from '../lib/stats'
import { tagsByUse, tagsOf } from '../lib/tags'
import { isChristmas } from '../lib/theme'
import { manages, sharedPath, type TogetherBoard } from '../lib/together'
import type { Source } from '../lib/types'

type Filter = 'all' | Source
const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'youtube_short', label: 'Shorts' },
  // Everything else: articles, PDFs, any other site.
  { value: 'other', label: 'Others' },
]

type SheetKind = 'edit' | 'delete' | 'tags' | 'share' | 'people' | 'leave'

const NO_TAG = 'none'

const SORTS: { value: BoardSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'opened', label: 'Most opened' },
]

function NoBoard({ together }: { together: boolean }) {
  const { ready } = useTogether()
  const { dataReady } = useStore()
  const waited = useMoment()
  const gone = together ? ready && waited : dataReady
  const home = together ? '/together' : '/'
  return (
    <main className="screen">
      <div className="topbar">
        <Link to={home} className="round-btn knob" aria-label={together ? 'Back to Together' : 'Back to Home'}>
          <IconBack size={20} />
        </Link>
      </div>
      {gone ? (
        <EmptyState title={together ? 'You can’t open this board' : 'This board no longer exists'}>
          {together && 'It was deleted, or you’re not on it.'}
          <Link to={home} className="btn knob">
            {together ? 'Back to Together' : 'Back to Home'}
          </Link>
        </EmptyState>
      ) : (
        <p className="muted empty">Loading…</p>
      )}
    </main>
  )
}

export default function BoardPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user, boards, groups, items, dataReady } = useStore()
  const inTogether = !!useMatch('/together/:id')
  const { groups: sharedGroups } = useTogether()
  const [tab, setTab] = useState<'todo' | 'done'>(params.get('show') === 'done' ? 'done' : 'todo')
  const [filter, setFilter] = useState<Filter>('all')
  const [tagId, setTagId] = useState<string | null>(null)
  const [view, setView] = useState<BoardView>(() => readBoardView(id ?? ''))
  const [menuOpen, setMenuOpen] = useState(false)
  const [sheet, setSheet] = useState<SheetKind | null>(null)

  const board = boards.find((b) => b.id === id)
  const list = useArrive<HTMLElement>(`board/${id}`, dataReady && !!board)
  if (!board) return <NoBoard together={inTogether} />

  const boardItems = items.filter((i) => i.boardId === board.id)
  const doneCount = boardItems.filter((i) => i.done).length
  // A collection is one list: each link keeps its done value, but nothing here uses it.
  const collection = isCollection(board)
  const showDone = !collection && tab === 'done'
  const inTab = collection ? boardItems : boardItems.filter((i) => i.done === showDone)
  const filtered = inTab.filter((i) => filter === 'all' || i.source === filter)
  const byOpens = collection && view.sort === 'opened'
  const sorted = showDone
    ? filtered.sort((a, b) => (b.doneAt?.getTime() ?? 0) - (a.doneAt?.getTime() ?? 0))
    : byOpens
      ? sortByOpens(filtered)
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

  // With groups in use, a board outside them is reached through "Other". Without any, straight from Home.
  const shared = board.together ? (board as TogetherBoard) : null
  // A board in a group has the group's people, so inviting and leaving happen there.
  const sharedGroup = sharedGroups.find((g) => g.id === shared?.together.groupId)
  const owner = !!shared && manages(shared.together, user?.uid)
  const group = shared ? undefined : (groupOf(board, groups) ?? (groups.length ? OTHER : undefined))
  const backTo = shared ? (sharedGroup ? sharedPath(sharedGroup.id, true) : '/together') : group ? `/group/${group.id}` : '/'

  const filterLabel = filter === 'all' ? 'All sources' : FILTERS.find((f) => f.value === filter)!.label

  // Links on a to-do list are opened once and ticked off, so only collections can sort by opens.
  const canSort = collection && boardItems.length > 1
  const sortMenu = (iconOnly: boolean) => (
    <ChipMenu name="Sort" value={view.sort} options={SORTS} active={byOpens} iconOnly={iconOnly} onChange={(sort) => changeView({ ...view, sort })}>
      <IconSort size={16} />
      {!iconOnly && SORTS.find((s) => s.value === view.sort)!.label}
    </ChipMenu>
  )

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
        <PageLink kind="close" to={backTo} className="round-btn knob" aria-label={shared ? `Back to ${sharedGroup?.name ?? 'Together'}` : group ? `Back to ${group.name}` : 'Back to Home'}>
          <IconBack size={20} />
        </PageLink>
        <div className="topbar-end">
          {shared && (
            <button type="button" className="faces-btn" aria-label={`People on this board: ${shared.together.memberIds.length}`} onClick={() => openSheet('people')}>
              <Faces together={shared.together} />
            </button>
          )}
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
                  {shared && (
                    <button role="menuitem" type="button" onClick={() => openSheet('people')}>
                      People
                    </button>
                  )}
                  {(!shared || owner) && (
                    <button role="menuitem" type="button" onClick={() => openSheet('edit')}>
                      Edit board
                    </button>
                  )}
                  <button role="menuitem" type="button" onClick={() => openSheet('tags')}>
                    {hasTags ? 'Manage tags' : 'Add tags'}
                  </button>
                  {!shared && (
                    <button role="menuitem" type="button" onClick={() => openSheet('share')}>
                      Share board
                    </button>
                  )}
                  {shared && !sharedGroup && (
                    <button role="menuitem" type="button" className={owner ? undefined : 'menu-danger'} onClick={() => openSheet('leave')}>
                      Leave board
                    </button>
                  )}
                  {(!shared || owner) && (
                    <button role="menuitem" type="button" className="menu-danger" onClick={() => openSheet('delete')}>
                      Delete board
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <header className="board-header">
        <div className="board-header-text">
          <span className="board-kicker">
            {group && <GroupBadge group={group} size={22} />}
            {shared ? (
              <>
                {sharedGroup ? <GroupBadge group={sharedGroup} size={22} /> : <IconPeople size={18} />}
                <PageLink kind="close" to={backTo} className="kicker-link">
                  {sharedGroup?.name ?? 'Together'}
                </PageLink>
                <span aria-hidden="true">›</span> Board
              </>
            ) : group ? (
              <>
                <PageLink kind="close" to={backTo} className="kicker-link">
                  {group.name}
                </PageLink>
                <span aria-hidden="true">›</span> Board
              </>
            ) : (
              'Board'
            )}
            {board.shareId && <span className="shared-mark">· Shared</span>}
          </span>
          <h1 className="screen-title">{board.name}</h1>
        </div>
        <p className="board-count">
          <span className="num">{collection ? boardItems.length : doneCount}</span>
          <span className="muted">{!collection ? `/ ${boardItems.length} done` : boardItems.length === 1 ? 'link' : 'links'}</span>
        </p>
      </header>

      {/* One bulb for each link, or ten where that would be too few or too many. */}
      {isChristmas() && !collection && boardItems.length > 0 && (
        <Track pct={(doneCount / boardItems.length) * 100} bulbs={boardItems.length >= 4 && boardItems.length <= 12 ? boardItems.length : 10} className="lights-big" />
      )}

      {shared && !collection && shared.together.memberIds.length > 1 && boardItems.length > 0 && (
        <>
          <Cheers board={shared} items={boardItems} />
          <StreakCard items={boardItems} together={shared.together} />
        </>
      )}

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
              <button type="button" aria-pressed={!activeTag} className={activeTag ? 'chip chip-sm knob' : 'chip chip-sm ink'} onClick={() => setTagId(null)}>
                All <span className="chip-count">{sorted.length}</span>
              </button>
              {tags.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={activeTag?.id === t.id}
                  className={activeTag?.id === t.id ? 'chip chip-sm ink' : 'chip chip-sm knob'}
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
            <div className="view-menus">
              {canSort && sortMenu(true)}
              <ChipMenu
                name="Source"
                value={filter}
                options={FILTERS.map((f) => (f.value === 'all' ? { ...f, label: 'All sources' } : f))}
                active={filter !== 'all'}
                onChange={setFilter}
              >
                {filterLabel}
                <IconDown size={14} />
              </ChipMenu>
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
              className={filter === f.value ? 'chip chip-sm ink' : 'chip chip-sm knob'}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
      {!hasTags && canSort && <div className="view-row">{sortMenu(false)}</div>}

      <section ref={list} className="item-list" aria-label={collection ? 'Links' : showDone ? 'Done' : 'To do'}>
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
                  {open && s.items.map((item) => <ItemCard key={item.id} item={item} leaves />)}
                </div>
              )
            })
          : visible.map((item) => <ItemCard key={item.id} item={item} leaves />)}
        {visible.length === 0 && emptyState()}
        {visible.length > 0 && <p className="muted small hint"><span className="touch-only">Long-press a link to {shared ? 'edit or delete' : 'edit, move or delete'} it.</span><span className="mouse-only">Point at a link and use the pencil to {shared ? 'edit or delete' : 'edit, move or delete'} it.</span></p>}
      </section>

      {shared && sheet === 'edit' && <EditTogetherSheet board={shared} onClose={() => setSheet(null)} />}
      {shared && sheet === 'people' && <PeopleSheet shared={sharedGroup ?? shared} onClose={() => setSheet(null)} />}
      {shared && sheet === 'leave' && <LeaveSheet shared={shared} onClose={() => setSheet(null)} onLeft={() => navigate(backTo, { replace: true })} />}
      {shared && sheet === 'delete' && (
        <DeleteTogetherSheet shared={shared} inside={boardItems.length ? linkCount(boardItems.length) : null} onClose={() => setSheet(null)} onDeleted={() => navigate(backTo, { replace: true })} />
      )}
      {!shared && sheet === 'edit' && <BoardFormSheet board={board} onClose={() => setSheet(null)} />}
      {sheet === 'tags' && <TagsSheet board={board} onClose={() => setSheet(null)} />}
      {!shared && sheet === 'share' && <ShareSheet target={{ type: 'board', board }} onClose={() => setSheet(null)} />}
      {!shared && sheet === 'delete' && (
        <DeleteBoardSheet board={board} onClose={() => setSheet(null)} onDeleted={() => navigate(backTo, { replace: true })} />
      )}
    </main>
  )
}
