import { Link, useLocation } from 'react-router-dom'
import { useStore } from '../data/store'
import { useTogether } from '../data/together'
import { togetherRows, togetherStats } from '../lib/together'
import { OTHER_ID, groupOf, groupRows } from '../lib/groups'
import GroupBadge from './GroupIcon'
import { IconCalendar, IconFriend, IconHome, IconPeople, IconPlus, IconSettings } from './Icons'

/** Desktop only (see the 1024px rules in styles.css): replaces the floating tab bar and lists the groups. */
export default function SideMenu() {
  const { pathname } = useLocation()
  const { boards, groups, items } = useStore()
  const rows = groupRows(boards, groups, items)
  const together = useTogether()
  const shared = togetherStats(together.singles, together.counts)
  const sharedCount = shared.tracksDone ? shared.todo : shared.links
  const sharedRows = togetherRows(together)
  const sharedId = pathname.match(/^\/together\/([^/]+)$/)?.[1]
  const sharedGroupId = pathname.match(/^\/together\/group\/([^/]+)/)?.[1] ?? together.boards.find((b) => b.id === sharedId)?.together.groupId
  const inTogether = pathname.startsWith('/together') && !sharedGroupId

  const boardId = pathname.match(/^\/board\/([^/]+)/)?.[1]
  const board = boards.find((b) => b.id === boardId)
  const groupId = pathname.match(/^\/group\/([^/]+)/)?.[1] ?? (board && (groupOf(board, groups)?.id ?? OTHER_ID))
  const inGroup = rows.some((r) => r.group.id === groupId)

  const pages = [
    { to: '/', label: 'Home', Icon: IconHome, active: pathname === '/' || (!!groupId && !inGroup) || (inTogether && !shared.boards.length) },
    { to: '/calendar', label: 'Calendar', Icon: IconCalendar, active: pathname.startsWith('/calendar') },
    { to: (board?.id ?? sharedId) ? `/save?board=${board?.id ?? sharedId}` : '/save', label: 'Add link', Icon: IconPlus, active: pathname.startsWith('/save') },
    { to: '/friends', label: 'Friends', Icon: IconFriend, active: pathname.startsWith('/friends') },
    { to: '/settings', label: 'Settings', Icon: IconSettings, active: pathname.startsWith('/settings') },
  ]
  const look = (active: boolean) => (active ? 'side-link side-link-active' : 'side-link')

  return (
    <nav className="side-menu raise" aria-label="Main">
      {pages.map(({ to, label, Icon, active }) => (
        <Link key={label} to={to} className={look(active)} aria-current={active ? 'page' : undefined}>
          <Icon size={20} />
          {label}
        </Link>
      ))}
      {(rows.length > 0 || sharedRows.length > 0 || shared.boards.length > 0) && <p className="side-head">Groups</p>}
      {[...rows.map((r) => ({ ...r, to: `/group/${r.group.id}`, pending: false })), ...sharedRows].map(({ group, stats, to, pending }) => {
        const active = group.id === (groupId ?? sharedGroupId)
        const count = stats.tracksDone ? stats.todo : stats.links
        return (
          <Link
            key={group.id}
            to={to}
            className={`${look(active)} side-group`}
            aria-current={active ? 'page' : undefined}
            aria-label={`${group.name}: ${count} ${stats.tracksDone ? 'to do' : count === 1 ? 'link' : 'links'}`}
          >
            <GroupBadge group={group} size={28} />
            <span className="side-name">{group.name}</span>
            <span className="side-count">{pending ? '–' : count}</span>
          </Link>
        )
      })}
      {shared.boards.length > 0 && (
        <Link
          to="/together"
          className={`${look(inTogether)} side-group`}
          aria-current={inTogether ? 'page' : undefined}
          aria-label={`Together: ${sharedCount} ${shared.tracksDone ? 'to do' : sharedCount === 1 ? 'link' : 'links'}`}
        >
          <span className="side-people">
            <IconPeople size={18} />
          </span>
          <span className="side-name">Together</span>
          <span className="side-count">{sharedCount}</span>
        </Link>
      )}
    </nav>
  )
}
