import { useLayoutEffect, useRef } from 'react'

/** Reduce Motion is on: everything here switches at once instead. */
export const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

type Kind = 'open' | 'close' | 'splash'

/**
 * Changes the page inside a view transition. `animate` gets functions that play keyframes on the
 * picture of the old page and on the new page. Browsers without view transitions just make the change.
 * `data-motion` on <html> switches off the browser's own cross-fade (see "Motion" in styles.css).
 */
export function transition(kind: Kind, change: () => void, animate: (play: Play) => void): void {
  if (still() || !('startViewTransition' in document)) return change()
  const root = document.documentElement
  root.dataset.motion = kind
  const run = document.startViewTransition(change)
  current = run
  const played: Animation[] = []
  const play: Play = (which, keyframes, options) => {
    const animation = root.animate(keyframes, { fill: 'both', easing: EASE, ...options, pseudoElement: `::view-transition-${which}(root)` })
    played.push(animation)
  }
  // Rejected when a newer transition takes over or the app is hidden: the change itself still happens.
  run.ready.then(() => animate(play)).catch(() => {})
  // Until this ends the browser sends every tap to <html>. So a tap ends it early, then goes to what is under it.
  const skip = () => {
    run.skipTransition()
    const passOn = (e: MouseEvent) => {
      if (e.target !== root) return
      const under = () => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a, button')?.click()
      run.finished.then(under, under)
    }
    window.addEventListener('click', passOn, { once: true })
  }
  window.addEventListener('pointerdown', skip, { once: true })
  run.finished
    .catch(() => {})
    .finally(() => {
      window.removeEventListener('pointerdown', skip)
      // They belong to <html>, so they would hold their last frame into the next transition.
      played.forEach((a) => a.cancel())
      if (current === run) delete root.dataset.motion
    })
}
type Play = (which: 'old' | 'new', keyframes: PropertyIndexedKeyframes | Keyframe[], options: KeyframeAnimationOptions) => void
let current: ViewTransition | undefined

/* Lists: cards arrive one after another, the first time you open each page. */

const arrived = new Set<string>()
/** The page is already on show, so its cards shouldn't arrive later on. */
export const markArrived = (key: string): void => {
  arrived.add(key)
}

export function useArrive<T extends HTMLElement>(key: string, ready: boolean) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    if (!ready || !ref.current || arrived.has(key)) return
    arrived.add(key)
    if (still()) return
    Array.from(ref.current.children)
      .slice(0, 12)
      .forEach((el, i) =>
        el.animate(
          { opacity: [0, 1], transform: ['translateY(28px) scale(0.97)', 'none'] },
          { duration: 420, delay: 60 + i * 55, easing: EASE, fill: 'backwards' },
        ),
      )
  }, [key, ready])
  return ref
}

/* Saving: the Save page leaves a note for Home about the link that should drop in. */

export interface Drop {
  title: string
  /** Where the link went, as a path on Home: its group, or its board while there are no groups. */
  to: string
  /** It went to a to-do list, so it adds to a group's "to do" count. Links in collections don't. */
  todo: boolean
}
let drop: Drop | null = null
export const leaveDrop = (d: Drop): void => {
  drop = still() ? null : d
}
export const peekDrop = (): Drop | null => drop
export const clearDrop = (): void => {
  drop = null
}

/** Flies a small card with the link's title into its row, then nudges the row. */
export function playDrop({ title, to }: Pick<Drop, 'title' | 'to'>, onLand: () => void): () => void {
  const row = document.querySelector<HTMLElement>(`main a[href="${CSS.escape(to)}"]`)
  if (!row) {
    onLand()
    return () => {}
  }
  let box = row.getBoundingClientRect()
  // Keep clear of the tab bar, so you can see where it went.
  if (box.top < 0 || box.bottom > window.innerHeight - 110) {
    row.scrollIntoView({ block: 'center' })
    box = row.getBoundingClientRect()
  }
  const chip = document.createElement('div')
  chip.className = 'drop-chip'
  chip.setAttribute('aria-hidden', 'true')
  chip.textContent = title
  document.body.append(chip)
  const size = chip.getBoundingClientRect()
  const x = box.left + box.width / 2 - size.width / 2
  const y = box.top + box.height / 2 - size.height / 2
  const from = Math.max(y - 190, 12)
  const at = (top: number, scale: number) => `translate(${x}px, ${top}px) scale(${scale})`
  const flight = chip.animate(
    [
      { transform: at(from - 16, 0.9), opacity: 0, easing: EASE },
      { transform: at(from, 1), opacity: 1, offset: 0.35, easing: 'cubic-bezier(0.5, 0, 0.7, 0.4)' },
      { transform: at(y - 12, 0.7), opacity: 1, offset: 0.85 },
      { transform: at(y, 0.35), opacity: 0 },
    ],
    { duration: 760, fill: 'both' },
  )
  flight.onfinish = () => {
    chip.remove()
    onLand()
    row.animate({ transform: ['scale(1)', 'scale(1.035)', 'scale(1)'] }, { duration: 340, easing: 'ease-out' })
  }
  return () => {
    flight.onfinish = null
    chip.remove()
  }
}
