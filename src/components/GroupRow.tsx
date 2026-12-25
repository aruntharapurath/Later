import type { ReactNode } from 'react'
import type { GroupStats } from '../lib/groups'
import type { Together } from '../lib/together'
import type { Group } from '../lib/types'
import Faces from './Faces'
import GroupBadge from './GroupIcon'
import { IconBack } from './Icons'
import PageLink from './PageLink'
import Track from './Track'

interface Props {
  group: Pick<Group, 'id' | 'name' | 'icon'>
  stats: GroupStats
  /** A link saved a moment ago is still on its way in, so it isn't counted yet. */
  landing?: boolean
  /** For the row that isn't a group: boards made with friends. */
  to?: string
  badge?: ReactNode
  /** Whose characters to show, on a group made with friends. */
  together?: Together
  /** The count isn't known yet. */
  pending?: boolean
}

/** One group as a card on Home: icon, name, its boards, progress and to-do count. */
export default function GroupRow({ group, stats, landing = false, to = `/group/${group.id}`, badge, together, pending = false }: Props) {
  const pct = stats.total ? (stats.done / stats.total) * 100 : 0
  const count = stats.tracksDone ? stats.todo : stats.links
  const countLabel = stats.tracksDone ? 'to do' : count === 1 ? 'link' : 'links'
  // Its boards are still on their way, so it can't say how many there are.
  const loading = pending && stats.boards.length === 0
  const names = stats.boards.map((b) => b.name).join(' · ')
  return (
    <PageLink kind="open" to={to} className="group-row raise" aria-label={loading ? group.name : `${group.name}: ${count} ${countLabel}, ${stats.boards.length} boards`}>
      <span className="group-row-icon knob">
        {badge ?? <GroupBadge group={group} size={38} />}
      </span>
      <span className="group-row-body">
        <span className="group-row-name">{group.name}</span>
        <span className="group-row-boards">{names || (loading ? 'Loading…' : 'No boards yet')}</span>
        {stats.tracksDone && (
          <Track pct={pct} className="group-row-track" />
        )}
        {!loading && (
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
        )}
        {together && (
          <span className="group-row-people">
            <Faces together={together} size={22} /> With friends
          </span>
        )}
      </span>
      <span className="group-row-count">
        <span className="num">{pending ? '–' : landing ? Math.max(0, count - 1) : count}</span>
        <span className="muted small">{countLabel}</span>
      </span>
      <span className="group-row-go" aria-hidden="true">
        <IconBack size={16} />
      </span>
    </PageLink>
  )
}
