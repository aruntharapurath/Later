import { useEffect, useState } from 'react'

/** iPhone or iPad (iPadOS reports itself as a Mac with touch). */
export function isIOS(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

/** True while the browser reports a network connection. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

// Device-only preference: the YouTube app trick only matters on the iPhone it was set on.
const YOUTUBE_APP_KEY = 'later.openYouTubeApp'
export const getOpenYouTubeApp = () => localStorage.getItem(YOUTUBE_APP_KEY) === '1'
export const setOpenYouTubeApp = (on: boolean) =>
  on ? localStorage.setItem(YOUTUBE_APP_KEY, '1') : localStorage.removeItem(YOUTUBE_APP_KEY)
