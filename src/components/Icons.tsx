import type { ReactNode } from 'react'

function Icon({ size = 20, children }: { size?: number; children: ReactNode }) {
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
      {children}
    </svg>
  )
}

type P = { size?: number }

export const IconPlus = ({ size }: P) => <Icon size={size}><path d="M12 5v14M5 12h14" /></Icon>
export const IconBack = ({ size }: P) => <Icon size={size}><path d="M15 18l-6-6 6-6" /></Icon>
export const IconNext = ({ size }: P) => <Icon size={size}><path d="M5 12h13M13 6l6 6-6 6" /></Icon>
export const IconArrow = ({ size }: P) => <Icon size={size}><path d="M7 17L17 7M8 7h9v9" /></Icon>
export const IconCheck = ({ size }: P) => <Icon size={size}><path d="M5 12.5l4.5 4.5L19 7" /></Icon>
export const IconHome = ({ size }: P) => (
  <Icon size={size}><path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5z" /></Icon>
)
export const IconSettings = ({ size }: P) => (
  <Icon size={size}>
    <path d="M4 7h9M19 7h1M4 17h3M13 17h7" />
    <circle cx="16" cy="7" r="2.5" />
    <circle cx="10" cy="17" r="2.5" />
  </Icon>
)
export const IconForward = ({ size }: P) => <Icon size={size}><path d="M9 18l6-6-6-6" /></Icon>
export const IconClose = ({ size }: P) => <Icon size={size}><path d="M6 6l12 12M18 6L6 18" /></Icon>
export const IconSearch = ({ size }: P) => (
  <Icon size={size}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.2-4.2" />
  </Icon>
)
export const IconCalendar = ({ size }: P) => (
  <Icon size={size}>
    <rect x="4" y="5" width="16" height="15" rx="3" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </Icon>
)
export const IconVideo = ({ size }: P) => (
  <Icon size={size}>
    <rect x="3" y="5" width="18" height="14" rx="4" />
    <path d="M10 9l5 3-5 3z" fill="currentColor" />
  </Icon>
)
export const IconCamera = ({ size }: P) => (
  <Icon size={size}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
  </Icon>
)
export const IconLink = ({ size }: P) => (
  <Icon size={size}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </Icon>
)
export const IconShare = ({ size }: P) => (
  <Icon size={size}><path d="M12 15V4M8 7.5L12 3.5l4 4M7 11H5.5v9h13v-9H17" /></Icon>
)
export const IconUp = ({ size }: P) => <Icon size={size}><path d="M6 15l6-6 6 6" /></Icon>
export const IconSort = ({ size }: P) => <Icon size={size}><path d="M4 7h16M7 12h10M10 17h4" /></Icon>
export const IconDown = ({ size }: P) => <Icon size={size}><path d="M6 9l6 6 6-6" /></Icon>
export const IconEdit = ({ size }: P) => <Icon size={size}><path d="M4 20h4L19 9l-4-4L4 16z" /></Icon>
export const IconTrash = ({ size }: P) => (
  <Icon size={size}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>
)
export const IconPin = ({ size }: P) => (
  <Icon size={size}>
    <path d="M9 4h6l-1 6 3 3H7l3-3z" />
    <path d="M12 16v5" />
  </Icon>
)
export const IconFriend = ({ size }: P) => (
  <Icon size={size}><circle cx="10" cy="8.500" r="3.8" /><path d="M3 20.500c0-3.900 3-6.500 7-6.500s7 2.600 7 6.500M19 9.400l-2-1.900a1.400 1.400 0 0 1 2-1.900 1.400 1.400 0 0 1 2 1.900z" /></Icon>
)
export const IconPeople = ({ size }: P) => (
  <Icon size={size}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.600c1.900.9 3 2.700 3 5.400" /></Icon>
)
export const IconMore = ({ size }: P) => (
  <Icon size={size}>
    <circle cx="5" cy="12" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    <circle cx="19" cy="12" r="1.2" fill="currentColor" />
  </Icon>
)
