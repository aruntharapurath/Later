import { useState, type FormEvent } from 'react'
import { useStore } from '../data/store'
import { isCollection } from '../lib/boards'
import { shortUrl } from '../lib/links'
import { tagKey, tagsOf } from '../lib/tags'
import type { Item } from '../lib/types'
import { BoardPicker } from './GroupPickers'
import { IconPin, IconTrash } from './Icons'
import Sheet from './Sheet'
import TagPicker from './TagPicker'

/** Edit a link's title and note, move it to another board, or delete it. */
export default function ItemSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const { boards, groups, updateItem, deleteItem, restoreItem, showToast } = useStore()
  const [title, setTitle] = useState(item.title)
  const [note, setNote] = useState(item.note)
  const [boardId, setBoardId] = useState(item.boardId)
  const board = boards.find((b) => b.id === boardId)
  // Picked by name, so tags carry over to a board that has the same ones.
  const [picked, setPicked] = useState(() => tagsOf(item, board).map((t) => tagKey(t.name)))
  const tagIds = (board?.tags ?? []).filter((t) => picked.includes(tagKey(t.name))).map((t) => t.id)
  const toggleTag = (name: string, on: boolean) =>
    setPicked((p) => (on ? [...p, tagKey(name)] : p.filter((k) => k !== tagKey(name))))

  const canPin = !item.done || isCollection(boards.find((b) => b.id === item.boardId))

  const save = (e: FormEvent) => {
    e.preventDefault()
    updateItem(item.id, { title, note, boardId, tagIds })
    if (boardId !== item.boardId) {
      const target = boards.find((b) => b.id === boardId)
      showToast(`Moved to ${target?.name ?? 'board'}`, {
        label: 'Undo',
        run: () => updateItem(item.id, { boardId: item.boardId, tagIds: item.tagIds }),
      })
    }
    onClose()
  }

  // Pinning applies straight away (like ticking), with its own undo.
  const togglePin = () => {
    onClose()
    updateItem(item.id, { pinned: !item.pinned })
    showToast(item.pinned ? 'Unpinned' : 'Pinned to top', {
      label: 'Undo',
      run: () => updateItem(item.id, { pinned: item.pinned }),
    })
  }

  const remove = () => {
    onClose()
    deleteItem(item.id)
    showToast('Link deleted', { label: 'Undo', run: () => restoreItem(item) })
  }

  return (
    <Sheet title="Edit link" onClose={onClose}>
      <form className="form" onSubmit={save}>
        <div className="sheet-url-row">
          <p className="muted small sheet-url">{shortUrl(item.url)}</p>
          {canPin && (
            <button type="button" className={item.pinned ? 'chip chip-sm ink' : 'chip chip-sm knob'} aria-pressed={item.pinned} onClick={togglePin}>
              <IconPin size={15} /> {item.pinned ? 'Pinned' : 'Pin to top'}
            </button>
          )}
        </div>
        <label className="field">
          <span className="field-label">Title</span>
          <input
            className="input well"
            value={title}
            maxLength={200}
            placeholder="What is this?"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">
            Note <span className="field-optional">(optional)</span>
          </span>
          <textarea className="input well textarea" value={note} maxLength={2000} rows={3} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="field">
          <span className="field-label">Board</span>
          <BoardPicker boards={boards} groups={groups} value={boardId} onChange={setBoardId} />
        </div>
        {board && <TagPicker key={board.id} board={board} selected={tagIds} onToggle={toggleTag} onCreated={(name) => toggleTag(name, true)} />}
        <div className="sheet-actions sheet-actions-split">
          <button type="button" className="btn btn-danger-soft" onClick={remove}>
            <IconTrash size={18} /> Delete
          </button>
          <div className="sheet-actions">
            <button type="button" className="btn knob" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn ink">
              Save
            </button>
          </div>
        </div>
      </form>
    </Sheet>
  )
}
