import { useState } from 'react'
import { shortUrl } from '../lib/links'
import { sharedSource, type SharedContent } from '../lib/share'
import { tagsByUse } from '../lib/tags'
import { SOURCE_LABEL } from '../lib/types'
import { IconArrow } from './Icons'
import SourceIcon from './SourceIcon'
import TagLabels from './TagLabels'

/** A shared board's tag chips and links, view only. */
export default function SharedLinks({ board }: { board: SharedContent }) {
  const [tagId, setTagId] = useState<string | null>(null)
  const { links } = board
  const tags = tagsByUse(board, links).filter((t) => links.some((l) => l.tagIds.includes(t.id)))
  const visible = tagId ? links.filter((l) => l.tagIds.includes(tagId)) : links

  return (
    <>
      {tags.length > 0 && (
        <div className="tag-scroll" role="group" aria-label="Filter by tag">
          {[{ id: null, name: 'All' }, ...tags].map((t) => (
            <button key={t.id ?? 'all'} type="button" aria-pressed={tagId === t.id} className={tagId === t.id ? 'chip chip-sm ink' : 'chip chip-sm knob'} onClick={() => setTagId(tagId === t.id ? null : t.id)}>
              {t.name} <span className="chip-count">{t.id ? links.filter((l) => l.tagIds.includes(t.id!)).length : links.length}</span>
            </button>
          ))}
        </div>
      )}
      <section className="item-list" aria-label="Links">
        {visible.map((link, i) => {
          const title = link.title || shortUrl(link.url)
          const source = sharedSource(link)
          return (
            <article key={`${i} ${link.url}`} className="item raise item-plain">
              <div className="item-body">
                <p className="item-meta">
                  <SourceIcon source={source} />
                  <span>{SOURCE_LABEL[source]}</span>
                </p>
                <h2 className="item-title">{title}</h2>
                {link.note && <p className="item-note">{link.note}</p>}
                <TagLabels item={link} board={board} />
              </div>
              <a className="round-btn ink" href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`Open “${title}”`}>
                <IconArrow size={18} />
              </a>
            </article>
          )
        })}
      </section>
    </>
  )
}
