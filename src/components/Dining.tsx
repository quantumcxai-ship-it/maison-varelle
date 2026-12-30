import { useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import { venues } from '../data/content'
import { SlatCanvas, SlatPhoto } from './Slat'
import { Arrow, TextLink } from './Bits'
import { Img, imageUrl } from './Img'
import { Say } from './Motion'
import type { Layer } from '../lib/slat'
import { useMedia, useReducedMotion, useScrollProgress } from '../lib/hooks'
import { clamp, easeInOut, easeOut, lerp } from '../lib/ambient'

// Each card's start: sideways overshoot %, drop %, tilt. Fixed, so the arrival is always the same.
const from = [[26, 90, -9], [-24, 60, 8], [22, 90, -7]]

/** After Savarra's third scene: the title grows, the engraving draws in, and three rooms fly in tilted and settle. */
export function DiningScene() {
  const area = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const p = useRef(0)
  const flat = useMedia('(max-width: 820px), (max-height: 520px)'), reduced = useReducedMotion(), still = flat || reduced
  useScrollProgress(area, useCallback((v: number) => { p.current = v; pose(stage.current!, v) }, []), !still)
  return (
    <section ref={area} className={`why ${still ? 'is-still' : ''}`} aria-labelledby="why-title">
      <div ref={stage} className="why-stage">
        <SlatCanvas key={String(still)} ink="#29190c" make={() => {
          const tables: Layer = { src: imageUrl('lanterns', 1100), x: flat ? 0.42 : 0.6, y: flat ? 0 : 0.36, w: flat ? 0.62 : 0.4, h: flat ? 0.16 : 0.64, grid: flat ? [60, 90] : [130, 150], bp: 8, wp: 125, feather: [0.3, 0.25, 0, 0], draw: 0 }
          const court: Layer = { src: imageUrl('court-tables', 1100), x: -0.02, y: 0, w: 0.46, h: 0.44, grid: [150, 90], bp: 15, wp: 150, feather: [0, 0, 0.35, 0.3], draw: 0 }
          return { layers: flat ? [tables] : [tables, court], frame: () => {
            const r = area.current?.getBoundingClientRect(); if (!r) return
            const d = still ? clamp((innerHeight * 0.9 - r.top) / innerHeight) : clamp((innerHeight * 0.8 - r.top) / (innerHeight * 1.2))
            tables.draw = reduced ? 1 : d; court.draw = reduced ? 1 : d
          } }
        }} />
        <div className="why-frame">
          <Say id="why-title">{['Dinner is a', 'reason to stay']}</Say>
          {venues.map((v, i) => (
            <Link key={v.id} to={`/dining#${v.id}`} className={`why-card c${i + 1}`}>
              <Img name={v.image} sizes="(max-width: 820px) 90vw, 420px" alt="" />
              <span><strong>{v.name}</strong><em>{v.kind}</em></span><i><Arrow /></i>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
function pose(el: HTMLElement, v: number) {
  const area = el.parentElement!.getBoundingClientRect()
  const enter = clamp((innerHeight * 0.7 - area.top) / (innerHeight * 1.1))
  el.querySelector<HTMLElement>('h2')!.style.transform = `scale(${lerp(0.12, 1, easeInOut(enter)).toFixed(4)})`
  el.querySelectorAll<HTMLElement>('.why-card').forEach((c, i) => {
    const t = easeOut(clamp((v * 2.25 - i * 0.45) / 1)), [x, y, r] = from[i], k = 1 - t
    c.style.setProperty('--settle', easeInOut(clamp((t - 0.72) / 0.28)).toFixed(3))
    c.style.transform = `translate(${(innerWidth - c.offsetLeft * 0.6) * k}px, 0) translate(${x * k}%, ${y * k}%) rotate(${r * k}deg)`
  })
}

/** Wellness and celebrations: photographs that arrive as engravings. */
export function Quiet() {
  return (
    <>
      <section className="well" aria-labelledby="well-title">
        <SlatPhoto className="well-main" name="bath" ratio={1.6} sizes="(max-width: 820px) 100vw, 72vw" />
        <div className="well-copy">
          <Say id="well-title">The bath house keeps its own time</Say>
          <p>Heat, water, oil, rest. The pool is vaulted, the treatment list is short, and there are no clocks past the door.</p>
          <TextLink to="/experiences#wellness">Wellness at the house</TextLink>
        </div>
        <SlatPhoto className="well-side" name="treatment" ratio={1.35} sizes="(max-width: 820px) 60vw, 30vw" />
      </section>
      <section className="fete" aria-labelledby="fete-title">
        <SlatPhoto dark className="fete-photo" name="diyas" sizes="100vw" />
        <div className="fete-copy">
          <Say id="fete-title">{['One celebration', 'at a time']}</Say>
          <p>A ceremony on the lake steps, eighty at one table in the second court, or the whole house for as long as you like. We never host two on the same day.</p>
          <Link className="btn btn-line" to="/experiences#celebrations">Plan a celebration <Arrow /></Link>
        </div>
      </section>
    </>
  )
}
