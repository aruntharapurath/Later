/** The Later logo. Same shape as public/favicon.svg. */
export default function LaterMark({ small = false }: { small?: boolean }) {
  return (
    <div className={small ? 'signin-mark signin-mark-small ink' : 'signin-mark ink'} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <path d="M33 27V73H55" />
        <circle cx="64" cy="39" r="10" />
      </svg>
    </div>
  )
}
