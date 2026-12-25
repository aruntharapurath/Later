import { useState, type FormEvent } from 'react'
import { useStore } from '../data/store'
import { linkCount } from '../lib/boards'
import { boardCount, freeName, freeNames, tagCount, type Shared, type SharedContent } from '../lib/share'
import { GroupChoicePicker, useResolveGroup, type GroupChoice } from './GroupPickers'
import Sheet from './Sheet'

interface Props {
  shared: Shared
  /** The boards to add: the shared one, or those ticked in a shared group. */
  picked: SharedContent[]
  onClose: () => void
  onAdded: (path: string) => void
}

/** Where a shared board or group goes, before saving it as your own. */
export default function AddSharedSheet({ shared, picked, onClose, onAdded }: Props) {
  const { boardNameTaken, groupNameTaken, nextGroupColor, addSharedBoards } = useStore()
  const resolveGroup = useResolveGroup()
  const single = shared.type === 'board'
  const [name, setName] = useState(() => freeName(shared.name, boardNameTaken))
  const [group, setGroup] = useState<GroupChoice>(() =>
    shared.type === 'group'
      ? { kind: 'new', draft: { name: freeName(shared.name, groupNameTaken).slice(0, 30), color: nextGroupColor(), icon: shared.icon } }
      : { kind: 'existing', id: null },
  )
  const [error, setError] = useState<string | null>(null)

  // A group's boards keep their names, with a number where you already have one called that.
  const names = freeNames(picked.map((b) => b.name), boardNameTaken)
  const renamed = single ? [] : names.filter((n, i) => n !== picked[i].name)
  const links = picked.reduce((sum, b) => sum + b.links.length, 0)
  const tags = single ? picked[0].tags.length : 0

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (single && !trimmed) return setError('Give the board a name.')
    if (single && boardNameTaken(trimmed)) return setError(`You already have a board called “${trimmed}”.`)
    const resolved = resolveGroup(group)
    if ('error' in resolved) return setError(resolved.error)
    const ids = addSharedBoards(picked.map((b, i) => ({ ...b, name: single ? trimmed : names[i] })), resolved.id)
    onAdded(single ? `/board/${ids[0]}` : resolved.id ? `/group/${resolved.id}` : '/')
  }

  return (
    <Sheet title={`Add ${shared.name}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p className="muted">
          You get your own copy, with {single ? linkCount(links) : `${boardCount(picked.length)} and ${linkCount(links)}`}
          {tags > 0 && ` and ${tagCount(tags)}`}. Nothing you do changes the original.
        </p>
        {single && (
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
        )}
        <div className="field">
          <span className="field-label">Group</span>
          <GroupChoicePicker
            value={group}
            autoFocus={single}
            onChange={(g) => {
              setGroup(g)
              setError(null)
            }}
          />
        </div>
        {renamed.length > 0 && (
          <p className="muted small-13">
            You already have {renamed.length === 1 ? 'a board' : 'boards'} with {renamed.length === 1 ? 'that name' : 'those names'}, so{' '}
            {renamed.length === 1 ? 'this one is' : 'these are'} added as {renamed.join(', ')}.
          </p>
        )}
        {error && <p className="form-error">{error}</p>}
        <div className="sheet-actions">
          <button type="button" className="btn knob" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn ink">
            {single ? 'Add board' : `Add ${boardCount(picked.length)}`}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
