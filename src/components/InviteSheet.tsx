import { useState } from 'react'
import { inviteUrl, type Profile } from '../lib/friends'
import Character from './Character'
import { IconLink, IconShare } from './Icons'
import Sheet from './Sheet'

interface Props {
  inviteId: string
  me: Profile
  /** The board or group the link also puts them on. */
  to?: { name: string; group: boolean }
  /** Whoever used this link while it was open here. */
  accepted?: Profile
  onClose: () => void
}

/** One invitation link, to send to one person. */
export default function InviteSheet({ inviteId, me, to, accepted, onClose }: Props) {
  const boardName = to?.name
  const word = to?.group ? 'group' : 'board'
  const [info, setInfo] = useState<string | null>(null)
  const url = inviteUrl(inviteId)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setInfo('Link copied')
    } catch {
      setInfo('Could not copy. Press and hold the link to copy it.')
    }
  }
  // Closing the phone's share menu without sending is not an error.
  const send = () => navigator.share({ title: 'Later', text: boardName ? `${me.name} invited you to ${boardName} on Later` : `${me.name} wants to be friends on Later`, url }).catch(() => {})

  if (accepted) {
    return (
      <Sheet title="Invitation accepted" onClose={onClose}>
        <div className="friend-row">
          <Character who={accepted.character} size={56} />
          <p className="friend-name" role="status">
            {boardName ? `${accepted.name} joined ${boardName}` : `You and ${accepted.name} are friends now`}
          </p>
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn ink" onClick={onClose}>
            Done
          </button>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet title={boardName ? `Invite to ${boardName}` : 'Invite a friend'} onClose={onClose}>
      <p className="muted">Send this link to one person. It works once, for 7 days.{to && ` They join this ${word} and become your friend.`}</p>
      <div className="link-card well">
        <span className="link-card-icon knob">
          <IconLink size={18} />
        </span>
        <span className="share-url">{url.replace('https://', '')}</span>
        <button type="button" className="btn knob" onClick={copy}>
          Copy
        </button>
      </div>
      <p className="muted small-13 share-info" role="status">
        {info}
      </p>
      <div className="share-row raise friend-row">
        <Character who={me.character} />
        <span>
          <span className="toggle-label">What they will see</span>
          <span className="muted small-13">{boardName ? `Your name and character, and the name of the ${word}. Its links only after they join.` : 'Your name and character. None of your boards or links.'}</span>
        </span>
      </div>
      {typeof navigator.share === 'function' && (
        <button type="button" className="btn btn-big btn-split ink" onClick={send}>
          Send link
          <span className="lime-circle big">
            <IconShare size={20} />
          </span>
        </button>
      )}
      <div className="sheet-actions">
        <button type="button" className="btn knob" onClick={onClose}>
          Close
        </button>
      </div>
    </Sheet>
  )
}
