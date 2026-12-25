import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Character from '../components/Character'
import EmptyState from '../components/EmptyState'
import LaterMark from '../components/LaterMark'
import ProfileForm from '../components/ProfileForm'
import { acceptInvite, loadInvite, saveProfile, useFriends } from '../data/friends'
import { useStore } from '../data/store'
import { join, useTogether } from '../data/together'
import { useSignIn } from '../data/useSignIn'
import type { OpenedInvite } from '../lib/friends'
import { sharedPath } from '../lib/together'

// Set when Accept was tapped before signing in, which can leave the page. Kept out of the address on
// purpose: a link must never be able to accept by itself.
const TAPPED = 'later.accepting'
const tapped = (id: string): boolean => {
  try {
    return sessionStorage.getItem(TAPPED) === id
  } catch {
    return false
  }
}
const rememberTap = (id: string | null): void => {
  try {
    if (id) sessionStorage.setItem(TAPPED, id)
    else sessionStorage.removeItem(TAPPED)
  } catch {
    // Storage is blocked: Accept has to be tapped again after signing in.
  }
}

/** What an invitation link opens (/friend/:id), signed in or not. */
export default function InvitationPage({ id }: { id: string }) {
  const { status, user, showToast } = useStore()
  const { signIn, busy: signingIn, message } = useSignIn()
  const navigate = useNavigate()
  const uid = status === 'signedIn' ? user?.uid : undefined
  const { profile, friends, failed } = useFriends(uid)
  const [invite, setInvite] = useState<OpenedInvite | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'gone' | 'failed'>('loading')
  const [accepting, setAccepting] = useState(() => tapped(id))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    setState('loading')
    loadInvite(id).then(
      (i) => {
        setInvite(i)
        setState(i ? 'ready' : 'gone')
      },
      (err) => {
        console.error(err)
        setState('failed')
      },
    )
  }, [id])
  useEffect(load, [load])

  const together = useTogether()
  const known = !!uid && profile !== undefined && friends !== undefined && together.ready
  const mine = !!uid && invite?.ownerId === uid
  const already = friends?.find((f) => f.uid === invite?.ownerId)
  const board = invite?.board
  const onBoard = !!board && [...together.singles, ...together.groups].some((s) => s.id === board.id)
  const word = board?.group ? 'group' : 'board'
  // A link to a board still has a use for someone who is already a friend.
  const nothingToDo = board ? onBoard : !!already
  const open = state === 'ready' && !!invite && !invite.expired && !mine && !nothingToDo

  const accept = async () => {
    if (!uid || !invite || !profile) return
    if (!navigator.onLine) {
      setAccepting(false)
      return setError('You’re offline. Connect and try again.')
    }
    setBusy(true)
    setError(null)
    try {
      if (board && together.invitations.some((b) => b.id === board.id)) {
        // Invited by name as well: that place is already theirs, and the link stays free.
        await join(board.id, uid, profile)
        navigate(sharedPath(board.id, board.group), { replace: true })
      } else if (await acceptInvite(uid, id, profile, !!already)) {
        navigate(board ? sharedPath(board.id, board.group) : '/friends', { replace: true })
        showToast(board ? `You joined ${board.name}` : `You and ${invite.name} are friends now`)
      } else setState('gone')
    } catch (err) {
      console.error(err)
      // Refused because someone else used the link a moment earlier? Then say so.
      const left = await loadInvite(id).catch(() => undefined)
      if (left === null) setState('gone')
      else setError('That didn’t work. Please try again.')
    } finally {
      rememberTap(null)
      setAccepting(false)
      setBusy(false)
    }
  }

  // Back from signing in, or the profile is made: carry on with the Accept that was tapped.
  const ready = accepting && open && known && !!profile && !busy
  useEffect(() => {
    if (ready) accept()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const tapAccept = () => {
    setError(null)
    setAccepting(true)
    if (!uid) {
      rememberTap(id)
      signIn()
    }
  }

  const page = (children: ReactNode) => (
    <main className="screen narrow">
      <div className="shared-brand">
        <LaterMark small />
        <span className="muted">Later</span>
        {uid && (
          <Link to="/" className="btn knob">
            Open Later
          </Link>
        )}
      </div>
      {children}
    </main>
  )
  const toFriends = uid && (
    <Link to="/friends" className="btn knob">
      See your friends
    </Link>
  )

  if (state === 'loading' || status === 'loading') return page(<p className="muted empty">Loading…</p>)
  if (state === 'failed')
    return page(
      <EmptyState title="Could not load this invitation">
        Check your connection.
        <button type="button" className="btn knob" onClick={load}>
          Try again
        </button>
      </EmptyState>,
    )
  if (state === 'gone' || !invite)
    return page(
      <EmptyState title="This invitation no longer works">
        It was already used, or cancelled. Ask for a new one.
        {toFriends}
      </EmptyState>,
    )
  if (mine)
    return page(
      <EmptyState title="This is your own invitation">
        Send the link to the friend you want to invite.
        {toFriends}
      </EmptyState>,
    )
  if (onBoard)
    return page(
      <EmptyState title={`You’re already ${board.group ? 'in' : 'on'} ${board.name}`}>
        The link still works for someone else.
        <Link to={sharedPath(board.id, board.group)} className="btn knob">
          Open the {word}
        </Link>
      </EmptyState>,
    )
  if (already && !board)
    return page(
      <EmptyState title={`You and ${invite.name} are already friends`}>
        The link still works for someone else.
        {toFriends}
      </EmptyState>,
    )
  if (invite.expired) return page(<EmptyState title="This invitation has run out">Links work for 7 days. Ask {invite.name} for a new one.</EmptyState>)

  // Accept was tapped, and this account has no profile yet.
  if (accepting && uid && profile === null)
    return page(
      <>
        <h1 className="screen-title">Your profile</h1>
        <p className="muted">This is all {board ? 'others see' : `${invite.name} sees`}. Never your email or Google photo.</p>
        <ProfileForm saveLabel={board ? 'Save and join' : 'Save and accept'} onSave={(p) => saveProfile(uid, p, [], [])} />
      </>,
    )

  const working = signingIn || busy || (accepting && !!uid && !failed)
  return page(
    <div className="invitation">
      <Character who={invite.character} size={136} />
      <h1 className="invitation-title">{board ? `${invite.name} invited you to ${board.name}` : `${invite.name} wants to be friends`}</h1>
      <p className="muted">Later keeps the reels, videos and links you want to come back to.{' '}
        {board ? `Join to ${board.group ? 'fill all the boards in this group together' : 'add links to this board together'}${already ? '' : ` and become friends with ${invite.name}`}. Others ${board.group ? 'in' : 'on'} it see your name and character.` : 'Friends see only your name and character.'}
      </p>
      {(error || (message && !uid) || failed) && <p className="form-error">{error ?? (failed ? 'Could not load your account. Please try again later.' : message)}</p>}
      <button type="button" className="btn btn-big ink" disabled={working} onClick={tapAccept}>
        {working ? 'One moment…' : `${board ? 'Join' : 'Accept'}${uid ? '' : ' with Google'}`}
      </button>
      <Link to="/" className="btn" onClick={() => rememberTap(null)}>
        Not now
      </Link>
    </div>,
  )
}
