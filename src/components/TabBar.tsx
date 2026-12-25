import { useLayoutEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { EASE, still } from '../lib/motion'
import { IconCalendar, IconFriend, IconHome, IconPlus, IconSettings } from './Icons'

interface Places {
  active: number
  width: number
  tabs: { left: number; width: number }[]
}

export default function TabBar() {
  const { pathname } = useLocation()
  const boardId = pathname.match(/^\/(?:board|together)\/([^/]+)$/)?.[1]
  const tabs = [
    { to: '/', label: 'Home', Icon: IconHome, active: pathname === '/' || !!boardId || pathname.startsWith('/together') || pathname.startsWith('/group/') },
    { to: '/calendar', label: 'Calendar', Icon: IconCalendar, active: pathname.startsWith('/calendar') },
    { to: boardId ? `/save?board=${boardId}` : '/save', label: 'Add link', Icon: IconPlus, active: pathname.startsWith('/save') },
    { to: '/friends', label: 'Friends', Icon: IconFriend, active: pathname.startsWith('/friends') },
    { to: '/settings', label: 'Settings', Icon: IconSettings, active: pathname.startsWith('/settings') },
  ]
  const active = tabs.findIndex((t) => t.active)

  // The highlight glides to the new tab. The bar and the other tabs resize with it, as their labels differ in length.
  const bar = useRef<HTMLElement>(null)
  const before = useRef<Places | null>(null)
  useLayoutEffect(() => {
    const el = bar.current!
    const links = Array.from(el.children) as HTMLElement[]
    const now: Places = {
      active,
      width: el.offsetWidth,
      tabs: links.map((l) => ({ left: l.offsetLeft, width: l.offsetWidth })),
    }
    const old = before.current
    before.current = now
    // Hidden on desktop, where every width is 0.
    if (!old || old.active === active || active < 0 || old.active < 0 || !now.width || !old.width || still()) return

    const timing = { duration: 360, easing: EASE }
    el.animate({ width: [`${old.width}px`, `${now.width}px`] }, timing)
    // `left`, not a transform: a transform would lift the highlight in front of the icons it passes.
    links.forEach((l, i) => l.animate({ left: [`${old.tabs[i].left - now.tabs[i].left}px`, '0px'] }, timing))
    const colours = [links[old.active], links[active]].map((l) => getComputedStyle(l).color)
    links[active].animate({ color: colours }, timing)
    links[old.active].animate({ color: [...colours].reverse() }, timing)
    const from = old.tabs[old.active]
    const [pill, label] = [links[active].querySelector('.tab-pill'), links[active].querySelector('.tab-label')]
    pill?.animate(
      { left: [`${from.left - old.tabs[active].left}px`, '0px'], width: [`${from.width}px`, `${now.tabs[active].width}px`] },
      timing,
    )
    label?.animate({ opacity: [0, 1] }, { duration: 220, delay: 120, fill: 'backwards' })
  }, [active])

  return (
    <>
      <div className="tab-fade" aria-hidden="true" />
      <nav ref={bar} className="tabbar ink" aria-label="Main">
        {tabs.map(({ to, label, Icon, active }) => (
          <Link
            key={label}
            to={to}
            className={active ? 'tab tab-active' : 'tab'}
            aria-label={label}
            aria-current={active ? 'page' : undefined}
          >
            {active && <span className="tab-pill" aria-hidden="true" />}
            <Icon size={22} />
            {active && <span className="tab-label">{label}</span>}
          </Link>
        ))}
      </nav>
    </>
  )
}
