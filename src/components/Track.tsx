/** Progress bar: neon on black. At zero it is an empty grey groove, since plain black would look full. */
export default function Track({ pct, className = '', label }: { pct: number; className?: string; label?: string }) {
  const classes = ['track', pct > 0 ? '' : 'track-empty well', className].filter(Boolean).join(' ')
  return (
    <span className={classes} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {pct > 0 && <span className="track-fill" style={{ width: `${pct}%` }} />}
    </span>
  )
}
