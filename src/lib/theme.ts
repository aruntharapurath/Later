// The dark look is a hidden extra: tapping "Later" on Home switches it. Remembered on this device only.
// index.html applies it before the first paint, so keep the key and colours there in step.
import { transition } from './motion'
import { splashFrames } from './splash'

const KEY = 'later.theme'
const GROUND = { light: '#E9E9E6', dark: '#0D0D0F' }

function apply(dark: boolean): void {
  if (dark) document.documentElement.dataset.theme = 'dark'
  else delete document.documentElement.dataset.theme
  // Colours the browser's or phone's own bars.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? GROUND.dark : GROUND.light)
}

/** `title` is what was tapped: the splash lands on it. */
export function toggleTheme(title: Element): void {
  const dark = document.documentElement.dataset.theme !== 'dark'
  try {
    localStorage.setItem(KEY, dark ? 'dark' : 'light')
  } catch {
    // Storage is blocked: the look still changes until the app is closed.
  }
  const box = title.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  // To the furthest corner, plus room for the phone's own bars above and below the page.
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 120
  transition('splash', () => apply(dark), (play) =>
    play('new', { clipPath: splashFrames(x, y, reach) }, { duration: 1500, easing: 'linear' }),
  )
}
