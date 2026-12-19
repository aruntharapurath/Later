import { Link, useLocation } from 'react-router-dom'
import { IconCalendar, IconHome, IconPlus, IconSettings } from './Icons'

export default function TabBar() {
  const { pathname } = useLocation()
  const boardId = pathname.match(/^\/board\/([^/]+)/)?.[1]
  const tabs = [
    { to: '/', label: 'Home', Icon: IconHome, active: pathname === '/' || !!boardId },
    { to: '/calendar', label: 'Calendar', Icon: IconCalendar, active: pathname.startsWith('/calendar') },
    { to: boardId ? `/save?board=${boardId}` : '/save', label: 'Add link', Icon: IconPlus, active: pathname.startsWith('/save') },
    { to: '/settings', label: 'Settings', Icon: IconSettings, active: pathname.startsWith('/settings') },
  ]
  return (
    <nav className="tabbar ink" aria-label="Main">
      {tabs.map(({ to, label, Icon, active }) => (
        <Link
          key={label}
          to={to}
          className={active ? 'tab tab-active knob' : 'tab'}
          aria-label={label}
          aria-current={active ? 'page' : undefined}
        >
          <Icon size={22} />
          {active && <span>{label}</span>}
        </Link>
      ))}
    </nav>
  )
}
