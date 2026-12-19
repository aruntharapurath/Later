import { useState } from 'react'
import { useStore } from '../data/store'
import { TAG_MAX, tagNameTaken } from '../lib/tags'
import type { Board } from '../lib/types'
import { IconCheck, IconPlus } from './Icons'

/** A board's tags as chips you switch on and off, with "+ New tag" inline (save page, edit link sheet). */
export default function TagPicker({
  board,
  selected,
  suggested = [],
  onToggle,
  onCreated,
}: {
  board: Board
  selected: string[]
  /** Tags picked from the title rather than by you. */
  suggested?: string[]
  onToggle: (name: string, on: boolean) => void
  onCreated: (name: string) => void
}) {
  const { addTag } = useStore()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const close = () => {
    setAdding(false)
    setName('')
    setError(null)
  }
  const create = () => {
    const trimmed = name.trim()
    if (!trimmed) return setError('Give the tag a name.')
    // Typing the name of a tag that exists just picks it.
    if (!tagNameTaken(board, trimmed)) addTag(board.id, trimmed)
    onCreated(trimmed)
    close()
  }

  return (
    <div className="field">
      <span className="field-label">
        Tags <span className="field-optional">(optional)</span>
      </span>
      <div className="chips" role="group" aria-label={`Tags in ${board.name}`}>
        {board.tags.map((t) => {
          const on = selected.includes(t.id)
          const auto = on && suggested.includes(t.id)
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              className={on ? `chip chip-sm ${auto ? 'chip-suggested' : 'ink'}` : 'chip chip-sm knob'}
              onClick={() => onToggle(t.name, !on)}
            >
              {on && <IconCheck size={14} />}
              {t.name}
            </button>
          )
        })}
        {!adding && (
          <button type="button" className="chip chip-sm chip-dashed" onClick={() => setAdding(true)}>
            <IconPlus size={14} /> New tag
          </button>
        )}
      </div>
      {suggested.some((id) => selected.includes(id)) && <span className="field-hint">Suggested from the title. Tap to remove.</span>}
      {adding && (
        <div className="input-row">
          <input
            className="input well"
            aria-label="New tag name"
            placeholder="Tag name, like Hips"
            value={name}
            maxLength={TAG_MAX}
            autoFocus
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                create()
              }
            }}
          />
          <button type="button" className="btn ink" onClick={create}>
            Add
          </button>
          <button type="button" className="link-btn" onClick={close}>
            Cancel
          </button>
        </div>
      )}
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}
