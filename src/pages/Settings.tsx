import { useState } from 'react'
import { Link } from 'react-router-dom'
import BoardFormSheet from '../components/BoardFormSheet'
import DeleteBoardSheet from '../components/DeleteBoardSheet'
import EmptyState from '../components/EmptyState'
import GroupFormSheet, { DeleteGroupSheet } from '../components/GroupFormSheet'
import GroupBadge from '../components/GroupIcon'
import { IconDown, IconEdit, IconForward, IconPlus, IconTrash, IconUp } from '../components/Icons'
import ThemePicker from '../components/ThemePicker'
import { useStore } from '../data/store'
import { isCollection, linkCount } from '../lib/boards'
import { getOpenYouTubeApp, setOpenYouTubeApp } from '../lib/device'
import { downloadExport } from '../lib/exportData'
import { boardSections } from '../lib/groups'
import type { Board, Group } from '../lib/types'

const SAVE_URL_PREFIX = `${window.location.origin}/save?url=`

export default function Settings() {
  const { user, signOut, showToast, boards, groups, items, reorderBoards, reorderGroups } = useStore()
  const [editing, setEditing] = useState<Board | null>(null)
  const [deleting, setDeleting] = useState<Board | null>(null)
  const [newGroup, setNewGroup] = useState(false)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [deletingGroup, setDeletingGroup] = useState<Group | null>(null)
  const [youtubeApp, setYoutubeApp] = useState(getOpenYouTubeApp)

  // Boards are listed by group; moving one swaps it with its neighbour in the same group,
  // then saves that grouped order for every board.
  const sections = boardSections(boards, groups)
  const moveBoard = (id: string, delta: number) => {
    const ordered = sections.map((s) => s.boards.map((b) => b.id))
    const list = ordered.find((ids) => ids.includes(id))
    if (!list) return
    const i = list.indexOf(id)
    ;[list[i], list[i + delta]] = [list[i + delta], list[i]]
    reorderBoards(ordered.flat())
  }
  const moveGroup = (index: number, delta: number) => {
    const ids = groups.map((g) => g.id)
    ;[ids[index], ids[index + delta]] = [ids[index + delta], ids[index]]
    reorderGroups(ids)
  }

  const copyPrefix = async () => {
    try {
      await navigator.clipboard.writeText(SAVE_URL_PREFIX)
      showToast('Copied')
    } catch {
      showToast('Copy was blocked. Select the text and copy it.')
    }
  }

  const toggleYoutubeApp = () => {
    setOpenYouTubeApp(!youtubeApp)
    setYoutubeApp(!youtubeApp)
  }

  const counts = (board: Board) => {
    const boardItems = items.filter((i) => i.boardId === board.id)
    if (isCollection(board)) return linkCount(boardItems.length)
    const done = boardItems.filter((i) => i.done).length
    return `${boardItems.length - done} to do · ${done} done`
  }

  return (
    <main className="screen">
      <header className="screen-header">
        <h1 className="screen-title">Settings</h1>
      </header>

      <div className="cols cols-settings">
        <div className="col">
          <section className="raise card">
            <p className="card-label">Signed in as</p>
            <div className="account">
              {user?.photoURL && <img className="avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />}
              <div className="account-text">
                <p className="account-name">{user?.displayName ?? 'Google account'}</p>
                <p className="muted small">{user?.email}</p>
              </div>
              <button type="button" className="btn knob" onClick={() => signOut()}>
                Sign out
              </button>
            </div>
          </section>

          <Link to="/friends" className="raise card settings-link">
            <span>
              <span className="card-title">Friends</span>
              <span className="muted small-13">Your profile, friends and invitations</span>
            </span>
            <IconForward size={20} />
          </Link>

          <ThemePicker />

          <section className="raise card">
            <div className="card-head">
              <h2 className="card-title">Groups</h2>
              <button type="button" className="chip chip-sm chip-dashed" onClick={() => setNewGroup(true)}>
                <IconPlus size={14} /> New group
              </button>
            </div>
            {groups.length === 0 ? (
              <p className="muted small">Groups hold boards, like Learn for AI and PC. Deleting a group never deletes its boards.</p>
            ) : (
              <ul className="board-rows">
                {groups.map((g, i) => {
                  const n = boards.filter((b) => b.groupId === g.id).length
                  return (
                    <li key={g.id} className="board-row">
                      <GroupBadge group={g} size={30} />
                      <div className="board-row-text">
                        <p className="board-row-name">{g.name}</p>
                        <p className="muted small">
                          {n} {n === 1 ? 'board' : 'boards'}
                        </p>
                      </div>
                      <div className="board-row-actions">
                        <button type="button" className="icon-btn" aria-label={`Move ${g.name} up`} disabled={i === 0} onClick={() => moveGroup(i, -1)}>
                          <IconUp size={18} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Move ${g.name} down`}
                          disabled={i === groups.length - 1}
                          onClick={() => moveGroup(i, 1)}
                        >
                          <IconDown size={18} />
                        </button>
                        <button type="button" className="icon-btn" aria-label={`Edit ${g.name}`} onClick={() => setEditingGroup(g)}>
                          <IconEdit size={18} />
                        </button>
                        <button type="button" className="icon-btn icon-btn-danger" aria-label={`Delete ${g.name}`} onClick={() => setDeletingGroup(g)}>
                          <IconTrash size={18} />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="raise card">
            <h2 className="card-title">Boards</h2>
            {boards.length === 0 ? (
              <EmptyState title="No boards yet">Create one from Home with the + button.</EmptyState>
            ) : (
              sections.map(({ group, boards: list }) => (
                <div key={group?.id ?? 'other'} className="settings-section">
                  {groups.length > 0 && (
                    <p className={group ? 'board-picker-head in-group' : 'board-picker-head'}>
                      {group && <GroupBadge group={group} size={20} />}
                      {group ? group.name : 'Other boards'}
                    </p>
                  )}
                  <ul className="board-rows">
                    {list.map((b, i) => (
                      <li key={b.id} className="board-row">
                        <div className="board-row-text">
                          <p className="board-row-name">{b.name}</p>
                          <p className="muted small">{counts(b)}</p>
                        </div>
                        <div className="board-row-actions">
                          <button type="button" className="icon-btn" aria-label={`Move ${b.name} up`} disabled={i === 0} onClick={() => moveBoard(b.id, -1)}>
                            <IconUp size={18} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Move ${b.name} down`}
                            disabled={i === list.length - 1}
                            onClick={() => moveBoard(b.id, 1)}
                          >
                            <IconDown size={18} />
                          </button>
                          <button type="button" className="icon-btn" aria-label={`Edit ${b.name}`} onClick={() => setEditing(b)}>
                            <IconEdit size={18} />
                          </button>
                          <button type="button" className="icon-btn icon-btn-danger" aria-label={`Delete ${b.name}`} onClick={() => setDeleting(b)}>
                            <IconTrash size={18} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        </div>

        <div className="col">
          <section className="raise card">
            <h2 className="card-title">Opening links</h2>
            <label className="toggle-row">
              <span>
                <span className="toggle-label">Open YouTube in the app</span>
                <span className="muted small">
                  iPhone only, this device. Skips the Safari step; falls back to the web link if the app doesn’t open.
                </span>
              </span>
              <input type="checkbox" role="switch" className="switch" checked={youtubeApp} onChange={toggleYoutubeApp} />
            </label>
          </section>

          <section className="raise card">
            <h2 className="card-title">Your data</h2>
            <p className="muted">
              Download every board and link ({items.length} {items.length === 1 ? 'link' : 'links'}) as a JSON file.
            </p>
            <button type="button" className="btn knob" onClick={() => downloadExport(boards, items, groups)} disabled={!items.length && !boards.length}>
              Export as JSON
            </button>
          </section>

          <section className="raise card">
            <h2 className="card-title">Share from iPhone</h2>
            <p className="muted">Set up a Shortcut once, in the Shortcuts app:</p>
            <ol className="steps">
              <li>
                Tap <strong>+</strong> to make a new shortcut and name it <strong>Save to Later</strong>.
              </li>
              <li>
                Tap <strong>ⓘ</strong>, turn on <strong>Show in Share Sheet</strong>, and set it to receive only{' '}
                <strong>URLs</strong> and <strong>Text</strong>.
              </li>
              <li>
                Add <strong>Get URLs from Input</strong> (input: Shortcut Input).
              </li>
              <li>
                Add <strong>Get Item from List</strong> → <strong>First Item</strong>.
              </li>
              <li>
                Add <strong>URL Encode</strong> (Encode the Item from List).
              </li>
              <li>
                Add <strong>Text</strong>: paste the address below, then insert the <strong>URL Encoded Text</strong> variable
                right after it.
              </li>
              <li>
                Add <strong>Open URLs</strong> (open the Text).
              </li>
            </ol>
            <div className="copy-row">
              <code className="copy-value well">{SAVE_URL_PREFIX}</code>
              <button type="button" className="btn knob" onClick={copyPrefix}>
                Copy
              </button>
            </div>
            <p className="muted small">The Shortcut opens Later in Safari, which keeps its own sign-in. Sign in once in Safari as well.</p>
          </section>

          <section className="raise card">
            <h2 className="card-title">Share from Android</h2>
            <p className="muted">
              In Chrome, open the menu and choose <strong>Install app</strong>. Later then shows up in the share sheet. You can
              remove the home-screen icon; it stays in your app list.
            </p>
          </section>
        </div>
      </div>

      {editing && <BoardFormSheet board={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteBoardSheet board={deleting} onClose={() => setDeleting(null)} onDeleted={() => setDeleting(null)} />}
      {newGroup && <GroupFormSheet onClose={() => setNewGroup(false)} />}
      {editingGroup && <GroupFormSheet group={editingGroup} onClose={() => setEditingGroup(null)} />}
      {deletingGroup && <DeleteGroupSheet group={deletingGroup} onClose={() => setDeletingGroup(null)} />}
    </main>
  )
}
