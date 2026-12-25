import { useEffect, useState, type FormEvent } from 'react'
import { cancelInvite, saveProfile, useFriends } from '../data/friends'
import { useStore } from '../data/store'
import {
  createBoardInvite,
  createTogether,
  deleteTogether,
  dropLinks,
  editTogether,
  handOver,
  inviteFriend,
  removeFromBoard,
} from '../data/together'
import { linkCount } from '../lib/boards'
import { daysLeft, type Friend } from '../lib/friends'
import { sortForBoard } from '../lib/stats'
import { PLACES, placesTaken, type TogetherBoard } from '../lib/together'
import type { BoardKind } from '../lib/types'
import BoardKindPicker from './BoardKindPicker'
import Character from './Character'
import { IconCheck, IconLink, IconMore } from './Icons'
import InviteSheet from './InviteSheet'
import ProfileForm from './ProfileForm'
import Sheet from './Sheet'

const OFFLINE = 'You’re offline. Connect and try again.'

/** Runs one change at a time and keeps what went wrong, for a message in the sheet. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (action: () => Promise<void>) => {
    // Without a connection the change would wait in a queue, and nobody else would see it.
    if (!navigator.onLine) return setError(OFFLINE)
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      console.error(err)
      setError('That didn’t work. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, setError, run }
}

/** A new board to share with friends: empty, or a copy of one of your own. */
export function NewTogetherSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { user, boards, items, showToast } = useStore()
  const uid = user!.uid
  const { profile, friends, failed } = useFriends(uid)
  const { busy, error, setError, run } = useAction()
  const [copying, setCopying] = useState(false)
  const [copyId, setCopyId] = useState<string | null>(null)
  const [notes, setNotes] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<BoardKind>('todo')
  const [chosen, setChosen] = useState<string[]>([])

  if (profile === undefined || (profile && !friends)) {
    return (
      <Sheet title="New board together" onClose={onClose}>
        <p className="muted empty">{failed ? 'Could not load your friends. Please try again later.' : navigator.onLine ? 'Loading…' : OFFLINE}</p>
      </Sheet>
    )
  }
  if (!profile) {
    return (
      <Sheet title="First, your profile" onClose={onClose}>
        <p className="muted">This is all your friends see. Never your email or Google photo.</p>
        <ProfileForm onSave={(p) => saveProfile(uid, p, [], [])} onCancel={onClose} />
      </Sheet>
    )
  }

  const source = copying ? boards.find((b) => b.id === copyId) : undefined
  const links = source ? sortForBoard(items.filter((i) => i.boardId === source.id)) : []
  const people = 1 + chosen.length
  const full = people >= PLACES

  const pick = (id: string) => {
    const board = boards.find((b) => b.id === id)!
    setCopyId(id)
    setName(board.name)
    setKind(board.kind)
    setError(null)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (copying && !source) return setError('Choose the board to copy.')
    if (!name.trim()) return setError('Give the board a name.')
    run(async () => {
      const board = {
        name: name.trim(),
        kind,
        tags: source?.tags ?? [],
        links: links.map((i) => ({ url: i.url, source: i.source, title: i.title, note: notes ? i.note : '', tagIds: i.tagIds })),
      }
      const { id, failed: missed } = await createTogether(uid, profile, board, friends!.filter((f) => chosen.includes(f.uid)))
      if (missed.length) showToast(`Could not invite ${missed.map((f) => f.name).join(', ')}. Try again from People.`)
      onCreated(id)
    })
  }

  return (
    <Sheet title="New board together" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {boards.length > 0 && (
          <div className="segmented well" role="radiogroup" aria-label="Start with">
            {[false, true].map((copy) => (
              <button
                key={String(copy)}
                type="button"
                role="radio"
                aria-checked={copying === copy}
                className={copying === copy ? 'segment knob' : 'segment'}
                onClick={() => {
                  setCopying(copy)
                  setError(null)
                }}
              >
                {copy ? 'Copy one of mine' : 'Start empty'}
              </button>
            ))}
          </div>
        )}
        {copying && (
          <>
            <div className="field">
              <span className="field-label">Board to copy</span>
              <div className="chips" role="radiogroup" aria-label="Board to copy">
                {boards.map((b) => (
                  <button key={b.id} type="button" role="radio" aria-checked={b.id === copyId} className={b.id === copyId ? 'chip ink' : 'chip knob'} onClick={() => pick(b.id)}>
                    {b.name}
                  </button>
                ))}
              </div>
              <span className="field-hint">
                {source ? `Copies ${linkCount(links.length)}. Your own board stays private.` : 'Your own board stays private.'}
              </span>
            </div>
            <label className="toggle-row share-row raise">
              <span>
                <span className="toggle-label">Include my notes</span>
                <span className="muted small-13">Everyone on the board can see them</span>
              </span>
              <input type="checkbox" role="switch" className="switch" checked={notes} onChange={(e) => setNotes(e.target.checked)} />
            </label>
          </>
        )}
        <label className="field">
          <span className="field-label">Name</span>
          <input
            className="input well"
            value={name}
            maxLength={40}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
          />
        </label>
        <BoardKindPicker value={kind} onChange={setKind} />
        <div className="field">
          <span className="people-head">
            <span className="field-label">Invite friends</span>
            <span className="muted small-13">
              {people} of {PLACES} people
            </span>
          </span>
          {friends!.length === 0 ? (
            <span className="field-hint">You have no friends here yet. Create the board, then send an invitation link from it.</span>
          ) : (
            <ul className="friend-list">
              {friends!.map((f) => {
                const on = chosen.includes(f.uid)
                return (
                  <li key={f.uid} className="raise friend-card friend-row">
                    <Character who={f.character} size={36} />
                    <span className="friend-name friend-text">{f.name}</span>
                    <button
                      type="button"
                      className={on ? 'chip chip-sm ink' : 'chip chip-sm knob'}
                      aria-pressed={on}
                      aria-label={`Invite ${f.name}`}
                      disabled={!on && full}
                      onClick={() => setChosen((c) => (on ? c.filter((x) => x !== f.uid) : [...c, f.uid]))}
                    >
                      {on && <IconCheck size={14} />} Invite
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="sheet-actions">
          <button type="button" className="btn knob" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn ink" disabled={busy}>
            {busy ? 'Creating…' : 'Create board'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}

/** Name and type, for the owner. */
export function EditTogetherSheet({ board, onClose }: { board: TogetherBoard; onClose: () => void }) {
  const { busy, error, setError, run } = useAction()
  const [name, setName] = useState(board.name)
  const [kind, setKind] = useState(board.kind)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give the board a name.')
    run(async () => {
      await editTogether(board.id, name.trim(), kind)
      onClose()
    })
  }
  return (
    <Sheet title="Edit board" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Name</span>
          <input className="input well" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <BoardKindPicker value={kind} onChange={setKind} />
        <p className="muted small-13">Changes for everyone on the board.</p>
        {error && <p className="form-error">{error}</p>}
        <div className="sheet-actions">
          <button type="button" className="btn knob" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn ink" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}

/** Who is on the board. The owner invites, removes and hands over from here. */
export function PeopleSheet({ board, onClose }: { board: TogetherBoard; onClose: () => void }) {
  const { user } = useStore()
  const uid = user!.uid
  const { profile, friends, invites, invitesReady } = useFriends(uid)
  const { busy, error, run } = useAction()
  const [picked, setPicked] = useState<string | null>(null)
  const [linkId, setLinkId] = useState<string | null>(null)
  const { ownerId, memberIds, invitedIds, linkIds, lastLink, people } = board.together
  const owner = ownerId === uid
  const taken = placesTaken(board.together)
  const left = PLACES - taken
  const waiting = invites.filter((i) => linkIds.includes(i.id))

  // A link can end without joining: it ran out, or was used only to become friends. Then its place is free again.
  const dead = owner && invitesReady ? linkIds.filter((id) => !invites.some((i) => i.id === id)).join(' ') : ''
  useEffect(() => {
    if (dead) dropLinks(board.id, dead.split(' ')).catch(console.warn)
  }, [dead, board.id])

  if (linkId && profile) {
    const joined = lastLink === linkId ? people[memberIds[memberIds.length - 1]] : undefined
    return <InviteSheet inviteId={linkId} me={profile} boardName={board.name} accepted={joined} onClose={() => setLinkId(null)} />
  }

  const person = picked ? people[picked] : undefined
  if (picked && person) {
    return (
      <Sheet title={person.name} onClose={() => setPicked(null)}>
        <p className="muted">
          Remove them and they can no longer open this board. The links they added stay. Or make them the owner: then they decide who is on it, and you
          stay as a member.
        </p>
        {error && <p className="form-error">{error}</p>}
        <div className="sheet-stack">
          <button type="button" className="btn knob" disabled={busy} onClick={() => run(async () => { await handOver(uid, board.id, picked); setPicked(null) })}>
            Make {person.name} the owner
          </button>
          <button type="button" className="btn danger" disabled={busy} onClick={() => run(async () => { await removeFromBoard(board.id, picked); setPicked(null) })}>
            Remove from board
          </button>
          <button type="button" className="btn" onClick={() => setPicked(null)}>
            Cancel
          </button>
        </div>
      </Sheet>
    )
  }

  const others = friends?.filter((f) => !people[f.uid]) ?? []
  const invite = (f: Friend) => run(() => inviteFriend(board.id, f))

  return (
    <Sheet title="People" onClose={onClose}>
      <p className="muted">
        {taken} of {PLACES} places taken{left <= 0 ? '. This board is full.' : '.'}
        {!owner && ` ${people[ownerId]?.name ?? 'The owner'} can invite people.`}
      </p>
      <ul className="friend-list">
        {memberIds.map((id) => (
          <li key={id} className="raise friend-card friend-row">
            {people[id] && <Character who={people[id].character} size={40} />}
            <span className="friend-text">
              <span className="friend-name">{people[id]?.name}</span>
              {(id === uid || id === ownerId) && <span className="muted small-13">{id !== uid ? 'Owner' : id === ownerId ? 'You, the owner' : 'You'}</span>}
            </span>
            {owner && id !== uid && (
              <button type="button" className="round-btn small-btn" aria-label={`Options for ${people[id]?.name}`} onClick={() => setPicked(id)}>
                <IconMore size={20} />
              </button>
            )}
          </li>
        ))}
        {invitedIds.map((id) => (
          <li key={id} className="friend-waiting friend-row">
            {people[id] && <Character who={people[id].character} size={40} />}
            <span className="friend-text">
              <span className="friend-name">{people[id]?.name}</span>
              <span className="muted small-13">Invited, no answer yet</span>
            </span>
            {owner && (
              <button type="button" className="btn knob" disabled={busy} aria-label={`Cancel the invitation for ${people[id]?.name}`} onClick={() => run(() => removeFromBoard(board.id, id))}>
                Cancel
              </button>
            )}
          </li>
        ))}
        {waiting.map((i) => (
          <li key={i.id} className="friend-waiting friend-row">
            <button type="button" className="friend-text friend-row" onClick={() => setLinkId(i.id)}>
              <IconLink size={20} />
              <span>
                <span className="toggle-label">Invitation link</span>
                <span className="muted small-13">{daysLeft(i.createdAt)}</span>
              </span>
            </button>
            <button type="button" className="btn knob" disabled={busy} aria-label="Cancel the invitation link" onClick={() => run(() => cancelInvite(i))}>
              Cancel
            </button>
          </li>
        ))}
      </ul>

      {owner && left > 0 && (
        <>
          {others.length > 0 && (
            <>
              <h3 className="field-label">Invite a friend</h3>
              <ul className="friend-list">
                {others.map((f) => (
                  <li key={f.uid} className="raise friend-card friend-row">
                    <Character who={f.character} size={36} />
                    <span className="friend-name friend-text">{f.name}</span>
                    <button type="button" className="btn ink" disabled={busy} aria-label={`Invite ${f.name}`} onClick={() => invite(f)}>
                      Invite
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" className="friend-waiting friend-row" disabled={busy || !profile} onClick={() => run(async () => setLinkId(await createBoardInvite(uid, profile!, board)))}>
            <IconLink size={20} />
            <span className="friend-text">
              <span className="toggle-label">Not a friend yet?</span>
              <span className="muted small-13">Send a link: they join this board and become your friend</span>
            </span>
          </button>
        </>
      )}
      {error && <p className="form-error">{error}</p>}
      <div className="sheet-actions">
        <button type="button" className="btn knob" onClick={onClose}>
          Close
        </button>
      </div>
    </Sheet>
  )
}

/** Leaving. The owner first says who takes the board over. */
export function LeaveSheet({ board, onClose, onLeft }: { board: TogetherBoard; onClose: () => void; onLeft: () => void }) {
  const { user, showToast } = useStore()
  const uid = user!.uid
  const { busy, error, setError, run } = useAction()
  const { ownerId, memberIds, people } = board.together
  const owner = ownerId === uid
  const others = memberIds.filter((id) => id !== uid)
  const [heir, setHeir] = useState<string | null>(others.length === 1 ? others[0] : null)

  if (owner && others.length === 0) {
    return (
      <Sheet title={`Leave ${board.name}?`} onClose={onClose}>
        <p className="muted">You’re the only one on this board. Delete it instead, from the same menu.</p>
        <div className="sheet-actions">
          <button type="button" className="btn ink" onClick={onClose}>
            OK
          </button>
        </div>
      </Sheet>
    )
  }

  const leave = () => {
    if (owner && !heir) return setError('Choose who takes over.')
    run(async () => {
      if (owner) await handOver(uid, board.id, heir!)
      await removeFromBoard(board.id, uid)
      showToast(`You left ${board.name}`)
      onLeft()
    })
  }

  return (
    <Sheet title={`Leave ${board.name}?`} onClose={onClose}>
      <p className="muted">The links you added stay on the board. To come back, you need a new invitation.</p>
      {owner && (
        <div className="field">
          <span className="field-label">Who takes it over?</span>
          <div className="chips" role="radiogroup" aria-label="New owner">
            {others.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={heir === id}
                className={heir === id ? 'chip ink' : 'chip knob'}
                onClick={() => {
                  setHeir(id)
                  setError(null)
                }}
              >
                {people[id]?.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="form-error">{error}</p>}
      <div className="sheet-actions">
        <button type="button" className="btn knob" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn danger" disabled={busy} onClick={leave}>
          {busy ? 'Leaving…' : 'Leave board'}
        </button>
      </div>
    </Sheet>
  )
}

export function DeleteTogetherSheet({ board, links, onClose, onDeleted }: { board: TogetherBoard; links: number; onClose: () => void; onDeleted: () => void }) {
  const { user, showToast } = useStore()
  const { busy, error, run } = useAction()
  return (
    <Sheet title={`Delete ${board.name}?`} onClose={onClose}>
      <p className="muted">
        {links > 0 ? `The board and its ${linkCount(links)} disappear` : 'The board disappears'} for everyone on it. This can’t be undone. To keep it for the
        others, leave it instead.
      </p>
      {error && <p className="form-error">{error}</p>}
      <div className="sheet-actions">
        <button type="button" className="btn knob" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn danger"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await deleteTogether(user!.uid, board.id)
              showToast(`Deleted ${board.name}`)
              onDeleted()
            })
          }
        >
          {busy ? 'Deleting…' : 'Delete for everyone'}
        </button>
      </div>
    </Sheet>
  )
}
