import { useState } from 'react'
import { useStore } from '../data/store'
import type { Board } from '../lib/types'
import Sheet from './Sheet'

export default function DeleteBoardSheet({ board, onClose, onDeleted }: { board: Board; onClose: () => void; onDeleted: () => void }) {
  const { boards, items, deleteBoard } = useStore()
  const others = boards.filter((b) => b.id !== board.id)
  const count = items.filter((i) => i.boardId === board.id).length
  const [mode, setMode] = useState<'move' | 'delete'>(others.length ? 'move' : 'delete')
  const [target, setTarget] = useState(others[0]?.id ?? '')

  const confirm = () => {
    onDeleted()
    deleteBoard(board.id, count && mode === 'move' ? target : null)
  }

  const plural = count === 1 ? 'link' : 'links'

  return (
    <Sheet title={`Delete “${board.name}”?`} onClose={onClose}>
      {count === 0 ? (
        <p className="muted">This board is empty.</p>
      ) : (
        <div className="form">
          {others.length > 0 && (
            <label className="radio-row">
              <input type="radio" name="mode" checked={mode === 'move'} onChange={() => setMode('move')} />
              <span>
                Move its {count} {plural} to
              </span>
              <select
                className="select well"
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value)
                  setMode('move')
                }}
              >
                {others.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="radio-row">
            <input type="radio" name="mode" checked={mode === 'delete'} onChange={() => setMode('delete')} />
            <span>
              Delete its {count} {plural} too
            </span>
          </label>
        </div>
      )}
      {board.shareId && <p className="muted">Its shared link will stop working.</p>}
      <div className="sheet-actions">
        <button type="button" className="btn knob" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn danger" onClick={confirm}>
          Delete board
        </button>
      </div>
    </Sheet>
  )
}
