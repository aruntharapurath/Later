import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BoardInvitations from '../components/BoardInvitations'
import BoardFormSheet from '../components/BoardFormSheet'
import { BoardTile, NewBoardTile } from '../components/BoardTile'
import GroupFormSheet from '../components/GroupFormSheet'
import GroupRow from '../components/GroupRow'
import EmptyState from '../components/EmptyState'
import { IconArrow, IconClose, IconPeople, IconPlus, IconSearch } from '../components/Icons'
import Festive from '../components/Festive'
import ItemCard from '../components/ItemCard'
import { useStore } from '../data/store'
import { useTogether, useTogetherCounts } from '../data/together'
import { trackedItems } from '../lib/boards'
import { formatDayMonth, startOfWeek } from '../lib/dates'
import { useOnline } from '../lib/device'
import { extractUrl, normalizeUrl, shortUrl } from '../lib/links'
import { groupRows } from '../lib/groups'
import { clearDrop, markArrived, peekDrop, playDrop, useArrive } from '../lib/motion'
import { savedPerDay, searchItems } from '../lib/stats'
import { tagsOf } from '../lib/tags'
import { togetherRows, togetherStats } from '../lib/together'
import { toggleTheme } from '../lib/theme'
import type { Item } from '../lib/types'

const dateLabel = () =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date())

const titleOf = (item: Item) => item.title || shortUrl(item.url)

/** Bars of links saved per day over the last 30 days; today in lime. */
function SavedStrip({ items }: { items: Item[] }) {
  const days = useMemo(() => savedPerDay(items, 30), [items])
  const max = Math.max(1, ...days.map((d) => d.count))
  const total = days.reduce((sum, d) => sum + d.count, 0)
  return (
    <div className="strip-wrap">
      <div className="strip" role="img" aria-label={`${total} links saved in the last 30 days`}>
        {days.map(({ date, count }, i) => (
          <span
            key={i}
            className={['bar', count ? '' : 'bar-empty', i === days.length - 1 ? 'bar-today' : ''].join(' ')}
            style={{ height: count ? `${24 + (count / max) * 76}%` : undefined }}
            title={`${formatDayMonth(date)}: ${count} saved`}
          />
        ))}
      </div>
      <div className="strip-axis" aria-hidden="true">
        <span>{formatDayMonth(days[0].date)}</span>
        <span>Saved per day</span>
        <span>Today</span>
      </div>
    </div>
  )
}

export default function Home() {
  const { boards, groups, items, dataReady } = useStore()
  const [creating, setCreating] = useState(false)
  const [creatingGroup, setCreatingGroup] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const online = useOnline()

  const tracked = trackedItems(items, boards)
  const together = useTogether()
  useTogetherCounts()
  const shared = togetherStats(together.boards, together.counts)
  const singles = togetherStats(together.singles, together.counts)
  const todo = tracked.filter((i) => !i.done).length + shared.todo
  const weekStart = startOfWeek()
  const doneThisWeek = tracked.filter((i) => i.done && i.doneAt && i.doneAt >= weekStart).length + shared.boards.reduce((n, b) => n + (together.counts[b.id]?.doneThisWeek ?? 0), 0)
  const boardById = useMemo(() => new Map(boards.map((b) => [b.id, b])), [boards])
  const results = useMemo(
    () => searchItems(items, query, titleOf, (i) => tagsOf(i, boardById.get(i.boardId)).map((t) => t.name).join(' ')),
    [items, query, boardById],
  )
  const searching = searchOpen && query.trim() !== ''

  // Desktop: Ctrl/Cmd+V anywhere on Home with a link on the clipboard opens the save page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, [contenteditable="true"]')) return
      const text = e.clipboardData?.getData('text') ?? ''
      const url = extractUrl(text) ?? (/^\S+\.\S+$/.test(text.trim()) ? normalizeUrl(text) : null)
      if (!url) return
      e.preventDefault()
      navigate(`/save?url=${encodeURIComponent(url)}`)
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [navigate])

  // Coming from the Save page: the new link drops into its group.
  const [drop, setDrop] = useState(peekDrop)
  useLayoutEffect(() => {
    if (!drop) return
    clearDrop()
    markArrived('home')
    return playDrop(drop, () => setDrop(null))
  }, [drop])

  const list = useArrive<HTMLElement>('home', dataReady && boards.length > 0 && !drop)

  const sharedGroups = togetherRows(together).map(({ group, ...row }) => (
    <GroupRow key={group.id} group={group} together={group.together} {...row} landing={drop?.to === row.to && (drop.todo || !row.stats.tracksDone)} />
  ))
  const togetherRow = singles.boards.length > 0 && (
    <GroupRow
      group={{ id: 'together', name: 'Together', icon: null }}
      stats={singles}
      to="/together"
      badge={<IconPeople size={24} />}
      pending={singles.boards.some((b) => !together.counts[b.id])}
      landing={drop?.to === '/together' && (drop.todo || !singles.tracksDone)}
    />
  )

  const closeSearch = () => {
    setSearchOpen(false)
    setQuery('')
  }

  return (
    <main className={searching ? 'screen' : 'screen home-top'}>
      <header className="screen-header">
        <div className="header-text">
          <p className="muted small-13">{dateLabel()}</p>
          <h1 className="screen-title">
            <button type="button" className="title-toggle" onClick={(e) => toggleTheme(e.currentTarget)}>
              Later
            </button>
          </h1>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className={searchOpen ? 'round-btn ink' : 'round-btn knob'}
            aria-label={searchOpen ? 'Close search' : 'Search'}
            aria-expanded={searchOpen}
            onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
          >
            {searchOpen ? <IconClose size={20} /> : <IconSearch size={20} />}
          </button>
          <button type="button" className="round-btn knob" aria-label="New board" onClick={() => setCreating(true)}>
            <IconPlus size={20} />
          </button>
        </div>
      </header>

      {!online && (
        <p className="offline-chip well" role="status">
          Offline. Changes will sync when you’re back online.
        </p>
      )}

      {searchOpen && (
        <input
          className="input well"
          type="search"
          placeholder="Search titles, notes and tags"
          aria-label="Search titles, notes and tags"
          value={query}
          autoFocus
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
        />
      )}

      {searching ? (
        <section className="item-list" aria-label="Search results">
          {results.length > 0 && (
            <p className="muted small-13 list-count">
              {results.length} {results.length === 1 ? 'result' : 'results'}
            </p>
          )}
          {results.map((item) => (
            <ItemCard key={item.id} item={item} board={boardById.get(item.boardId)} />
          ))}
          {results.length === 0 && <EmptyState title="No links match">Try another word from a title or note.</EmptyState>}
        </section>
      ) : (
        <>
          <BoardInvitations />
          <div className="cols cols-home">
            <section className="raise card waiting">
              <Festive show="home" />
              <div className="card-head">
                <span className="card-heading">Waiting for you</span>
                <span className="well pill-label">Last 30 days</span>
              </div>
              <div className="waiting-row">
                <span className="num big-number">{dataReady ? todo : '–'}</span>
                <div className="waiting-side">
                  <span className="chip-lime">+{doneThisWeek} done this week</span>
                  <span className="muted small-13">{todo === 1 ? 'link to get back to' : 'links to get back to'}</span>
                </div>
              </div>
              <SavedStrip items={items} />
              <Link to="/review" className="btn ink review-btn">
                Start weekly review
                <span className="lime-circle" aria-hidden="true">
                  <IconArrow size={18} />
                </span>
              </Link>
            </section>

            <div className="col">
              {groups.length > 0 && (
                <>
                  <div className="section-head">
                    <h2 className="section-title">Groups</h2>
                    <span className="muted small-13">
                      {groups.length + sharedGroups.length} {groups.length + sharedGroups.length === 1 ? 'group' : 'groups'}
                    </span>
                  </div>
                  <section ref={list} aria-label="Groups" className="group-list">
                    {groupRows(boards, groups, items).map((row) => (
                      <GroupRow
                        key={row.group.id}
                        {...row}
                        landing={drop?.to === `/group/${row.group.id}` && (drop.todo || !row.stats.tracksDone)}
                      />
                    ))}
                    {sharedGroups}
                    {togetherRow}
                    <button type="button" className="group-row-new" onClick={() => setCreatingGroup(true)}>
                      <IconPlus size={18} /> New group
                    </button>
                  </section>
                </>
              )}

              {groups.length === 0 && (
                <>
                  <div className="section-head">
                    <h2 className="section-title">Boards</h2>
                    {boards.length > 0 && (
                      <span className="muted small-13">
                        {boards.length} {boards.length === 1 ? 'board' : 'boards'}
                      </span>
                    )}
                  </div>
                  <section ref={list} aria-label="Boards" className="board-grid">
                    {boards.map((board) => (
                      <BoardTile key={board.id} board={board} items={items} />
                    ))}
                    <NewBoardTile onClick={() => setCreating(true)} />
                  </section>
                  {sharedGroups}
                  {togetherRow}
                </>
              )}

              {groups.length === 0 && boards.length >= 3 && (
                <button type="button" className="hint-btn" onClick={() => setCreatingGroup(true)}>
                  Tip: sort boards into groups, like Learn or Travel. <span className="hint-btn-cta">New group</span>
                </button>
              )}

              {dataReady && boards.length === 0 && shared.boards.length === 0 && sharedGroups.length === 0 && (
                <EmptyState title="Start with a board">
                  Boards hold your links, like “Recipes” or “Japan trip”. Create one, then save a link with the + tab.
                </EmptyState>
              )}
            </div>
          </div>
        </>
      )}

      {creating && <BoardFormSheet onClose={() => setCreating(false)} onCreated={(id) => navigate(`/board/${id}`)} />}
      {creatingGroup && <GroupFormSheet onClose={() => setCreatingGroup(false)} onCreated={(id) => navigate(`/group/${id}`)} />}
    </main>
  )
}
