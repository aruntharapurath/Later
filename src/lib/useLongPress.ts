import { useRef, type MouseEvent, type PointerEvent } from 'react'

const HOLD_MS = 500
const MOVE_TOLERANCE = 10

/**
 * Long-press (touch or mouse hold) and right-click on an element, ignoring presses that start
 * on its own buttons and links. Scrolling or moving cancels the hold.
 */
export function useLongPress(onLongPress: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const cancel = () => {
    window.clearTimeout(timer.current)
    start.current = null
  }

  const onInteractive = (target: EventTarget) => target instanceof Element && !!target.closest('a, button, input, textarea, select')

  return {
    onPointerDown: (e: PointerEvent) => {
      fired.current = false
      if (e.button !== 0 || onInteractive(e.target)) return
      start.current = { x: e.clientX, y: e.clientY }
      timer.current = window.setTimeout(() => {
        fired.current = true
        start.current = null
        navigator.vibrate?.(10)
        onLongPress()
      }, HOLD_MS)
    },
    onPointerMove: (e: PointerEvent) => {
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > MOVE_TOLERANCE) cancel()
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e: MouseEvent) => {
      if (onInteractive(e.target)) return
      e.preventDefault()
      if (!fired.current) onLongPress()
    },
    // Swallow the click that ends a long-press.
    onClickCapture: (e: MouseEvent) => {
      if (fired.current) {
        e.preventDefault()
        e.stopPropagation()
        fired.current = false
      }
    },
  }
}
