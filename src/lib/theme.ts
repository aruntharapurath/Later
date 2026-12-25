// Two choices, both remembered on this device: the theme picked in Settings (Neon, Citrus, Midnight or Christmas),
// which is also saved to the account so every device follows it, and its dark look, which is for this device only. The dark look is a hidden extra: tapping "Later" on Home switches it.
// index.html applies both before the first paint, so keep the keys and colours there in step.
import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { transition } from './motion'
import { splashFrames } from './splash'

export type Palette = 'neon' | 'citrus' | 'midnight' | 'christmas'

const DARK_KEY = 'later.theme'
const PALETTE_KEY = 'later.palette'
/** Background colours, light then dark. The same as --ground in styles.css. */
const GROUND: Record<Palette, [string, string]> = {
  neon: ['#E9E9E6', '#0D0D0F'],
  citrus: ['#F3E9D3', '#04211A'],
  midnight: ['#EAE8F7', '#01010D'],
  christmas: ['#FBF4F1', '#16090C'],
}

const root = document.documentElement
export const getPalette = (): Palette => (root.dataset.palette as Palette | undefined) ?? 'neon'
/** The one theme with artwork as well as colours. */
export const isChristmas = (): boolean => getPalette() === 'christmas'
const isDark = (): boolean => root.dataset.theme === 'dark'

function apply(palette: Palette, dark: boolean): void {
  if (palette === 'neon') delete root.dataset.palette
  else root.dataset.palette = palette
  if (dark) root.dataset.theme = 'dark'
  else delete root.dataset.theme
  // Colours the browser's or phone's own bars.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', GROUND[palette][dark ? 1 : 0])
  listeners.forEach((l) => l())
}

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage is blocked: the look still changes until the app is closed.
  }
}

/** Makes the change spread over the screen like a splash of water, from the middle of what was tapped. */
function splash(from: Element, change: () => void): void {
  const box = from.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  // To the furthest corner, plus room for the phone's own bars above and below the page.
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 120
  transition('splash', change, (play) => play('new', { clipPath: splashFrames(x, y, reach) }, { duration: 1500, easing: 'linear' }))
}

export function toggleTheme(title: Element): void {
  const dark = !isDark()
  remember(DARK_KEY, dark ? 'dark' : 'light')
  splash(title, () => apply(getPalette(), dark))
}

/** The latest theme asked for, which the splash may not have drawn yet. */
let wanted: string = getPalette()

/** Picked in Settings. The store saves it to the account as well, for your other devices. */
export function choosePalette(palette: Palette, from: Element): void {
  wanted = palette
  remember(PALETTE_KEY, palette)
  // Drawn at once, so the splash uncovers the page as it will look.
  splash(from, () => flushSync(() => apply(palette, isDark())))
}

/** The theme saved in the account, perhaps picked on another device. The dark look stays as it is on this one. */
export function followPalette(palette: unknown): void {
  if (typeof palette !== 'string' || !Object.hasOwn(GROUND, palette) || palette === wanted) return
  wanted = palette
  remember(PALETTE_KEY, palette)
  apply(palette as Palette, isDark())
}

const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
/** The current theme. Redraws whatever uses it when it changes. */
export const usePalette = (): Palette => useSyncExternalStore(subscribe, getPalette)
