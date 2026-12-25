import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  FieldPath,
  getCountFromServer,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { db } from '../firebase'
import { startOfWeek } from '../lib/dates'
import type { Friend, Profile } from '../lib/friends'
import { isCollection } from '../lib/boards'
import { allFinished, countsOf, parseTogether, parseTogetherItem, type Counts, type Opened, type TogetherBoard, wasFinished } from '../lib/together'
import type { BoardKind, Item, Tag } from '../lib/types'
import { StoreContext, useStore, type NewItem, type Store } from './store'

const boardRef = (id: string) => doc(db, 'together', id)
const itemsCol = (boardId: string) => collection(db, 'together', boardId, 'items')
const itemRef = (boardId: string, id: string) => doc(db, 'together', boardId, 'items', id)
const openedRef = (uid: string, boardId: string) => doc(db, 'users', uid, 'opened', boardId)
const toDate = (value: unknown): Date | null => (value instanceof Timestamp ? value.toDate() : null)

interface TogetherData {
  /** False until it is known which boards there are. */
  ready: boolean
  boards: TogetherBoard[]
  /** Boards a friend invited you to that you haven't answered. */
  invitations: TogetherBoard[]
  /** By board. Missing until counted. */
  counts: Record<string, Counts>
  setCounts: (boardId: string, change: (c: Counts | undefined) => Counts | undefined) => void
}

const TogetherContext = createContext<TogetherData | null>(null)

export function useTogether(): TogetherData {
  const data = useContext(TogetherContext)
  if (!data) throw new Error('useTogether must be used inside TogetherProvider')
  return data
}

/** The boards you're on with friends, without their links: those load only while a board is open. */
export function TogetherProvider({ children }: { children: ReactNode }) {
  const uid = useStore().user?.uid
  const [boards, setBoards] = useState<TogetherBoard[] | undefined>(undefined)
  const [invitations, setInvitations] = useState<TogetherBoard[]>([])
  const [counts, setAll] = useState<Record<string, Counts>>({})

  useEffect(() => {
    setBoards(undefined)
    setInvitations([])
    setAll({})
    if (!uid) return
    const listen = (field: 'memberIds' | 'invitedIds', show: (list: TogetherBoard[]) => void) =>
      onSnapshot(
        query(collection(db, 'together'), where(field, 'array-contains', uid)),
        { includeMetadataChanges: true },
        (snap) => {
          // Nothing on this device yet isn't the same as having no boards.
          if (snap.empty && snap.metadata.fromCache && navigator.onLine) return
          const list = snap.docs.map((d) => parseTogether(d.id, d.data({ serverTimestamps: 'estimate' }), toDate))
          show(list.sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0)))
        },
        (err) => {
          console.error(err)
          show([])
        },
      )
    const stops = [listen('memberIds', setBoards), listen('invitedIds', setInvitations)]
    return () => stops.forEach((stop) => stop())
  }, [uid])

  const setCounts = useCallback<TogetherData['setCounts']>(
    (boardId, change) =>
      setAll((all) => {
        const before = all[boardId]
        const next = change(before)
        const same = next && before && next.total === before.total && next.done === before.done && next.doneThisWeek === before.doneThisWeek
        return !next || same ? all : { ...all, [boardId]: next }
      }),
    [],
  )

  const value = useMemo<TogetherData>(() => ({ ready: boards !== undefined, boards: boards ?? [], invitations, counts, setCounts }), [boards, invitations, counts, setCounts])
  return <TogetherContext.Provider value={value}>{children}</TogetherContext.Provider>
}

/** Counts your links on every board together, each time the page that shows them opens. The server counts, so no links are read. */
export function useTogetherCounts(): void {
  const uid = useStore().user?.uid
  const { boards, setCounts } = useTogether()
  const key = boards.map((b) => `${b.id}:${b.kind}`).join(' ')
  useEffect(() => {
    if (!uid) return
    let current = true
    for (const [id, kind] of key.split(' ').filter(Boolean).map((k) => k.split(':'))) {
      const count = (from?: Date) =>
        getCountFromServer(from ? query(itemsCol(id), where(new FieldPath('doneBy', uid), '>=', Timestamp.fromDate(from))) : itemsCol(id)).then((s) => s.data().count)
      const ticks = kind === 'todo'
      Promise.all([count(), ticks ? count(new Date(0)) : 0, ticks ? count(startOfWeek()) : 0]).then(
        ([total, done, doneThisWeek]) => current && setCounts(id, () => ({ total, done, doneThisWeek })),
        // Offline, or just removed from the board: keep the last counts.
        console.warn,
      )
    }
    return () => {
      current = false
    }
  }, [uid, key, setCounts])
}

interface Cheers {
  /** Links on the open board whose “everyone finished” you have seen. Null until that is known. */
  seen: Record<string, true> | null
  markSeen: (itemIds: string[]) => void
}
const CheersContext = createContext<Cheers>({ seen: null, markSeen: () => {} })
export const useCheers = (): Cheers => useContext(CheersContext)

/**
 * Gives the pages inside it the same store as everywhere else. While a board together is open, that store
 * holds its links in place of your own, so the board page, link cards and tags need no second version.
 */
export function StoreScope({ boardId, children }: { boardId?: string; children: ReactNode }) {
  const base = useStore()
  const { boards, ready, setCounts } = useTogether()
  const uid = base.user?.uid
  const { showToast } = base
  const board = boards.find((b) => b.id === boardId)
  const openId = board?.id
  const [docs, setDocs] = useState<{ boardId: string; list: { id: string; saved: boolean; data: Record<string, unknown> }[] } | null>(null)
  const [opened, setOpened] = useState<Record<string, Opened>>({})
  const [seen, setSeen] = useState<Cheers['seen']>(null)

  useEffect(() => {
    setDocs(null)
    setOpened({})
    setSeen(null)
    if (!openId || !uid) return
    const stops = [
      onSnapshot(
        itemsCol(openId),
        (snap) => setDocs({ boardId: openId, list: snap.docs.map((d) => ({ id: d.id, saved: !d.metadata.hasPendingWrites, data: d.data({ serverTimestamps: 'estimate' }) })) }),
        // Refused once you are no longer on the board; the board itself disappears as well.
        console.warn,
      ),
      onSnapshot(
        openedRef(uid, openId),
        { includeMetadataChanges: true },
        (snap) => {
          const links = (snap.data({ serverTimestamps: 'estimate' })?.links ?? {}) as Record<string, { at?: unknown; count?: unknown }>
          setOpened(Object.fromEntries(Object.entries(links).map(([id, o]) => [id, { at: toDate(o.at), count: Number(o.count ?? 1) }])))
          // This device may not know yet what you saw on another one.
          if (!snap.metadata.fromCache || !navigator.onLine) setSeen(snap.data()?.cheered ?? {})
        },
        console.warn,
      ),
    ]
    return () => stops.forEach((stop) => stop())
  }, [openId, uid])

  const loaded = !!docs && docs.boardId === openId
  const items = useMemo<Item[]>(
    () =>
      loaded && uid
        ? docs.list
            .flatMap(({ id, data }) => parseTogetherItem(id, docs.boardId, data, uid, toDate, opened[id]) ?? [])
            .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
        : [],
    [loaded, docs, opened, uid],
  )
  useEffect(() => {
    if (loaded && openId) setCounts(openId, () => countsOf(items, startOfWeek()))
  }, [loaded, openId, items, setCounts])

  // Once every tick is saved, note who “everyone” was, so people who join later don't undo it. Whoever has the board open does this.
  const noted = useRef(new Set<string>())
  useEffect(() => {
    if (!loaded || !board || isCollection(board)) return
    const { memberIds } = board.together
    const saved = new Set(docs.list.filter((d) => d.saved).map((d) => d.id))
    for (const item of items) {
      const key = [item.id, ...memberIds].join()
      if (!saved.has(item.id) || noted.current.has(key) || wasFinished(item) || !allFinished(item, board.together)) continue
      noted.current.add(key)
      updateDoc(itemRef(board.id, item.id), { everyone: memberIds, updatedAt: serverTimestamp() }).catch(console.warn)
    }
  }, [loaded, docs, items, board])

  const cheers = useMemo<Cheers>(
    () => ({
      seen,
      markSeen: (ids) => {
        if (openId && uid) setDoc(openedRef(uid, openId), { cheered: Object.fromEntries(ids.map((id) => [id, true])) }, { merge: true }).catch(console.warn)
      },
    }),
    [seen, openId, uid],
  )

  const store = useMemo<Store>(() => {
    const failed = (err: unknown) => {
      console.error(err)
      const refused = (err as { code?: string }).code === 'permission-denied'
      showToast(refused ? 'Not saved. You may no longer be on this board.' : 'Could not save. Please try again.')
    }
    const saveTags = (id: string, tags: Tag[]) => updateDoc(boardRef(id), { tags }).catch(failed)
    const isTogether = (id: string) => boards.some((b) => b.id === id)

    // These two know from the board where to save, so they also work on the save page.
    const everywhere: Store = {
      ...base,
      addItem: (item) => {
        if (!isTogether(item.boardId)) return base.addItem(item)
        const ref = doc(itemsCol(item.boardId))
        setDoc(ref, newLink(uid!, item, serverTimestamp())).catch(failed)
        setCounts(item.boardId, (c) => c && { ...c, total: c.total + 1 })
        return ref.id
      },
      addTag: (id, name) => {
        if (!isTogether(id)) return base.addTag(id, name)
        updateDoc(boardRef(id), { tags: arrayUnion({ id: doc(itemsCol(id)).id, name: name.trim() }) }).catch(failed)
      },
    }
    if (!boardId) return everywhere

    return {
      ...everywhere,
      boards: board ? [board] : [],
      groups: [],
      items,
      dataReady: ready && (!board || loaded),
      renameTag: (id, tagId, name) => board && saveTags(id, board.tags.map((t) => (t.id === tagId ? { ...t, name: name.trim() } : t))),
      deleteTag: (id, tagId) => {
        if (!board) return
        saveTags(id, board.tags.filter((t) => t.id !== tagId))
        const tagged = items.filter((i) => i.tagIds.includes(tagId))
        for (let i = 0; i < tagged.length; i += 400) {
          const batch = writeBatch(db)
          tagged.slice(i, i + 400).forEach((item) => batch.update(itemRef(id, item.id), { tagIds: arrayRemove(tagId), updatedAt: serverTimestamp() }))
          batch.commit().catch(failed)
        }
      },
      setDone: (id, done, doneAt) => {
        const tick = done ? (doneAt ? Timestamp.fromDate(doneAt) : serverTimestamp()) : deleteField()
        updateDoc(itemRef(boardId, id), new FieldPath('doneBy', uid!), tick, 'updatedAt', serverTimestamp()).catch(failed)
      },
      updateItem: (id, { title, note, tagIds }) => {
        updateDoc(itemRef(boardId, id), {
          ...(title !== undefined && { title: title.trim() }),
          ...(note !== undefined && { note: note.trim() }),
          ...(tagIds !== undefined && { tagIds }),
          updatedAt: serverTimestamp(),
        }).catch(failed)
      },
      deleteItem: (id) => {
        deleteDoc(itemRef(boardId, id)).catch(failed)
      },
      markOpened: (id) => {
        // A double tap, or going straight back in, is one open.
        const at = opened[id]?.at
        const again = !!at && Date.now() - at.getTime() < 60_000
        setDoc(openedRef(uid!, boardId), { links: { [id]: { at: serverTimestamp(), ...(again ? {} : { count: increment(1) }) } } }, { merge: true }).catch(failed)
      },
    }
  }, [base, uid, boards, boardId, board, ready, loaded, items, opened, setCounts, showToast])

  return (
    <StoreContext.Provider value={store}>
      <CheersContext.Provider value={cheers}>{children}</CheersContext.Provider>
    </StoreContext.Provider>
  )
}

const newLink = (uid: string, item: Omit<NewItem, 'boardId'>, createdAt: unknown) => ({
  url: item.url,
  source: item.source,
  title: item.title.trim(),
  note: item.note.trim(),
  tagIds: item.tagIds,
  addedBy: uid,
  doneBy: {},
  createdAt,
  updatedAt: serverTimestamp(),
})

/** Whether a link is already on a board together. */
export async function isOnBoard(boardId: string, url: string): Promise<boolean> {
  return !(await getDocs(query(itemsCol(boardId), where('url', '==', url), limit(1)))).empty
}

/* Making a board and changing who is on it. These need a connection, and resolve once they are saved online. */

export interface NewTogether {
  name: string
  kind: BoardKind
  tags: Tag[]
  /** In the order they should be listed. */
  links: Omit<NewItem, 'boardId'>[]
}

/** The board is saved first, then its links, then the invitations. Returns the board's id and who could not be invited. */
export async function createTogether(uid: string, me: Profile, board: NewTogether, friends: Friend[]): Promise<{ id: string; failed: Friend[] }> {
  const ref = doc(collection(db, 'together'))
  await setDoc(ref, {
    type: 'board',
    name: board.name,
    kind: board.kind,
    tags: board.tags,
    ownerId: uid,
    memberIds: [uid],
    invitedIds: [],
    linkIds: [],
    people: { [uid]: { name: me.name, character: me.character } },
    createdAt: serverTimestamp(),
  })
  const now = Date.now()
  for (let i = 0; i < board.links.length; i += 400) {
    const batch = writeBatch(db)
    // Boards list the newest first, so a millisecond apart keeps the order.
    board.links.slice(i, i + 400).forEach((link, n) => batch.set(doc(itemsCol(ref.id)), newLink(uid, link, Timestamp.fromMillis(now - i - n))))
    await batch.commit()
  }
  // One at a time: the rules check each person.
  const failed: Friend[] = []
  for (const f of friends) await inviteFriend(ref.id, f).catch(() => failed.push(f))
  return { id: ref.id, failed }
}

export const inviteFriend = (boardId: string, f: Friend): Promise<void> =>
  updateDoc(boardRef(boardId), { invitedIds: arrayUnion(f.uid), [`people.${f.uid}`]: { name: f.name, character: f.character } })

export const joinBoard = (boardId: string, uid: string, me: Profile): Promise<void> =>
  updateDoc(boardRef(boardId), {
    invitedIds: arrayRemove(uid),
    memberIds: arrayUnion(uid),
    [`people.${uid}`]: { name: me.name, character: me.character },
    [`joined.${uid}`]: serverTimestamp(),
  })

/** Leaving, declining, or the owner removing someone. Their links stay. */
export const removeFromBoard = (boardId: string, uid: string): Promise<void> =>
  updateDoc(boardRef(boardId), { memberIds: arrayRemove(uid), invitedIds: arrayRemove(uid), [`people.${uid}`]: deleteField() })

export const editTogether = (boardId: string, name: string, kind: BoardKind): Promise<void> => updateDoc(boardRef(boardId), { name, kind })

/** A link that makes someone your friend and puts them on the board. It holds a place until it is used or cancelled. */
export async function createBoardInvite(uid: string, me: Profile, board: TogetherBoard): Promise<string> {
  const ref = doc(collection(db, 'invites'))
  const batch = writeBatch(db)
  batch.set(ref, { ownerId: uid, name: me.name, character: me.character, createdAt: serverTimestamp(), boardId: board.id, boardName: board.name })
  batch.update(boardRef(board.id), { linkIds: arrayUnion(ref.id) })
  await batch.commit()
  return ref.id
}

/** Frees the places of links that no longer exist. */
export const dropLinks = (boardId: string, linkIds: string[]): Promise<void> => updateDoc(boardRef(boardId), { linkIds: arrayRemove(...linkIds) })

/** Links to a board only work for the owner who made them, so they go when that changes. */
const myBoardLinks = async (uid: string, boardId: string) =>
  (await getDocs(query(collection(db, 'invites'), where('ownerId', '==', uid)))).docs.filter((d) => d.data().boardId === boardId)

export async function handOver(uid: string, boardId: string, to: string): Promise<void> {
  const links = await myBoardLinks(uid, boardId)
  const batch = writeBatch(db)
  links.forEach((d) => batch.delete(d.ref))
  batch.update(boardRef(boardId), { ownerId: to, linkIds: [] })
  await batch.commit()
}

export async function deleteTogether(uid: string, boardId: string): Promise<void> {
  const [items, links] = await Promise.all([getDocs(itemsCol(boardId)), myBoardLinks(uid, boardId)])
  const gone = [...items.docs, ...links].map((d) => d.ref)
  // The board goes last: its links can only be deleted while it exists.
  for (let i = 0; i <= gone.length; i += 400) {
    const batch = writeBatch(db)
    gone.slice(i, i + 400).forEach((ref) => batch.delete(ref))
    if (i + 400 > gone.length) batch.delete(boardRef(boardId))
    await batch.commit()
  }
}
