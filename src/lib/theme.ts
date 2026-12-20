// Two choices, both remembered on this device only: the theme picked in Settings (Neon, Citrus or Midnight), and
// its dark look. The dark look is a hidden extra: tapping "Later" on Home switches it.
// index.html applies both before the first paint, so keep the keys and colours there in step.
import { transition } from './motion'
import { splashFrames } from './splash'

export type Palette = 'neon' | 'citrus' | 'midnight'

const DARK_KEY = 'later.theme'
const PALETTE_KEY = 'later.palette'
/** Background colours, light then dark. The same as --ground in styles.css. */
const GROUND: Record<Palette, [string, string]> = {
  neon: ['#E9E9E6', '#0D0D0F'],
  citrus: ['#F3E9D3', '#04211A'],
  midnight: ['#EAE8F7', '#01010D'],
}

const root = document.documentElement
export const getPalette = (): Palette => (root.dataset.palette as Palette | undefined) ?? 'neon'
const isDark = (): boolean => root.dataset.theme === 'dark'

function apply(palette: Palette, dark: boolean): void {
  if (palette === 'neon') delete root.dataset.palette
  else root.dataset.palette = palette
  if (dark) root.dataset.theme = 'dark'
  else delete root.dataset.theme
  // Colours the browser's or phone's own bars.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', GROUND[palette][dark ? 1 : 0])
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

/** `changed` runs together with the new colours, so it must update the page at once. */
export function choosePalette(palette: Palette, from: Element, changed: () => void): void {
  remember(PALETTE_KEY, palette)
  splash(from, () => {
    apply(palette, isDark())
    changed()
  })
}
