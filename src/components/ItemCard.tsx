import { useStore } from '../data/store'
import { formatDayMonth } from '../lib/dates'
import { rememberOpened } from '../lib/lastOpened'
import { shortUrl } from '../lib/links'
import { SOURCE_LABEL, type Board, type Item } from '../lib/types'
import { IconArrow, IconCheck } from './Icons'

/** One saved link. Pass `board` where items from several boards are listed together. */
export default function ItemCard({ item, board }: { item: Item; board?: Board }) {
  const { setDone, markOpened } = useStore()
  const title = item.title || shortUrl(item.url)

  // Opening never marks done: record the open, and ask on return (see DonePrompt).
  const onOpen = () => {
    markOpened(item.id)
    if (!item.done) rememberOpened(item.id)
  }

  return (
    <article className="item raise">
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        aria-label={item.done ? `Mark “${title}” as to do` : `Mark “${title}” as done`}
        className={item.done ? 'check check-on ink' : 'check'}
        onClick={() => setDone(item.id, !item.done)}
      >
        {item.done && <IconCheck size={18} />}
      </button>
      <div className="item-body">
        <p className="item-meta">
          {board && (
            <span className="item-board">
              <span className="board-dot small" style={{ background: board.color }} aria-hidden="true" />
              {board.name} ·
            </span>
          )}
          {SOURCE_LABEL[item.source]} · {formatDayMonth(item.createdAt)}
          {item.opened && <span className="label-lime">Opened</span>}
        </p>
        <h3 className="item-title">{title}</h3>
        {item.note && <p className="item-note">{item.note}</p>}
      </div>
      <a
        className="round-btn ink"
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onOpen}
        aria-label={`Open “${title}”`}
      >
        <IconArrow size={20} />
      </a>
    </article>
  )
}
