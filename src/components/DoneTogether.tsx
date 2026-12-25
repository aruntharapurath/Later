import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useStore } from '../data/store'
import { useCheers } from '../data/together'
import { onTicked, type Ticked } from '../lib/finish'
import { shortUrl } from '../lib/links'
import { allFinished, finishersOf, namesOf, streakOf, wasFinished, type Together, type TogetherBoard } from '../lib/together'
import type { Item } from '../lib/types'
import Faces from './Faces'
import { IconClose } from './Icons'

const titleOf = (item: Item) => item.title || shortUrl(item.url)
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const pick = (t: Together, uids: string[]) => ({ people: t.people, memberIds: uids })

/** On a link: who else finished it. Nothing until someone has. */
export function FinishedBy({ item, together }: { item: Item; together: Together }) {
  const uid = useStore().user?.uid
  const who = finishersOf(item, together)
  const others = who.filter((id) => id !== uid)
  if (!others.length) return null
  return (
    <p className="item-finished">
      <Faces together={pick(together, who)} size={24} />
      {!item.done ? (
        <span>{capital(namesOf(together, others, uid))} finished this, your turn</span>
      ) : allFinished(item, together) || wasFinished(item) ? (
        <span className="chip-lime">Everyone finished</span>
      ) : (
        <span>{capital(namesOf(together, [uid!, ...others], uid))} finished this</span>
      )}
    </p>
  )
}

/** The board's weekly streak, and who has helped this week. Never who hasn't. */
export function StreakCard({ items, together }: { items: Item[]; together: Together }) {
  const uid = useStore().user?.uid
  const { weeks, thisWeek, needed } = streakOf(items, together)
  const names = namesOf(together, thisWeek, uid)
  const more = needed === 1 ? `One more ${weeks ? 'keeps it going' : 'starts it'}` : `${needed} more ${weeks ? 'keep it going' : 'start it'}`
  return (
    <section className="streak raise" aria-label="Weekly streak">
      {weeks > 0 && <span className="streak-count num">{weeks}</span>}
      <div className="streak-text">
        <p className="card-heading">{weeks > 1 ? 'Weeks in a row' : weeks ? 'Week in a row' : 'Weekly streak'}</p>
        <p className="muted small-13">
          {!needed ? `This week counts${names && `: ${names}`}` : names ? `This week: ${names}. ${more}` : `This week counts once ${needed} of you finish a link`}
        </p>
      </div>
      {thisWeek.length > 0 && <Faces together={pick(together, thisWeek)} size={28} />}
    </section>
  )
}

/** Later is on screen, not in the background. */
function useOnScreen(): boolean {
  const now = () => document.visibilityState === 'visible'
  const [onScreen, setOnScreen] = useState(now)
  useEffect(() => {
    const change = () => setOnScreen(now())
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
  }, [])
  return onScreen
}

interface Big {
  title: string
  together: Together
  who: string[]
  undo: () => void
}

/** Links everyone has finished: a celebration for whoever ticked last, a small banner for the others. Each shows once. */
export function Cheers({ board, items }: { board: TogetherBoard; items: Item[] }) {
  const uid = useStore().user?.uid
  const { seen, markSeen } = useCheers()
  const { together } = board
  const [ticked, setTicked] = useState<Ticked | null>(null)
  const [big, setBig] = useState<Big | null>(null)
  const [news, setNews] = useState<string[]>([])
  const onScreen = useOnScreen()
  const shown = useRef(new Set<string>())
  useEffect(() => onTicked(setTicked), [])

  useEffect(() => {
    const item = items.find((i) => i.id === ticked?.id)
    if (!ticked || !item?.done) return
    setTicked(null)
    if (!allFinished(item, together)) return
    shown.current.add(item.id)
    markSeen([item.id])
    setBig({ title: titleOf(item), together, who: finishersOf(item, together), undo: ticked.undo })
  }, [ticked, items, together, markSeen])

  useEffect(() => {
    if (!seen || !uid || !onScreen) return
    // Only what you were part of: not what was finished before you joined.
    const fresh = items.filter((i) => i.done && !seen[i.id] && !shown.current.has(i.id) && (allFinished(i, together) || (wasFinished(i) && i.everyone!.includes(uid)))).map((i) => i.id)
    if (!fresh.length) return
    fresh.forEach((id) => shown.current.add(id))
    markSeen(fresh)
    setNews((before) => [...before, ...fresh])
  }, [seen, items, together, uid, onScreen, markSeen])

  const list = items.filter((i) => news.includes(i.id))
  return (
    <>
      {list.length > 0 && (
        <div className="cheer-banner" role="status">
          <Faces together={pick(together, together.memberIds)} size={28} />
          <div className="streak-text">
            <p className="card-heading">Everyone finished {list.length === 1 ? 'a link' : `${list.length} links`}</p>
            <p className="small-13 cheer-titles">{list.map(titleOf).join(', ')}</p>
          </div>
          <button type="button" className="cheer-close" aria-label="Close" onClick={() => setNews([])}>
            <IconClose size={18} />
          </button>
        </div>
      )}
      {big && <CheerDialog {...big} onClose={() => setBig(null)} />}
    </>
  )
}

const PIECES = Array.from({ length: 18 }, (_, i) => {
  const turn = (i / 18) * Math.PI * 2 + (i % 3) * 0.2
  const far = 92 + ((i * 37) % 60)
  return { '--x': `${Math.round(Math.cos(turn) * far * 1.25)}px`, '--y': `${Math.round(Math.sin(turn) * far * 0.62)}px`, '--r': `${(i * 83) % 360}deg` } as CSSProperties
})

function CheerDialog({ title, together, who, undo, onClose }: Big & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={dialog} className="cheer ink" aria-labelledby="cheer-title" aria-describedby="cheer-text" onCancel={onClose}>
      <div className="cheer-art" aria-hidden="true">
        {PIECES.map((style, i) => (
          <span key={i} className="cheer-piece" style={style} />
        ))}
        <Faces together={pick(together, who)} size={who.length > 3 ? 52 : 68} max={4} />
      </div>
      <h2 id="cheer-title">{who.length === 2 ? 'You both did it' : 'You all did it'}</h2>
      <p id="cheer-text">Everyone finished “{title}”</p>
      <button type="button" autoFocus className="btn btn-big cheer-ok" onClick={onClose}>
        Nice
      </button>
      <button
        type="button"
        className="btn"
        onClick={() => {
          undo()
          onClose()
        }}
      >
        Undo
      </button>
    </dialog>
  )
}
