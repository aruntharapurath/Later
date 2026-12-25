import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../data/store'
import { countGroupBoards, join, removePerson, useTogether } from '../data/together'
import { BOARD_KINDS } from '../lib/types'
import { boardCount, isGroup, sharedPath, type Shared } from '../lib/together'
import Character from './Character'

/** Asked from the server, since a group's boards aren't loaded before joining. */
function GroupSize({ id }: { id: string }) {
  const [n, setN] = useState<number | null>(null)
  useEffect(() => {
    let current = true
    countGroupBoards(id).then((count) => current && setN(count), console.warn)
    return () => {
      current = false
    }
  }, [id])
  return n === null ? null : <> with {boardCount(n)}</>
}

/** Boards and groups a friend invited you to, with Join and Decline. Nothing when there are none. */
export default function BoardInvitations() {
  const { user, showToast } = useStore()
  const { invitations } = useTogether()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const uid = user?.uid
  if (!uid || invitations.length === 0) return null

  const answer = async (shared: Shared, yes: boolean) => {
    if (!navigator.onLine) return showToast('You’re offline. Connect and try again.')
    setBusy(true)
    try {
      if (yes) {
        await join(shared.id, uid, shared.together.people[uid])
        navigate(sharedPath(shared.id, isGroup(shared)))
      } else {
        await removePerson(shared.id, uid)
        showToast(`Declined ${shared.name}`)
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
                {b.name} ·{' '}
                {isGroup(b) ? (
                  <>
                    Group
                    <GroupSize id={b.id} />
                  </>
                ) : (
                  BOARD_KINDS[b.kind].label
                )}{' '}
                · {memberIds.length} {memberIds.length === 1 ? 'person' : 'people'}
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
