import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SlatCanvas } from './Slat'
import { Arrow } from './Bits'
import { Say } from './Motion'
import { flock, type Layer } from '../lib/slat'
import { useMedia, useReducedMotion, useScrollProgress } from '../lib/hooks'
import { ambientOn, clamp, easeOut, span } from '../lib/ambient'
import { imageUrl } from './Img'

const base = import.meta.env.BASE_URL
// The built homepage ships its first screen as HTML. If its photographs have arrived, carry on without a fade.
const shell = [...document.querySelectorAll<HTMLImageElement>('.is-shell img')]
// How far the headline in that HTML has already risen, so it does not start again.
let said = Number(document.querySelector('.hero h1 .w > i')?.getAnimations()[0]?.currentTime ?? 0)
const painted = shell.length > 0 && shell.every((i) => i.complete && i.naturalWidth > 0)
// name, how far the layer slides against the light (Qasr's opposing layers)
const depth = [['sky', -0.11], ['wall', 0.018], ['pavilion', 0.062]] as const

const Stack = ({ lit }: { lit?: boolean }) => (
  <div className={lit ? 'qasr-lit' : 'qasr-dark'}>
    {depth.map(([n, k]) => (
      <div key={n} className={`L ${n}`} data-k={k}>
        <img src={`${base}images/qasr-${n}-1440.webp`} srcSet={`${base}images/qasr-${n}-1440.webp 1440w, ${base}images/qasr-${n}-2560.webp 2560w`} sizes="(max-width: 820px) 720px, (max-aspect-ratio: 16/10) 176vh, 112vw" width={2930} height={1723} alt="" draggable={false} />
      </div>
    ))}
  </div>
)

/** The wordmark, drawn into a texture and rendered as fine upright lines, after Savarra. */
function wordmark(text: string) {
  const c = document.createElement('canvas'); c.width = 2400; c.height = 440
  const g = c.getContext('2d')!
  g.fillStyle = '#000'; g.fillRect(0, 0, 2400, 440); g.fillStyle = g.strokeStyle = '#fff'
  g.font = "400 400px 'Libre Caslon Display'"
  const k = 2380 / g.measureText(text).width, box = g.measureText(text)
  g.setTransform(k, 0, 0, 424 / box.actualBoundingBoxAscent, 10, 432)
  // Thicken the hairlines so every stroke survives as line work.
  g.lineWidth = innerWidth < 820 ? 9 : 5; g.fillText(text, 0, 0); g.strokeText(text, 0, 0)
  return c
}

export function Hero() {
  const area = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const hover = useMedia('(hover: hover)')
  const scroll = useRef(0)
  const [ready, setReady] = useState(painted)
  // The three layers appear together. Everything else on the page waits for them.
  useEffect(() => { void Promise.allSettled([...stage.current!.querySelectorAll('img')].map((i) => i.decode())).then(() => setReady(true)) }, [])
  const home = useRef(() => {})
  const [risen] = useState(said)
  useEffect(() => { said = 0 }, [])

  // The lantern: light follows the pointer, layers lag behind the light.
  useEffect(() => {
    const el = stage.current!
    const layers = Array.from(el.querySelectorAll<HTMLElement>('.L'))
    const pos = { x: 0.5, y: 0.56 }, to = { ...pos }; let par = 0, raf = 0, last = 0
    const paint = () => {
      el.style.setProperty('--mx', `${(pos.x * 100).toFixed(2)}%`); el.style.setProperty('--my', `${(pos.y * 100).toFixed(2)}%`)
      for (const l of layers) l.style.transform = `translate3d(${(par * Number(l.dataset.k) * 100).toFixed(3)}vw,0,0)`
    }
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.13), kp = 1 - Math.exp(-dt / 0.18)
      pos.x += (to.x - pos.x) * k; pos.y += (to.y - pos.y) * k
      par = reduced ? 0 : par + (pos.x - 0.5 - par) * kp
      paint()
      raf = Math.abs(to.x - pos.x) + Math.abs(to.y - pos.y) + (reduced ? 0 : Math.abs(pos.x - 0.5 - par)) > 0.0005 ? requestAnimationFrame(tick) : 0
    }
    const move = (e: PointerEvent) => {
      if (scroll.current > 0.3) return
      const r = el.getBoundingClientRect(); to.x = (e.clientX - r.left) / r.width; to.y = (e.clientY - r.top) / r.height
      el.classList.toggle('has-orb', e.pointerType === 'mouse'); el.style.setProperty('--ox', `${e.clientX - r.left}px`); el.style.setProperty('--oy', `${e.clientY - r.top}px`)
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
    }
    // As the hero shrinks away the light returns to the pavilion.
    home.current = () => { if (to.x === 0.5 && to.y === 0.56) return; to.x = 0.5; to.y = 0.56; el.classList.remove('has-orb'); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    const leave = () => el.classList.remove('has-orb')
    paint(); el.addEventListener('pointermove', move, { passive: true }); el.addEventListener('pointerdown', move, { passive: true }); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerdown', move); el.removeEventListener('pointerleave', leave) }
  }, [reduced])

  // Savarra: the hero shrinks into a small window over the sand.
  useScrollProgress(area, useCallback((p: number) => {
    scroll.current = p
    if (p > 0.3) home.current()
    const el = stage.current!, a = span(p, 0, 0.34), b = easeOut(span(p, 0.32, 1))
    area.current!.style.setProperty('--b', b.toFixed(4))
    el.style.transform = `scale(${1 - 0.66 * b})`
    const copy = el.querySelector<HTMLElement>('.hero-over')!
    copy.style.transform = `translateY(${-28 * a}%) scale(${1 - 0.4 * a})`; copy.style.opacity = String(1 - a); copy.style.visibility = a >= 1 ? 'hidden' : ''
  }, []), !reduced)

  return (
    <section ref={area} className={`hero-area ${reduced ? 'is-still' : ''}`} aria-labelledby="hero-title">
      {!reduced && ready && <SlatCanvas className="sand-scene is-back" ink="#211b17" make={() => {
        const l: Layer = { src: imageUrl('ridge', 640), x: 0, y: 0.3, w: 1, h: 0.7, grid: innerWidth < 820 ? [70, 70] : [150, 100], bp: 0, wp: 235, gamma: 0.75, feather: [0, 0.25, 0, 0] }
        return { layers: [l] }
      }} />}
      <div className="hero-pin">
        <div ref={stage} className={`hero ${hover ? 'has-hover' : ''}`}>
          <div className={`qasr ${painted ? 'is-shell' : ready ? 'is-ready' : ''}`} aria-hidden="true"><Stack /><Stack lit /></div>
          <i className="orb" aria-hidden="true" />
          <div className="hero-over">
            <SlatCanvas className="hero-mark" ink="#f5f0e8" make={() => {
              const layer: Layer = { src: '', x: 0, y: 0, w: 1, h: 1, grid: [1, 1], bp: 345, wp: 40, draw: 0 }
              const layers: Layer[] = []; let t = 0
              void document.fonts.load("400 100px 'Libre Caslon Display'").then(() => { Object.assign(layer, { src: wordmark('VARELLE'), grid: innerWidth < 820 ? [118, 110] : [330, 200] }); (layer as { img?: unknown }).img = layer.src; layers.push(layer) })
              return { layers, frame: (dt) => { if (layers.length) { t += dt; layer.draw = ambientOn() || t < 2 ? clamp(easeOut(clamp((t - 0.3) / 1.6))) : 1 } } }
            }} />
            <div className="hero-row" style={{ '--said': `${risen}ms` } as React.CSSProperties}>
              <Say as="h1" id="hero-title">A place apart from the ordinary</Say>
              <Link className="btn btn-sand" to="/walk">Explore the Hotel <Arrow /></Link>
            </div>
          </div>
        </div>
      </div>
      {!reduced && ready && <SlatCanvas className="sand-scene is-front" ink="#211b17" make={() => {
        const small = innerWidth < 820, birds = flock()
        const jetty: Layer = { src: imageUrl('jetty', 640), x: small ? -0.35 : 0, y: 0.42, w: small ? 1.7 : 1, h: 0.58, grid: small ? [130, 150] : [260, 190], bp: 6, wp: 150, gamma: 0.9, feather: [0, 0.16, 0, 0], melt: 0.16 }
        const fly: Layer = { src: birds.canvas, x: -0.4, y: 0.2, w: small ? 0.6 : 0.3, ratio: 2, grid: [110, 60], bp: 200, wp: 40, live: true }
        let t = 0
        return { layers: [jetty, fly], frame: (dt, now) => { if (!ambientOn()) return; birds.paint(now); t = (t + dt) % 11; fly.x = -0.4 + t / 7.5 } }
      }} />}
    </section>
  )
}

const quote = 'Between the desert and the lake there is a house of four courts. We have kept its proportions, its shade and its silence, and changed almost everything else.'

/** The quote lights letter by letter as it is read down the page, beside an engraved balcony. */
export function Prologue() {
  const ref = useRef<HTMLElement>(null)
  const letters = useRef<HTMLParagraphElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const all = Array.from(letters.current!.querySelectorAll<HTMLElement>('i')); let raf = 0
    const read = () => {
      raf = 0
      const r = letters.current!.getBoundingClientRect(), p = clamp((innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.32))
      all.forEach((c, i) => { c.style.opacity = String(0.22 + 0.78 * clamp(p * (all.length + 24) / 24 - i / 24)) })
    }
    const queue = () => { raf ||= requestAnimationFrame(read) }
    read(); addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', queue); removeEventListener('resize', queue) }
  }, [reduced])
  return (
    <section ref={ref} className="prologue" aria-label="Introduction">
      <SlatCanvas ink="#f0e2d4" make={() => {
        const small = innerWidth < 820, birds = flock()
        const main: Layer = small
          ? { src: imageUrl('jharokha', 640), x: -0.2, y: 0.5, w: 1.4, h: 0.5, grid: [120, 80], bp: 225, wp: 45, feather: [0.05, 0.2, 0.05, 0.12], draw: 0 }
          : { src: imageUrl('jharokha', 1100), x: -0.04, y: 0.04, w: 0.6, h: 0.94, grid: [150, 130], bp: 225, wp: 45, feather: [0.02, 0.12, 0.3, 0.14], draw: 0 }
        const fly: Layer = { src: birds.canvas, x: 1, y: small ? 0.42 : 0.66, w: small ? 0.5 : 0.2, ratio: 2, grid: [110, 60], bp: 200, wp: 40, flipX: true, live: true }
        let t = 0, seen = 0
        return { layers: [main, fly], frame: (dt, now) => {
          const top = ref.current?.getBoundingClientRect().top ?? 0
          if (top < innerHeight * 0.75) seen += dt
          main.draw = reduced ? 1 : clamp(seen / 2.2)
          if (ambientOn()) { birds.paint(now + 3); t = (t + dt) % 12; fly.x = 1.05 - t / 8 }
        } }
      }} />
      <div className="prologue-copy">
        <p className="sr-only">{quote}</p>
        <p ref={letters} aria-hidden="true">{quote.split(' ').map((w, k) => <span key={k}>{[...w].map((c, i) => <i key={i}>{c}</i>)}</span>).flatMap((w) => [w, ' '])}</p>
        <Link className="text-link" to="/about"><span>Read the story of the house</span><Arrow /></Link>
      </div>
    </section>
  )
}
