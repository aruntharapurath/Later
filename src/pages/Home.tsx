import { app } from '../firebase'

const dateLabel = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date())

export default function Home() {
  return (
    <main className="screen">
      <header className="screen-header">
        <p className="muted">{dateLabel}</p>
        <h1 className="screen-title">Later</h1>
      </header>

      <section className="raise card">
        <p className="muted">Phase 1 · Scaffold</p>
        <p className="big-number">0</p>
        <p>links waiting. Boards and saving arrive in Phase 2.</p>
        <p className="status">
          <span className="dot" aria-hidden="true" />
          Connected to Firebase project <strong>{app.options.projectId}</strong>
        </p>
      </section>
    </main>
  )
}
