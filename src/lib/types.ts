import type { Together } from './together'

export type Source = 'instagram' | 'youtube' | 'youtube_short' | 'other'

/** A to-do list tracks To do / Done; a collection just keeps its links. */
export type BoardKind = 'todo' | 'collection'
export const BOARD_KINDS: Record<BoardKind, { label: string; hint: string }> = {
  todo: { label: 'To-do list', hint: 'Tick links off as you finish them.' },
  collection: { label: 'Collection', hint: 'Keep links to come back to. Nothing to tick off.' },
}

/** Splits a board into areas (Hips, Back). Belongs to one board. */
export interface Tag {
  id: string
  name: string
}

export interface Board {
  id: string
  name: string
  color: string
  order: number
  /** The group this board sits in, or null for "Other boards". */
  groupId: string | null
  kind: BoardKind
  tags: Tag[]
  /** The shared copy of this board (/shared/<id>), or null when it isn't shared. */
  shareId: string | null
  createdAt: Date | null
  /** Who is on it, when friends made it together. */
  together?: Together
}

/** A group of boards (for example Learn: AI, PC). One level only. */
export interface Group {
  id: string
  name: string
  color: GroupColorKey
  icon: GroupIconKey | null
  order: number
  /** The shared copy of this group (/shared/<id>), or null when it isn't shared. */
  shareId: string | null
  createdAt: Date | null
}

export type GroupColorKey = 'lavender' | 'coral' | 'mint' | 'sky' | 'butter' | 'rose'
export type GroupIconKey =
  | 'learn' | 'travel' | 'run' | 'food' | 'music' | 'heart' | 'work' | 'home'
  | 'code' | 'camera' | 'film' | 'shop' | 'leaf' | 'star' | 'game' | 'money'

/** Light tint for the icon circle, a strong shade for the icon and bar, a dark one for the name. */
export const GROUP_COLORS: Record<GroupColorKey, { label: string; tint: string; strong: string; text: string }> = {
  lavender: { label: 'Lavender', tint: '#E4E2FB', strong: '#5B5BE0', text: '#3F3FB8' },
  coral: { label: 'Coral', tint: '#FBE3DC', strong: '#E0684A', text: '#B4432C' },
  mint: { label: 'Mint', tint: '#DDF1E6', strong: '#25A673', text: '#167A55' },
  sky: { label: 'Sky', tint: '#DCEBFA', strong: '#2F82D6', text: '#1F62A8' },
  butter: { label: 'Butter', tint: '#F9EDC8', strong: '#D29A12', text: '#8A6406' },
  rose: { label: 'Rose', tint: '#F8DDEA', strong: '#D04F88', text: '#A8336A' },
}
export const GROUP_COLOR_KEYS = Object.keys(GROUP_COLORS) as GroupColorKey[]

export interface Item {
  id: string
  url: string
  source: Source
  title: string
  note: string
  boardId: string
  /** Ids from the board's tags. */
  tagIds: string[]
  done: boolean
  doneAt: Date | null
  opened: boolean
  lastOpenedAt: Date | null
  /** Opens from Later, only used for sorting. Null on links from before opens were counted (see opensOf). */
  openCount: number | null
  /** Pinned links sit at the top of their board's To do list. */
  pinned: boolean
  pinnedAt: Date | null
  createdAt: Date | null
  updatedAt: Date | null
  /** Boards together only: the account that added it. */
  addedBy?: string
  /** Boards together only: who finished it, and when. */
  doneBy?: Record<string, Date | null>
  /** Boards together only: who was on the board when all of them had finished it. */
  everyone?: string[]
}

export const BOARD_COLORS = ['#4B4BD8', '#E0484D', '#0FA08F', '#E08A0B', '#C83D92']

export const SOURCE_LABEL: Record<Source, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  youtube_short: 'YouTube Shorts',
  other: 'Link',
}
