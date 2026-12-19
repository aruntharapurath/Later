import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getRedirectResult, onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth'
import {
  collection,
  doc,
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
import { BOARD_COLORS, type Board, type Item, type Source } from '../lib/types'

type Status = 'loading' | 'signedOut' | 'signedIn'

export interface NewItem {
  url: string
  source: Source
  title: string
  note: string
  boardId: string
}

interface Store {
  status: Status
  user: User | null
  authError: string | null
  boards: Board[]
  items: Item[]
  dataReady: boolean
  toast: string | null
  showToast: (message: string) => void
  boardNameTaken: (name: string, exceptId?: string) => boolean
  nextBoardColor: () => string
  createBoard: (name: string, color: string) => string
  updateBoard: (id: string, patch: { name?: string; color?: string }) => void
  deleteBoard: (id: string, moveTo: string | null) => void
  addItem: (item: NewItem) => string
  setDone: (id: string, done: boolean) => void
  markOpened: (id: string) => void
  signOut: () => Promise<void>
}

const StoreContext = createContext<Store | null>(null)

const LAST_BOARD_KEY = 'later.lastBoardId'
export const getLastBoardId = () => localStorage.getItem(LAST_BOARD_KEY)
export const setLastBoardId = (id: string) => localStorage.setItem(LAST_BOARD_KEY, id)

const toDate = (value: unknown): Date | null => (value instanceof Timestamp ? value.toDate() : null)

function toBoard(id: string, d: DocumentData): Board {
  return {
    id,
    name: String(d.name ?? ''),
    color: String(d.color ?? BOARD_COLORS[0]),
    order: Number(d.order ?? 0),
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
    done: d.done === true,
    doneAt: toDate(d.doneAt),
    opened: d.opened === true,
    lastOpenedAt: toDate(d.lastOpenedAt),
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [authError, setAuthError] = useState<string | null>(null)
  const [boards, setBoards] = useState<Board[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [boardsReady, setBoardsReady] = useState(false)
  const [itemsReady, setItemsReady] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = useCallback((message: string) => {
    window.clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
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
    setItems([])
    setBoardsReady(false)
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
    const unsubItems = onSnapshot(
      query(collection(db, 'users', uid, 'items'), orderBy('createdAt', 'desc')),
      (snap) => {
        setItems(snap.docs.map((d) => toItem(d.id, d.data({ serverTimestamps: 'estimate' }))))
        setItemsReady(true)
      },
      onError,
    )
    return () => {
      unsubBoards()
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

    return {
      status,
      user,
      authError,
      boards,
      items,
      dataReady: boardsReady && itemsReady,
      toast,
      showToast,
      boardNameTaken: (name, exceptId) => {
        const key = name.trim().toLocaleLowerCase()
        return boards.some((b) => b.id !== exceptId && b.name.trim().toLocaleLowerCase() === key)
      },
      nextBoardColor: () => {
        const unused = BOARD_COLORS.find((c) => !boards.some((b) => b.color.toUpperCase() === c))
        return unused ?? BOARD_COLORS[boards.length % BOARD_COLORS.length]
      },
      createBoard: (name, color) => {
        const ref = doc(boardsCol())
        const order = boards.reduce((max, b) => Math.max(max, b.order), -1) + 1
        setDoc(ref, { name: name.trim(), color, order, createdAt: serverTimestamp() }).catch(reportWriteError)
        return ref.id
      },
      updateBoard: (id, patch) => {
        const data: Record<string, string> = {}
        if (patch.name !== undefined) data.name = patch.name.trim()
        if (patch.color !== undefined) data.color = patch.color
        updateDoc(doc(boardsCol(), id), data).catch(reportWriteError)
      },
      deleteBoard: (id, moveTo) => {
        const affected = items.filter((i) => i.boardId === id)
        const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = affected.map((item) => (batch) => {
          const ref = doc(itemsCol(), item.id)
          if (moveTo) batch.update(ref, { boardId: moveTo, updatedAt: serverTimestamp() })
          else batch.delete(ref)
        })
        ops.push((batch) => batch.delete(doc(boardsCol(), id)))
        for (let i = 0; i < ops.length; i += 400) {
          const batch = writeBatch(db)
          ops.slice(i, i + 400).forEach((op) => op(batch))
          batch.commit().catch(reportWriteError)
        }
      },
      addItem: (item) => {
        const ref = doc(itemsCol())
        setDoc(ref, {
          url: item.url,
          source: item.source,
          title: item.title.trim(),
          note: item.note.trim(),
          boardId: item.boardId,
          done: false,
          doneAt: null,
          opened: false,
          lastOpenedAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(reportWriteError)
        return ref.id
      },
      setDone: (id, done) => {
        updateDoc(doc(itemsCol(), id), {
          done,
          doneAt: done ? serverTimestamp() : null,
          updatedAt: serverTimestamp(),
        }).catch(reportWriteError)
      },
      markOpened: (id) => {
        updateDoc(doc(itemsCol(), id), {
          opened: true,
          lastOpenedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(reportWriteError)
      },
      signOut: () => firebaseSignOut(auth),
    }
  }, [uid, status, user, authError, boards, items, boardsReady, itemsReady, toast, showToast, reportWriteError])

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside StoreProvider')
  return store
}
