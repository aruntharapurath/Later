import { useState, type FormEvent } from 'react'
import { useStore } from '../data/store'
import type { Board } from '../lib/types'
import ColorPicker from './ColorPicker'
import Sheet from './Sheet'

interface Props {
  board?: Board
  title?: string
  onClose: () => void
  onCreated?: (id: string) => void
}

export default function BoardFormSheet({ board, title, onClose, onCreated }: Props) {
  const { boardNameTaken, nextBoardColor, createBoard, updateBoard } = useStore()
  const [name, setName] = useState(board?.name ?? '')
  const [color, setColor] = useState(board?.color ?? nextBoardColor())
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('Give the board a name.')
    if (boardNameTaken(trimmed, board?.id)) return setError(`You already have a board called “${trimmed}”.`)
    if (board) {
      updateBoard(board.id, { name: trimmed, color })
    } else {
      const id = createBoard(trimmed, color)
      onCreated?.(id)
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
            autoFocus
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
          />
        </label>
        <div className="field">
          <span className="field-label">Colour</span>
          <ColorPicker value={color} onChange={setColor} />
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
