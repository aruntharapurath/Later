import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { IconCheck, IconClose, IconPlus } from '../components/Icons'
import BoardKindPicker from '../components/BoardKindPicker'
import ColorPicker from '../components/ColorPicker'
import { BoardPicker, GroupChoicePicker, useResolveGroup, type GroupChoice } from '../components/GroupPickers'
import SourceIcon from '../components/SourceIcon'
import TagPicker from '../components/TagPicker'
import { isCollection } from '../lib/boards'
import { isLightColor } from '../lib/color'
import { getLastBoardId, setLastBoardId, useStore } from '../data/store'
import { formatDayMonth } from '../lib/dates'
import { groupOf } from '../lib/groups'
import { cleanSharedTitle, detectSource, extractUrl, linkKey, normalizeUrl, shortUrl } from '../lib/links'
import { suggestTags, tagKey } from '../lib/tags'
import { isStandalone } from '../lib/standalone'
import { SOURCE_LABEL, type Board, type BoardKind } from '../lib/types'

/**
 * Every way of saving ends here: /save?url=…&title=…&text=…
 * (Android share target, iPhone Shortcut, bookmarklet, or the + tab with an empty link).
 */
export default function Save() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { boards, groups, items, dataReady, addItem, createBoard, boardNameTaken, nextBoardColor, showToast } = useStore()
  const resolveGroup = useResolveGroup()

  const shared = useMemo(() => {
    const rawUrl = params.get('url') ?? ''
    const text = params.get('text') ?? ''
    const rawTitle = params.get('title') ?? ''
    // Many apps put the link inside the shared text instead of the url field.
    const url = extractUrl(rawUrl) || extractUrl(text) || extractUrl(rawTitle) || rawUrl.trim()
    return { url, title: cleanSharedTitle(rawTitle, url) }
  }, [params])
  const fromShare = shared.url !== ''

  const [link, setLink] = useState(shared.url)
  const [title, setTitle] = useState(shared.title)
  const [note, setNote] = useState('')
  const [boardId, setBoardId] = useState<string>(params.get('board') ?? getLastBoardId() ?? '')
  // Tags you switched on or off yourself, by name; anything else follows the title.
  const [tagChoice, setTagChoice] = useState<Record<string, boolean>>({})
  const [newOpen, setNewOpen] = useState(false)
  const [newName, setNewName] = useState('')
  // null = the automatic default (next unused palette colour); set once you pick one.
  const [newColor, setNewColor] = useState<string | null>(null)
  const [colorOpen, setColorOpen] = useState(false)
  const [newKind, setNewKind] = useState<BoardKind>('todo')
  const [newGroup, setNewGroup] = useState<GroupChoice>({ kind: 'existing', id: null })
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<{ board: Board; label: string; title: string } | null>(null)
  // A shared link shows as a compact card; "Change" turns it back into a field.
  const [editingLink, setEditingLink] = useState(false)
  const showLinkCard = fromShare && !editingLink

  // Fall back to the first board when the preselected one doesn't exist.
  useEffect(() => {
    if (dataReady && boards.length && !boards.some((b) => b.id === boardId)) setBoardId(boards[0].id)
  }, [dataReady, boards, boardId])

  const board = boards.find((b) => b.id === boardId)
  const group = groupOf(board, groups)
  const destination = board ? (group ? `${group.name} › ${board.name}` : board.name) : ''
  const suggested = suggestTags(title, board?.tags ?? []).filter((t) => !(tagKey(t.name) in tagChoice)).map((t) => t.id)
  const tagIds = (board?.tags ?? []).filter((t) => tagChoice[tagKey(t.name)] ?? suggested.includes(t.id)).map((t) => t.id)
  const chooseTag = (name: string, on: boolean) => setTagChoice((c) => ({ ...c, [tagKey(name)]: on }))
  const normalized = normalizeUrl(link)
  const source = normalized ? detectSource(normalized) : null
  const showNewBoard = newOpen || (dataReady && boards.length === 0)

  const duplicate = useMemo(() => {
    if (!normalized) return undefined
    const key = linkKey(normalized)
    return items.find((i) => linkKey(i.url) === key)
  }, [normalized, items])
  const duplicateBoard = duplicate ? boards.find((b) => b.id === duplicate.boardId) : undefined

  const duplicateDone = !!duplicate?.done && !isCollection(duplicateBoard)

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setLink(extractUrl(text) ?? text.trim())
      setError(null)
    } catch {
      showToast('Paste was blocked. Long-press the field to paste.')
    }
  }

  // A new board starts in the group of the board you used last.
  const openNewBoard = () => {
    const last = boards.find((b) => b.id === boardId)
    setNewGroup({ kind: 'existing', id: groupOf(last, groups)?.id ?? null })
    setNewOpen(true)
  }
  const closeNewBoard = () => {
    setNewOpen(false)
    setNewName('')
    setNewColor(null)
    setNewKind('todo')
    setColorOpen(false)
    setError(null)
  }

  const createInline = () => {
    const name = newName.trim()
    if (!name) return setError('Give the new board a name.')
    if (boardNameTaken(name)) return setError(`You already have a board called “${name}”.`)
    const resolved = resolveGroup(newGroup)
    if ('error' in resolved) return setError(resolved.error)
    setBoardId(createBoard(name, newColor ?? nextBoardColor(), resolved.id, newKind))
    closeNewBoard()
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!normalized) return setError('Enter a valid link.')
    if (!board) return setError('Choose or create a board.')
    addItem({ url: normalized, source: detectSource(normalized), title, note, boardId: board.id, tagIds })
    setLastBoardId(board.id)

    // Opened from the iPhone Shortcut or the bookmarklet (a browser tab, not the app):
    // confirm on the spot, and close the tab where the browser allows it.
    if (fromShare && !isStandalone()) {
      setSaved({ board, label: destination, title: title.trim() || shortUrl(normalized) })
      window.setTimeout(() => window.close(), 1200)
      return
    }
    showToast(`Saved to ${destination}`)
    navigate('/', { replace: true })
  }

  if (saved) {
    return (
      <main className="screen saved">
        <div className="saved-mark ink" aria-hidden="true">
          <IconCheck size={36} />
        </div>
        <h1 className="screen-title">Saved</h1>
        <p className="saved-board">
          <span className="board-dot" style={{ background: saved.board.color }} aria-hidden="true" />
          {saved.label}
        </p>
        <p className="saved-title">{saved.title}</p>
        <p className="muted">Go back to the app you shared from, or close this tab.</p>
        <Link to="/" replace className="btn knob">
          Open Later
        </Link>
      </main>
    )
  }

  return (
    <main className="screen">
      <header className="screen-header save-header">
        <h1 className="screen-title">{fromShare ? 'Save to Later' : 'Add link'}</h1>
        <Link to="/" className="round-btn knob" aria-label="Cancel">
          <IconClose size={18} />
        </Link>
      </header>

      {/* noValidate: Later accepts links without https://, which the browser's own check would block. */}
      <form className="form" noValidate onSubmit={save}>
        {showLinkCard && source && normalized ? (
          <div className="link-card well">
            <span className="link-card-icon ink" aria-hidden="true">
              <SourceIcon source={source} size={18} />
            </span>
            <span className="link-card-text">
              <span className="link-card-source">{SOURCE_LABEL[source]}</span>
              <span className="link-card-url">{shortUrl(normalized)}</span>
            </span>
            <button type="button" className="chip chip-sm knob" onClick={() => setEditingLink(true)}>
              Change
            </button>
          </div>
        ) : (
        <label className="field">
          <span className="field-label">Link</span>
          <span className="input-row">
            <input
              className="input well"
              type="url"
              inputMode="url"
              placeholder="https://"
              value={link}
              autoFocus={!fromShare}
              onChange={(e) => {
                setLink(e.target.value)
                setError(null)
              }}
            />
            <button type="button" className="btn knob" onClick={paste}>
              Paste
            </button>
          </span>
          <span className="field-hint">{source ? SOURCE_LABEL[source] : link ? 'Not a valid link yet' : ' '}</span>
        </label>
        )}

        {duplicate && (
          <div className="notice raise" role="status">
            <p>
              <strong>Already saved</strong> in {duplicateBoard?.name ?? 'a board'}
              {duplicate.createdAt && ` on ${formatDayMonth(duplicate.createdAt)}`}
              {duplicateDone && ', marked done'}.
            </p>
            <Link className="btn knob" to={`/board/${duplicate.boardId}${duplicateDone ? '?show=done' : ''}`}>
              Open it
            </Link>
          </div>
        )}

        <label className="field">
          <span className="field-label">Title</span>
          <input
            className="input well"
            value={title}
            maxLength={200}
            placeholder="What is this?"
            autoFocus={fromShare}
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
          <BoardPicker
            boards={boards}
            groups={groups}
            value={boardId}
            onChange={setBoardId}
            after={
              !showNewBoard && (
                <button type="button" className="chip chip-dashed" onClick={openNewBoard}>
                  <IconPlus size={16} /> New board
                </button>
              )
            }
          />
          {showNewBoard && (
            <div className="inline-panel well new-board">
              <div className="inline-panel-head">
                <span className="field-label">New board</span>
                {boards.length > 0 && (
                  <button type="button" className="link-btn" onClick={closeNewBoard}>
                    Cancel
                  </button>
                )}
              </div>
              <div className="input-row">
                <button
                  type="button"
                  className="color-dot-btn knob"
                  aria-label={colorOpen ? 'Hide colours' : 'Change the new board’s colour'}
                  aria-expanded={colorOpen}
                  onClick={() => setColorOpen((o) => !o)}
                >
                  <span
                    className={isLightColor(newColor ?? nextBoardColor()) ? 'board-dot big-dot outlined' : 'board-dot big-dot'}
                    style={{ background: newColor ?? nextBoardColor() }}
                  />
                </button>
                <input
                  className="input well"
                  aria-label="New board name"
                  placeholder="New board name"
                  value={newName}
                  maxLength={40}
                  onChange={(e) => {
                    setNewName(e.target.value)
                    setError(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      createInline()
                    }
                  }}
                />
              </div>
              {colorOpen && <ColorPicker value={newColor ?? nextBoardColor()} onChange={setNewColor} />}
              <BoardKindPicker value={newKind} onChange={setNewKind} />
              <span className="field-label">Group</span>
              <GroupChoicePicker
                value={newGroup}
                onChange={(g) => {
                  setNewGroup(g)
                  setError(null)
                }}
              />
              <div className="inline-panel-actions">
                <button type="button" className="btn ink" onClick={createInline}>
                  Create
                </button>
              </div>
            </div>
          )}
        </div>

        {board && !showNewBoard && (
          <TagPicker
            key={board.id}
            board={board}
            selected={tagIds}
            suggested={suggested}
            onToggle={chooseTag}
            onCreated={(name) => chooseTag(name, true)}
          />
        )}

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-big ink btn-split" disabled={!normalized || !board}>
          <span className="save-label">{board ? `${duplicate ? 'Save again to' : 'Save to'} ${destination}` : 'Save'}</span>
          <span className="lime-circle big" aria-hidden="true">
            <IconCheck size={20} />
          </span>
        </button>
      </form>
    </main>
  )
}
