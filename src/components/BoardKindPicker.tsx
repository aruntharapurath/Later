import { BOARD_KINDS, type BoardKind } from '../lib/types'

/** To-do list or Collection, with a line saying what the chosen type does. */
export default function BoardKindPicker({ value, onChange }: { value: BoardKind; onChange: (k: BoardKind) => void }) {
  return (
    <div className="field">
      <span className="field-label">Type</span>
      <div className="segmented well" role="radiogroup" aria-label="Board type">
        {(Object.keys(BOARD_KINDS) as BoardKind[]).map((kind) => (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={value === kind}
            className={value === kind ? 'segment knob' : 'segment'}
            onClick={() => onChange(kind)}
          >
            {BOARD_KINDS[kind].label}
          </button>
        ))}
      </div>
      <span className="field-hint">{BOARD_KINDS[value].hint}</span>
    </div>
  )
}
