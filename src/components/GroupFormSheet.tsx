import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../data/store'
import type { Group } from '../lib/types'
import { GroupFields, type GroupDraft } from './GroupPickers'
import Sheet from './Sheet'

/** Create a group, or edit one's name and icon. */
export default function GroupFormSheet({
  group,
  onClose,
  onCreated,
}: {
  group?: Group
  onClose: () => void
  onCreated?: (id: string) => void
}) {
  const { groupNameTaken, nextGroupColor, createGroup, updateGroup } = useStore()
  const [draft, setDraft] = useState<GroupDraft>({
    name: group?.name ?? '',
    color: group?.color ?? nextGroupColor(),
    icon: group?.icon ?? null,
  })
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = draft.name.trim()
    if (!name) return setError('Give the group a name.')
    if (groupNameTaken(name, group?.id)) return setError(`You already have a group called “${name}”.`)
    if (group) updateGroup(group.id, { name, color: draft.color, icon: draft.icon })
    else onCreated?.(createGroup(name, draft.color, draft.icon))
    onClose()
  }

  return (
    <Sheet title={group ? 'Edit group' : 'New group'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <GroupFields
          draft={draft}
          onChange={(d) => {
            setDraft(d)
            setError(null)
          }}
          autoFocus={!group}
        />
        {error && <p className="form-error">{error}</p>}
        {!group && (
          <Link to="/together?new=group" className="hint-btn">
            Want to fill it with friends? <span className="hint-btn-cta">New group together</span>
          </Link>
        )}
        <div className="sheet-actions">
          <button type="button" className="btn knob" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn ink">
            {group ? 'Save' : 'Create group'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}

/** Deleting a group never deletes boards or links. */
export function DeleteGroupSheet({ group, onClose, onDeleted }: { group: Group; onClose: () => void; onDeleted?: () => void }) {
  const { boards, deleteGroup, showToast } = useStore()
  const count = boards.filter((b) => b.groupId === group.id).length
  const confirm = () => {
    onClose()
    onDeleted?.()
    deleteGroup(group.id)
    showToast(`Deleted “${group.name}”`)
  }
  return (
    <Sheet title={`Delete “${group.name}”?`} onClose={onClose}>
      <p className="muted">
        {count === 0
          ? 'This group has no boards.'
          : `Its ${count} ${count === 1 ? 'board moves' : 'boards move'} to Other boards. No boards or links are deleted.`}
      </p>
      {group.shareId && <p className="muted">Its shared link will stop working.</p>}
      <div className="sheet-actions">
        <button type="button" className="btn knob" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn danger" onClick={confirm}>
          Delete group
        </button>
      </div>
    </Sheet>
  )
}
