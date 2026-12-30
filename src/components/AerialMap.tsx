import { useEffect, useRef, useState } from 'react'
import type { Aerial } from '../lib/aerial'
import { useReducedMotion } from '../lib/hooks'

const folder = `${import.meta.env.BASE_URL}map`
type Props = { names: string[]; hover: number | null; pick: number | null; leaving: boolean; onPick: (i: number) => void; onHover: (i: number | null) => void }

/** The hotel from the air, in rendered views you can turn and fly between. The panel's buttons do everything the map does, so it is a picture to assistive technology. */
export function AerialMap({ names, hover, pick, leaving, onPick, onHover }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const marks = useRef<(HTMLElement | null)[]>([])
  const map = useRef<Aerial | null>(null)
  const call = useRef({ onPick, onHover, hover, pick })
  const [near, setNear] = useState(false)
  const [ready, setReady] = useState<boolean | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => { call.current = { onPick, onHover, hover, pick } })

  useEffect(() => {
    let off = false
    // The map is fetched only once the section is getting close.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect(); setNear(true)
      import('../lib/aerial').then(async ({ aerial }) => {
        if (off || !canvas.current) return
        const made = await aerial(canvas.current, marks.current, reduced, (i) => call.current.onPick(i), (i) => call.current.onHover(i), () => off)
        if (off) return made?.stop()
        map.current = made
        map.current?.set(call.current.hover, call.current.pick); setReady(made !== null)
      }).catch(() => { if (!off) setReady(false) })
    }, { rootMargin: '900px 0px' })
    io.observe(box.current!)
    return () => { off = true; io.disconnect(); map.current?.stop(); map.current = null }
  }, [reduced])
  useEffect(() => { map.current?.set(hover, pick) }, [hover, pick, ready])
  useEffect(() => { if (leaving) map.current?.dive() }, [leaving])

  const shown = hover ?? pick
  return (
    <div ref={box} className={`aerial ${ready ? 'is-ready' : ready === false ? 'is-still' : ''} ${leaving ? 'is-leaving' : ''}`} role="img" aria-label="Aerial view of the hotel: four courts under domed roofs, a walled garden to the east, a lake to the west and hills behind">
      
      {/* The same picture the map opens on holds the place until it is ready, or for good if it cannot load. */}
      {near && <picture><source media="(max-width: 899px) and (orientation: portrait)" srcSet={`${folder}/tall/still-0.webp`} /><img src={`${folder}/wide/still-0.webp`} alt="" /></picture>}
      <canvas key={String(reduced)} ref={canvas} />
      <div className="tour-shade" />
      {names.map((name, i) => (
        <div key={name} ref={(e) => { marks.current[i] = e }} className={`mark ${shown === i ? 'is-on' : ''} ${pick === i ? 'is-pinned' : ''}`}>
          {pick === i
            ? <div className="pin"><i /><svg viewBox="0 0 38 52" width="38" height="52"><path d="M19 51C8 34 1 28 1 18a18 18 0 0 1 36 0c0 10-7 16-18 33Z" /><circle cx="19" cy="18" r="6" /></svg><span><small>Your way in</small>{name}</span></div>
            : <b>{name}</b>}
        </div>
      ))}
    </div>
  )
}
