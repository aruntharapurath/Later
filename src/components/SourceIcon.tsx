import type { Source } from '../lib/types'
import { IconCamera, IconLink, IconVideo } from './Icons'

export default function SourceIcon({ source, size = 12 }: { source: Source; size?: number }) {
  if (source === 'instagram') return <IconCamera size={size} />
  if (source === 'youtube' || source === 'youtube_short') return <IconVideo size={size} />
  return <IconLink size={size} />
}
