/** A link you just marked done here, and how to take that back. */
export interface Ticked {
  id: string
  undo: () => void
}

let listener: ((t: Ticked) => void) | null = null

/** Called wherever a link is marked done. Only the Christmas theme listens. */
export const ticked = (t: Ticked): void => listener?.(t)

export function onTicked(listen: (t: Ticked) => void): () => void {
  listener = listen
  return () => {
    if (listener === listen) listener = null
  }
}
