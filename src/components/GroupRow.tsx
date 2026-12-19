import { Link } from 'react-router-dom'
import type { GroupStats } from '../lib/groups'
import { GROUP_COLORS, type Group } from '../lib/types'
import GroupBadge from './GroupIcon'
import { IconBack } from './Icons'

/** One group as a full-width card on Home: icon, name, its boards, progress and to-do count. */
export default function GroupRow({ group, stats }: { group: Group; stats: GroupStats }) {
  const c = GROUP_COLORS[group.color]
  const pct = stats.total ? (stats.done / stats.total) * 100 : 0
  const names = stats.boards.map((b) => b.name).join(' · ')
  return (
    <Link to={`/group/${group.id}`} className="group-row raise" aria-label={`${group.name}: ${stats.todo} to do, ${stats.boards.length} boards`}>
      <span className="group-row-icon knob">
        <GroupBadge group={group} size={38} />
      </span>
      <span className="group-row-body">
        <span className="group-row-name" style={{ color: c.text }}>
          {group.name}
        </span>
        <span className="group-row-boards">{names || 'No boards yet'}</span>
        <span className="track well group-row-track" aria-hidden="true">
          <span className="track-fill" style={{ width: `${pct}%`, background: c.strong }} />
        </span>
        <span className="group-row-meta">
          <span>
            {stats.done} of {stats.total} done
          </span>
          <span>
            {stats.boards.length} {stats.boards.length === 1 ? 'board' : 'boards'}
          </span>
        </span>
      </span>
      <span className="group-row-count">
        <span className="num">{stats.todo}</span>
        <span className="muted small">to do</span>
      </span>
      <span className="group-row-go" aria-hidden="true">
        <IconBack size={16} />
      </span>
    </Link>
  )
}
