import { BOARD_COLORS } from '../lib/types'
import { IconCheck } from './Icons'

export default function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="swatches" role="radiogroup" aria-label="Board colour">
      {BOARD_COLORS.map((color) => {
        const selected = color.toUpperCase() === value.toUpperCase()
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
    </div>
  )
}
