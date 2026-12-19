import { useState, type ReactNode } from 'react'
import { IconCheck } from './Icons'

/** A chip that opens a short list to pick one option from (source and sort on a board). */
export default function ChipMenu<T extends string>({
  name,
  value,
  options,
  active,
  iconOnly,
  children,
  onChange,
}: {
  /** What is being chosen, for screen readers: "Source", "Sort". */
  name: string
  value: T
  options: { value: T; label: string }[]
  /** Highlighted when something other than the default is chosen. */
  active: boolean
  iconOnly?: boolean
  children: ReactNode
  onChange: (value: T) => void
}) {
  const [open, setOpen] = useState(false)
  const look = active ? 'chip chip-sm ink' : 'chip chip-sm knob'
  return (
    <div className="menu-wrap">
      <button
        type="button"
        className={iconOnly ? `${look} chip-icon` : look}
        aria-label={`${name}: ${options.find((o) => o.value === value)?.label}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {children}
      </button>
      {open && (
        <>
          <div className="menu-scrim" onClick={() => setOpen(false)} />
          <div className="menu raise chip-menu" role="menu">
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="menuitemradio"
                aria-checked={o.value === value}
                onClick={() => {
                  onChange(o.value)
                  setOpen(false)
                }}
              >
                {o.label}
                {o.value === value && <IconCheck size={16} />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
