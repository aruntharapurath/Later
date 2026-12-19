import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { IconBack, IconPlus } from '../components/Icons'
import { getLastBoardId, setLastBoardId, useStore } from '../data/store'
import { detectSource, extractUrl, normalizeUrl } from '../lib/links'
import { SOURCE_LABEL } from '../lib/types'

export default function Save() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { boards, dataReady, addItem, createBoard, boardNameTaken, nextBoardColor, showToast } = useStore()

  const sharedUrl = params.get('url') || extractUrl(params.get('text') ?? '') || ''
  const sharedTitle = params.get('title') ?? ''
  const [link, setLink] = useState(sharedUrl)
  const [title, setTitle] = useState(sharedTitle && sharedTitle !== sharedUrl ? sharedTitle : '')
  const [note, setNote] = useState('')
  const [boardId, setBoardId] = useState<string>(params.get('board') ?? getLastBoardId() ?? '')
  const [newOpen, setNewOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Fall back to the first board when the preselected one doesn't exist.
  useEffect(() => {
    if (dataReady && boards.length && !boards.some((b) => b.id === boardId)) setBoardId(boards[0].id)
  }, [dataReady, boards, boardId])

  const board = boards.find((b) => b.id === boardId)
  const normalized = normalizeUrl(link)
  const source = normalized ? detectSource(normalized) : null
  const showNewBoard = newOpen || (dataReady && boards.length === 0)

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setLink(extractUrl(text) ?? text.trim())
      setError(null)
    } catch {
      showToast('Paste was blocked. Long-press the field to paste.')
    }
  }

  const createInline = () => {
    const name = newName.trim()
    if (!name) return setError('Give the new board a name.')
    if (boardNameTaken(name)) return setError(`You already have a board called “${name}”.`)
    setBoardId(createBoard(name, nextBoardColor()))
    setNewName('')
    setNewOpen(false)
    setError(null)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!normalized) return setError('Enter a valid link.')
    if (!board) return setError('Choose or create a board.')
    addItem({ url: normalized, source: detectSource(normalized), title, note, boardId: board.id })
    setLastBoardId(board.id)
    showToast(`Saved to ${board.name}`)
    navigate('/', { replace: true })
  }

  return (
    <main className="screen">
      <div className="topbar">
        <Link to="/" className="round-btn knob" aria-label="Cancel">
          <IconBack size={22} />
        </Link>
      </div>
      <h1 className="screen-title">Add link</h1>

      <form className="form" onSubmit={save}>
        <label className="field">
          <span className="field-label">Link</span>
          <span className="input-row">
            <input
              className="input well"
              type="url"
              inputMode="url"
              placeholder="https://"
              value={link}
              autoFocus={!sharedUrl}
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

        <label className="field">
          <span className="field-label">Title</span>
          <input
            className="input well"
            value={title}
            maxLength={200}
            placeholder="Why you saved it"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Note (optional)</span>
          <textarea className="input well textarea" value={note} maxLength={2000} rows={3} onChange={(e) => setNote(e.target.value)} />
        </label>

        <div className="field">
          <span className="field-label">Board</span>
          <div className="chips" role="radiogroup" aria-label="Board">
            {boards.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={b.id === boardId}
                className={b.id === boardId ? 'chip ink' : 'chip knob'}
                onClick={() => setBoardId(b.id)}
              >
                <span className="board-dot small" style={{ background: b.color }} aria-hidden="true" />
                {b.name}
              </button>
            ))}
            {!showNewBoard && (
              <button type="button" className="chip knob" onClick={() => setNewOpen(true)}>
                <IconPlus size={16} /> New board
              </button>
            )}
          </div>
          {showNewBoard && (
            <div className="input-row">
              <input
                className="input well"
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
              <button type="button" className="btn knob" onClick={createInline}>
                Create
              </button>
            </div>
          )}
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-big ink" disabled={!normalized || !board}>
          {board && <span className="board-dot small" style={{ background: board.color }} aria-hidden="true" />}
          {board ? `Save to ${board.name}` : 'Save'}
        </button>
      </form>
    </main>
  )
}
