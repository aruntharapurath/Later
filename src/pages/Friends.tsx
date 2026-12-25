import { useState } from 'react'
import { Link } from 'react-router-dom'
import Character from '../components/Character'
import EmptyState from '../components/EmptyState'
import { IconBack, IconForward, IconLink, IconMore, IconPeople, IconPlus } from '../components/Icons'
import InviteSheet from '../components/InviteSheet'
import ProfileForm from '../components/ProfileForm'
import Sheet from '../components/Sheet'
import { cancelInvite, createInvite, removeFriend, saveProfile, useFriends } from '../data/friends'
import { useStore } from '../data/store'
import { useTogether } from '../data/together'
import { daysLeft, type Friend } from '../lib/friends'

export default function FriendsPage() {
  const { user, showToast } = useStore()
  const uid = user?.uid
  const { profile, friends, invites, failed } = useFriends(uid)
  const together = useTogether()
  const boardIds = [...together.boards, ...together.invitations].map((b) => b.id)
  const [editing, setEditing] = useState(false)
  const [inviting, setInviting] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Friend | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<void>) => {
    // Without a connection the change would wait in a queue, and nobody else would see it.
    if (!navigator.onLine) return showToast('You’re offline. Connect and try again.')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      console.error(err)
      showToast('That didn’t work. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const topbar = (
    <div className="topbar">
      <Link to="/settings" className="round-btn knob" aria-label="Back to Settings">
        <IconBack size={20} />
      </Link>
    </div>
  )

  if (!uid || profile === undefined || (profile && !friends)) {
    return (
      <main className="screen narrow">
        {topbar}
        <h1 className="screen-title">Friends</h1>
        <p className="muted empty">{failed ? 'Could not load your friends. Please try again later.' : navigator.onLine ? 'Loading…' : 'You’re offline. Connect to see your friends.'}</p>
      </main>
    )
  }

  if (!profile) {
    return (
      <main className="screen narrow">
        {topbar}
        <h1 className="screen-title">Your profile</h1>
        <p className="muted">This is all your friends see. Never your email or Google photo.</p>
        <ProfileForm onSave={(p) => saveProfile(uid, p, [], [])} />
      </main>
    )
  }

  return (
    <main className="screen narrow">
      {topbar}
      <h1 className="screen-title">Friends</h1>

      <section className="raise friend-card friend-row" aria-label="Your profile">
        <Character who={profile.character} size={52} />
        <div className="friend-text">
          <p className="friend-name">{profile.name}</p>
          <p className="muted small-13">You</p>
        </div>
        <button type="button" className="btn knob" onClick={() => setEditing(true)}>
          Edit
        </button>
      </section>

      <button type="button" className="btn btn-big btn-split ink" disabled={busy} onClick={() => run(async () => setInviting(await createInvite(uid, profile)))}>
        Invite a friend
        <span className="lime-circle big">
          <IconPlus size={20} />
        </span>
      </button>

      <Link to="/together" className="raise friend-card friend-row">
        <span className="friend-link-icon">
          <IconPeople size={22} />
        </span>
        <span className="friend-text">
          <span className="friend-name">Boards together</span>
          <span className="muted small-13">Fill a board with friends</span>
        </span>
        <IconForward size={20} />
      </Link>

      {friends!.length === 0 ? (
        <EmptyState title="No friends here yet">Invite someone with a link, then make boards together.</EmptyState>
      ) : (
        <>
          <h2 className="section-title">{friends!.length === 1 ? '1 friend' : `${friends!.length} friends`}</h2>
          <ul className="friend-list">
            {friends!.map((f) => (
              <li key={f.uid} className="raise friend-card friend-row">
                <Character who={f.character} />
                <p className="friend-name friend-text">{f.name}</p>
                <button type="button" className="round-btn small-btn" aria-label={`Options for ${f.name}`} onClick={() => setRemoving(f)}>
                  <IconMore size={20} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {invites.length > 0 && (
        <>
          <h2 className="section-title">Waiting</h2>
          <ul className="friend-list">
            {invites.map((i) => (
              <li key={i.id} className="friend-waiting friend-row">
                <button type="button" className="friend-text friend-row" onClick={() => setInviting(i.id)}>
                  <IconLink size={20} />
                  <span>
                    <span className="toggle-label">{i.board ? `Invitation to ${i.board.name}` : 'Invitation link'}</span>
                    <span className="muted small-13">{daysLeft(i.createdAt)}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="btn knob"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await cancelInvite(i)
                      showToast('Invitation cancelled')
                    })
                  }
                >
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing && (
        <Sheet title="Your profile" onClose={() => setEditing(false)}>
          <ProfileForm
            profile={profile}
            onCancel={() => setEditing(false)}
            onSave={async (p) => {
              await saveProfile(uid, p, invites, boardIds)
              setEditing(false)
            }}
          />
        </Sheet>
      )}
      {inviting && <InviteSheet inviteId={inviting} me={profile} boardName={invites.find((i) => i.id === inviting)?.board?.name} accepted={friends!.find((f) => f.inviteId === inviting)} onClose={() => setInviting(null)} />}
      {removing && (
        <Sheet title={`Remove ${removing.name}?`} onClose={() => setRemoving(null)}>
          <p className="muted">You disappear from each other’s friends. They aren’t told. Boards you’re both on don’t change. To be friends again, one of you sends a new invitation.</p>
          <div className="sheet-actions">
            <button type="button" className="btn knob" onClick={() => setRemoving(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn danger"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await removeFriend(uid, removing.uid)
                  setRemoving(null)
                  showToast(`Removed ${removing.name}`)
                })
              }
            >
              Remove friend
            </button>
          </div>
        </Sheet>
      )}
    </main>
  )
}
