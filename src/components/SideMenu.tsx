import { Link, useLocation } from 'react-router-dom'
import { useStore } from '../data/store'
import { OTHER_ID, groupOf, groupRows } from '../lib/groups'
import GroupBadge from './GroupIcon'
import { IconCalendar, IconHome, IconPlus, IconSettings } from './Icons'

/** Desktop only (see the 1024px rules in styles.css): replaces the floating tab bar and lists the groups. */
export default function SideMenu() {
  const { pathname } = useLocation()
  const { boards, groups, items } = useStore()
  const rows = groupRows(boards, groups, items)

  const boardId = pathname.match(/^\/board\/([^/]+)/)?.[1]
  const board = boards.find((b) => b.id === boardId)
  const groupId = pathname.match(/^\/group\/([^/]+)/)?.[1] ?? (board && (groupOf(board, groups)?.id ?? OTHER_ID))
  const inGroup = rows.some((r) => r.group.id === groupId)

  const pages = [
    { to: '/', label: 'Home', Icon: IconHome, active: pathname === '/' || (!!groupId && !inGroup) },
    { to: '/calendar', label: 'Calendar', Icon: IconCalendar, active: pathname.startsWith('/calendar') },
    { to: board ? `/save?board=${board.id}` : '/save', label: 'Add link', Icon: IconPlus, active: pathname.startsWith('/save') },
    { to: '/settings', label: 'Settings', Icon: IconSettings, active: pathname.startsWith('/settings') || pathname === '/friends' },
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
      {rows.length > 0 && <p className="side-head">Groups</p>}
      {rows.map(({ group, stats }) => {
        const active = group.id === groupId
        const count = stats.tracksDone ? stats.todo : stats.links
        return (
          <Link
            key={group.id}
            to={`/group/${group.id}`}
            className={`${look(active)} side-group`}
            aria-current={active ? 'page' : undefined}
            aria-label={`${group.name}: ${count} ${stats.tracksDone ? 'to do' : count === 1 ? 'link' : 'links'}`}
          >
            <GroupBadge group={group} size={28} />
            <span className="side-name">{group.name}</span>
            <span className="side-count">{count}</span>
          </Link>
        )
      })}
    </nav>
  )
}
