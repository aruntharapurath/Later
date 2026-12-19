import { useStore } from '../data/store'
import { GROUP_COLOR_KEYS, GROUP_COLORS, type Board, type Group, type GroupColorKey, type GroupIconKey } from '../lib/types'
import { boardSections } from '../lib/groups'
import GroupBadge, { GROUP_ICON_KEYS, GroupGlyph, groupIconLabel } from './GroupIcon'
import { IconCheck, IconPlus } from './Icons'
import type { ReactNode } from 'react'

/** The six light group colours. */
export function GroupColorPicker({ value, onChange }: { value: GroupColorKey; onChange: (c: GroupColorKey) => void }) {
  return (
    <div className="swatches" role="radiogroup" aria-label="Group colour">
      {GROUP_COLOR_KEYS.map((key) => {
        const c = GROUP_COLORS[key]
        const selected = key === value
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={c.label}
            className="swatch group-swatch"
            style={{ background: c.tint, color: c.text }}
            onClick={() => onChange(key)}
          >
            {selected && <IconCheck size={18} />}
          </button>
        )
      })}
    </div>
  )
}

/** Optional icon; "Aa" means none (the group's first letter shows instead). */
export function GroupIconPicker({
  value,
  color,
  onChange,
}: {
  value: GroupIconKey | null
  color: GroupColorKey
  onChange: (i: GroupIconKey | null) => void
}) {
  const c = GROUP_COLORS[color]
  const style = (on: boolean) => (on ? { background: c.tint, color: c.strong, boxShadow: `0 0 0 2px ${c.strong}` } : undefined)
  return (
    <div className="icon-grid" role="radiogroup" aria-label="Group icon">
      <button type="button" role="radio" aria-checked={value === null} aria-label="No icon, use the first letter" className="icon-choice knob" style={style(value === null)} onClick={() => onChange(null)}>
        Aa
      </button>
      {GROUP_ICON_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={groupIconLabel(key)}
          className="icon-choice knob"
          style={style(value === key)}
          onClick={() => onChange(key)}
        >
          <GroupGlyph icon={key} size={20} />
        </button>
      ))}
    </div>
  )
}

export interface GroupDraft {
  name: string
  color: GroupColorKey
  icon: GroupIconKey | null
}

/** Name, colour and icon for a new or edited group. */
export function GroupFields({
  draft,
  onChange,
  autoFocus,
}: {
  draft: GroupDraft
  onChange: (d: GroupDraft) => void
  autoFocus?: boolean
}) {
  return (
    <>
      <div className="input-row">
        <span className="knob group-preview">
          <GroupBadge group={draft} size={34} />
        </span>
        <input
          className="input well"
          aria-label="Group name"
          placeholder="Group name, like Learn"
          value={draft.name}
          maxLength={30}
          autoFocus={autoFocus}
          onChange={(e) => onChange({ ...draft, name: e.target.value })}
        />
      </div>
      <GroupColorPicker value={draft.color} onChange={(color) => onChange({ ...draft, color })} />
      <GroupIconPicker value={draft.icon} color={draft.color} onChange={(icon) => onChange({ ...draft, icon })} />
    </>
  )
}

/** What the board form chose: an existing group (or none), or a new group to create with the board. */
export type GroupChoice = { kind: 'existing'; id: string | null } | { kind: 'new'; draft: GroupDraft }

/** Group chips for a board, with "+ New group" opening fields inline. */
export function GroupChoicePicker({ value, onChange }: { value: GroupChoice; onChange: (c: GroupChoice) => void }) {
  const { groups, nextGroupColor } = useStore()
  const selectedId = value.kind === 'existing' ? value.id : undefined
  return (
    <div className="group-choice">
      <div className="chips" role="radiogroup" aria-label="Group">
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            role="radio"
            aria-checked={selectedId === g.id}
            className={selectedId === g.id ? 'chip ink' : 'chip knob'}
            onClick={() => onChange({ kind: 'existing', id: g.id })}
          >
            <GroupBadge group={g} size={22} />
            {g.name}
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={selectedId === null}
          className={selectedId === null ? 'chip ink' : 'chip knob'}
          onClick={() => onChange({ kind: 'existing', id: null })}
        >
          None
        </button>
        {value.kind !== 'new' && (
          <button
            type="button"
            className="chip chip-dashed"
            onClick={() => onChange({ kind: 'new', draft: { name: '', color: nextGroupColor(), icon: null } })}
          >
            <IconPlus size={16} /> New group
          </button>
        )}
      </div>
      {value.kind === 'new' && (
        <div className="inline-panel well">
          <div className="inline-panel-head">
            <span className="field-label">New group</span>
            <button type="button" className="link-btn" onClick={() => onChange({ kind: 'existing', id: null })}>
              Cancel
            </button>
          </div>
          <GroupFields draft={value.draft} onChange={(draft) => onChange({ kind: 'new', draft })} autoFocus />
        </div>
      )}
    </div>
  )
}

/** Checks a choice and, for a new group, creates it. Returns the group id, or an error message. */
export function useResolveGroup() {
  const { groupNameTaken, createGroup } = useStore()
  return (choice: GroupChoice): { id: string | null } | { error: string } => {
    if (choice.kind === 'existing') return { id: choice.id }
    const name = choice.draft.name.trim()
    if (!name) return { error: 'Give the new group a name.' }
    if (groupNameTaken(name)) return { error: `You already have a group called “${name}”.` }
    return { id: createGroup(name, choice.draft.color, choice.draft.icon) }
  }
}

/** Board chips under small group headings (save page, edit link sheet). */
export function BoardPicker({
  boards,
  groups,
  value,
  onChange,
  after,
}: {
  boards: Board[]
  groups: Group[]
  value: string
  onChange: (id: string) => void
  after?: ReactNode
}) {
  const sections = boardSections(boards, groups)
  const grouped = groups.length > 0
  return (
    <div className="board-picker" role="radiogroup" aria-label="Board">
      {sections.map(({ group, boards: list }) => (
        <div key={group?.id ?? 'other'} className="board-picker-section">
          {grouped && (
            <p className="board-picker-head" style={group ? { color: GROUP_COLORS[group.color].text } : undefined}>
              {group && <GroupBadge group={group} size={20} />}
              {group ? group.name : 'Other'}
            </p>
          )}
          <div className="chips">
            {list.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={b.id === value}
                className={b.id === value ? 'chip ink' : 'chip knob'}
                onClick={() => onChange(b.id)}
              >
                <span className="board-dot small" style={{ background: b.color }} aria-hidden="true" />
                {b.name}
              </button>
            ))}
          </div>
        </div>
      ))}
      {after && <div className="chips">{after}</div>}
    </div>
  )
}
