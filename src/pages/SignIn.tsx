import { useState } from 'react'
import { authErrorMessage, signInWithGoogle } from '../data/auth'
import { useStore } from '../data/store'

export default function SignIn() {
  const { authError } = useStore()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const signIn = async () => {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const message = error ?? authError

  return (
    <main className="screen narrow signin">
      <div className="signin-mark ink" aria-hidden="true">
        {/* Same shape as public/favicon.svg. */}
        <svg viewBox="0 0 100 100">
          <path d="M33 27V73H55" />
          <circle cx="64" cy="39" r="10" />
        </svg>
      </div>
      <h1 className="screen-title">Later</h1>
      <p className="muted signin-lead">Save links now, work through them later.</p>
      <button type="button" className="btn btn-big ink" onClick={signIn} disabled={busy}>
        {busy ? 'Signing in…' : 'Continue with Google'}
      </button>
      {message && <p className="form-error">{message}</p>}
    </main>
  )
}
