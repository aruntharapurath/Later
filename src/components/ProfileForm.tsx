import { useState, type FormEvent } from 'react'
import { CHARACTER_KEYS, NAME_MAX, type Profile } from '../lib/friends'
import Character, { CHARACTERS } from './Character'

interface Props {
  profile?: Profile | null
  saveLabel?: string
  onSave: (profile: Profile) => Promise<void>
  onCancel?: () => void
}

/** Your name and character, as friends see them. */
export default function ProfileForm({ profile, saveLabel = 'Save', onSave, onCancel }: Props) {
  const [name, setName] = useState(profile?.name ?? '')
  const [character, setCharacter] = useState(profile?.character ?? CHARACTER_KEYS[0])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return setError('Type a name first.')
    if (!navigator.onLine) return setError('You’re offline. Connect and try again.')
    setBusy(true)
    setError(null)
    try {
      await onSave({ name: trimmed, character })
    } catch (err) {
      console.error(err)
      setError('That didn’t work. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">
        <span className="field-label">Name</span>
        <input
          className="input well"
          value={name}
          maxLength={NAME_MAX}
          autoComplete="off"
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
        />
      </label>
      <div className="field">
        <span className="field-label" id="character-label">
          Character
        </span>
        <div className="characters" role="radiogroup" aria-labelledby="character-label">
          {CHARACTER_KEYS.map((key) => (
            <button key={key} type="button" role="radio" aria-checked={character === key} aria-label={CHARACTERS[key].label} className="character-choice" onClick={() => setCharacter(key)}>
              <Character who={key} size={56} />
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="sheet-actions">
        {onCancel && (
          <button type="button" className="btn knob" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className={onCancel ? 'btn ink' : 'btn btn-big ink'} disabled={busy}>
          {busy ? 'Saving…' : saveLabel}
        </button>
      </div>
    </form>
  )
}
