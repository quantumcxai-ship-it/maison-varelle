import { useEffect, useRef } from 'react'
import type { ImageName } from '../data/content'
import { Img, imageData } from './Img'

type Item = { name: ImageName; caption?: string }
type Props = { items: Item[]; index: number | null; onIndex: (i: number | null) => void }

/** Built on <dialog>, which supplies the focus trap, Escape and return of focus. */
export function Lightbox({ items, index, onIndex }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const startX = useRef<number | null>(null)
  const open = index !== null
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    document.documentElement.classList.toggle('no-scroll', open)
    return () => document.documentElement.classList.remove('no-scroll')
  }, [open])
  const step = (n: number) => index !== null && onIndex((index + n + items.length) % items.length)
  const item = index === null ? null : items[index]
  return (
    <dialog ref={ref} className="lightbox" aria-label="Photograph viewer" onClose={() => onIndex(null)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}
      onPointerDown={(e) => { startX.current = e.clientX }}
      onPointerUp={(e) => {
        const dx = startX.current === null ? 0 : e.clientX - startX.current
        startX.current = null
        if (e.pointerType !== 'mouse' && Math.abs(dx) > 48) step(dx < 0 ? 1 : -1)
      }}>
      {item && index !== null && (
        <>
          <figure>
            <Img key={item.name} name={item.name} sizes="92vw" eager />
            <figcaption aria-live="polite"><span>{item.caption ?? imageData(item.name).alt}</span><span>{index + 1} of {items.length}</span></figcaption>
          </figure>
          <button className="lb-close" onClick={() => onIndex(null)}>Close</button>
          <button className="lb-prev" onClick={() => step(-1)} aria-label="Previous photograph"><svg viewBox="0 0 12 24" width="12" height="24"><path d="M11 1 1 12l10 11" fill="none" stroke="currentColor" /></svg></button>
          <button className="lb-next" onClick={() => step(1)} aria-label="Next photograph"><svg viewBox="0 0 12 24" width="12" height="24"><path d="m1 1 10 11L1 23" fill="none" stroke="currentColor" /></svg></button>
        </>
      )}
    </dialog>
  )
}
