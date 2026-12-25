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
  type DocumentReference,
} from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { db } from '../firebase'
import { startOfWeek } from '../lib/dates'
import type { Friend, Profile } from '../lib/friends'
import { isCollection } from '../lib/boards'
import {
  allFinished,
  countsOf,
  isGroup,
  parseGroupBoard,
  parseTogether,
  parseTogetherItem,
  wasFinished,
  type Counts,
  type Opened,
  type Shared,
  type TogetherBoard,
  type TogetherGroup,
} from '../lib/together'
import type { BoardKind, GroupIconKey, Item, Tag } from '../lib/types'
import { StoreContext, useStore, type NewItem, type Store } from './store'

/** Where a board is kept: on its own, or inside a group. */
type At = { id: string; groupId?: string }
const at = (b: TogetherBoard): At => ({ id: b.id, groupId: b.together.groupId })
/** A board or group people are invited to. */
const sharedRef = (id: string) => doc(db, 'together', id)
const innerCol = (groupId: string) => collection(db, 'together', groupId, 'boards')
const boardRef = ({ id, groupId }: At) => (groupId ? doc(innerCol(groupId), id) : sharedRef(id))
const itemsCol = (board: At) => collection(boardRef(board), 'items')
const itemRef = (board: At, id: string) => doc(itemsCol(board), id)
const openedRef = (uid: string, boardId: string) => doc(db, 'users', uid, 'opened', boardId)
const toDate = (value: unknown): Date | null => (value instanceof Timestamp ? value.toDate() : null)

interface TogetherData {
  /** False until it is known which boards there are. */
  ready: boolean
  /** Every board you share, the ones in groups included. */
  boards: TogetherBoard[]
  /** The boards that aren't in a group. */
  singles: TogetherBoard[]
  groups: TogetherGroup[]
  /** Boards and groups a friend invited you to that you haven't answered. */
  invitations: Shared[]
  /** By board. Missing until counted. */
  counts: Record<string, Counts>
  setCounts: (boardId: string, change: (c: Counts | undefined) => Counts | undefined) => void
}

const oldestFirst = (a: Shared, b: Shared): number => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0)

const TogetherContext = createContext<TogetherData | null>(null)

export function useTogether(): TogetherData {
  const data = useContext(TogetherContext)
  if (!data) throw new Error('useTogether must be used inside TogetherProvider')
  return data
}

/** The boards and groups you share with friends, without their links: those load only while a board is open. */
export function TogetherProvider({ children }: { children: ReactNode }) {
  const uid = useStore().user?.uid
  const [mine, setBoards] = useState<Shared[] | undefined>(undefined)
  const [invitations, setInvitations] = useState<Shared[]>([])
  /** Groups whose boards can be read: joining or creating them has been saved online. */
  const [open, setOpen] = useState<string[]>([])
  const [inner, setInner] = useState<Record<string, { id: string; data: Record<string, unknown> }[]>>({})
  const [counts, setAll] = useState<Record<string, Counts>>({})

  useEffect(() => {
    setBoards(undefined)
    setInvitations([])
    setOpen([])
    setInner({})
    setAll({})
    if (!uid) return
    const listen = (field: 'memberIds' | 'invitedIds', show: (list: Shared[]) => void, saved?: (ids: string[]) => void) =>
      onSnapshot(
        query(collection(db, 'together'), where(field, 'array-contains', uid)),
        { includeMetadataChanges: true },
        (snap) => {
          // Nothing on this device yet isn't the same as having no boards.
          if (snap.empty && snap.metadata.fromCache && navigator.onLine) return
          const list = snap.docs.map((d) => parseTogether(d.id, d.data({ serverTimestamps: 'estimate' }), toDate))
          show(list.sort(oldestFirst))
          saved?.(snap.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => d.id))
        },
        (err) => {
          console.error(err)
          show([])
        },
      )
    const stops = [
      // Once open a group stays open, also while a change to it is being saved.
      listen('memberIds', setBoards, (ids) => setOpen((before) => (ids.every((id) => before.includes(id)) ? before : [...new Set([...before, ...ids])]))),
      listen('invitedIds', setInvitations),
    ]
    return () => stops.forEach((stop) => stop())
  }, [uid])

  const groups = useMemo(() => (mine ?? []).filter(isGroup), [mine])
  const listening = groups.map((g) => g.id).filter((id) => open.includes(id)).join(' ')
  useEffect(() => {
    const stops = listening
      .split(' ')
      .filter(Boolean)
      .map((id) =>
        onSnapshot(
          innerCol(id),
          { includeMetadataChanges: true },
          (snap) => {
            if (snap.empty && snap.metadata.fromCache && navigator.onLine) return
            setInner((all) => ({ ...all, [id]: snap.docs.map((d) => ({ id: d.id, data: d.data({ serverTimestamps: 'estimate' }) })) }))
          },
          (err) => {
            // Refused once you are no longer in the group; the group itself disappears as well.
            console.warn(err)
            setInner((all) => ({ ...all, [id]: [] }))
            setOpen((ids) => ids.filter((x) => x !== id))
          },
        ),
      )
    return () => stops.forEach((stop) => stop())
  }, [listening])
  const singles = useMemo(() => (mine ?? []).filter((s): s is TogetherBoard => !isGroup(s)), [mine])
  const boards = useMemo(
    () => [...singles, ...groups.flatMap((g) => (inner[g.id] ?? []).map((b) => parseGroupBoard(b.id, b.data, toDate, g)).sort(oldestFirst))],
    [singles, groups, inner],
  )
  const ready = mine !== undefined && groups.every((g) => inner[g.id])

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

  const value = useMemo<TogetherData>(() => ({ ready, boards, singles, groups, invitations, counts, setCounts }), [ready, boards, singles, groups, invitations, counts, setCounts])
  return <TogetherContext.Provider value={value}>{children}</TogetherContext.Provider>
}

/** Counts your links on every board together, each time the page that shows them opens. The server counts, so no links are read. */
export function useTogetherCounts(): void {
  const uid = useStore().user?.uid
  const { boards, setCounts } = useTogether()
  const key = boards.map((b) => `${b.id}:${b.kind}:${b.together.groupId ?? ''}`).join(' ')
  useEffect(() => {
    if (!uid) return
    let current = true
    for (const [id, kind, groupId] of key.split(' ').filter(Boolean).map((k) => k.split(':'))) {
      const links = itemsCol({ id, groupId: groupId || undefined })
      const count = (from?: Date) =>
        getCountFromServer(from ? query(links, where(new FieldPath('doneBy', uid), '>=', Timestamp.fromDate(from))) : links).then((s) => s.data().count)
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
  const inGroup = board?.together.groupId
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
        itemsCol({ id: openId, groupId: inGroup }),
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
  }, [openId, inGroup, uid])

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
      updateDoc(itemRef(at(board), item.id), { everyone: memberIds, updatedAt: serverTimestamp() }).catch(console.warn)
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
    const find = (id: string): At | undefined => {
      const found = boards.find((b) => b.id === id)
      return found && at(found)
    }

    // These two know from the board where to save, so they also work on the save page.
    const everywhere: Store = {
      ...base,
      addItem: (item) => {
        const place = find(item.boardId)
        if (!place) return base.addItem(item)
        const ref = doc(itemsCol(place))
        setDoc(ref, newLink(uid!, item, serverTimestamp())).catch(failed)
        setCounts(item.boardId, (c) => c && { ...c, total: c.total + 1 })
        return ref.id
      },
      addTag: (id, name) => {
        const place = find(id)
        if (!place) return base.addTag(id, name)
        updateDoc(boardRef(place), { tags: arrayUnion({ id: doc(itemsCol(place)).id, name: name.trim() }) }).catch(failed)
      },
    }
    if (!boardId) return everywhere
    const here = board ? at(board) : { id: boardId }
    const saveTags = (tags: Tag[]) => updateDoc(boardRef(here), { tags }).catch(failed)

    return {
      ...everywhere,
      boards: board ? [board] : [],
      groups: [],
      items,
      dataReady: ready && (!board || loaded),
      renameTag: (_, tagId, name) => board && saveTags(board.tags.map((t) => (t.id === tagId ? { ...t, name: name.trim() } : t))),
      deleteTag: (_, tagId) => {
        if (!board) return
        saveTags(board.tags.filter((t) => t.id !== tagId))
        const tagged = items.filter((i) => i.tagIds.includes(tagId))
        for (let i = 0; i < tagged.length; i += 400) {
          const batch = writeBatch(db)
          tagged.slice(i, i + 400).forEach((item) => batch.update(itemRef(here, item.id), { tagIds: arrayRemove(tagId), updatedAt: serverTimestamp() }))
          batch.commit().catch(failed)
        }
      },
      setDone: (id, done, doneAt) => {
        const tick = done ? (doneAt ? Timestamp.fromDate(doneAt) : serverTimestamp()) : deleteField()
        updateDoc(itemRef(here, id), new FieldPath('doneBy', uid!), tick, 'updatedAt', serverTimestamp()).catch(failed)
      },
      updateItem: (id, { title, note, tagIds }) => {
        updateDoc(itemRef(here, id), {
          ...(title !== undefined && { title: title.trim() }),
          ...(note !== undefined && { note: note.trim() }),
          ...(tagIds !== undefined && { tagIds }),
          updatedAt: serverTimestamp(),
        }).catch(failed)
      },
      deleteItem: (id) => {
        deleteDoc(itemRef(here, id)).catch(failed)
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
export async function isOnBoard(board: TogetherBoard, url: string): Promise<boolean> {
  return !(await getDocs(query(itemsCol(at(board)), where('url', '==', url), limit(1)))).empty
}

/* Making a board and changing who is on it. These need a connection, and resolve once they are saved online. */

export interface NewTogether {
  name: string
  kind: BoardKind
  tags: Tag[]
  /** In the order they should be listed. */
  links: Omit<NewItem, 'boardId'>[]
}

export interface NewTogetherGroup {
  name: string
  icon: GroupIconKey | null
  /** In the order they should be listed. */
  boards: NewTogether[]
}

const justMe = (uid: string, me: Profile) => ({
  ownerId: uid,
  memberIds: [uid],
  invitedIds: [],
  linkIds: [],
  people: { [uid]: { name: me.name, character: me.character } },
  createdAt: serverTimestamp(),
})

async function addLinks(uid: string, board: At, links: NewTogether['links']): Promise<void> {
  const now = Date.now()
  for (let i = 0; i < links.length; i += 400) {
    const batch = writeBatch(db)
    // Boards list the newest first, so a millisecond apart keeps the order.
    links.slice(i, i + 400).forEach((link, n) => batch.set(doc(itemsCol(board)), newLink(uid, link, Timestamp.fromMillis(now - i - n))))
    await batch.commit()
  }
}

/** Returns who could not be invited. One at a time: the rules check each person. */
async function inviteAll(id: string, friends: Friend[]): Promise<Friend[]> {
  const failed: Friend[] = []
  for (const f of friends) await inviteFriend(id, f).catch(() => failed.push(f))
  return failed
}

interface Created {
  id: string
  /** Who could not be invited. */
  failed: Friend[]
}

/** The board is saved first, then its links, then the invitations. */
export async function createTogether(uid: string, me: Profile, board: NewTogether, friends: Friend[]): Promise<Created> {
  const ref = doc(collection(db, 'together'))
  await setDoc(ref, { type: 'board', name: board.name, kind: board.kind, tags: board.tags, ...justMe(uid, me) })
  await addLinks(uid, { id: ref.id }, board.links)
  return { id: ref.id, failed: await inviteAll(ref.id, friends) }
}

/** Adds a board, and the links it starts with, to a group together. Returns its id. */
export async function addGroupBoard(uid: string, groupId: string, board: NewTogether): Promise<string> {
  const ref = doc(innerCol(groupId))
  await setDoc(ref, { name: board.name, kind: board.kind, tags: board.tags, createdBy: uid, createdAt: serverTimestamp() })
  await addLinks(uid, { id: ref.id, groupId }, board.links)
  return ref.id
}

/** The group is saved first, then its boards in order, then the invitations. */
export async function createTogetherGroup(uid: string, me: Profile, group: NewTogetherGroup, friends: Friend[]): Promise<Created> {
  const ref = doc(collection(db, 'together'))
  await setDoc(ref, { type: 'group', name: group.name, icon: group.icon, ...justMe(uid, me) })
  for (const board of group.boards) await addGroupBoard(uid, ref.id, board)
  return { id: ref.id, failed: await inviteAll(ref.id, friends) }
}

/** How many boards a group has, for its invitation. */
export const countGroupBoards = async (groupId: string): Promise<number> => (await getCountFromServer(innerCol(groupId))).data().count

/* These work on what people are invited to: a board, or a group with all its boards. */

export const inviteFriend = (id: string, f: Friend): Promise<void> =>
  updateDoc(sharedRef(id), { invitedIds: arrayUnion(f.uid), [`people.${f.uid}`]: { name: f.name, character: f.character } })

export const join = (id: string, uid: string, me: Profile): Promise<void> =>
  updateDoc(sharedRef(id), {
    invitedIds: arrayRemove(uid),
    memberIds: arrayUnion(uid),
    [`people.${uid}`]: { name: me.name, character: me.character },
    [`joined.${uid}`]: serverTimestamp(),
  })

/** Leaving, declining, or the owner removing someone. Their links stay. */
export const removePerson = (id: string, uid: string): Promise<void> =>
  updateDoc(sharedRef(id), { memberIds: arrayRemove(uid), invitedIds: arrayRemove(uid), [`people.${uid}`]: deleteField() })

export const editTogether = (board: TogetherBoard, name: string, kind: BoardKind): Promise<void> => updateDoc(boardRef(at(board)), { name, kind })
export const editTogetherGroup = (id: string, name: string, icon: GroupIconKey | null): Promise<void> => updateDoc(sharedRef(id), { name, icon })

/** A link that makes someone your friend and puts them on the board or in the group. It holds a place until it is used or cancelled. */
export async function createSharedInvite(uid: string, me: Profile, shared: Shared): Promise<string> {
  const ref = doc(collection(db, 'invites'))
  const batch = writeBatch(db)
  batch.set(ref, { ownerId: uid, name: me.name, character: me.character, createdAt: serverTimestamp(), boardId: shared.id, boardName: shared.name, ...(isGroup(shared) && { boardType: 'group' }) })
  batch.update(sharedRef(shared.id), { linkIds: arrayUnion(ref.id) })
  await batch.commit()
  return ref.id
}

/** Frees the places of links that no longer exist. */
export const dropLinks = (id: string, linkIds: string[]): Promise<void> => updateDoc(sharedRef(id), { linkIds: arrayRemove(...linkIds) })

/** Links only work for the owner who made them, so they go when that changes. */
const myLinks = async (uid: string, id: string) =>
  (await getDocs(query(collection(db, 'invites'), where('ownerId', '==', uid)))).docs.filter((d) => d.data().boardId === id)

export async function handOver(uid: string, id: string, to: string): Promise<void> {
  const links = await myLinks(uid, id)
  const batch = writeBatch(db)
  links.forEach((d) => batch.delete(d.ref))
  batch.update(sharedRef(id), { ownerId: to, linkIds: [] })
  await batch.commit()
}

/** Deletes everything in the list, then the last one: the rest can only be deleted while it exists. */
async function deleteAll(refs: DocumentReference[], last: DocumentReference): Promise<void> {
  for (let i = 0; i <= refs.length; i += 400) {
    const batch = writeBatch(db)
    refs.slice(i, i + 400).forEach((ref) => batch.delete(ref))
    if (i + 400 > refs.length) batch.delete(last)
    await batch.commit()
  }
}
const deleteWithLinks = async (board: At, more: DocumentReference[] = []): Promise<void> =>
  deleteAll([...(await getDocs(itemsCol(board))).docs.map((d) => d.ref), ...more], boardRef(board))

/** A single board, or one in a group. */
export const deleteTogether = async (uid: string, board: TogetherBoard): Promise<void> =>
  deleteWithLinks(at(board), board.together.groupId ? [] : (await myLinks(uid, board.id)).map((d) => d.ref))

export async function deleteTogetherGroup(uid: string, groupId: string): Promise<void> {
  for (const d of (await getDocs(innerCol(groupId))).docs) await deleteWithLinks({ id: d.id, groupId })
  await deleteAll((await myLinks(uid, groupId)).map((d) => d.ref), sharedRef(groupId))
}
