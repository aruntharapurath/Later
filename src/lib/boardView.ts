// How each board was last viewed (Group by tag, open sections). Kept on this device only.
const key = (boardId: string) => `later.boardView.${boardId}`

export interface BoardView {
  grouped: boolean
  /** Open section ids, or null until a section is first opened or closed. */
  open: string[] | null
}

export function readBoardView(boardId: string): BoardView {
  try {
    const v = JSON.parse(localStorage.getItem(key(boardId)) ?? '{}') as Partial<BoardView>
    return { grouped: v.grouped === true, open: Array.isArray(v.open) ? v.open.filter((id) => typeof id === 'string') : null }
  } catch {
    return { grouped: false, open: null }
  }
}

export const saveBoardView = (boardId: string, view: BoardView) => localStorage.setItem(key(boardId), JSON.stringify(view))
