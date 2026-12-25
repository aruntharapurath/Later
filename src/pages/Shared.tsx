import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AddSharedSheet from '../components/AddSharedSheet'
import EmptyState from '../components/EmptyState'
import { IconArrow, IconPlus } from '../components/Icons'
import LaterMark from '../components/LaterMark'
import SourceIcon from '../components/SourceIcon'
import TagLabels from '../components/TagLabels'
import { useStore } from '../data/store'
import { useSignIn } from '../data/useSignIn'
import { shortUrl } from '../lib/links'
import { sharedSource, type SharedBoard } from '../lib/share'
import { tagsByUse } from '../lib/tags'
import { SOURCE_LABEL } from '../lib/types'

/** Someone's shared board: view only, for anyone with the link. */
export default function SharedPage({ id }: { id: string }) {
  const { status, boards, dataReady, loadShare, showToast } = useStore()
  const { signIn, busy, message } = useSignIn()
  const navigate = useNavigate()
  // "Add" was tapped. Kept in the address, so it survives leaving the page to sign in.
  const [params, setParams] = useSearchParams()
  const adding = params.has('add')
  const [shared, setShared] = useState<SharedBoard | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'gone' | 'failed'>('loading')
  const [tagId, setTagId] = useState<string | null>(null)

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
  const own = boards.find((b) => b.shareId === id)
  const setAdding = (on: boolean) => setParams(on ? { add: '1' } : {}, { replace: true })

  const add = () => {
    setAdding(true)
    if (!signedIn) signIn()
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
          <EmptyState title="Could not load this board">
            Check your connection.
            <button type="button" className="btn knob" onClick={load}>
              Try again
            </button>
          </EmptyState>
        )}
      </main>
    )
  }

  const { links } = shared
  const tags = tagsByUse(shared, links).filter((t) => links.some((l) => l.tagIds.includes(t.id)))
  const visible = tagId ? links.filter((l) => l.tagIds.includes(tagId)) : links

  return (
    <main className="screen shared">
      {header}
      <header className="board-header">
        <div className="board-header-text">
          <span className="board-kicker">Shared board</span>
          <h1 className="screen-title">{shared.name}</h1>
        </div>
        <p className="board-count">
          <span className="num">{links.length}</span>
          <span className="muted">{links.length === 1 ? 'link' : 'links'}</span>
        </p>
      </header>

      {tags.length > 0 && (
        <div className="tag-scroll" role="group" aria-label="Filter by tag">
          {[{ id: null, name: 'All' }, ...tags].map((t) => (
            <button key={t.id ?? 'all'} type="button" aria-pressed={tagId === t.id} className={tagId === t.id ? 'chip chip-sm ink' : 'chip chip-sm knob'} onClick={() => setTagId(tagId === t.id ? null : t.id)}>
              {t.name} <span className="chip-count">{t.id ? links.filter((l) => l.tagIds.includes(t.id!)).length : links.length}</span>
            </button>
          ))}
        </div>
      )}

      <section className="item-list" aria-label="Links">
        {visible.map((link, i) => {
          const title = link.title || shortUrl(link.url)
          const source = sharedSource(link)
          return (
            <article key={`${i} ${link.url}`} className="item raise item-plain">
              <div className="item-body">
                <p className="item-meta">
                  <SourceIcon source={source} />
                  <span>{SOURCE_LABEL[source]}</span>
                </p>
                <h2 className="item-title">{title}</h2>
                {link.note && <p className="item-note">{link.note}</p>}
                <TagLabels item={link} board={shared} />
              </div>
              <a className="round-btn ink" href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Open “${title}”`}>
                <IconArrow size={18} />
              </a>
            </article>
          )
        })}
      </section>

      <div className="tab-fade" />
      <div className="shared-cta">
        {message && !signedIn && <p className="form-error raise">{message}</p>}
        {own ? (
          <Link to={`/board/${own.id}`} className="btn btn-big ink">
            This is your board. Open it
          </Link>
        ) : (
          <button type="button" className="btn btn-big btn-split ink" onClick={add} disabled={busy || status === 'loading'}>
            {busy ? 'Signing in…' : 'Add to my Later'}
            <span className="lime-circle big">
              <IconPlus size={20} />
            </span>
          </button>
        )}
      </div>

      {adding && signedIn && dataReady && !own && (
        <AddSharedSheet
          shared={shared}
          onClose={() => setAdding(false)}
          onAdded={(boardId) => {
            navigate(`/board/${boardId}`, { replace: true })
            showToast(`${shared.name} added to your Later`)
          }}
        />
      )}
    </main>
  )
}
