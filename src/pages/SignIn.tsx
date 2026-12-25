import LaterMark from '../components/LaterMark'
import { useSignIn } from '../data/useSignIn'

export default function SignIn() {
  const { signIn, busy, message } = useSignIn()

  return (
    <main className="screen narrow signin">
      <LaterMark />
      <h1 className="screen-title">Later</h1>
      <p className="muted signin-lead">Save links now, work through them later.</p>
      <button type="button" className="btn btn-big ink" onClick={signIn} disabled={busy}>
        {busy ? 'Signing in…' : 'Continue with Google'}
      </button>
      {message && <p className="form-error">{message}</p>}
    </main>
  )
}
