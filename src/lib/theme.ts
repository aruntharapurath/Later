// The dark look is a hidden extra: tapping "Later" on Home switches it. Remembered on this device only.
// index.html applies it before the first paint, so keep the key and colours there in step.
const KEY = 'later.theme'
const GROUND = { light: '#E9E9E6', dark: '#0D0D0F' }

function apply(dark: boolean): void {
  if (dark) document.documentElement.dataset.theme = 'dark'
  else delete document.documentElement.dataset.theme
  // Colours the browser's or phone's own bars.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? GROUND.dark : GROUND.light)
}

export function toggleTheme(): void {
  const dark = document.documentElement.dataset.theme !== 'dark'
  try {
    localStorage.setItem(KEY, dark ? 'dark' : 'light')
  } catch {
    // Storage is blocked: the look still changes until the app is closed.
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Cross-fades where the browser can; otherwise switches at once.
  if (!still && 'startViewTransition' in document) document.startViewTransition(() => apply(dark))
  else apply(dark)
}
