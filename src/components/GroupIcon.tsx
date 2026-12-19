import type { ReactNode } from 'react'
import { GROUP_COLORS, type Group, type GroupIconKey } from '../lib/types'

const PATHS: Record<GroupIconKey, { label: string; svg: ReactNode }> = {
  learn: {
    label: 'Book',
    svg: (
      <>
        <path d="M3 5.5A1.5 1.5 0 0 1 4.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H3z" />
        <path d="M21 5.5A1.5 1.5 0 0 0 19.5 4H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z" />
      </>
    ),
  },
  travel: { label: 'Plane', svg: <path d="M16 10h4a2 2 0 0 1 0 4h-4l-4 7H9l2-7H7l-2 2H2l2-4-2-4h3l2 2h4L9 3h3z" /> },
  run: { label: 'Dumbbell', svg: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" /> },
  food: { label: 'Food', svg: <path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8a2 2 0 0 1-2 2M9 3v6M17 21V3c-2 1.5-3 4-3 7v3h3" /> },
  music: {
    label: 'Music',
    svg: (
      <>
        <path d="M9 18V5l11-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="17" cy="16" r="3" />
      </>
    ),
  },
  heart: { label: 'Heart', svg: <path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6a5 5 0 1 1 7.5 6.6z" /> },
  work: {
    label: 'Work',
    svg: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
      </>
    ),
  },
  home: { label: 'Home', svg: <path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5z" /> },
  code: { label: 'Code', svg: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 4l-4 16" /> },
  camera: {
    label: 'Camera',
    svg: (
      <>
        <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
        <circle cx="12" cy="13.5" r="3.5" />
      </>
    ),
  },
  film: {
    label: 'Film',
    svg: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
      </>
    ),
  },
  shop: { label: 'Shopping', svg: <path d="M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2" /> },
  leaf: { label: 'Leaf', svg: <path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15M5 19l7-7" /> },
  star: { label: 'Star', svg: <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" /> },
  game: {
    label: 'Games',
    svg: (
      <>
        <rect x="2" y="7" width="20" height="11" rx="4" />
        <path d="M7 11v3M5.5 12.5h3M15 12h.01M18 13.5h.01" />
      </>
    ),
  },
  money: {
    label: 'Money',
    svg: (
      <>
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </>
    ),
  },
}

export const GROUP_ICON_KEYS = Object.keys(PATHS) as GroupIconKey[]
export const groupIconLabel = (key: GroupIconKey) => PATHS[key].label

/** Just the glyph, in currentColor. */
export function GroupGlyph({ icon, size = 20 }: { icon: GroupIconKey; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[icon].svg}
    </svg>
  )
}

/** The tinted circle with the group's icon, or its first letter when it has no icon. */
export default function GroupBadge({
  group,
  size = 36,
}: {
  group: Pick<Group, 'name' | 'color' | 'icon'>
  size?: number
}) {
  const c = GROUP_COLORS[group.color]
  return (
    <span
      className="group-badge"
      style={{ width: size, height: size, background: c.tint, color: c.strong, fontSize: size * 0.44 }}
      aria-hidden="true"
    >
      {group.icon ? <GroupGlyph icon={group.icon} size={Math.round(size * 0.52)} /> : (group.name.trim()[0] ?? '?').toUpperCase()}
    </span>
  )
}
