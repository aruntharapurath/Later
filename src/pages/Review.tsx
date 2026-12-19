import { useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import { IconArrow, IconCheck, IconClose, IconNext, IconPin, IconTrash } from '../components/Icons'
import SourceIcon from '../components/SourceIcon'
import TagLabels from '../components/TagLabels'
import { useStore } from '../data/store'
import { trackedItems } from '../lib/boards'
import { addDays, formatDayMonth, startOfDay } from '../lib/dates'
import { rememberOpened } from '../lib/lastOpened'
import { shortUrl } from '../lib/links'
import { SOURCE_LABEL, type Item } from '../lib/types'

const oldestFirst = (a: Item, b: Item) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0)

/** The review queue: to-dos saved in the last 7 days, or every to-do. Oldest first. */
function buildQueue(items: Item[], scope: 'week' | 'all'): string[] {
  const since = addDays(startOfDay(new Date()), -6)
  return items
    .filter((i) => !i.done && (scope === 'all' || (i.createdAt ?? new Date()) >= since))
    .sort(oldestFirst)
    .map((i) => i.id)
}

type Outcome = 'done' | 'kept' | 'deleted'

/**
 * Weekly review: one to-do at a time, with Done / Keep / Delete.
 * The queue is fixed when the review starts, so cards don't jump while you work through them.
 */
export default function Review() {
  const { items: allItems, boards, dataReady, setDone, deleteItem, restoreItem, updateItem, markOpened, showToast } = useStore()
  // Collections are skipped: there is nothing to finish in them.
  const items = trackedItems(allItems, boards)
  const [scope, setScope] = useState<'week' | 'all'>('week')
  const [queue, setQueue] = useState<string[] | null>(null)
  const [index, setIndex] = useState(0)
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({})

  // Take the snapshot once the data has loaded.
  const ids = queue ?? (dataReady ? buildQueue(items, scope) : null)
  if (queue === null && ids !== null) setQueue(ids)

  const restart = (next: 'week' | 'all') => {
    setScope(next)
    setQueue(buildQueue(items, next))
    setIndex(0)
    setOutcomes({})
  }

  // Skip cards that were removed or ticked elsewhere since the review started.
  const live = (id: string) => items.find((i) => i.id === id)
  let at = index
  while (ids && at < ids.length && !outcomes[ids[at]] && (!live(ids[at]) || live(ids[at])!.done)) at++
  const current = ids && at < ids.length ? live(ids[at]) : undefined
  const board = current ? boards.find((b) => b.id === current.boardId) : undefined

  const record = (item: Item, outcome: Outcome) => {
    setOutcomes((o) => ({ ...o, [item.id]: outcome }))
    setIndex(at + 1)
  }
  const back = (item: Item, pos: number) => {
    setOutcomes(({ [item.id]: _, ...rest }) => rest)
    setIndex(pos)
  }

  const done = (item: Item) => {
    const pos = at
    setDone(item.id, true)
    record(item, 'done')
    showToast('Marked done', { label: 'Undo', run: () => (setDone(item.id, false, null), back(item, pos)) })
  }
  const keep = (item: Item) => record(item, 'kept')
  const remove = (item: Item) => {
    const pos = at
    deleteItem(item.id)
    record(item, 'deleted')
    showToast('Link deleted', { label: 'Undo', run: () => (restoreItem(item), back(item, pos)) })
  }
  const togglePin = (item: Item) => updateItem(item.id, { pinned: !item.pinned })
  const open = (e: MouseEvent<HTMLAnchorElement>, item: Item) => {
    e.stopPropagation()
    markOpened(item.id)
    rememberOpened(item.id)
  }

  const total = ids?.length ?? 0
  const counts = Object.values(outcomes).reduce(
    (c, o) => ({ ...c, [o]: c[o] + 1 }),
    { done: 0, kept: 0, deleted: 0 } as Record<Outcome, number>,
  )
  const olderLeft = dataReady && scope === 'week' ? buildQueue(items, 'all').length - buildQueue(items, 'week').length : 0

  return (
    <main className="screen review">
      <div className="topbar">
        <div>
          <p className="muted small-13">{scope === 'week' ? 'Saved in the last 7 days' : 'Everything still to do'}</p>
          <h1 className="screen-title">Review</h1>
        </div>
        <Link to="/" className="round-btn knob" aria-label="Close review">
          <IconClose size={20} />
        </Link>
      </div>

      {!ids ? (
        <p className="muted empty">Loading…</p>
      ) : total === 0 ? (
        <EmptyState title={scope === 'week' ? 'Nothing new this week' : 'Nothing to review'}>
          {scope === 'week' && olderLeft > 0 ? (
            <button type="button" className="btn knob" onClick={() => restart('all')}>
              Review {olderLeft} older {olderLeft === 1 ? 'link' : 'links'}
            </button>
          ) : (
            'Every link is done. Enjoy the clear list.'
          )}
        </EmptyState>
      ) : current ? (
        <>
          <div className="review-progress" aria-label={`Link ${Math.min(at + 1, total)} of ${total}`}>
            <span className="num">{Math.min(at + 1, total)}</span>
            <span className="muted">/ {total}</span>
            <span className="track well review-track" aria-hidden="true">
              <span className="track-fill" style={{ width: `${(at / total) * 100}%`, background: 'var(--ink)' }} />
            </span>
          </div>

          <article className="review-card raise" aria-live="polite">
            <p className="item-meta">
              <SourceIcon source={current.source} />
              {board && (
                <span className="item-board">
                  <span className="board-dot tiny" style={{ background: board.color }} aria-hidden="true" />
                  {board.name} ·
                </span>
              )}
              <span>
                {SOURCE_LABEL[current.source]} · {formatDayMonth(current.createdAt)}
              </span>
              {current.opened && <span className="label-lime">Opened</span>}
            </p>
            <h2 className="review-title">{current.title || shortUrl(current.url)}</h2>
            {current.note && <p className="item-note">{current.note}</p>}
            <TagLabels item={current} board={board} />
            <div className="review-card-actions">
              <a
                className="btn ink review-open"
                href={current.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => open(e, current)}
              >
                Open link
                <span className="lime-circle" aria-hidden="true">
                  <IconArrow size={18} />
                </span>
              </a>
              <button
                type="button"
                className={current.pinned ? 'round-btn ink' : 'round-btn knob'}
                aria-pressed={current.pinned}
                aria-label={current.pinned ? 'Unpin' : 'Pin to top'}
                onClick={() => togglePin(current)}
              >
                <IconPin size={18} />
              </button>
            </div>
          </article>

          <div className="review-actions">
            <button type="button" className="review-action knob danger-text" onClick={() => remove(current)}>
              <IconTrash size={22} />
              <span>Delete</span>
            </button>
            <button type="button" className="review-action knob" onClick={() => keep(current)}>
              <IconNext size={22} />
              <span>Keep</span>
            </button>
            <button type="button" className="review-action ink" onClick={() => done(current)}>
              <span className="lime-circle">
                <IconCheck size={20} />
              </span>
              <span>Done</span>
            </button>
          </div>
        </>
      ) : (
        <section className="card raise review-summary">
          <p className="card-label">Review finished</p>
          <p className="review-summary-title">Nice work.</p>
          <ul className="review-stats">
            <li>
              <span className="num">{counts.done}</span> done
            </li>
            <li>
              <span className="num">{counts.kept}</span> kept
            </li>
            <li>
              <span className="num">{counts.deleted}</span> deleted
            </li>
          </ul>
          <div className="review-summary-actions">
            {scope === 'week' && olderLeft > 0 && (
              <button type="button" className="btn knob" onClick={() => restart('all')}>
                Review {olderLeft} older {olderLeft === 1 ? 'link' : 'links'}
              </button>
            )}
            <Link to="/" className="btn ink">
              Back to Home
            </Link>
          </div>
        </section>
      )}
    </main>
  )
}
