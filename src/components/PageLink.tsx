import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate, type LinkProps } from 'react-router-dom'
import { transition } from '../lib/motion'

const ROUND = '24px'
const FULL = 'inset(0px 0px 0px 0px round 0px)'

/** The box as a clip-path for the whole screen. */
const boxClip = (r: DOMRect) =>
  `inset(${r.top}px ${document.documentElement.clientWidth - r.right}px ${window.innerHeight - r.bottom}px ${r.left}px round ${ROUND})`

/** Where you were on each page, so going back finds the card you came from. */
const scrolls = new Map<string, number>()

/**
 * A link between Home, groups and boards. "open": the tapped card grows into the page.
 * "close": the page shrinks back into its card. Anywhere else, use a plain Link.
 */
export default function PageLink({ kind, to, ...rest }: LinkProps & { kind: 'open' | 'close'; to: string }) {
  const navigate = useNavigate()

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Opening in a new tab or window stays the browser's job.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    const leaving = window.location.pathname
    const go = (scroll: number) => {
      flushSync(() => navigate(to))
      window.scrollTo(0, scroll)
    }

    if (kind === 'open') {
      const card = boxClip(e.currentTarget.getBoundingClientRect())
      scrolls.set(leaving, window.scrollY)
      transition('open', () => go(0), (play) => {
        play('old', { opacity: [1, 0.35], transform: ['none', 'scale(0.96)'] }, { duration: 420 })
        play('new', { clipPath: [card, FULL] }, { duration: 420 })
        play('new', { opacity: [0, 1] }, { duration: 110, easing: 'linear' })
      })
      return
    }

    transition('close', () => go(scrolls.get(to) ?? 0), (play) => {
      const card = document.querySelector(`main a[href="${CSS.escape(leaving)}"]`)?.getBoundingClientRect()
      play('new', { opacity: [0.35, 1], transform: ['scale(0.96)', 'none'] }, { duration: 340 })
      if (card) play('old', { clipPath: [FULL, boxClip(card)] }, { duration: 340 })
      play('old', { opacity: [1, 0] }, card ? { duration: 180, delay: 30, easing: 'linear' } : { duration: 200 })
    })
  }

  return <Link {...rest} to={to} onClick={onClick} />
}
