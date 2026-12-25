import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AddSharedSheet from '../components/AddSharedSheet'
import EmptyState from '../components/EmptyState'
import GroupBadge from '../components/GroupIcon'
import { IconBack, IconCheck, IconForward, IconPlus } from '../components/Icons'
import LaterMark from '../components/LaterMark'
import SharedLinks from '../components/SharedLinks'
import { useStore } from '../data/store'
import { useSignIn } from '../data/useSignIn'
import { linkCount } from '../lib/boards'
import { boardCount, sharedBoards, type Shared } from '../lib/share'

/**
 * Someone's shared board or group: view only, for anyone with the link.
 * The address keeps what was chosen, so it survives leaving the page to sign in:
 * ?board=1 shows one of a group's boards, ?skip=0.2 are the unticked ones, ?add=1 means "Add" was tapped.
 */
export default function SharedPage({ id }: { id: string }) {
  const { status, boards, groups, dataReady, loadShare, showToast } = useStore()
  const { signIn, busy, message } = useSignIn()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [shared, setShared] = useState<Shared | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'gone' | 'failed'>('loading')

  const cameFromList = useRef(false)

  const load = useCallback(() => {
    setState('loading')
    loadShare(id).then(
      (s) => {
        setShared(s)
        setState(s ? 'ready' : 'gone')
      },
      (err) => {
        console.error(err)
        setState('failed')
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  useEffect(load, [load])

  const signedIn = status === 'signedIn'
  const change = (key: string, value: string | null, replace = true) => {
    const next = new URLSearchParams(params)
    if (value === null) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace })
  }

  const header = (
    <div className="shared-brand">
      <LaterMark small />
      <span className="muted">{state === 'ready' ? 'Shared with Later' : 'Later'}</span>
      {signedIn && (
        <Link to="/" className="btn knob">
          Open Later
        </Link>
      )}
    </div>
  )

  if (!shared || state !== 'ready') {
    return (
      <main className="screen">
        {header}
        {state === 'loading' && <p className="muted empty">Loading…</p>}
        {state === 'gone' && <EmptyState title="This link no longer works">The person who made it may have stopped sharing.</EmptyState>}
        {state === 'failed' && (
          <EmptyState title="Could not load this link">
            Check your connection.
            <button type="button" className="btn knob" onClick={load}>
              Try again
            </button>
          </EmptyState>
        )}
      </main>
    )
  }

  const all = sharedBoards(shared)
  const isGroup = shared.type === 'group'
  const skipped = new Set((params.get('skip') ?? '').split('.').filter(Boolean).map(Number))
  const picked = isGroup ? all.filter((_, i) => !skipped.has(i)) : all
  const viewing = isGroup ? all[Number(params.get('board') ?? -1)] : all[0]
  const own = isGroup ? groups.find((g) => g.shareId === id) : boards.find((b) => b.shareId === id)
  const count = viewing ? viewing.links.length : all.length

  const tick = (i: number) => {
    const next = new Set(skipped)
    if (!next.delete(i)) next.add(i)
    change('skip', next.size ? [...next].sort((a, b) => a - b).join('.') : null)
  }
  const openBoard = (i: number) => {
    cameFromList.current = true
    change('board', `${i}`, false)
    window.scrollTo(0, 0)
  }
  // The same as the phone's own Back, unless the page was opened straight on this board.
  const backToList = () => {
    if (cameFromList.current) navigate(-1)
    else change('board', null)
    cameFromList.current = false
  }
  const add = () => {
    change('add', '1')
    if (!signedIn) signIn()
  }

  return (
    <main className="screen">
      {header}
      <header className="board-header">
        <div className="board-header-text">
          {isGroup ? (
            <span className="board-kicker">
              <GroupBadge group={shared} size={22} />
              {viewing ? (
                <>
                  <button type="button" className="kicker-link" onClick={backToList}>
                    {shared.name}
                  </button>
                  <span aria-hidden="true">›</span> Shared board
                </>
              ) : (
                'Shared group'
              )}
            </span>
          ) : (
            <span className="board-kicker">Shared board</span>
          )}
          <h1 className="screen-title">{(viewing ?? shared).name}</h1>
        </div>
        <p className="board-count">
          <span className="num">{count}</span>
          <span className="muted">{(viewing ? linkCount(count) : boardCount(count)).split(' ')[1]}</span>
        </p>
      </header>

      {viewing ? (
        <SharedLinks key={params.get('board')} board={viewing} />
      ) : all.length === 0 ? (
        <EmptyState title="Nothing in this group">There are no links to show.</EmptyState>
      ) : (
        <>
          <p className="muted shared-hint">{own ? 'Tap a board to look inside.' : 'Tap a board to look inside. Tick the ones to add.'}</p>
          <section className="group-list" aria-label={`Boards in ${shared.name}`}>
            {all.map((b, i) => (
              <div key={i} className="shared-board raise">
                {!own && (
                  <button type="button" role="checkbox" aria-checked={!skipped.has(i)} aria-label={`Add ${b.name}`} className="check" onClick={() => tick(i)}>
                    {skipped.has(i) ? (
                      <span className="check-off knob" />
                    ) : (
                      <span className="check-on ink">
                        <IconCheck size={16} />
                      </span>
                    )}
                  </button>
                )}
                <button type="button" className="shared-board-open" onClick={() => openBoard(i)}>
                  <span className="group-row-body">
                    <span className="group-row-name">{b.name}</span>
                    <span className="group-row-boards">{[linkCount(b.links.length), b.tags.map((t) => t.name).join(', ')].filter(Boolean).join(' · ')}</span>
                  </span>
                  <IconForward size={18} />
                </button>
              </div>
            ))}
          </section>
        </>
      )}

      <div className="tab-fade" />
      <div className="shared-cta">
        {message && !signedIn && <p className="form-error raise">{message}</p>}
        {isGroup && viewing ? (
          <button type="button" className="btn btn-big ink" onClick={backToList}>
            <IconBack size={18} />
            All boards in {shared.name}
          </button>
        ) : own ? (
          <Link to={`/${shared.type}/${own.id}`} className="btn btn-big ink">
            This is your {shared.type}. Open it
          </Link>
        ) : (
          all.length > 0 && (
            <button type="button" className="btn btn-big btn-split ink" onClick={add} disabled={busy || status === 'loading' || picked.length === 0}>
              {busy ? 'Signing in…' : !isGroup ? 'Add to my Later' : picked.length ? `Add ${boardCount(picked.length)}` : 'Tick a board to add'}
              <span className="lime-circle big">
                <IconPlus size={20} />
              </span>
            </button>
          )
        )}
      </div>

      {params.has('add') && signedIn && dataReady && !own && picked.length > 0 && (
        <AddSharedSheet
          shared={shared}
          picked={picked}
          onClose={() => change('add', null)}
          onAdded={(path) => {
            navigate(path, { replace: true })
            showToast(`${isGroup ? boardCount(picked.length) : shared.name} added to your Later`)
          }}
        />
      )}
    </main>
  )
}
