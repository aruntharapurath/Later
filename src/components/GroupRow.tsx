import { Link } from 'react-router-dom'
import type { GroupStats } from '../lib/groups'
import type { Group } from '../lib/types'
import GroupBadge from './GroupIcon'
import { IconBack } from './Icons'
import Track from './Track'

/** One group as a card on Home: icon, name, its boards, progress and to-do count. */
export default function GroupRow({ group, stats }: { group: Pick<Group, 'id' | 'name' | 'icon'>; stats: GroupStats }) {
  const pct = stats.total ? (stats.done / stats.total) * 100 : 0
  const count = stats.tracksDone ? stats.todo : stats.links
  const countLabel = stats.tracksDone ? 'to do' : count === 1 ? 'link' : 'links'
  const names = stats.boards.map((b) => b.name).join(' · ')
  return (
    <Link to={`/group/${group.id}`} className="group-row raise" aria-label={`${group.name}: ${count} ${countLabel}, ${stats.boards.length} boards`}>
      <span className="group-row-icon knob">
        <GroupBadge group={group} size={38} />
      </span>
      <span className="group-row-body">
        <span className="group-row-name">{group.name}</span>
        <span className="group-row-boards">{names || 'No boards yet'}</span>
        {stats.tracksDone && (
          <Track pct={pct} className="group-row-track" />
        )}
        <span className="group-row-meta">
          {stats.tracksDone && (
            <span>
              {stats.done} of {stats.total} done
            </span>
          )}
          <span>
            {stats.boards.length} {stats.boards.length === 1 ? 'board' : 'boards'}
          </span>
        </span>
      </span>
      <span className="group-row-count">
        <span className="num">{count}</span>
        <span className="muted small">{countLabel}</span>
      </span>
      <span className="group-row-go" aria-hidden="true">
        <IconBack size={16} />
      </span>
    </Link>
  )
}
