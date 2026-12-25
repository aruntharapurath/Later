import { useEffect, useState } from 'react'

/** True after a short wait: a board or group you just joined can take a moment to arrive. */
export function useMoment(): boolean {
  const [over, setOver] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setOver(true), 2500)
    return () => window.clearTimeout(timer)
  }, [])
  return over
}
