import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../data/store'
import { joinBoard, removeFromBoard, useTogether } from '../data/together'
import { BOARD_KINDS } from '../lib/types'
import type { TogetherBoard } from '../lib/together'
import Character from './Character'

/** Boards a friend invited you to, with Join and Decline. Nothing when there are none. */
export default function BoardInvitations() {
  const { user, showToast } = useStore()
  const { invitations } = useTogether()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const uid = user?.uid
  if (!uid || invitations.length === 0) return null

  const answer = async (board: TogetherBoard, join: boolean) => {
    if (!navigator.onLine) return showToast('You’re offline. Connect and try again.')
    setBusy(true)
    try {
      if (join) {
        await joinBoard(board.id, uid, board.together.people[uid])
        navigate(`/together/${board.id}`)
      } else {
        await removeFromBoard(board.id, uid)
        showToast(`Declined ${board.name}`)
      }
    } catch (err) {
      console.error(err)
      showToast('That didn’t work. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="friend-list" aria-label="Invitations">
      {invitations.map((b) => {
        const { people, ownerId, memberIds } = b.together
        const from = people[ownerId]
        return (
          <article key={b.id} className="raise friend-card board-invitation">
            {from && <Character who={from.character} size={48} />}
            <div className="friend-text">
              <h2 className="friend-name">{from?.name ?? 'A friend'} invited you</h2>
              <p className="muted small-13">
                {b.name} · {BOARD_KINDS[b.kind].label} · {memberIds.length} {memberIds.length === 1 ? 'person' : 'people'}
              </p>
              <div className="board-invitation-actions">
                <button type="button" className="btn ink" disabled={busy} aria-label={`Join ${b.name}`} onClick={() => answer(b, true)}>
                  Join
                </button>
                <button type="button" className="btn knob" disabled={busy} aria-label={`Decline ${b.name}`} onClick={() => answer(b, false)}>
                  Decline
                </button>
              </div>
            </div>
          </article>
        )
      })}
    </section>
  )
}
