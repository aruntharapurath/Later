import { HOSTING_DOMAINS } from '../firebase'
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

const INSTAGRAM_KINDS = ['reel', 'reels', 'p', 'tv']

/**
 * Key that is equal for two links to the same thing, used for the duplicate check:
 * youtu.be/ID, youtube.com/watch?v=ID and youtube.com/shorts/ID all match, and so do
 * Instagram /reel/ID and /username/reel/ID.
 */
export function linkKey(raw: string): string {
  const url = parse(normalizeUrl(raw) ?? raw)
  if (!url) return raw.trim()
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '')
  const parts = url.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be' && parts[0]) return `youtube:${parts[0]}`
  if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
    const v = url.searchParams.get('v')
    if (v) return `youtube:${v}`
    if (['shorts', 'live', 'embed'].includes(parts[0]) && parts[1]) return `youtube:${parts[1]}`
  }
  if (host === 'instagram.com') {
    const i = parts.findIndex((p) => INSTAGRAM_KINDS.includes(p))
    if (i >= 0 && parts[i + 1]) return `instagram:${parts[i + 1]}`
  }
  return `${host}${url.pathname.replace(/\/+$/, '')}${url.search}`
}

/** youtube:// link that opens the YouTube app on iOS, or null for non-YouTube links. */
export function youtubeAppUrl(raw: string): string | null {
  const key = linkKey(raw)
  if (!key.startsWith('youtube:')) return null
  const id = encodeURIComponent(key.slice('youtube:'.length))
  return detectSource(raw) === 'youtube_short'
    ? `youtube://www.youtube.com/shorts/${id}`
    : `youtube://www.youtube.com/watch?v=${id}`
}

/** Title shared by another app, minus boilerplate such as Watch "…" on YouTube. */
export function cleanSharedTitle(title: string, url: string): string {
  const t = title.trim()
  if (!t || t === url || extractUrl(t)) return ''
  const youtube = t.match(/^Watch\s+["“](.+)["”]\s+on YouTube$/i)
  return (youtube ? youtube[1] : t).trim()
}

/** Short readable form of a link, used when an item has no title. */
export function shortUrl(raw: string): string {
  const url = parse(raw)
  if (!url) return raw
  const text = url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/$/, '') + url.search
  return text.length > 42 ? `${text.slice(0, 41)}…` : text
}

/** A link to send to someone. Always the short address, even when sent from the old one. */
export const publicUrl = (path: string): string => {
  const { hostname, origin } = window.location
  return `${HOSTING_DOMAINS.includes(hostname) ? `https://${HOSTING_DOMAINS[0]}` : origin}${path}`
}
