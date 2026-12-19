export type Source = 'instagram' | 'youtube' | 'youtube_short' | 'other'

export interface Board {
  id: string
  name: string
  color: string
  order: number
  createdAt: Date | null
}

export interface Item {
  id: string
  url: string
  source: Source
  title: string
  note: string
  boardId: string
  done: boolean
  doneAt: Date | null
  opened: boolean
  lastOpenedAt: Date | null
  /** Pinned links sit at the top of their board's To do list. */
  pinned: boolean
  pinnedAt: Date | null
  createdAt: Date | null
  updatedAt: Date | null
}

export const BOARD_COLORS = ['#4B4BD8', '#E0484D', '#0FA08F', '#E08A0B', '#C83D92']

export const SOURCE_LABEL: Record<Source, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
  youtube_short: 'YouTube Shorts',
  other: 'Link',
}
