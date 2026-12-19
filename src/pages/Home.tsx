import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import { IconClose, IconPlus, IconSearch } from '../components/Icons'
import ItemCard from '../components/ItemCard'
import { useStore } from '../data/store'
import { formatDayMonth, startOfWeek } from '../lib/dates'
import { shortUrl } from '../lib/links'
import { savedPerDay, searchItems } from '../lib/stats'
import type { Item } from '../lib/types'

const dateLabel = () =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

const titleOf = (item: Item) => item.title || shortUrl(item.url)

/** Bars of links saved per day over the last 30 days; today in lime. */
function SavedStrip({ items }: { items: Item[] }) {
  const days = useMemo(() => savedPerDay(items, 30), [items])
  const max = Math.max(1, ...days.map((d) => d.count))
  const total = days.reduce((sum, d) => sum + d.count, 0)
  return (
    <div className="strip" role="img" aria-label={`${total} links saved in the last 30 days`}>
      {days.map(({ date, count }, i) => (
        <span
          key={i}
          className={[i === days.length - 1 ? 'bar bar-today' : 'bar', count ? '' : 'bar-empty'].join(' ')}
          style={{ height: count ? `${20 + (count / max) * 80}%` : undefined }}
          title={`${formatDayMonth(date)}: ${count} saved`}
        />
      ))}
    </div>
  )
}

export default function Home() {
  const { boards, items, dataReady } = useStore()
  const [creating, setCreating] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const todo = items.filter((i) => !i.done).length
  const weekStart = startOfWeek()
  const doneThisWeek = items.filter((i) => i.done && i.doneAt && i.doneAt >= weekStart).length
  const boardById = useMemo(() => new Map(boards.map((b) => [b.id, b])), [boards])
  const results = useMemo(() => searchItems(items, query, titleOf), [items, query])
  const searching = searchOpen && query.trim() !== ''

  const closeSearch = () => {
    setSearchOpen(false)
    setQuery('')
  }

  return (
    <main className="screen">
      <header className="screen-header">
        <div>
          <p className="muted">{dateLabel()}</p>
          <h1 className="screen-title">Later</h1>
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
            <IconPlus size={22} />
          </button>
        </div>
      </header>

      {searchOpen && (
        <input
          className="input well"
          type="search"
          placeholder="Search titles and notes"
          aria-label="Search titles and notes"
          value={query}
          autoFocus
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
        />
      )}

      {searching ? (
        <section className="item-list" aria-label="Search results">
          <p className="muted">
            {results.length} {results.length === 1 ? 'result' : 'results'}
          </p>
          {results.map((item) => (
            <ItemCard key={item.id} item={item} board={boardById.get(item.boardId)} />
          ))}
        </section>
      ) : (
        <>
          <section className="raise card">
            <p className="card-label">Waiting for you</p>
            <div className="card-row">
              <p className="big-number">{dataReady ? todo : '–'}</p>
              <span className="chip-lime">+{doneThisWeek} done this week</span>
            </div>
            <SavedStrip items={items} />
            <Link to="/calendar" className="btn ink review-btn">
              Start weekly review
            </Link>
          </section>

          <section aria-label="Boards" className="board-grid">
            {boards.map((board) => {
              const boardItems = items.filter((i) => i.boardId === board.id)
              const done = boardItems.filter((i) => i.done).length
              const pct = boardItems.length ? (done / boardItems.length) * 100 : 0
              return (
                <Link key={board.id} to={`/board/${board.id}`} className="board-tile raise">
                  <span className="board-dot" style={{ background: board.color }} aria-hidden="true" />
                  <span className="tile-number">{boardItems.length - done}</span>
                  <span className="tile-name">{board.name}</span>
                  <span className="track well" aria-label={`${done} of ${boardItems.length} done`}>
                    <span className="track-fill" style={{ width: `${pct}%`, background: board.color }} />
                  </span>
                </Link>
              )
            })}
            <button type="button" className="board-tile board-tile-new" onClick={() => setCreating(true)}>
              <span className="round-btn knob" aria-hidden="true">
                <IconPlus size={22} />
              </span>
              <span className="tile-name">New board</span>
            </button>
          </section>

          {dataReady && boards.length === 0 && (
            <p className="muted empty">Create your first board, then add a link with the + button.</p>
          )}
        </>
      )}

      {creating && <BoardFormSheet onClose={() => setCreating(false)} onCreated={(id) => navigate(`/board/${id}`)} />}
    </main>
  )
}
