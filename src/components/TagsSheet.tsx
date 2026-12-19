import { useState, type FormEvent } from 'react'
import { useStore } from '../data/store'
import { linkCount } from '../lib/boards'
import { TAG_MAX, tagNameTaken } from '../lib/tags'
import type { Board, Tag } from '../lib/types'
import { IconEdit, IconTrash } from './Icons'
import Sheet from './Sheet'

/** Add, rename and delete a board's tags. */
export default function TagsSheet({ board, onClose }: { board: Board; onClose: () => void }) {
  const { items, addTag, renameTag, deleteTag } = useStore()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [editError, setEditError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const uses = (tag: Tag) => items.filter((i) => i.boardId === board.id && i.tagIds.includes(tag.id)).length

  const problem = (value: string, exceptId?: string) => {
    if (!value.trim()) return 'Give the tag a name.'
    return tagNameTaken(board, value, exceptId) ? `This board already has a tag called “${value.trim()}”.` : null
  }

  const add = (e: FormEvent) => {
    e.preventDefault()
    const p = problem(name)
    if (p) return setError(p)
    addTag(board.id, name)
    setName('')
  }
  const rename = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const p = problem(editing.name, editing.id)
    if (p) return setEditError(p)
    renameTag(board.id, editing.id, editing.name)
    setEditing(null)
  }

  return (
    <Sheet title={`Tags in ${board.name}`} onClose={onClose}>
      {board.tags.length === 0 ? (
        <p className="muted">Tags split a board into areas, like Hips and Back. Add one, then long-press a link to tag it.</p>
      ) : (
        <ul className="board-rows">
          {board.tags.map((t) => (
            <li key={t.id} className="board-row">
              {editing?.id === t.id ? (
                <form className="tag-form" onSubmit={rename}>
                  <div className="input-row">
                    <input
                      className="input well"
                      aria-label={`New name for ${t.name}`}
                      value={editing.name}
                      maxLength={TAG_MAX}
                      autoFocus
                      onChange={(e) => {
                        setEditing({ id: t.id, name: e.target.value })
                        setEditError(null)
                      }}
                    />
                    <button type="submit" className="btn ink">
                      Save
                    </button>
                  </div>
                  {editError && <p className="form-error">{editError}</p>}
                </form>
              ) : deleting === t.id ? (
                <div className="tag-form">
                  <p>
                    <strong>Delete “{t.name}”?</strong> {uses(t) ? `${linkCount(uses(t))} will lose this tag. ` : ''}No links are deleted.
                  </p>
                  <div className="sheet-actions">
                    <button type="button" className="btn knob" onClick={() => setDeleting(null)}>
                      Keep
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => {
                        deleteTag(board.id, t.id)
                        setDeleting(null)
                      }}
                    >
                      Delete tag
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="board-row-text">
                    <p className="board-row-name">{t.name}</p>
                    <p className="muted small">{linkCount(uses(t))}</p>
                  </div>
                  <div className="board-row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Rename ${t.name}`}
                      onClick={() => {
                        setEditing({ id: t.id, name: t.name })
                        setEditError(null)
                        setDeleting(null)
                      }}
                    >
                      <IconEdit size={18} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      aria-label={`Delete ${t.name}`}
                      onClick={() => {
                        setDeleting(t.id)
                        setEditing(null)
                      }}
                    >
                      <IconTrash size={18} />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <form className="form" onSubmit={add}>
        <div className="input-row">
          <input
            className="input well"
            aria-label="New tag name"
            placeholder="New tag, like Hips"
            value={name}
            maxLength={TAG_MAX}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
          />
          <button type="submit" className="btn knob">
            Add
          </button>
        </div>
        {error && <p className="form-error">{error}</p>}
      </form>
      <div className="sheet-actions">
        <button type="button" className="btn ink" onClick={onClose}>
          Close
        </button>
      </div>
    </Sheet>
  )
}
