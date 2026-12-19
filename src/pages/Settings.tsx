import { useStore } from '../data/store'

const SAVE_URL_PREFIX = `${window.location.origin}/save?url=`

export default function Settings() {
  const { user, signOut, showToast } = useStore()

  const copyPrefix = async () => {
    try {
      await navigator.clipboard.writeText(SAVE_URL_PREFIX)
      showToast('Copied')
    } catch {
      showToast('Copy was blocked. Select the text and copy it.')
    }
  }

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

      <section className="raise card">
        <h2 className="card-title">Share from iPhone</h2>
        <p className="muted">Set up a Shortcut once, in the Shortcuts app:</p>
        <ol className="steps">
          <li>
            Tap <strong>+</strong> to make a new shortcut and name it <strong>Save to Later</strong>.
          </li>
          <li>
            Tap <strong>ⓘ</strong>, turn on <strong>Show in Share Sheet</strong>, and set it to receive only{' '}
            <strong>URLs</strong> and <strong>Text</strong>.
          </li>
          <li>
            Add <strong>Get URLs from Input</strong> (input: Shortcut Input).
          </li>
          <li>
            Add <strong>Get Item from List</strong> → <strong>First Item</strong>.
          </li>
          <li>
            Add <strong>URL Encode</strong> (Encode the Item from List).
          </li>
          <li>
            Add <strong>Text</strong>: paste the address below, then insert the <strong>URL Encoded Text</strong> variable
            right after it.
          </li>
          <li>
            Add <strong>Open URLs</strong> (open the Text).
          </li>
        </ol>
        <div className="copy-row">
          <code className="copy-value well">{SAVE_URL_PREFIX}</code>
          <button type="button" className="btn knob" onClick={copyPrefix}>
            Copy
          </button>
        </div>
        <p className="muted small">
          The Shortcut opens Later in Safari, which keeps its own sign-in. Sign in once in Safari as well.
        </p>
      </section>

      <section className="raise card">
        <h2 className="card-title">Share from Android</h2>
        <p className="muted">
          In Chrome, open the menu and choose <strong>Install app</strong> (or <strong>Add to Home screen</strong> →
          Install). Later then shows up in the share sheet. You can remove the home-screen icon; it stays in your app
          list.
        </p>
      </section>
    </main>
  )
}
