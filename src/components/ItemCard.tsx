import { useRef, useState, type MouseEvent } from 'react'
import { useStore } from '../data/store'
import { isCollection } from '../lib/boards'
import { formatDayMonth } from '../lib/dates'
import { getOpenYouTubeApp, isIOS } from '../lib/device'
import { rememberOpened } from '../lib/lastOpened'
import { shortUrl, youtubeAppUrl } from '../lib/links'
import { ticked } from '../lib/finish'
import { EASE, still } from '../lib/motion'
import { SOURCE_LABEL, type Board, type Item } from '../lib/types'
import { nameOn } from '../lib/together'
import { useLongPress } from '../lib/useLongPress'
import Character from './Character'
import { FinishedBy } from './DoneTogether'
import { IconArrow, IconCheck, IconEdit, IconPin } from './Icons'
import ItemSheet from './ItemSheet'
import SourceIcon from './SourceIcon'
import TagLabels from './TagLabels'

/** Closes the gap a finished link leaves in a single column. In a grid of cards it only fades. */
function foldAway(el: HTMLElement) {
  const column = getComputedStyle(el.parentElement!).display === 'flex'
  const height = el.offsetHeight
  if (column) el.style.overflow = 'hidden'
  el.animate(
    {
      opacity: [1, 0],
      ...(column && { height: [`${height}px`, '0px'], paddingBlock: ['14px', '0px'], marginBottom: ['0px', '-12px'] }),
    },
    { duration: 210, easing: EASE, fill: 'forwards' },
  )
}

/**
 * One saved link. Long-press (or right-click, or the pencil with a mouse) to edit, move or delete it.
 * Pass `board` where items from several boards are listed together, and `leaves` where a link
 * drops out of the list once it is done.
 */
export default function ItemCard({ item, board, leaves = false }: { item: Item; board?: Board; leaves?: boolean }) {
  const { user, boards, setDone, markOpened, showToast } = useStore()
  const [editing, setEditing] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const card = useRef<HTMLElement>(null)
  const press = useLongPress(() => setEditing(true))
  // Links in a collection are never ticked off, so they have no checkbox and never look done.
  const ownBoard = boards.find((b) => b.id === item.boardId)
  const collection = isCollection(ownBoard)
  const done = item.done && !collection
  const together = ownBoard?.together
  const title = item.title || shortUrl(item.url)

  const toggle = () => {
    if (finishing) return
    if (item.done || still()) return change()
    // Neon sweeps across first, then the link is marked done. Leaving the app meanwhile marks it at once.
    setFinishing(true)
    const finish = () => {
      window.clearTimeout(timer)
      window.clearTimeout(fold)
      window.removeEventListener('pagehide', finish)
      document.removeEventListener('visibilitychange', finish)
      change()
      setFinishing(false)
    }
    const timer = window.setTimeout(finish, leaves ? 620 : 460)
    const fold = window.setTimeout(() => leaves && card.current && foldAway(card.current), 420)
    window.addEventListener('pagehide', finish)
    document.addEventListener('visibilitychange', finish)
  }

  const change = () => {
    const before = { done: item.done, doneAt: item.doneAt }
    const undo = () => setDone(item.id, before.done, before.doneAt)
    setDone(item.id, !item.done)
    showToast(item.done ? 'Moved back to To do' : 'Marked done', { label: 'Undo', run: undo })
    if (!item.done) ticked({ id: item.id, undo })
  }

  // Opening never marks done: record the open, and ask on return (see DonePrompt).
  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    markOpened(item.id)
    if (!item.done && !collection) rememberOpened(item.id)

    // Optional (Settings): on iPhone, jump straight into the YouTube app, falling back to the web link.
    const appUrl = getOpenYouTubeApp() && isIOS() ? youtubeAppUrl(item.url) : null
    if (appUrl) {
      e.preventDefault()
      const fallback = window.setTimeout(() => {
        if (document.visibilityState === 'visible') window.location.href = item.url
      }, 1500)
      document.addEventListener('visibilitychange', () => window.clearTimeout(fallback), { once: true })
      window.location.href = appUrl
    }
  }

  return (
    <>
      <article ref={card} className={['item raise', done && 'item-done', collection && 'item-plain', finishing && 'item-finishing'].filter(Boolean).join(' ')} {...press}>
        {finishing && <span className="item-sweep" aria-hidden="true" />}
        {!collection && (
          <button
            type="button"
            role="checkbox"
            aria-checked={item.done || finishing}
            aria-label={item.done ? `Mark “${title}” as to do` : `Mark “${title}” as done`}
            className="check"
            onClick={toggle}
          >
            {item.done || finishing ? (
              <span className="check-on ink">
                <IconCheck size={16} />
              </span>
            ) : (
              <span className="check-off knob" />
            )}
          </button>
        )}
        <div className="item-body">
          <p className="item-meta">
            <SourceIcon source={item.source} />
            {board && (
              <span className="item-board">
                {board.name} ·
              </span>
            )}
            <span>
              {SOURCE_LABEL[item.source]} · {formatDayMonth(item.createdAt)}
            </span>
            {item.opened && !done && <span className="label-lime">Opened</span>}
            {item.pinned && !done && (
              <span className="label-pin">
                <IconPin size={11} />
                Pinned
              </span>
            )}
          </p>
          <h3 className="item-title">{title}</h3>
          {item.note && <p className="item-note">{item.note}</p>}
          <TagLabels item={item} board={ownBoard} />
          {together && item.addedBy && (
            <p className="item-by">
              {together.people[item.addedBy] && <Character who={together.people[item.addedBy].character} size={22} />}
              Added by {nameOn(together, item.addedBy, user?.uid)}
            </p>
          )}
          {together && !collection && <FinishedBy item={item} together={together} />}
          <button type="button" className="sr-focusable" onClick={() => setEditing(true)}>
            {together ? 'Edit or delete' : 'Edit, move or delete'}
          </button>
        </div>
        {/* Shown on hover. Keyboards and screen readers use the text button above. */}
        <button type="button" className="round-btn knob item-edit" tabIndex={-1} aria-hidden="true" title={together ? 'Edit or delete' : 'Edit, move or delete'} onClick={() => setEditing(true)}>
          <IconEdit size={16} />
        </button>
        <a
          className="round-btn ink"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={open}
          aria-label={`Open “${title}”`}
        >
          <IconArrow size={18} />
        </a>
      </article>
      {editing && <ItemSheet item={item} onClose={() => setEditing(false)} />}
    </>
  )
}
