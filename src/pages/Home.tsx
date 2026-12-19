import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import { IconPlus } from '../components/Icons'
import { useStore } from '../data/store'
import { startOfWeek } from '../lib/dates'

const dateLabel = () =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

export default function Home() {
  const { boards, items, dataReady } = useStore()
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  const todo = items.filter((i) => !i.done).length
  const weekStart = startOfWeek()
  const doneThisWeek = items.filter((i) => i.done && i.doneAt && i.doneAt >= weekStart).length

  return (
    <main className="screen">
      <header className="screen-header">
        <div>
          <p className="muted">{dateLabel()}</p>
          <h1 className="screen-title">Later</h1>
        </div>
        <button type="button" className="round-btn knob" aria-label="New board" onClick={() => setCreating(true)}>
          <IconPlus size={22} />
        </button>
      </header>

      <section className="raise card">
        <p className="card-label">Waiting for you</p>
        <div className="card-row">
          <p className="big-number">{dataReady ? todo : '–'}</p>
          <span className="chip-lime">+{doneThisWeek} done this week</span>
        </div>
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

      {creating && <BoardFormSheet onClose={() => setCreating(false)} onCreated={(id) => navigate(`/board/${id}`)} />}
    </main>
  )
}
