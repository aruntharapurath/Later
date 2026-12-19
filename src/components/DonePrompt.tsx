import { useEffect, useState } from 'react'
import { useStore } from '../data/store'
import { clearLastOpened, readLastOpened } from '../lib/lastOpened'
import { shortUrl } from '../lib/links'
import { IconCheck } from './Icons'

/** "Done with …?" card, shown when coming back to Later after opening a link. */
export default function DonePrompt() {
  const { items, dataReady, setDone, showToast } = useStore()
  const [pendingId, setPendingId] = useState<string | null>(() => readLastOpened())

  useEffect(() => {
    const onVisibility = () => setPendingId(document.visibilityState === 'visible' ? readLastOpened() : null)
    // iOS can return from an in-app browser sheet without a visibility change, so also check on focus.
    const onFocus = () => setPendingId(readLastOpened())
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onFocus)
    window.addEventListener('pageshow', onFocus)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('pageshow', onFocus)
    }
  }, [])

  const item = pendingId ? items.find((i) => i.id === pendingId) : undefined

  // Forget items that were deleted or already marked done elsewhere.
  useEffect(() => {
    if (pendingId && dataReady && (!item || item.done)) {
      clearLastOpened()
      setPendingId(null)
    }
  }, [pendingId, dataReady, item])

  if (!item || item.done) return null

  const answer = (done: boolean) => {
    clearLastOpened()
    setPendingId(null)
    if (done) {
      setDone(item.id, true)
      showToast('Marked done', { label: 'Undo', run: () => setDone(item.id, false) })
    }
  }

  return (
    <div className="prompt raise" role="dialog" aria-label="Done with this link?">
      <div className="prompt-text">
        <span className="muted small">Welcome back</span>
        <p className="prompt-title">Done with “{item.title || shortUrl(item.url)}”?</p>
      </div>
      <div className="prompt-actions">
        <button type="button" className="btn well" onClick={() => answer(false)}>
          Not yet
        </button>
        <button type="button" className="btn ink" onClick={() => answer(true)}>
          <span className="lime-tick" aria-hidden="true">
            <IconCheck size={16} />
          </span>
          Mark done
        </button>
      </div>
    </div>
  )
}
