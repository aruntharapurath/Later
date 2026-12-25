import { publicUrl } from './links'

/** Also in firestore.rules. */
export const CHARACTER_KEYS = ['fox', 'cat', 'bear', 'rabbit', 'owl', 'frog', 'penguin', 'ghost', 'cactus', 'mushroom', 'robot', 'whale'] as const
export type CharacterKey = (typeof CHARACTER_KEYS)[number]
export const NAME_MAX = 30

/** All that friends ever see of each other. */
export interface Profile {
  name: string
  character: CharacterKey
}
export interface Friend extends Profile {
  uid: string
  /** The invitation this friendship came from. */
  inviteId: string
}
export interface Invite {
  id: string
  createdAt: Date
  /** Set when it is also an invitation to a board or group. */
  board: { id: string; name: string; group: boolean } | null
}

/** The board an invitation is for, if any. */
export const inviteBoard = (d: Record<string, unknown>): Invite['board'] =>
  typeof d.boardId === 'string' && typeof d.boardName === 'string' ? { id: d.boardId, name: d.boardName, group: d.boardType === 'group' } : null
/** Someone else's invitation, as its link shows it. */
export interface OpenedInvite extends Profile {
  ownerId: string
  expired: boolean
  board: Invite['board']
}

const DAY = 86_400_000
export const INVITE_DAYS = 7
export const expired = (createdAt: Date): boolean => Date.now() >= createdAt.getTime() + INVITE_DAYS * DAY
export const daysLeft = (createdAt: Date): string => {
  const days = Math.min(INVITE_DAYS, Math.ceil((createdAt.getTime() + INVITE_DAYS * DAY - Date.now()) / DAY))
  return days <= 1 ? 'Last day' : `${days} days left`
}

/** The same id whichever of the two asks. Also in firestore.rules. */
export const pairId = (a: string, b: string): string => (a < b ? `${a}_${b}` : `${b}_${a}`)

/** Someone else wrote these, so they are checked. */
export function parseProfile(d: Record<string, unknown> | undefined): Profile {
  return {
    name: (typeof d?.name === 'string' ? d.name.trim().slice(0, NAME_MAX) : '') || 'A friend',
    character: CHARACTER_KEYS.find((c) => c === d?.character) ?? 'fox',
  }
}

export const inviteUrl = (id: string): string => publicUrl(`/friend/${id}`)
