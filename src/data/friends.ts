import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../firebase'
import { expired, pairId, parseProfile, type Friend, type Invite, type OpenedInvite, type Profile } from '../lib/friends'

// Friends are read only while a page that shows them is open, to stay within the free plan's daily reads.

interface Friends {
  /** Your own. Null when you have none yet, undefined while that isn't known. */
  profile: Profile | null | undefined
  /** Undefined while loading. */
  friends: Friend[] | undefined
  /** Links nobody has used yet. */
  invites: Invite[]
  failed: boolean
}

export function useFriends(uid: string | undefined): Friends {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  const [links, setLinks] = useState<{ uid: string; inviteId: string }[] | undefined>(undefined)
  const [people, setPeople] = useState<Record<string, Profile>>({})
  const [invites, setInvites] = useState<Invite[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setProfile(undefined)
    setLinks(undefined)
    setPeople({})
    setInvites([])
    setFailed(false)
    if (!uid) return
    const onError = (err: unknown) => {
      console.error(err)
      setFailed(true)
    }
    const stops = [
      onSnapshot(
        doc(db, 'profiles', uid),
        // Offline, a profile that was never loaded here looks missing. Only the server can say there is none.
        { includeMetadataChanges: true },
        (snap) => {
          // Wait until it is saved online: the rules refuse an invitation or an accept without a profile there.
          if (snap.metadata.hasPendingWrites) return
          setProfile(snap.exists() ? parseProfile(snap.data()) : snap.metadata.fromCache ? undefined : null)
        },
        onError,
      ),
      onSnapshot(
        query(collection(db, 'friends'), where('members', 'array-contains', uid)),
        (snap) =>
          setLinks(
            snap.docs.flatMap((d) => {
              const { members, inviteId } = d.data() as { members: string[]; inviteId: string }
              const other = members.find((m) => m !== uid)
              return other ? [{ uid: other, inviteId }] : []
            }),
          ),
        onError,
      ),
      onSnapshot(
        query(collection(db, 'invites'), where('ownerId', '==', uid)),
        (snap) => {
          const all = snap.docs.map((d) => ({ id: d.id, createdAt: (d.data({ serverTimestamps: 'estimate' }).createdAt?.toDate() as Date | undefined) ?? new Date() }))
          setInvites(all.filter((i) => !expired(i.createdAt)).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()))
          // Tidy up links that have run out.
          all.filter((i) => expired(i.createdAt)).forEach((i) => cancelInvite(i.id).catch(console.error))
        },
        onError,
      ),
    ]
    return () => stops.forEach((stop) => stop())
  }, [uid])

  // Each friend's name and character, which they may change at any time.
  const ids = links?.map((l) => l.uid).sort().join(' ') ?? ''
  useEffect(() => {
    const stops = ids
      .split(' ')
      .filter(Boolean)
      .map((id) =>
        onSnapshot(
          doc(db, 'profiles', id),
          (snap) => setPeople((p) => ({ ...p, [id]: parseProfile(snap.data()) })),
          // Refused once they have removed you; the list itself drops them.
          console.warn,
        ),
      )
    return () => stops.forEach((stop) => stop())
  }, [ids])

  const friends = links?.flatMap((l) => (people[l.uid] ? [{ ...l, ...people[l.uid] }] : [])).sort((a, b) => a.name.localeCompare(b.name))
  return { profile, friends: links && friends!.length === 0 && links.length > 0 ? undefined : friends, invites, failed }
}

/** Saves your name and character, also on the links you have already sent. */
export function saveProfile(uid: string, { name, character }: Profile, invites: Invite[]): Promise<void> {
  const batch = writeBatch(db)
  batch.set(doc(db, 'profiles', uid), { name, character })
  for (const i of invites) batch.update(doc(db, 'invites', i.id), { name, character })
  return batch.commit()
}

/** Makes a link for one person. Returns its id once it works. */
export async function createInvite(uid: string, { name, character }: Profile): Promise<string> {
  const ref = doc(collection(db, 'invites'))
  await setDoc(ref, { ownerId: uid, name, character, createdAt: serverTimestamp() })
  return ref.id
}

export const cancelInvite = (id: string): Promise<void> => deleteDoc(doc(db, 'invites', id))

/** Null when the link was used or cancelled, or never existed. Needs no sign-in. */
export async function loadInvite(id: string): Promise<OpenedInvite | null> {
  const snap = await getDoc(doc(db, 'invites', id))
  if (!snap.exists()) return null
  const d = snap.data()
  return { ...parseProfile(d), ownerId: String(d.ownerId), expired: expired(d.createdAt.toDate()) }
}

/** Becomes friends and uses the link up, both or neither. False when someone else was first. */
export function acceptInvite(uid: string, inviteId: string): Promise<boolean> {
  return runTransaction(db, async (tx) => {
    const ref = doc(db, 'invites', inviteId)
    const invite = await tx.get(ref)
    if (!invite.exists()) return false
    const { ownerId } = invite.data() as { ownerId: string }
    tx.set(doc(db, 'friends', pairId(uid, ownerId)), { members: [uid, ownerId].sort(), inviteId, since: serverTimestamp() })
    tx.delete(ref)
    return true
  })
}

export const removeFriend = (uid: string, friendUid: string): Promise<void> => deleteDoc(doc(db, 'friends', pairId(uid, friendUid)))
