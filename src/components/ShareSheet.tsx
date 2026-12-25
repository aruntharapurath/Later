import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../data/store'
import { linkCount } from '../lib/boards'
import { boardsInGroup } from '../lib/groups'
import { boardCount, buildShare, setShareNotes, SHARE_MAX, shareChanges, shareUrl, tagCount, type Shared, type ShareTarget } from '../lib/share'
import { IconLink, IconShare } from './Icons'
import Sheet from './Sheet'

/** Makes, updates and stops the public copy of a board or a group. Nothing is shared until "Create link". */
export default function ShareSheet({ target, onClose }: { target: ShareTarget; onClose: () => void }) {
  const { boards, items, showToast, createShare, updateShare, stopSharing, loadShare } = useStore()
  const { type } = target
  const { shareId, name } = target.type === 'group' ? target.group : target.board
  const [notes, setNotes] = useState(false)
  /** The copy as it is online now: undefined while loading. */
  const [online, setOnline] = useState<Shared | null | undefined>(undefined)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** What just happened, shown in the sheet (a toast would sit behind it). */
  const [info, setInfo] = useState<string | null>(null)
  const [stopping, setStopping] = useState(false)

  // Read once per link. Afterwards this sheet makes every change itself.
  useEffect(() => {
    if (!shareId) return setOnline(null)
    let current = true
    loadShare(shareId).then(
      (s) => {
        if (!current) return
        setOnline(s)
        if (s) setNotes(s.withNotes)
      },
      () => current && setError('Could not check the shared copy. Are you online?'),
    )
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareId])

  const build = (withNotes: boolean) => buildShare(target, boards, items, withNotes)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => build(notes), [target, boards, items, notes])
  const own = target.type === 'group' ? boardsInGroup(boards, target.group.id) : [target.board]
  const total = items.filter((i) => own.some((b) => b.id === i.boardId)).length
  const changes = online ? shareChanges(online, now) : null
  // While saving, the board already carries the new link: wait until it really works.
  const shared = !!shareId && busy !== 'create'

  const run = async (what: string, action: () => Promise<void>, done: () => void) => {
    // Without a connection the change would wait in a queue, and the link wouldn't work yet.
    if (!navigator.onLine) return setError('You’re offline. Connect and try again.')
    setBusy(what)
    setError(null)
    setInfo(null)
    try {
      await action()
      done()
    } catch (err) {
      console.error(err)
      setError('That didn’t work. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  const save = (what: string, next: Shared, message: string) =>
    run(what, () => updateShare(shareId!, next), () => {
      setOnline(next)
      setNotes(next.withNotes)
      setInfo(message)
    })

  const changeNotes = (withNotes: boolean) => {
    if (!shared || !online) return setNotes(withNotes)
    // Only the notes change here. New links wait for "Update shared link".
    save('notes', setShareNotes(online, build(true), withNotes), withNotes ? 'Notes added to the shared link' : 'Notes removed from the shared link')
  }

  const url = shareId ? shareUrl(shareId) : ''
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setInfo('Link copied')
    } catch {
      setError('Could not copy. Press and hold the link to copy it.')
    }
  }
  // Closing the phone's share menu without sending is not an error.
  const send = () => navigator.share({ title: name, text: `${name}, a ${type} from Later`, url }).catch(() => {})
  const canSend = typeof navigator.share === 'function'

  const summary =
    now.type === 'group'
      ? `${boardCount(now.boards.length)} and ${linkCount(total)}`
      : [linkCount(total), now.tags.length && tagCount(now.tags.length)].filter(Boolean).join(' and ')

  const notesRow = (
    <label className="toggle-row share-row raise">
      <span>
        <span className="toggle-label">Include my notes</span>
        <span className="muted small-13">Why you saved each link</span>
      </span>
      <input type="checkbox" role="switch" className="switch" checked={notes} disabled={!!busy} onChange={(e) => changeNotes(e.target.checked)} />
    </label>
  )

  return (
    <Sheet title={stopping ? 'Stop sharing?' : `Share ${name}`} onClose={onClose}>
      {stopping ? (
        <>
          <p className="muted">The link stops working. Copies people have already added to their Later stay with them.</p>
          {error && <p className="form-error">{error}</p>}
          <div className="sheet-actions">
            <button type="button" className="btn knob" disabled={!!busy} onClick={() => setStopping(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn danger"
              disabled={!!busy}
              onClick={() =>
                run('stop', () => stopSharing(target), () => {
                  showToast('Sharing stopped')
                  onClose()
                })
              }
            >
              {busy ? 'Stopping…' : 'Stop sharing'}
            </button>
          </div>
        </>
      ) : !shared ? (
        <>
          <p className="muted">
            {total === 0
              ? `Add a link to this ${type} first, then you can share it.`
              : `Make a link to a copy of this ${type}, with ${summary}. Anyone with the link can view it and add it to their own Later.`}
          </p>
          {total > 0 && (
            <>
              {notesRow}
              <p className="muted small-13 share-private">Your name, email, and what you’ve opened or done are never shared.</p>
            </>
          )}
          {total > SHARE_MAX && <p className="form-error">Only the first {SHARE_MAX} links will be shared.</p>}
          {error && <p className="form-error">{error}</p>}
          <div className="sheet-actions">
            <button type="button" className="btn knob" onClick={onClose}>
              Cancel
            </button>
            {total > 0 && (
              <button type="button" className="btn ink" disabled={!!busy} onClick={() => run('create', () => createShare(target, now), () => setOnline(now))}>
                {busy ? 'Creating…' : 'Create link'}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="muted">Anyone with the link can view this {type} and add it to their own Later.</p>
          <div className="link-card well">
            <span className="link-card-icon knob">
              <IconLink size={18} />
            </span>
            <span className="share-url">{url.replace('https://', '')}</span>
            <button type="button" className="btn knob" onClick={copy}>
              Copy
            </button>
          </div>
          <p className="muted small-13 share-info" role="status">{info}</p>
          {notesRow}
          {changes && (
            <div className="share-row raise share-update">
              <span>
                <span className="toggle-label">Not up to date</span>
                <span className="muted small-13">{changes}</span>
              </span>
              <button type="button" className="btn ink" disabled={!!busy || total === 0} onClick={() => save('update', now, 'Shared link updated')}>
                {busy === 'update' ? 'Updating…' : 'Update'}
              </button>
            </div>
          )}
          {online === null && !busy && <p className="form-error">This link no longer works. Stop sharing, then create a new one.</p>}
          {error && <p className="form-error">{error}</p>}
          {canSend && (
            <button type="button" className="btn btn-big btn-split ink" onClick={send}>
              Send link
              <span className="lime-circle big">
                <IconShare size={20} />
              </span>
            </button>
          )}
          <div className="sheet-actions sheet-actions-split">
            <button type="button" className="btn btn-danger-soft" disabled={!!busy} onClick={() => setStopping(true)}>
              Stop sharing
            </button>
            <button type="button" className="btn knob" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </Sheet>
  )
}
