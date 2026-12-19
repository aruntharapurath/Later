import { useEffect, useState } from 'react'
import { useStore } from '../data/store'
import { clearLastOpened, readLastOpened } from '../lib/lastOpened'
import { shortUrl } from '../lib/links'

/** "Done with …?" bar, shown when coming back to Later after opening a link. */
export default function DonePrompt() {
  const { items, dataReady, setDone } = useStore()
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
    if (done) setDone(item.id, true)
  }

  return (
    <div className="prompt ink" role="dialog" aria-label="Done with this link?">
      <p className="prompt-text">Done with “{item.title || shortUrl(item.url)}”?</p>
      <div className="prompt-actions">
        <button type="button" className="btn prompt-no" onClick={() => answer(false)}>
          Not yet
        </button>
        <button type="button" className="btn prompt-yes" onClick={() => answer(true)}>
          Mark done
        </button>
      </div>
    </div>
  )
}
