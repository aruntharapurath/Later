import { useStore } from '../data/store'

export default function Settings() {
  const { user, signOut } = useStore()
  return (
    <main className="screen">
      <h1 className="screen-title">Settings</h1>
      <section className="raise card">
        <p className="card-label">Signed in as</p>
        <div className="account">
          {user?.photoURL && <img className="avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />}
          <div>
            <p className="account-name">{user?.displayName ?? 'Google account'}</p>
            <p className="muted">{user?.email}</p>
          </div>
        </div>
        <p className="muted small">
          User ID: <code>{user?.uid}</code>
        </p>
        <button type="button" className="btn knob" onClick={() => signOut()}>
          Sign out
        </button>
      </section>
    </main>
  )
}
