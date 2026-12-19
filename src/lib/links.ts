import type { Source } from './types'

const TRACKING_PARAMS = [/^utm_/i, /^igsh/i, /^si$/i, /^fbclid$/i, /^gclid$/i, /^mc_(cid|eid)$/i, /^feature$/i, /^_ga$/i]

/** First http(s) link found in a block of shared text. */
export function extractUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s<>"']+/i)
  return match ? match[0].replace(/[).,;:!?]+$/, '') : null
}

function parse(raw: string): URL | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname.includes('.')) return null
    return url
  } catch {
    return null
  }
}

/** Normalised link with tracking parameters removed, or null if it isn't a web link. */
export function normalizeUrl(raw: string): string | null {
  const url = parse(raw)
  if (!url) return null
  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAMS.some((re) => re.test(key))) url.searchParams.delete(key)
  }
  return url.toString()
}

export function detectSource(raw: string): Source {
  const url = parse(raw)
  if (!url) return 'other'
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '')
  if (host === 'instagram.com' || host.endsWith('.instagram.com')) return 'instagram'
  if (host === 'youtu.be') return 'youtube'
  if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
    return url.pathname.startsWith('/shorts/') ? 'youtube_short' : 'youtube'
  }
  return 'other'
}

/** Short readable form of a link, used when an item has no title. */
export function shortUrl(raw: string): string {
  const url = parse(raw)
  if (!url) return raw
  const text = url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/$/, '')
  return text.length > 42 ? `${text.slice(0, 41)}…` : text
}
