import { useState, type FormEvent } from 'react'
import { useStore } from '../data/store'
import { linkCount } from '../lib/boards'
import { freeName, type SharedBoard } from '../lib/share'
import { GroupChoicePicker, useResolveGroup, type GroupChoice } from './GroupPickers'
import Sheet from './Sheet'

/** Name and group for a shared board, before saving it as your own. */
export default function AddSharedSheet({ shared, onClose, onAdded }: { shared: SharedBoard; onClose: () => void; onAdded: (boardId: string) => void }) {
  const { boardNameTaken, addSharedBoard } = useStore()
  const resolveGroup = useResolveGroup()
  const [name, setName] = useState(() => freeName(shared.name, boardNameTaken))
  const [group, setGroup] = useState<GroupChoice>({ kind: 'existing', id: null })
  const [error, setError] = useState<string | null>(null)
  const tags = shared.tags.length

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('Give the board a name.')
    if (boardNameTaken(trimmed)) return setError(`You already have a board called “${trimmed}”.`)
    const resolved = resolveGroup(group)
    if ('error' in resolved) return setError(resolved.error)
    onAdded(addSharedBoard(shared, trimmed, resolved.id))
  }

  return (
    <Sheet title={`Add ${shared.name}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p className="muted">
          You get your own copy, with {linkCount(shared.links.length)}
          {tags > 0 && ` and ${tags} ${tags === 1 ? 'tag' : 'tags'}`}. Nothing you do changes the original.
        </p>
        <label className="field">
          <span className="field-label">Board name</span>
          <input
            className="input well"
            value={name}
            maxLength={40}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
          />
        </label>
        <div className="field">
          <span className="field-label">Group</span>
          <GroupChoicePicker
            value={group}
            onChange={(g) => {
              setGroup(g)
              setError(null)
            }}
          />
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="sheet-actions">
          <button type="button" className="btn knob" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn ink">
            Add board
          </button>
        </div>
      </form>
    </Sheet>
  )
}
