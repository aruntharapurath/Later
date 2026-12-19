import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import { IconBack, IconForward } from '../components/Icons'
import ItemCard from '../components/ItemCard'
import Track from '../components/Track'
import { useStore } from '../data/store'
import {
  addMonths,
  daysInMonth,
  formatLongDay,
  formatMonth,
  formatMonthYear,
  formatShortMonth,
  leadingBlanks,
  monthKey,
  parseMonthKey,
  sameMonth,
  startOfDay,
} from '../lib/dates'
import { trackedItems } from '../lib/boards'
import { summarizeMonth } from '../lib/stats'

/** A day's shade: light for one link, full neon for this many or more. */
const MAX_SHADE = 3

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
  const summary = useMemo(() => summarizeMonth(items, trackedItems(items, boards), parseMonthKey(mKey)!), [items, boards, mKey])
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

  const pctDone = summary.savedTracked ? (summary.savedAndDone / summary.savedTracked) * 100 : 0
  const blanks = leadingBlanks(month)
  const dayCount = daysInMonth(month)

  return (
    <main className="screen">
      <header className="screen-header">
        <h1 className="screen-title">Calendar</h1>
      </header>

      <div className="cols cols-calendar">
        <div className="col">
          <section className="raise card calendar" aria-label={formatMonthYear(month)}>
            <div className="month-switch">
              <h2 className="month-label" aria-live="polite">
                {formatMonthYear(month)}
              </h2>
              <div className="month-buttons">
                {!isThisMonth && (
                  <button type="button" className="chip chip-sm well" onClick={() => update({ m: monthKey(today), d: null })}>
                    This month
                  </button>
                )}
                <button type="button" className="round-btn knob small-btn" aria-label="Previous month" onClick={() => switchMonth(-1)}>
                  <IconBack size={18} />
                </button>
                <button type="button" className="round-btn knob small-btn" aria-label="Next month" onClick={() => switchMonth(1)}>
                  <IconForward size={18} />
                </button>
              </div>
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
                const shade = Math.min(dayItems.length, MAX_SHADE)
                const classes = ['cal-num', isToday && 'cal-today', isFuture && 'cal-future', isSelected ? 'ink' : shade > 0 && `cal-shade-${shade}`]
                return (
                  <button
                    key={day}
                    type="button"
                    className="cal-day"
                    aria-pressed={isSelected}
                    aria-label={`${formatLongDay(date)}, ${dayItems.length} saved`}
                    onClick={() => update({ d: String(day) })}
                  >
                    <span className={classes.filter(Boolean).join(' ')}>{day}</span>
                  </button>
                )
              })}
            </div>

            <p className="cal-key" aria-hidden="true">
              1 link
              <span className="cal-shade-1" />
              <span className="cal-shade-2" />
              <span className="cal-shade-3" />
              {MAX_SHADE} or more
            </p>
          </section>

          <div className="stat-grid">
            <section className="raise card stat">
              <p className="muted small-13">Saved in {formatShortMonth(month)}</p>
              <p className="num stat-number">{summary.saved.length}</p>
              <p className="muted small">
                across {summary.boardCount} {summary.boardCount === 1 ? 'board' : 'boards'}
              </p>
            </section>
            <section className="raise card stat">
              <p className="muted small-13">Done in {formatShortMonth(month)}</p>
              <p className="num stat-number">{summary.doneInMonth}</p>
              <Track pct={pctDone} />
              <p className="muted small">
                {summary.savedAndDone} of {summary.savedTracked} to-dos done
              </p>
            </section>
          </div>
        </div>

        <section className="item-list" aria-label={listTitle ?? 'Saved items'}>
          <div className="list-head">
            {listTitle && <h2 className="list-title">{listTitle}</h2>}
            {selected !== 'all' && summary.saved.length > 0 && (
              <button type="button" className="chip chip-sm well" onClick={() => update({ d: 'all' })}>
                See all {formatMonth(month)}
              </button>
            )}
          </div>
          {listItems.map((item) => (
            <ItemCard key={item.id} item={item} board={boardById.get(item.boardId)} />
          ))}
          {listTitle && listItems.length === 0 && (
            <EmptyState title={selected === 'all' ? `Nothing saved in ${formatMonth(month)}` : 'Nothing saved this day'}>
              {selected === 'all' ? 'Links you save show up here by day.' : 'Highlighted days have links.'}
            </EmptyState>
          )}
          {!listTitle && <EmptyState title="Pick a day">Tap a day to see what you saved, or see the whole month.</EmptyState>}
        </section>
      </div>
    </main>
  )
}
