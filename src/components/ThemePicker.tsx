import { useState } from 'react'
import { flushSync } from 'react-dom'
import { choosePalette, getPalette, type Palette } from '../lib/theme'

// The previews show each theme's own colours, whichever one is on.
const THEMES: { id: Palette; name: string; colors: string[] }[] = [
  { id: 'neon', name: 'Neon', colors: ['#e9e9e6', '#141416', '#d6f84c'] },
  { id: 'citrus', name: 'Citrus', colors: ['#f3e9d3', '#015d47', '#fd550a', '#e0f354'] },
  { id: 'midnight', name: 'Midnight', colors: ['#01010d', '#6331fb', '#88f9c0'] },
]

export default function ThemePicker() {
  const [chosen, setChosen] = useState(getPalette)
  return (
    <section className="raise card">
      <h2 className="card-title" id="theme-title">
        Theme
      </h2>
      <div className="theme-choices" role="radiogroup" aria-labelledby="theme-title">
        {THEMES.map(({ id, name, colors }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={chosen === id}
            className={chosen === id ? 'theme-choice knob' : 'theme-choice well'}
            onClick={(e) => {
              if (chosen !== id) choosePalette(id, e.currentTarget, () => flushSync(() => setChosen(id)))
            }}
          >
            <span className="theme-colors" aria-hidden="true">
              {colors.map((c) => (
                <span key={c} style={{ background: c }} />
              ))}
            </span>
            {name}
          </button>
        ))}
      </div>
    </section>
  )
}
