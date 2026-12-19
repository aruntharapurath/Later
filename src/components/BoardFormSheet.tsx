import { useState, type FormEvent } from 'react'
import { useStore } from '../data/store'
import type { Board, BoardKind } from '../lib/types'
import BoardKindPicker from './BoardKindPicker'
import ColorPicker from './ColorPicker'
import { GroupChoicePicker, useResolveGroup, type GroupChoice } from './GroupPickers'
import Sheet from './Sheet'

interface Props {
  board?: Board
  title?: string
  /** Group preselected for a new board (for example on a group page). */
  defaultGroupId?: string | null
  onClose: () => void
  onCreated?: (id: string) => void
}

export default function BoardFormSheet({ board, title, defaultGroupId = null, onClose, onCreated }: Props) {
  const { boardNameTaken, nextBoardColor, createBoard, updateBoard, groups } = useStore()
  const resolveGroup = useResolveGroup()
  const [name, setName] = useState(board?.name ?? '')
  const [color, setColor] = useState(board?.color ?? nextBoardColor())
  const [kind, setKind] = useState<BoardKind>(board?.kind ?? 'todo')
  const startGroup = board ? board.groupId : defaultGroupId
  const [group, setGroup] = useState<GroupChoice>({
    kind: 'existing',
    id: startGroup && groups.some((g) => g.id === startGroup) ? startGroup : null,
  })
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('Give the board a name.')
    if (boardNameTaken(trimmed, board?.id)) return setError(`You already have a board called “${trimmed}”.`)
    const resolved = resolveGroup(group)
    if ('error' in resolved) return setError(resolved.error)
    if (board) {
      updateBoard(board.id, { name: trimmed, color, groupId: resolved.id, kind })
    } else {
      onCreated?.(createBoard(trimmed, color, resolved.id, kind))
    }
    onClose()
  }

  return (
    <Sheet title={title ?? (board ? 'Edit board' : 'New board')} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Name</span>
          <input
            className="input well"
            value={name}
            maxLength={40}
            autoFocus={!board}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
          />
        </label>
        <BoardKindPicker value={kind} onChange={setKind} />
        <div className="field">
          <span className="field-label">Colour</span>
          <ColorPicker value={color} onChange={setColor} />
        </div>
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
            {board ? 'Save' : 'Create board'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
