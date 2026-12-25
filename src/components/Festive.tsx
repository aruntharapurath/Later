import { lazy, Suspense } from 'react'
import { isChristmas } from '../lib/theme'

// If the artwork can't be loaded the theme still works, without it.
const part = (name: 'HomeArt' | 'Snowman' | 'Finish') =>
  lazy(() =>
    import('./Christmas').then(
      (m) => ({ default: m[name] }),
      () => ({ default: () => null }),
    ),
  )
const PARTS = { home: part('HomeArt'), snowman: part('Snowman'), finish: part('Finish') }

/** A piece of the Christmas theme. Nothing in the other themes. */
export default function Festive({ show }: { show: keyof typeof PARTS }) {
  if (!isChristmas()) return null
  const Part = PARTS[show]
  return (
    <Suspense fallback={null}>
      <Part />
    </Suspense>
  )
}
