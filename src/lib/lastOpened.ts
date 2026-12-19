// Remembers the item last opened from Later, so we can ask "Done with …?" on return.
const KEY = 'later.lastOpened'
const MAX_AGE_MS = 12 * 60 * 60 * 1000

export function rememberOpened(id: string): void {
  localStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() }))
}

export function clearLastOpened(): void {
  localStorage.removeItem(KEY)
}

/** The last opened item id, if it was opened less than 12 hours ago. */
export function readLastOpened(): string | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const { id, at } = JSON.parse(raw) as { id?: unknown; at?: unknown }
    if (typeof id === 'string' && typeof at === 'number' && Date.now() - at < MAX_AGE_MS) return id
  } catch {
    // Corrupt value: fall through and clear it.
  }
  clearLastOpened()
  return null
}
