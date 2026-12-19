import { isLightColor, normalizeHex } from '../lib/color'
import { BOARD_COLORS } from '../lib/types'
import { IconCheck, IconPlus } from './Icons'

/**
 * The five board colours plus a custom swatch that opens the device's own colour picker.
 * The value passed in (the default for a new board) shows as selected.
 */
export default function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const current = normalizeHex(value) ?? BOARD_COLORS[0]
  const isCustom = !BOARD_COLORS.includes(current)

  return (
    <div className="swatches" role="radiogroup" aria-label="Board colour">
      {BOARD_COLORS.map((color) => {
        const selected = color === current
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={color}
            className="swatch"
            style={{ background: color }}
            onClick={() => onChange(color)}
          >
            {selected && <IconCheck size={18} />}
          </button>
        )
      })}
      <label
        className={isCustom ? 'swatch swatch-custom is-set' : 'swatch swatch-custom knob'}
        style={isCustom ? { background: current, color: isLightColor(current) ? '#141416' : '#fff' } : undefined}
        title="Pick any colour"
      >
        {isCustom ? <IconCheck size={18} /> : <IconPlus size={18} />}
        <input
          type="color"
          className="swatch-input"
          aria-label={isCustom ? `Custom colour ${current}, change` : 'Pick a custom colour'}
          value={current.toLowerCase()}
          onChange={(e) => onChange(normalizeHex(e.target.value) ?? current)}
        />
      </label>
    </div>
  )
}
