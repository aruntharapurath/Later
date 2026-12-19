import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IconBack, IconForward } from '../components/Icons'
import ItemCard from '../components/ItemCard'
import { useStore } from '../data/store'
import {
  addMonths,
  daysInMonth,
  formatLongDay,
  formatMonth,
  formatMonthYear,
  leadingBlanks,
  monthKey,
  parseMonthKey,
  sameMonth,
  startOfDay,
} from '../lib/dates'
import { summarizeMonth } from '../lib/stats'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export default function CalendarPage() {
  const { items, boards } = useStore()
  // Month and selection live in the URL (?m=2026-12&d=19 or d=all), so they survive a reload.
  const [params, setParams] = useSearchParams()

  const today = startOfDay(new Date())
  const month = parseMonthKey(params.get('m')) ?? new Date(today.getFullYear(), today.getMonth(), 1)
  const isThisMonth = sameMonth(today, month)
  const d = params.get('d')
  const selected: number | 'all' | null =
    d === 'all' ? 'all' : d && Number(d) >= 1 && Number(d) <= daysInMonth(month) ? Number(d) : isThisMonth ? today.getDate() : null

  const mKey = monthKey(month)
  const summary = useMemo(() => summarizeMonth(items, parseMonthKey(mKey)!), [items, mKey])
  const boardById = useMemo(() => new Map(boards.map((b) => [b.id, b])), [boards])

  const update = (next: { m?: string; d?: string | null }) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (next.m !== undefined) p.set('m', next.m)
        if (next.d === null) p.delete('d')
        else if (next.d !== undefined) p.set('d', next.d)
        return p
      },
      { replace: true },
    )

  const switchMonth = (delta: number) => update({ m: monthKey(addMonths(month, delta)), d: null })

  const listItems =
    selected === 'all' ? summary.saved : selected !== null ? (summary.byDay.get(selected) ?? []) : []
  const listTitle =
    selected === 'all'
      ? `All of ${formatMonth(month)}`
      : selected !== null
        ? formatLongDay(new Date(month.getFullYear(), month.getMonth(), selected))
        : null

  const pctDone = summary.saved.length ? (summary.savedAndDone / summary.saved.length) * 100 : 0
  const blanks = leadingBlanks(month)
  const dayCount = daysInMonth(month)

  return (
    <main className="screen">
      <header className="screen-header">
        <h1 className="screen-title">Calendar</h1>
      </header>

      <section className="raise card calendar" aria-label={formatMonthYear(month)}>
        <div className="month-switch">
          <button type="button" className="round-btn knob" aria-label="Previous month" onClick={() => switchMonth(-1)}>
            <IconBack size={20} />
          </button>
          <h2 className="month-label" aria-live="polite">
            {formatMonthYear(month)}
          </h2>
          <button type="button" className="round-btn knob" aria-label="Next month" onClick={() => switchMonth(1)}>
            <IconForward size={20} />
          </button>
        </div>

        <div className="cal-grid">
          {WEEKDAYS.map((w, i) => (
            <span key={i} className="cal-weekday" aria-hidden="true">
              {w}
            </span>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length: dayCount }, (_, i) => {
            const day = i + 1
            const date = new Date(month.getFullYear(), month.getMonth(), day)
            const dayItems = summary.byDay.get(day) ?? []
            const isToday = date.getTime() === today.getTime()
            const isFuture = date > today
            const isSelected = selected === day
            const classes = ['cal-day', isToday && 'cal-today', isFuture && 'cal-future', isSelected && 'cal-selected ink']
            return (
              <button
                key={day}
                type="button"
                className={classes.filter(Boolean).join(' ')}
                aria-pressed={isSelected}
                aria-label={`${formatLongDay(date)}, ${dayItems.length} saved`}
                onClick={() => update({ d: String(day) })}
              >
                <span className="cal-num">{day}</span>
                <span className="cal-dots" aria-hidden="true">
                  {dayItems.slice(0, 3).map((item) => (
                    <span key={item.id} className="cal-dot" style={{ background: boardById.get(item.boardId)?.color ?? '#5E5E66' }} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="stat-grid">
        <section className="raise card stat">
          <p className="card-label">Saved this month</p>
          <p className="stat-number">{summary.saved.length}</p>
          <p className="muted small">
            in {summary.boardCount} {summary.boardCount === 1 ? 'board' : 'boards'}
          </p>
        </section>
        <section className="raise card stat">
          <p className="card-label">Done this month</p>
          <p className="stat-number">{summary.doneInMonth}</p>
          <span className="track well" aria-hidden="true">
            <span className="track-fill" style={{ width: `${pctDone}%`, background: 'var(--ink)' }} />
          </span>
          <p className="muted small">
            {summary.savedAndDone} of {summary.saved.length} saves done
          </p>
        </section>
      </div>

      <section className="item-list" aria-label={listTitle ?? 'Saved items'}>
        <div className="list-head">
          {listTitle && <h2 className="list-title">{listTitle}</h2>}
          {selected !== 'all' && summary.saved.length > 0 && (
            <button type="button" className="chip knob" onClick={() => update({ d: 'all' })}>
              See all {formatMonth(month)}
            </button>
          )}
        </div>
        {listItems.map((item) => (
          <ItemCard key={item.id} item={item} board={boardById.get(item.boardId)} />
        ))}
        {listTitle && listItems.length === 0 && <p className="muted empty">Nothing saved this day.</p>}
        {!listTitle && <p className="muted empty">Tap a day to see what you saved.</p>}
      </section>
    </main>
  )
}
