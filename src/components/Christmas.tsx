import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../data/store'
import { isCollection, linkCount } from '../lib/boards'
import { onTicked, type Ticked } from '../lib/finish'
import { OTHER, groupOf } from '../lib/groups'
import { allFinished } from '../lib/together'

// Artwork for the Christmas theme. Loaded only while it is on (see Festive.tsx).

const RED = '#b01e2b'
const WINE = '#7d111c'
const GOLD = '#f4c142'
const PINE = '#1f6b45'

function Tree() {
  return (
    <svg className="xmas-tree" viewBox="0 0 130 172" aria-hidden="true" focusable="false">
      <ellipse cx="65" cy="162" rx="58" ry="9" fill="#fff" />
      <path d="M57 138h16v22q-8 4-16 0z" fill="#8a5a34" />
      <path d="M65 78C52 100 30 122 12 134q26 15 53 13 27 2 53-13C100 122 78 100 65 78z" fill={PINE} />
      <path d="M65 48C54 72 38 90 22 102q22 13 43 11 21 2 43-11C92 90 76 72 65 48z" fill="#2a8156" />
      <path d="M65 20C57 42 46 58 33 70q16 11 32 9 16 2 32-9C84 58 73 42 65 20z" fill="#37996a" />
      <path d="M65 20v59q16 2 32-9C84 58 73 42 65 20zM65 79v34q21 2 43-11c-7-5-14-12-20-20q-11-1-23-3zM65 113v34q27 2 53-13c-8-5-16-12-24-20q-14 1-29-1z" fill="#0b3d26" opacity=".16" />
      <g fill="#fff">
        <path d="M33 70q6 4 12 6-3 5-7 1-5 0-5-7zM97 70q-6 4-12 6 3 5 7 1 5 0 5-7z" />
        <path d="M22 102q8 5 17 8-4 6-9 1-8 0-8-9zM108 102q-8 5-17 8 4 6 9 1 8 0 8-9z" />
        <path d="M12 134q10 6 21 9-5 6-11 1-10 0-10-10zM118 134q-10 6-21 9 5 6 11 1 10 0 10-10z" />
      </g>
      <g fill="none" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round">
        <path d="M46 60q22 8 39-6M35 93q32 11 62-3M27 124q40 13 78-2" />
      </g>
      <g className="xmas-twinkle">
        <circle cx="55" cy="72" r="4" fill="#e8505b" />
        <circle cx="84" cy="98" r="4.500" fill="#e8505b" />
        <circle cx="44" cy="136" r="5" fill="#e8505b" />
      </g>
      <circle cx="75" cy="67" r="3.500" fill={GOLD} />
      <circle cx="48" cy="104" r="4.500" fill={GOLD} />
      <circle cx="66" cy="133" r="4.500" fill="#fff" />
      <circle cx="89" cy="134" r="5" fill={GOLD} />
      <path d="M65 3l4.600 9.200 10.200 1.500-7.400 7.200 1.700 10.100L65 26.200 55.900 31l1.700-10.100-7.400-7.200 10.200-1.500z" fill={GOLD} />
    </svg>
  )
}

/** Behind Home's red header: the snow, and the tree standing beside the count. */
export function HomeArt() {
  return (
    <>
      <span className="xmas-sky" aria-hidden="true">
        <span className="snow" />
      </span>
      <Tree />
    </>
  )
}

/** Stands on top of empty lists. */
export function Snowman() {
  return (
    <svg className="xmas-snowman" viewBox="0 0 90 100" aria-hidden="true" focusable="false">
      <ellipse cx="45" cy="93" rx="38" ry="6" fill="#d9e6e4" />
      <path d="M22 58L6 44M12 49l-7 2M68 58l16-14M78 49l7 2" fill="none" stroke="#8a5a34" strokeWidth="3" strokeLinecap="round" />
      <g fill="#fff" stroke="#c9d9d7" strokeWidth="1.500">
        <circle cx="45" cy="71" r="23" />
        <circle cx="45" cy="38" r="16" />
      </g>
      <path d="M30 49q15 9 30 0l1 7q-16 9-32 0z" fill={RED} />
      <path d="M52 56l9-1 2 18-9 1z" fill={RED} />
      <path d="M31 18h28v5H31z" fill="#3a1014" />
      <path d="M36 4h18v15H36z" fill="#3a1014" />
      <path d="M36 14h18v4H36z" fill={GOLD} />
      <circle cx="39" cy="35" r="2" fill="#3a1014" />
      <circle cx="51" cy="35" r="2" fill="#3a1014" />
      <path d="M45 39l14 4-14 2z" fill="#ee7d2b" />
      <circle cx="45" cy="70" r="2" fill="#3a1014" />
      <circle cx="45" cy="79" r="2" fill="#3a1014" />
    </svg>
  )
}

function Sleigh() {
  return (
    <svg className="xmas-sleigh" viewBox="0 0 260 210" aria-hidden="true" focusable="false">
      <circle cx="212" cy="40" r="26" fill="#ffe6a6" />
      <path d="M0 176q70-26 130-8t130-6v48H0z" fill="#fff" />
      <g>
        <path d="M62 66h38v60H62z" fill={GOLD} />
        <path d="M77 66h8v60h-8zM62 86h38v7H62z" fill="#e8505b" />
        <path d="M81 66c-16 0-16-14-7-13 6 1 7 13 7 13s1-12 7-13c9-1 9 13-7 13z" fill="#e8505b" />
        <path d="M92 44h26v82H92z" fill="#37996a" />
        <path d="M101 44h8v82h-8z" fill="#fff" />
      </g>
      <g>
        <path d="M122 128q-2-44 27-46 29 2 27 46z" fill="#e8505b" />
        <path d="M143 84h12v44h-12z" fill="#fff" />
        <circle cx="149" cy="64" r="19" fill="#f6c9a4" />
        <path d="M130 66q2 32 19 34 17-2 19-34-9 8-19 6-10 2-19-6z" fill="#fff" />
        <path d="M129 53q4-34 32-32 16 2 21 21-10-5-14-3 2 7 1 14z" fill="#e8505b" />
        <rect x="125" y="50" width="48" height="10" rx="5" fill="#fff" />
        <circle cx="183" cy="44" r="6.500" fill="#fff" />
        <circle cx="142" cy="66" r="2" fill="#3a1014" />
        <circle cx="156" cy="66" r="2" fill="#3a1014" />
        <circle cx="149" cy="71" r="3" fill="#e08a72" />
      </g>
      <path d="M36 92q-14-8-20 4-3 12 9 13 5 50 48 51h84q46 0 50-56 1-12-9-12-7 0-8 10-5 16-26 16H80q-28 0-36-20-2-4-8-6z" fill={WINE} />
      <path d="M46 124q12 14 34 14h86q24 0 34-13" fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <path d="M44 182h150q34 0 34-28 0-10-9-10-8 0-7 8M84 160v22M160 160v22" fill="none" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

/** "Ho ho ho!", shown when a tick finishes the last to-do on a board. */
export function Finish() {
  const { items, boards, groups } = useStore()
  const [ticked, setTicked] = useState<Ticked | null>(null)
  useEffect(() => onTicked(setTicked), [])

  const item = ticked ? items.find((i) => i.id === ticked.id) : undefined
  const board = item && boards.find((b) => b.id === item.boardId)
  const own = board && !isCollection(board) ? items.filter((i) => i.boardId === board.id) : []
  // One celebration at a time: a link everyone on a board together finished has its own.
  const together = !!item && !!board?.together && allFinished(item, board.together)
  const finished = !!item?.done && !together && own.length > 0 && own.every((i) => i.done)

  // Not the last one: forget it, or the board being finished later on another device would show this.
  useEffect(() => {
    if (item?.done && !finished) setTicked(null)
  }, [item?.done, finished])

  if (!ticked || !board || !finished) return null
  const group = groupOf(board, groups) ?? (groups.length ? OTHER : undefined)
  return (
    <FinishDialog
      name={board.name}
      count={own.length}
      back={window.location.pathname === `/board/${board.id}` ? { name: group?.name ?? 'Home', to: group ? `/group/${group.id}` : '/' } : null}
      onUndo={ticked.undo}
      onClose={() => setTicked(null)}
    />
  )
}

interface DialogProps {
  name: string
  count: number
  /** Where the main button goes. Null away from the board, for example in the weekly review. */
  back: { name: string; to: string } | null
  onUndo: () => void
  onClose: () => void
}

function FinishDialog({ name, count, back, onUndo, onClose }: DialogProps) {
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={dialog} className="xmas-finish" aria-labelledby="finish-title" aria-describedby="finish-text" onCancel={onClose}>
      <span className="snow" aria-hidden="true" />
      <div className="xmas-finish-art">
        <Sleigh />
      </div>
      <div className="xmas-finish-text">
        <h2 id="finish-title">Ho ho ho!</h2>
        <p id="finish-text">
          <strong>{name} is all done</strong>
          <span className="muted">{count === 1 ? '1 link finished' : `All ${linkCount(count)} finished`}</span>
        </p>
        <button
          type="button"
          autoFocus
          className="btn btn-big ink"
          onClick={() => {
            onClose()
            if (back) navigate(back.to)
          }}
        >
          {back ? `Back to ${back.name}` : 'Keep going'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            onUndo()
            onClose()
          }}
        >
          Undo
        </button>
      </div>
    </dialog>
  )
}
