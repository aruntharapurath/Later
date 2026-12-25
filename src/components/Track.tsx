import { isChristmas } from '../lib/theme'

interface Props {
  pct: number
  className?: string
  label?: string
  /** How many bulbs the Christmas theme hangs up. */
  bulbs?: number
}

/** Progress bar: neon on black. At zero it is an empty grey groove, since plain black would look full. */
export default function Track({ pct, className = '', label, bulbs = 8 }: Props) {
  const christmas = isChristmas()
  const classes = [christmas ? 'lights' : 'track', christmas || pct > 0 ? '' : 'track-empty well', className].filter(Boolean).join(' ')
  // Any progress lights one bulb, and the last one waits until everything is done.
  const lit = pct > 0 ? Math.max(1, Math.floor((pct / 100) * bulbs + 0.001)) : 0
  return (
    <span className={classes} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {christmas
        ? Array.from({ length: bulbs }, (_, i) => <span key={i} className={i < lit ? 'bulb bulb-on' : 'bulb'} />)
        : pct > 0 && <span className="track-fill" style={{ width: `${pct}%` }} />}
    </span>
  )
}
