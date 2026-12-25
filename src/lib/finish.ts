/** A link you just marked done here, and how to take that back. */
export interface Ticked {
  id: string
  undo: () => void
}

const listeners = new Set<(t: Ticked) => void>()

/** Called wherever a link is marked done. The Christmas theme and boards together listen. */
export const ticked = (t: Ticked): void => listeners.forEach((listen) => listen(t))

export function onTicked(listen: (t: Ticked) => void): () => void {
  listeners.add(listen)
  return () => {
    listeners.delete(listen)
  }
}
