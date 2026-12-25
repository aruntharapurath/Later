import type { Together } from '../lib/together'
import Character from './Character'

/** The characters of the people on a board, the owner first. */
export default function Faces({ together, size = 36, max = 3 }: { together: Pick<Together, 'memberIds' | 'people'>; size?: number; max?: number }) {
  const people = together.memberIds.flatMap((uid) => (together.people[uid] ? [{ uid, ...together.people[uid] }] : []))
  return (
    <span className="faces" aria-hidden="true">
      {people.slice(0, max).map((p) => (
        <Character key={p.uid} who={p.character} size={size} />
      ))}
      {people.length > max && <span className="faces-more">+{people.length - max}</span>}
    </span>
  )
}
