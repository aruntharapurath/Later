import { useState, type MouseEvent } from 'react'
import { useStore } from '../data/store'
import { isCollection } from '../lib/boards'
import { formatDayMonth } from '../lib/dates'
import { getOpenYouTubeApp, isIOS } from '../lib/device'
import { rememberOpened } from '../lib/lastOpened'
import { shortUrl, youtubeAppUrl } from '../lib/links'
import { SOURCE_LABEL, type Board, type Item } from '../lib/types'
import { useLongPress } from '../lib/useLongPress'
import { IconArrow, IconCheck, IconEdit, IconPin } from './Icons'
import ItemSheet from './ItemSheet'
import SourceIcon from './SourceIcon'
import TagLabels from './TagLabels'

/**
 * One saved link. Long-press (or right-click, or the pencil with a mouse) to edit, move or delete it.
 * Pass `board` where items from several boards are listed together.
 */
export default function ItemCard({ item, board }: { item: Item; board?: Board }) {
  const { boards, setDone, markOpened, showToast } = useStore()
  const [editing, setEditing] = useState(false)
  const press = useLongPress(() => setEditing(true))
  // Links in a collection are never ticked off, so they have no checkbox and never look done.
  const ownBoard = boards.find((b) => b.id === item.boardId)
  const collection = isCollection(ownBoard)
  const done = item.done && !collection
  const title = item.title || shortUrl(item.url)

  const toggle = () => {
    const before = { done: item.done, doneAt: item.doneAt }
    setDone(item.id, !item.done)
    showToast(item.done ? 'Moved back to To do' : 'Marked done', {
      label: 'Undo',
      run: () => setDone(item.id, before.done, before.doneAt),
    })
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
      <article className={['item raise', done && 'item-done', collection && 'item-plain'].filter(Boolean).join(' ')} {...press}>
        {!collection && (
          <button
            type="button"
            role="checkbox"
            aria-checked={item.done}
            aria-label={item.done ? `Mark “${title}” as to do` : `Mark “${title}” as done`}
            className="check"
            onClick={toggle}
          >
            {item.done ? (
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
          <button type="button" className="sr-focusable" onClick={() => setEditing(true)}>
            Edit, move or delete
          </button>
        </div>
        {/* Shown on hover. Keyboards and screen readers use the text button above. */}
        <button type="button" className="round-btn knob item-edit" tabIndex={-1} aria-hidden="true" title="Edit, move or delete" onClick={() => setEditing(true)}>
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
