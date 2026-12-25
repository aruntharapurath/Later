import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getRedirectResult, onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth'
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import { auth, db } from '../firebase'
import { authErrorMessage } from './auth'
import { detectSource } from '../lib/links'
import { parseShare, type Shared, type SharedContent, type ShareTarget } from '../lib/share'
import { opensOf } from '../lib/stats'
import { moveTagIds } from '../lib/tags'
import { followPalette, type Palette } from '../lib/theme'
import {
  BOARD_COLORS,
  GROUP_COLOR_KEYS,
  GROUP_COLORS,
  type Board,
  type BoardKind,
  type Group,
  type GroupColorKey,
  type GroupIconKey,
  type Item,
  type Source,
  type Tag,
} from '../lib/types'

type Status = 'loading' | 'signedOut' | 'signedIn'

export interface NewItem {
  url: string
  source: Source
  title: string
  note: string
  boardId: string
  tagIds: string[]
}

export interface Store {
  status: Status
  user: User | null
  authError: string | null
  boards: Board[]
  groups: Group[]
  items: Item[]
  dataReady: boolean
  toast: ToastState | null
  /** Short message above the tab bar; pass an action for an Undo button. */
  showToast: (message: string, action?: ToastAction) => void
  dismissToast: () => void
  boardNameTaken: (name: string, exceptId?: string) => boolean
  nextBoardColor: () => string
  createBoard: (name: string, color: string, groupId?: string | null, kind?: BoardKind) => string
  updateBoard: (id: string, patch: { name?: string; color?: string; groupId?: string | null; kind?: BoardKind }) => void
  /** Saves the board order shown in Settings (ids top to bottom). */
  reorderBoards: (orderedIds: string[]) => void
  deleteBoard: (id: string, moveTo: string | null) => void
  addTag: (boardId: string, name: string) => void
  renameTag: (boardId: string, tagId: string, name: string) => void
  /** Removes the tag from its board and links. Never deletes a link. */
  deleteTag: (boardId: string, tagId: string) => void
  groupNameTaken: (name: string, exceptId?: string) => boolean
  nextGroupColor: () => GroupColorKey
  createGroup: (name: string, color: GroupColorKey, icon: GroupIconKey | null) => string
  updateGroup: (id: string, patch: { name?: string; color?: GroupColorKey; icon?: GroupIconKey | null }) => void
  reorderGroups: (orderedIds: string[]) => void
  /** Deletes the group only: its boards move to "Other boards". */
  deleteGroup: (id: string) => void
  addItem: (item: NewItem) => string
  /** Pass doneAt to restore an earlier "done" time (undo). */
  setDone: (id: string, done: boolean, doneAt?: Date | null) => void
  updateItem: (id: string, patch: { title?: string; note?: string; boardId?: string; tagIds?: string[]; pinned?: boolean }) => void
  deleteItem: (id: string) => void
  /** Writes a deleted item back exactly as it was (undo). */
  restoreItem: (item: Item) => void
  markOpened: (id: string) => void
  /** Makes a public copy of a board or group. Resolves once it is saved online. */
  createShare: (target: ShareTarget, shared: Shared) => Promise<void>
  updateShare: (shareId: string, shared: Shared) => Promise<void>
  /** Deletes the public copy, so its link stops working. */
  stopSharing: (target: ShareTarget) => Promise<void>
  /** Someone's shared board or group, or null when the link no longer works. Needs no sign-in. */
  loadShare: (shareId: string) => Promise<Shared | null>
  /** Saves shared boards as your own, with everything still to do. Returns the new boards' ids. */
  addSharedBoards: (shared: SharedContent[], groupId: string | null) => string[]
  /** Saves the theme to the account, so your other devices follow it. */
  saveTheme: (palette: Palette) => void
  signOut: () => Promise<void>
}

export interface ToastAction {
  label: string
  run: () => void
}

interface ToastState {
  id: number
  message: string
  action?: ToastAction
}

export const StoreContext = createContext<Store | null>(null)

/** Opening the same link again within this time doesn't count as another open. */
const REOPEN_MS = 60_000

const LAST_BOARD_KEY = 'later.lastBoardId'
export const getLastBoardId = () => localStorage.getItem(LAST_BOARD_KEY)
export const setLastBoardId = (id: string) => localStorage.setItem(LAST_BOARD_KEY, id)

const toDate = (value: unknown): Date | null => (value instanceof Timestamp ? value.toDate() : null)

const toTags = (value: unknown): Tag[] =>
  Array.isArray(value)
    ? value.filter((t) => typeof t?.id === 'string' && typeof t?.name === 'string').map((t) => ({ id: t.id, name: t.name }))
    : []

function toBoard(id: string, d: DocumentData): Board {
  return {
    id,
    name: String(d.name ?? ''),
    color: String(d.color ?? BOARD_COLORS[0]),
    order: Number(d.order ?? 0),
    groupId: typeof d.groupId === 'string' && d.groupId ? d.groupId : null,
    // Boards made before types existed have no kind: they are to-do lists.
    kind: d.kind === 'collection' ? 'collection' : 'todo',
    tags: toTags(d.tags),
    shareId: typeof d.shareId === 'string' && d.shareId ? d.shareId : null,
    createdAt: toDate(d.createdAt),
  }
}

function toGroup(id: string, d: DocumentData): Group {
  const color = d.color in GROUP_COLORS ? (d.color as GroupColorKey) : 'lavender'
  return {
    id,
    name: String(d.name ?? ''),
    color,
    icon: typeof d.icon === 'string' && d.icon ? (d.icon as GroupIconKey) : null,
    order: Number(d.order ?? 0),
    shareId: typeof d.shareId === 'string' && d.shareId ? d.shareId : null,
    createdAt: toDate(d.createdAt),
  }
}

function toItem(id: string, d: DocumentData): Item {
  return {
    id,
    url: String(d.url ?? ''),
    source: (d.source ?? 'other') as Source,
    title: String(d.title ?? ''),
    note: String(d.note ?? ''),
    boardId: String(d.boardId ?? ''),
    tagIds: Array.isArray(d.tagIds) ? d.tagIds.filter((t) => typeof t === 'string') : [],
    done: d.done === true,
    doneAt: toDate(d.doneAt),
    opened: d.opened === true,
    lastOpenedAt: toDate(d.lastOpenedAt),
    openCount: typeof d.openCount === 'number' ? d.openCount : null,
    pinned: d.pinned === true,
    pinnedAt: toDate(d.pinnedAt),
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [authError, setAuthError] = useState<string | null>(null)
  const [boards, setBoards] = useState<Board[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [groupsReady, setGroupsReady] = useState(false)
  const [items, setItems] = useState<Item[]>([])
  const [boardsReady, setBoardsReady] = useState(false)
  const [itemsReady, setItemsReady] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const dismissToast = useCallback(() => {
    window.clearTimeout(toastTimer.current)
    setToast(null)
  }, [])

  const showToast = useCallback((message: string, action?: ToastAction) => {
    window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message, action })
    // Leave time to reach an Undo button.
    toastTimer.current = window.setTimeout(() => setToast(null), action ? 5000 : 2600)
  }, [])

  const reportWriteError = useCallback(
    (err: unknown) => {
      console.error(err)
      const code = (err as { code?: string }).code
      showToast(code === 'permission-denied' ? 'Not allowed to save. Try signing in again.' : 'Could not save. Please try again.')
    },
    [showToast],
  )

  useEffect(() => {
    getRedirectResult(auth).catch((err) => setAuthError(authErrorMessage(err)))
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setStatus(u ? 'signedIn' : 'signedOut')
    })
  }, [])

  const uid = user?.uid
  useEffect(() => {
    setBoards([])
    setGroups([])
    setItems([])
    setBoardsReady(false)
    setGroupsReady(false)
    setItemsReady(false)
    if (!uid) return
    const onError = (err: unknown) => {
      console.error(err)
      showToast('Could not load your data.')
    }
    const unsubBoards = onSnapshot(
      query(collection(db, 'users', uid, 'boards'), orderBy('order')),
      (snap) => {
        setBoards(snap.docs.map((d) => toBoard(d.id, d.data({ serverTimestamps: 'estimate' }))))
        setBoardsReady(true)
      },
      onError,
    )
    const unsubGroups = onSnapshot(
      query(collection(db, 'users', uid, 'groups'), orderBy('order')),
      (snap) => {
        setGroups(snap.docs.map((d) => toGroup(d.id, d.data({ serverTimestamps: 'estimate' }))))
        setGroupsReady(true)
      },
      onError,
    )
    const unsubItems = onSnapshot(
      query(collection(db, 'users', uid, 'items'), orderBy('createdAt', 'desc')),
      (snap) => {
        setItems(snap.docs.map((d) => toItem(d.id, d.data({ serverTimestamps: 'estimate' }))))
        setItemsReady(true)
      },
      onError,
    )
    // Losing this one only means the theme stays as it was on this device.
    const unsubLook = onSnapshot(doc(db, 'users', uid, 'settings', 'look'), (snap) => followPalette(snap.data()?.palette), console.error)
    return () => {
      unsubLook()
      unsubBoards()
      unsubGroups()
      unsubItems()
    }
  }, [uid, showToast])

  const store = useMemo<Store>(() => {
    const requireUid = () => {
      if (!uid) throw new Error('Not signed in')
      return uid
    }
    const boardsCol = () => collection(db, 'users', requireUid(), 'boards')
    const itemsCol = () => collection(db, 'users', requireUid(), 'items')
    const groupsCol = () => collection(db, 'users', requireUid(), 'groups')
    const shareRef = (shareId: string) => doc(db, 'shares', shareId)
    const shareData = (shared: Shared) => ({ ownerId: requireUid(), ...shared, updatedAt: serverTimestamp() })
    /** The board or group a share belongs to: it holds the share's id. */
    const targetRef = (t: ShareTarget) => (t.type === 'group' ? doc(groupsCol(), t.group.id) : doc(boardsCol(), t.board.id))
    const nextOrder = (list: { order: number }[]) => list.reduce((max, x) => Math.max(max, x.order), -1) + 1
    /** Writes any number of changes, within Firestore's limit per batch. */
    const commitAll = (ops: Array<(batch: ReturnType<typeof writeBatch>) => void>) => {
      for (let i = 0; i < ops.length; i += 400) {
        const batch = writeBatch(db)
        ops.slice(i, i + 400).forEach((op) => op(batch))
        batch.commit().catch(reportWriteError)
      }
    }
    const reorder = (list: { id: string; order: number }[], col: () => ReturnType<typeof collection>, orderedIds: string[]) => {
      const batch = writeBatch(db)
      let changed = false
      orderedIds.forEach((id, order) => {
        if (list.find((x) => x.id === id)?.order !== order) {
          batch.update(doc(col(), id), { order })
          changed = true
        }
      })
      if (changed) batch.commit().catch(reportWriteError)
    }

    return {
      status,
      user,
      authError,
      boards,
      groups,
      items,
      dataReady: boardsReady && itemsReady && groupsReady,
      toast,
      showToast,
      dismissToast,
      boardNameTaken: (name, exceptId) => {
        const key = name.trim().toLocaleLowerCase()
        return boards.some((b) => b.id !== exceptId && b.name.trim().toLocaleLowerCase() === key)
      },
      nextBoardColor: () => {
        const unused = BOARD_COLORS.find((c) => !boards.some((b) => b.color.toUpperCase() === c))
        return unused ?? BOARD_COLORS[boards.length % BOARD_COLORS.length]
      },
      createBoard: (name, color, groupId = null, kind = 'todo') => {
        const ref = doc(boardsCol())
        setDoc(ref, { name: name.trim(), color, order: nextOrder(boards), groupId, kind, createdAt: serverTimestamp() }).catch(
          reportWriteError,
        )
        return ref.id
      },
      updateBoard: (id, patch) => {
        const data: Record<string, string | null> = {}
        if (patch.name !== undefined) data.name = patch.name.trim()
        if (patch.color !== undefined) data.color = patch.color
        if (patch.groupId !== undefined) data.groupId = patch.groupId
        if (patch.kind !== undefined) data.kind = patch.kind
        updateDoc(doc(boardsCol(), id), data).catch(reportWriteError)
      },
      reorderBoards: (orderedIds) => reorder(boards, boardsCol, orderedIds),
      deleteBoard: (id, moveTo) => {
        const affected = items.filter((i) => i.boardId === id)
        const from = boards.find((b) => b.id === id)
        const to = boards.find((b) => b.id === moveTo)
        const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = affected.map((item) => (batch) => {
          const ref = doc(itemsCol(), item.id)
          if (moveTo) batch.update(ref, { boardId: moveTo, tagIds: moveTagIds(item.tagIds, from, to), updatedAt: serverTimestamp() })
          else batch.delete(ref)
        })
        ops.push((batch) => batch.delete(doc(boardsCol(), id)))
        const { shareId } = from ?? {}
        if (shareId) ops.push((batch) => batch.delete(shareRef(shareId)))
        commitAll(ops)
      },
      addTag: (boardId, name) => {
        const tag: Tag = { id: doc(boardsCol()).id, name: name.trim() }
        updateDoc(doc(boardsCol(), boardId), { tags: arrayUnion(tag) }).catch(reportWriteError)
      },
      renameTag: (boardId, tagId, name) => {
        const board = boards.find((b) => b.id === boardId)
        if (!board) return
        const tags = board.tags.map((t) => (t.id === tagId ? { ...t, name: name.trim() } : t))
        updateDoc(doc(boardsCol(), boardId), { tags }).catch(reportWriteError)
      },
      deleteTag: (boardId, tagId) => {
        const tag = boards.find((b) => b.id === boardId)?.tags.find((t) => t.id === tagId)
        if (!tag) return
        commitAll([
          (batch) => batch.update(doc(boardsCol(), boardId), { tags: arrayRemove(tag) }),
          ...items
            .filter((i) => i.tagIds.includes(tagId))
            .map((i) => (batch: ReturnType<typeof writeBatch>) => batch.update(doc(itemsCol(), i.id), { tagIds: arrayRemove(tagId) })),
        ])
      },
      groupNameTaken: (name, exceptId) => {
        const key = name.trim().toLocaleLowerCase()
        return groups.some((g) => g.id !== exceptId && g.name.trim().toLocaleLowerCase() === key)
      },
      nextGroupColor: () =>
        GROUP_COLOR_KEYS.find((c) => !groups.some((g) => g.color === c)) ??
        GROUP_COLOR_KEYS[groups.length % GROUP_COLOR_KEYS.length],
      createGroup: (name, color, icon) => {
        const ref = doc(groupsCol())
        setDoc(ref, { name: name.trim(), color, icon, order: nextOrder(groups), createdAt: serverTimestamp() }).catch(
          reportWriteError,
        )
        return ref.id
      },
      updateGroup: (id, patch) => {
        const data: Record<string, string | null> = {}
        if (patch.name !== undefined) data.name = patch.name.trim()
        if (patch.color !== undefined) data.color = patch.color
        if (patch.icon !== undefined) data.icon = patch.icon
        updateDoc(doc(groupsCol(), id), data).catch(reportWriteError)
      },
      reorderGroups: (orderedIds) => reorder(groups, groupsCol, orderedIds),
      deleteGroup: (id) => {
        const batch = writeBatch(db)
        boards.filter((b) => b.groupId === id).forEach((b) => batch.update(doc(boardsCol(), b.id), { groupId: null }))
        batch.delete(doc(groupsCol(), id))
        const shareId = groups.find((g) => g.id === id)?.shareId
        if (shareId) batch.delete(shareRef(shareId))
        batch.commit().catch(reportWriteError)
      },
      addItem: (item) => {
        const ref = doc(itemsCol())
        setDoc(ref, {
          url: item.url,
          source: item.source,
          title: item.title.trim(),
          note: item.note.trim(),
          boardId: item.boardId,
          tagIds: item.tagIds,
          done: false,
          doneAt: null,
          opened: false,
          lastOpenedAt: null,
          openCount: 0,
          pinned: false,
          pinnedAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(reportWriteError)
        return ref.id
      },
      setDone: (id, done, doneAt) => {
        updateDoc(doc(itemsCol(), id), {
          done,
          doneAt: done ? (doneAt ? Timestamp.fromDate(doneAt) : serverTimestamp()) : null,
          updatedAt: serverTimestamp(),
        }).catch(reportWriteError)
      },
      updateItem: (id, patch) => {
        const data: Record<string, unknown> = { updatedAt: serverTimestamp() }
        if (patch.title !== undefined) data.title = patch.title.trim()
        if (patch.note !== undefined) data.note = patch.note.trim()
        if (patch.boardId !== undefined) data.boardId = patch.boardId
        if (patch.tagIds !== undefined) data.tagIds = patch.tagIds
        if (patch.pinned !== undefined) {
          data.pinned = patch.pinned
          data.pinnedAt = patch.pinned ? serverTimestamp() : null
        }
        updateDoc(doc(itemsCol(), id), data).catch(reportWriteError)
      },
      deleteItem: (id) => {
        deleteDoc(doc(itemsCol(), id)).catch(reportWriteError)
      },
      restoreItem: (item) => {
        const ts = (d: Date | null) => (d ? Timestamp.fromDate(d) : null)
        setDoc(doc(itemsCol(), item.id), {
          url: item.url,
          source: item.source,
          title: item.title,
          note: item.note,
          boardId: item.boardId,
          tagIds: item.tagIds,
          done: item.done,
          doneAt: ts(item.doneAt),
          opened: item.opened,
          lastOpenedAt: ts(item.lastOpenedAt),
          openCount: item.openCount,
          pinned: item.pinned,
          pinnedAt: ts(item.pinnedAt),
          createdAt: ts(item.createdAt) ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(reportWriteError)
      },
      markOpened: (id) => {
        const item = items.find((i) => i.id === id)
        // A double tap, or going straight back in, is one open.
        const again = !!item?.lastOpenedAt && Date.now() - item.lastOpenedAt.getTime() < REOPEN_MS
        // The first count on an older link also adds the open Later already knew about.
        const add = item && item.openCount === null ? opensOf(item) + 1 : 1
        updateDoc(doc(itemsCol(), id), {
          opened: true,
          ...(again ? {} : { openCount: increment(add) }),
          lastOpenedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(reportWriteError)
      },
      createShare: (target, shared) => {
        const ref = doc(collection(db, 'shares'))
        const batch = writeBatch(db)
        batch.set(ref, shareData(shared))
        batch.update(targetRef(target), { shareId: ref.id })
        return batch.commit()
      },
      updateShare: (shareId, shared) => setDoc(shareRef(shareId), shareData(shared)),
      stopSharing: (target) => {
        const { shareId } = target.type === 'group' ? target.group : target.board
        if (!shareId) return Promise.resolve()
        const batch = writeBatch(db)
        batch.delete(shareRef(shareId))
        batch.update(targetRef(target), { shareId: null })
        return batch.commit()
      },
      loadShare: async (shareId) => {
        const snap = await getDoc(shareRef(shareId))
        return snap.exists() ? parseShare(snap.data()) : null
      },
      addSharedBoards: (shared, groupId) => {
        const now = Date.now()
        let age = 0
        const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = []
        const ids = shared.map((content, n) => {
          const ref = doc(boardsCol())
          ops.push((batch) =>
            batch.set(ref, {
              name: content.name.trim(),
              color: BOARD_COLORS[(boards.length + n) % BOARD_COLORS.length],
              order: nextOrder(boards) + n,
              groupId,
              kind: content.kind,
              tags: content.tags,
              createdAt: serverTimestamp(),
            }),
          )
          for (const link of content.links) {
            // Boards list the newest first, so a millisecond apart keeps the shared order.
            const createdAt = Timestamp.fromMillis(now - age++)
            ops.push((batch) =>
              batch.set(doc(itemsCol()), {
                ...link,
                source: detectSource(link.url),
                boardId: ref.id,
                done: false,
                doneAt: null,
                opened: false,
                lastOpenedAt: null,
                openCount: 0,
                pinned: false,
                pinnedAt: null,
                createdAt,
                updatedAt: serverTimestamp(),
              }),
            )
          }
          return ref.id
        })
        commitAll(ops)
        return ids
      },
      saveTheme: (palette) => {
        setDoc(doc(db, 'users', requireUid(), 'settings', 'look'), { palette }, { merge: true }).catch(reportWriteError)
      },
      signOut: () => firebaseSignOut(auth),
    }
  }, [uid, status, user, authError, boards, groups, items, boardsReady, itemsReady, groupsReady, toast, showToast, dismissToast, reportWriteError])

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}
