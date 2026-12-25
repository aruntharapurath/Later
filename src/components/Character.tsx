import type { ReactNode } from 'react'
import type { CharacterKey } from '../lib/friends'

// Drawn in the theme's own colours: its ink, its accent ("pop") and the circle behind ("paper").
const ink = { fill: 'currentColor' }
const pop = { fill: 'var(--char-pop)' }
const paper = { fill: 'var(--char-paper)' }
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const }
const eyes = (x: number, y: number, r = 1.8, style = paper) => (
  <>
    <circle cx={24 - x} cy={y} r={r} {...style} />
    <circle cx={24 + x} cy={y} r={r} {...style} />
  </>
)

export const CHARACTERS: Record<CharacterKey, { label: string; svg: ReactNode }> = {
  fox: {
    label: 'Fox',
    svg: (
      <>
        <path d="M10 9l9 7h10l9-7v15q0 8-14 16Q10 32 10 24z" {...ink} />
        <path d="M10.5 26l8 1L24 39Q11 33 10.5 26zM37.5 26l-8 1L24 39q13-6 13.5-13z" {...pop} />
        {eyes(5, 23)}
        <circle cx="24" cy="38" r="2" {...ink} />
      </>
    ),
  },
  cat: {
    label: 'Cat',
    svg: (
      <>
        <path d="M11 8l8 8h10l8-8v18q0 13-13 13T11 26z" {...ink} />
        <ellipse cx="19" cy="25" rx="2.6" ry="3.6" {...pop} />
        <ellipse cx="29" cy="25" rx="2.6" ry="3.6" {...pop} />
        <path d="M22 31h4l-2 2.200z" {...paper} />
      </>
    ),
  },
  bear: {
    label: 'Bear',
    svg: (
      <>
        <circle cx="14" cy="14" r="5" {...ink} />
        <circle cx="34" cy="14" r="5" {...ink} />
        <circle cx="24" cy="25" r="14" {...ink} />
        <ellipse cx="24" cy="30" rx="6.5" ry="5" {...pop} />
        <ellipse cx="24" cy="28" rx="2.2" ry="1.6" {...ink} />
        {eyes(6, 21)}
      </>
    ),
  },
  rabbit: {
    label: 'Rabbit',
    svg: (
      <>
        <ellipse cx="18" cy="14" rx="4" ry="9" {...ink} />
        <ellipse cx="30" cy="14" rx="4" ry="9" {...ink} />
        <ellipse cx="18" cy="14" rx="1.7" ry="6" {...pop} />
        <ellipse cx="30" cy="14" rx="1.7" ry="6" {...pop} />
        <circle cx="24" cy="29" r="12" {...ink} />
        {eyes(5, 27)}
        <path d="M22 32h4l-2 2.500z" {...paper} />
      </>
    ),
  },
  owl: {
    label: 'Owl',
    svg: (
      <>
        <path d="M11 9l7 4h12l7-4v19q0 12-13 12T11 28z" {...ink} />
        {eyes(6, 23, 5.5)}
        {eyes(6, 23, 2.3, ink)}
        <path d="M21.8 28h4.400L24 33z" {...pop} />
      </>
    ),
  },
  frog: {
    label: 'Frog',
    svg: (
      <>
        {eyes(8, 16, 6, ink)}
        <ellipse cx="24" cy="27" rx="15" ry="11.5" {...ink} />
        {eyes(8, 16, 3, pop)}
        <path d="M16 28q8 7 16 0" {...line} style={{ stroke: 'var(--char-paper)' }} />
      </>
    ),
  },
  penguin: {
    label: 'Penguin',
    svg: (
      <>
        <ellipse cx="24" cy="24" rx="13.5" ry="15.5" {...ink} />
        <path d="M24 19q-9-5-9 6t9 13q9-2 9-13t-9-6z" {...paper} />
        {eyes(4.2, 24, 1.7, ink)}
        <path d="M20.5 27.500h7L24 32z" {...pop} stroke="currentColor" />
      </>
    ),
  },
  ghost: {
    label: 'Ghost',
    svg: (
      <>
        <path d="M11 24q0-15 13-15t13 15v15l-4.3-3-4.3 3-4.4-3-4.4 3-4.3-3-4.3 3z" {...ink} />
        {eyes(5, 22, 2.6, pop)}
        <ellipse cx="24" cy="29" rx="2" ry="2.6" {...paper} />
      </>
    ),
  },
  cactus: {
    label: 'Cactus',
    svg: (
      <>
        <path d="M18.5 34V14q0-5.5 5.5-5.500t5.5 5.500v20z" {...ink} />
        <path d="M12.5 18v5q0 4.5 6 4.500M35.5 15v5q0 4.5-6 4.5" {...line} strokeWidth="4.5" />
        <path d="M15 32h18l-2 8H17z" {...pop} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        {eyes(2.3, 18, 1.3)}
        <path d="M22.5 22q1.5 1.5 3 0" {...line} strokeWidth="1.3" style={{ stroke: 'var(--char-paper)' }} />
      </>
    ),
  },
  mushroom: {
    label: 'Mushroom',
    svg: (
      <>
        <path d="M17 24h14v11q-7 5-14 0z" {...paper} stroke="currentColor" strokeWidth="2" />
        <path d="M8 26q0-16 16-16t16 16z" {...ink} />
        <circle cx="17" cy="20" r="2.6" {...pop} />
        <circle cx="27" cy="16" r="2.6" {...pop} />
        <circle cx="33" cy="22" r="1.7" {...pop} />
        {eyes(2.6, 31, 1.3, ink)}
      </>
    ),
  },
  robot: {
    label: 'Robot',
    svg: (
      <>
        <path d="M24 8v7" {...line} />
        <circle cx="24" cy="8.5" r="2.6" {...ink} />
        <rect x="10.5" y="14" width="27" height="23" rx="6.5" {...ink} />
        <rect x="15" y="20" width="7" height="6" rx="2" {...pop} />
        <rect x="26" y="20" width="7" height="6" rx="2" {...pop} />
        <path d="M19 31.500h10" {...line} style={{ stroke: 'var(--char-paper)' }} />
      </>
    ),
  },
  whale: {
    label: 'Whale',
    svg: (
      <>
        <path d="M7 27q0-11 13.5-11 11 0 12.5 9.5 4.5 0 4.5-7l4 3 1.5-4.500Q46 36 28.5 36H20Q7.5 36 7 27z" {...ink} />
        <path d="M8 30q9 4.5 21 4.5-3 1.5-9 1.5-10 0-12-6z" {...pop} />
        <circle cx="15" cy="25" r="1.8" {...paper} />
        <path d="M20 13q-4-1-4-4.500M20 13q4-1 4-4.5" {...line} />
      </>
    ),
  },
}

export default function Character({ who, size = 44 }: { who: CharacterKey; size?: number }) {
  return (
    <svg className="character" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {CHARACTERS[who].svg}
    </svg>
  )
}
