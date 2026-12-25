import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { cancelInvite, saveProfile, useFriends } from '../data/friends'
import { useStore } from '../data/store'
import {
  addGroupBoard,
  createSharedInvite,
  createTogether,
  createTogetherGroup,
  deleteTogether,
  deleteTogetherGroup,
  dropLinks,
  editTogether,
  editTogetherGroup,
  handOver,
  inviteFriend,
  removePerson,
  type NewTogether,
} from '../data/together'
import { linkCount } from '../lib/boards'
import { daysLeft, type Friend, type Profile } from '../lib/friends'
import { boardsInGroup } from '../lib/groups'
import { sortForBoard } from '../lib/stats'
import { boardCount, isGroup, PLACES, placesTaken, wordFor, type Shared, type TogetherBoard, type TogetherGroup } from '../lib/together'
import type { Board, BoardKind, Item } from '../lib/types'
import BoardKindPicker from './BoardKindPicker'
import Character from './Character'
import { GroupFields, type GroupDraft } from './GroupPickers'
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

/** Making something with friends needs a profile and the friends list first. */
function WithFriends({ title, onClose, children }: { title: string; onClose: () => void; children: (profile: Profile, friends: Friend[]) => ReactNode }) {
  const uid = useStore().user!.uid
  const { profile, friends, failed } = useFriends(uid)
  if (profile === undefined || (profile && !friends)) {
    return (
      <Sheet title={title} onClose={onClose}>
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
  return children(profile, friends!)
}

function StartWith({ copying, onChange }: { copying: boolean; onChange: (copying: boolean) => void }) {
  return (
    <div className="segmented well" role="radiogroup" aria-label="Start with">
      {[false, true].map((copy) => (
        <button key={String(copy)} type="button" role="radio" aria-checked={copying === copy} className={copying === copy ? 'segment knob' : 'segment'} onClick={() => onChange(copy)}>
          {copy ? 'Copy one of mine' : 'Start empty'}
        </button>
      ))}
    </div>
  )
}

/** What to copy, and whether notes come along. */
function CopyField({ word, options, value, onPick, hint, notes, onNotes }: {
  word: 'board' | 'group'
  options: { id: string; name: string }[]
  value: string | null
  onPick: (id: string) => void
  hint: string
  notes: boolean
  onNotes: (on: boolean) => void
}) {
  const label = word === 'board' ? 'Board to copy' : 'Group to copy'
  return (
    <>
      <div className="field">
        <span className="field-label">{label}</span>
        <div className="chips" role="radiogroup" aria-label={label}>
          {options.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={o.id === value} className={o.id === value ? 'chip ink' : 'chip knob'} onClick={() => onPick(o.id)}>
              {o.name}
            </button>
          ))}
        </div>
        <span className="field-hint">{hint}</span>
      </div>
      <label className="toggle-row share-row raise">
        <span>
          <span className="toggle-label">Include my notes</span>
          <span className="muted small-13">Everyone {word === 'board' ? 'on the board' : 'in the group'} can see them</span>
        </span>
        <input type="checkbox" role="switch" className="switch" checked={notes} onChange={(e) => onNotes(e.target.checked)} />
      </label>
    </>
  )
}

function InviteField({ word, friends, chosen, onChange }: { word: 'board' | 'group'; friends: Friend[]; chosen: string[]; onChange: (uids: string[]) => void }) {
  const people = 1 + chosen.length
  return (
    <div className="field">
      <span className="people-head">
        <span className="field-label">Invite friends</span>
        <span className="muted small-13">
          {people} of {PLACES} people
        </span>
      </span>
      {friends.length === 0 ? (
        <span className="field-hint">You have no friends here yet. Create the {word}, then send an invitation link from it.</span>
      ) : (
        <ul className="friend-list">
          {friends.map((f) => {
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
                  disabled={!on && people >= PLACES}
                  onClick={() => onChange(on ? chosen.filter((x) => x !== f.uid) : [...chosen, f.uid])}
                >
                  {on && <IconCheck size={14} />} Invite
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function CreateActions({ busy, label, onClose }: { busy: boolean; label: string; onClose: () => void }) {
  return (
    <div className="sheet-actions">
      <button type="button" className="btn knob" onClick={onClose}>
        Cancel
      </button>
      <button type="submit" className="btn ink" disabled={busy}>
        {busy ? 'Creating…' : label}
      </button>
    </div>
  )
}

const missedText = (missed: Friend[]) => `Could not invite ${missed.map((f) => f.name).join(', ')}. Try again from People.`

/** One of your own boards, as the start of a new one. */
const copyOf = (board: Board, items: Item[], notes: boolean): NewTogether => ({
  name: board.name,
  kind: board.kind,
  tags: board.tags,
  links: sortForBoard(items.filter((i) => i.boardId === board.id)).map((i) => ({ url: i.url, source: i.source, title: i.title, note: notes ? i.note : '', tagIds: i.tagIds })),
})

interface NewProps {
  onClose: () => void
  onCreated: (id: string) => void
}

/** A new board to share with friends, empty or a copy of one of your own. In a group its people are the group's. */
export function NewTogetherSheet({ group, ...props }: NewProps & { group?: TogetherGroup }) {
  if (group) return <NewBoard group={group} {...props} />
  return (
    <WithFriends title="New board together" onClose={props.onClose}>
      {(profile, friends) => <NewBoard profile={profile} friends={friends} {...props} />}
    </WithFriends>
  )
}

function NewBoard({ group, profile, friends = [], onClose, onCreated }: NewProps & { group?: TogetherGroup; profile?: Profile; friends?: Friend[] }) {
  const { user, boards, items, showToast } = useStore()
  const uid = user!.uid
  const { busy, error, setError, run } = useAction()
  const [copying, setCopying] = useState(false)
  const [copyId, setCopyId] = useState<string | null>(null)
  const [notes, setNotes] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<BoardKind>('todo')
  const [chosen, setChosen] = useState<string[]>([])

  const source = copying ? boards.find((b) => b.id === copyId) : undefined
  const copy = source && copyOf(source, items, notes)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (copying && !source) return setError('Choose the board to copy.')
    if (!name.trim()) return setError('Give the board a name.')
    run(async () => {
      const board = { tags: copy?.tags ?? [], links: copy?.links ?? [], name: name.trim(), kind }
      if (group) return onCreated(await addGroupBoard(uid, group.id, board))
      const { id, failed } = await createTogether(uid, profile!, board, friends.filter((f) => chosen.includes(f.uid)))
      if (failed.length) showToast(missedText(failed))
      onCreated(id)
    })
  }

  return (
    <Sheet title={group ? `New board in ${group.name}` : 'New board together'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {boards.length > 0 && (
          <StartWith
            copying={copying}
            onChange={(on) => {
              setCopying(on)
              setError(null)
            }}
          />
        )}
        {copying && (
          <CopyField
            word="board"
            options={boards}
            value={copyId}
            onPick={(id) => {
              const board = boards.find((b) => b.id === id)!
              setCopyId(id)
              setName(board.name)
              setKind(board.kind)
              setError(null)
            }}
            hint={copy ? `Copies ${linkCount(copy.links.length)}. Your own board stays private.` : 'Your own board stays private.'}
            notes={notes}
            onNotes={setNotes}
          />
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
        {group ? <p className="muted small-13">Everyone in {group.name} sees this board and can add links.</p> : <InviteField word="board" friends={friends} chosen={chosen} onChange={setChosen} />}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <CreateActions busy={busy} label="Create board" onClose={onClose} />
      </form>
    </Sheet>
  )
}

/** A new group to share with friends: empty, or a copy of one of your own with its boards. */
export function NewTogetherGroupSheet(props: NewProps) {
  return (
    <WithFriends title="New group together" onClose={props.onClose}>
      {(profile, friends) => <NewGroup profile={profile} friends={friends} {...props} />}
    </WithFriends>
  )
}

function NewGroup({ profile, friends, onClose, onCreated }: NewProps & { profile: Profile; friends: Friend[] }) {
  const { user, boards, groups, items, showToast } = useStore()
  const { busy, error, setError, run } = useAction()
  const [copying, setCopying] = useState(false)
  const [copyId, setCopyId] = useState<string | null>(null)
  const [notes, setNotes] = useState(false)
  const [draft, setDraft] = useState<GroupDraft>({ name: '', color: 'lavender', icon: null })
  const [chosen, setChosen] = useState<string[]>([])

  const source = copying ? groups.find((g) => g.id === copyId) : undefined
  const copies = source ? boardsInGroup(boards, source.id).map((b) => copyOf(b, items, notes)) : []
  const links = copies.reduce((n, b) => n + b.links.length, 0)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (copying && !source) return setError('Choose the group to copy.')
    if (!draft.name.trim()) return setError('Give the group a name.')
    run(async () => {
      const { id, failed } = await createTogetherGroup(user!.uid, profile, { name: draft.name.trim(), icon: draft.icon, boards: copies }, friends.filter((f) => chosen.includes(f.uid)))
      if (failed.length) showToast(missedText(failed))
      onCreated(id)
    })
  }

  return (
    <Sheet title="New group together" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {groups.length > 0 && (
          <StartWith
            copying={copying}
            onChange={(on) => {
              setCopying(on)
              setError(null)
            }}
          />
        )}
        {copying && (
          <CopyField
            word="group"
            options={groups}
            value={copyId}
            onPick={(id) => {
              const group = groups.find((g) => g.id === id)!
              setCopyId(id)
              setDraft({ ...draft, name: group.name, icon: group.icon })
              setError(null)
            }}
            hint={source ? `Copies ${boardCount(copies.length)} and ${linkCount(links)}. Your own group stays private.` : 'Your own group stays private.'}
            notes={notes}
            onNotes={setNotes}
          />
        )}
        <div className="field">
          <span className="field-label">Name and icon</span>
          <GroupFields
            draft={draft}
            onChange={(d) => {
              setDraft(d)
              setError(null)
            }}
          />
        </div>
        <InviteField word="group" friends={friends} chosen={chosen} onChange={setChosen} />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <CreateActions busy={busy} label="Create group" onClose={onClose} />
      </form>
    </Sheet>
  )
}

/** A group's name and icon, for the owner. */
export function EditTogetherGroupSheet({ group, onClose }: { group: TogetherGroup; onClose: () => void }) {
  const { busy, error, setError, run } = useAction()
  const [draft, setDraft] = useState<GroupDraft>({ name: group.name, color: 'lavender', icon: group.icon })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.name.trim()) return setError('Give the group a name.')
    run(async () => {
      await editTogetherGroup(group.id, draft.name.trim(), draft.icon)
      onClose()
    })
  }
  return (
    <Sheet title="Edit group" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <GroupFields draft={draft} onChange={setDraft} />
        <p className="muted small-13">Changes for everyone in the group.</p>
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

/** Name and type, for the owner or whoever made it. */
export function EditTogetherSheet({ board, onClose }: { board: TogetherBoard; onClose: () => void }) {
  const { busy, error, setError, run } = useAction()
  const [name, setName] = useState(board.name)
  const [kind, setKind] = useState(board.kind)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Give the board a name.')
    run(async () => {
      await editTogether(board, name.trim(), kind)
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

/** Who is on a board or in a group. The owner invites, removes and hands over from here. */
export function PeopleSheet({ shared, onClose }: { shared: Shared; onClose: () => void }) {
  const word = wordFor(shared)
  const { user } = useStore()
  const uid = user!.uid
  const { profile, friends, invites, invitesReady } = useFriends(uid)
  const { busy, error, run } = useAction()
  const [picked, setPicked] = useState<string | null>(null)
  const [linkId, setLinkId] = useState<string | null>(null)
  const { ownerId, memberIds, invitedIds, linkIds, lastLink, people } = shared.together
  const owner = ownerId === uid
  const taken = placesTaken(shared.together)
  const left = PLACES - taken
  const waiting = invites.filter((i) => linkIds.includes(i.id))

  // A link can end without joining: it ran out, or was used only to become friends. Then its place is free again.
  const dead = owner && invitesReady ? linkIds.filter((id) => !invites.some((i) => i.id === id)).join(' ') : ''
  useEffect(() => {
    if (dead) dropLinks(shared.id, dead.split(' ')).catch(console.warn)
  }, [dead, shared.id])

  if (linkId && profile) {
    const joined = lastLink === linkId ? people[memberIds[memberIds.length - 1]] : undefined
    return <InviteSheet inviteId={linkId} me={profile} to={{ name: shared.name, group: isGroup(shared) }} accepted={joined} onClose={() => setLinkId(null)} />
  }

  const person = picked ? people[picked] : undefined
  if (picked && person) {
    return (
      <Sheet title={person.name} onClose={() => setPicked(null)}>
        <p className="muted">
          Remove them and they can no longer open this {word}. The links they added stay. Or make them the owner: then they decide who is {word === 'board' ? 'on' : 'in'} it, and you
          stay as a member.
        </p>
        {error && <p className="form-error">{error}</p>}
        <div className="sheet-stack">
          <button type="button" className="btn knob" disabled={busy} onClick={() => run(async () => { await handOver(uid, shared.id, picked); setPicked(null) })}>
            Make {person.name} the owner
          </button>
          <button type="button" className="btn danger" disabled={busy} onClick={() => run(async () => { await removePerson(shared.id, picked); setPicked(null) })}>
            Remove from {word}
          </button>
          <button type="button" className="btn" onClick={() => setPicked(null)}>
            Cancel
          </button>
        </div>
      </Sheet>
    )
  }

  const others = friends?.filter((f) => !people[f.uid]) ?? []
  const invite = (f: Friend) => run(() => inviteFriend(shared.id, f))

  return (
    <Sheet title="People" onClose={onClose}>
      <p className="muted">
        {taken} of {PLACES} places taken{left <= 0 ? `. This ${word} is full.` : '.'}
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
              <button type="button" className="btn knob" disabled={busy} aria-label={`Cancel the invitation for ${people[id]?.name}`} onClick={() => run(() => removePerson(shared.id, id))}>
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
          <button type="button" className="friend-waiting friend-row" disabled={busy || !profile} onClick={() => run(async () => setLinkId(await createSharedInvite(uid, profile!, shared)))}>
            <IconLink size={20} />
            <span className="friend-text">
              <span className="toggle-label">Not a friend yet?</span>
              <span className="muted small-13">Send a link: they join this {word} and become your friend</span>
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
export function LeaveSheet({ shared, onClose, onLeft }: { shared: Shared; onClose: () => void; onLeft: () => void }) {
  const word = wordFor(shared)
  const { user, showToast } = useStore()
  const uid = user!.uid
  const { busy, error, setError, run } = useAction()
  const { ownerId, memberIds, people } = shared.together
  const owner = ownerId === uid
  const others = memberIds.filter((id) => id !== uid)
  const [heir, setHeir] = useState<string | null>(others.length === 1 ? others[0] : null)

  if (owner && others.length === 0) {
    return (
      <Sheet title={`Leave ${shared.name}?`} onClose={onClose}>
        <p className="muted">You’re the only one {word === 'board' ? 'on this board' : 'in this group'}. Delete it instead, from the same menu.</p>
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
      if (owner) await handOver(uid, shared.id, heir!)
      await removePerson(shared.id, uid)
      showToast(`You left ${shared.name}`)
      onLeft()
    })
  }

  return (
    <Sheet title={`Leave ${shared.name}?`} onClose={onClose}>
      <p className="muted">{word === 'board' ? 'The links you added stay on the board.' : 'You leave all its boards. The boards you made and the links you added stay.'} To come back, you need a new invitation.</p>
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
          {busy ? 'Leaving…' : `Leave ${word}`}
        </button>
      </div>
    </Sheet>
  )
}

/** `inside` says what goes with it: "5 links", or "3 boards and all their links". */
export function DeleteTogetherSheet({ shared, inside, onClose, onDeleted }: { shared: Shared; inside: string | null; onClose: () => void; onDeleted: () => void }) {
  const word = wordFor(shared)
  const inGroup = !isGroup(shared) && !!shared.together.groupId
  const { user, showToast } = useStore()
  const { busy, error, run } = useAction()
  return (
    <Sheet title={`Delete ${shared.name}?`} onClose={onClose}>
      <p className="muted">
        {inside ? `The ${word} and its ${inside} disappear` : `The ${word} disappears`} for everyone {word === 'group' || inGroup ? 'in the group' : 'on it'}. This can’t be undone.
        {!inGroup && ' To keep it for the others, leave it instead.'}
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
              await (isGroup(shared) ? deleteTogetherGroup(user!.uid, shared.id) : deleteTogether(user!.uid, shared))
              showToast(`Deleted ${shared.name}`)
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
