import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { rooms, type ImageName } from '../data/content'
import { clamp, easeInOut, frameLoop, span } from '../lib/ambient'
import { pictureFrame, RIM } from '../lib/frame'
import { useReducedMotion } from '../lib/hooks'
import { Img, imageData, imageUrl } from './Img'
import { Arrow } from './Bits'

// Each photograph and the place in it where the next one hangs: centre x, centre y, and the most width and height
// the whole frame may take, as fractions of the picture. Only walls that face the camera are used, clear of ceilings,
// doors and lamps, and at the size a real picture there would be. `light` is the colour of that wall's light.
const ring: { name: ImageName; room: number; title: string; line: string; wall: [number, number, number, number]; light: string }[] = [
  { name: 'daybed', room: 0, title: 'Sitting Area', line: 'Between tall shutters', wall: [0.517, 0.262, 0.112, 0.17], light: '#d9d2c8' },
  { name: 'bed-court', room: 0, title: 'Courtyard Room', line: 'Behind a deep verandah', wall: [0.499, 0.3, 0.05, 0.052], light: '#d8c9b2' },
  { name: 'sitting', room: 1, title: 'Sitting Room', line: 'Off the upper gallery', wall: [0.491, 0.2, 0.125, 0.15], light: '#e2c69a' },
  { name: 'hammam', room: 2, title: 'Hammam', line: 'Heat, then water', wall: [0.268, 0.385, 0.15, 0.22], light: '#c79a72' },
  { name: 'twin-vanity', room: 2, title: 'Garden Bathroom', line: 'Teak and lamplight', wall: [0.502, 0.156, 0.115, 0.12], light: '#dccfbd' },
  { name: 'salon', room: 3, title: 'The Salon', line: 'Seats fourteen', wall: [0.491, 0.276, 0.072, 0.07], light: '#e6c39c' },
  { name: 'royal-bed', room: 3, title: 'Royal Bedchamber', line: 'Behind marble columns', wall: [0.716, 0.308, 0.062, 0.12], light: '#9a6a52' },
]
const lines = [['Open the', 'shutters'], ['One long', 'line of sight'], ['A house inside', 'a garden'], ['The old rooms,', 'kept whole']]
const area = [48, 82, 120, 310]
const N = ring.length, STEPS = N - 1, at = (i: number) => ring[((i % N) + N) % N]
const smooth = (t: number) => t * t * (3 - 2 * t)
/** Scroll position to depth: each room is held for a moment before the approach begins. */
const depthAt = (t: number) => Math.floor(t) + smooth(span(t - Math.floor(t), 0.12, 0.96))

type Box = { x: number; y: number; w: number; h: number }
/** Covers a w by h stage with a picture, keeping its wall as near the middle as the picture allows. */
function cover(i: number, w: number, h: number): Box {
  const d = imageData(at(i).name), [cx, cy] = at(i).wall, s = Math.max(w / d.w, h / d.h), pw = d.w * s, ph = d.h * s
  return { x: clamp(w / 2 - cx * pw, w - pw, 0), y: clamp(h * 0.36 - cy * ph, h - ph, 0), w: pw, h: ph }
}
/** The picture inside the frame: always the shape of the stage, so it can grow into the next room without a cut. */
function opening(i: number, p: Box, ratio: number): Box {
  const [cx, cy, mw, mh] = at(i).wall, rim = 2 * RIM * Math.min(1, ratio)
  const h = Math.min((mw * p.w) / (ratio + rim), (mh * p.h) / (1 + rim)), w = h * ratio
  return { x: p.x + cx * p.w - w / 2, y: p.y + cy * p.h - h / 2, w, h }
}

/** After Aeris, as framed pictures: each room has the next one hanging on its wall, and scrolling walks up to it and in. */
export function Dive() {
  const section = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const ruler = useRef<HTMLElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const walk = useRef(0)
  const [k, setK] = useState(0)
  const reduced = useReducedMotion()
  const now = at(k), next = at(k + 1), room = rooms[now.room]

  useEffect(() => {
    const cv = canvas.current!, g = cv.getContext('2d', { alpha: false })!
    const pics = new Map<string, ImageBitmap | null>()
    let dirty = true, drawn = -1, shown = 0, T = -1
    const want = (i: number, big: boolean) => {
      const { name } = at(i), widths = imageData(name).widths, w = widths[big ? widths.length - 1 : 0], key = name + w
      if (pics.has(key)) return
      pics.set(key, null)
      // Decoded away from the main thread, so a large photograph never holds up a frame.
      fetch(imageUrl(name, w)).then((f) => f.blob()).then((f) => createImageBitmap(f)).then((b) => { pics.set(key, b); dirty = true }, () => pics.delete(key))
    }
    /** The smallest loaded copy that is still sharp at this size, so a small picture on a wall does not shimmer. */
    const best = (i: number, px: number) => { const { name } = at(i), have = imageData(name).widths.map((w) => pics.get(name + w)).filter((b) => !!b); return have.find((b) => b.width >= px) ?? have.at(-1) }

    /** Draws room i on a w by h stage. `see` is the part of the stage on screen, so deep zooms stay cheap. */
    const scene = (i: number, w: number, h: number, see: Box, depth: number, grown: number) => {
      const p = cover(i, w, h), img = best(i, p.w * grown)
      g.fillStyle = imageData(at(i).name).color; g.fillRect(see.x, see.y, see.w, see.h)
      if (img) {
        const x0 = Math.max(see.x, p.x), y0 = Math.max(see.y, p.y), x1 = Math.min(see.x + see.w, p.x + p.w), y1 = Math.min(see.y + see.h, p.y + p.h), r = img.width / p.w
        if (x1 > x0 && y1 > y0) g.drawImage(img, (x0 - p.x) * r, (y0 - p.y) * r, (x1 - x0) * r, (y1 - y0) * r, x0, y0, x1 - x0, y1 - y0)
      }
      if (depth === 0) return
      const o = opening(i, p, w / h), q = o.w / w
      pictureFrame(g, o, at(i).light, 1 - smooth(span(q * grown, 0.2, 0.85)), () => {
        g.translate(o.x, o.y); g.scale(q, q); scene(i + 1, w, h, { x: 0, y: 0, w, h }, depth - 1, q * grown)
      })
    }
    const draw = () => {
      const W = cv.width, H = cv.height, i = Math.floor(T), f = T - i
      // The stage is the screen, widened on tall phones and deepened on very wide ones, so frames keep a natural shape. What a wide screen cuts comes off the floor, not the pictures.
      const ratio = clamp(W / H, 0.8, 1.6), w = Math.max(W, H * ratio), h = w / ratio
      const o = opening(i, cover(i, w, h), ratio), Z = w / o.w, s = Z ** f, fx = (o.x * Z) / (Z - 1), fy = (o.y * Z) / (Z - 1)
      const tx = (W - w) / 2 + fx * (1 - s), ty = (H - h) * 0.05 + fy * (1 - s)
      g.imageSmoothingQuality = 'high'; g.setTransform(s, 0, 0, s, tx, ty)
      scene(i, w, h, { x: -tx / s, y: -ty / s, w: W / s, h: H / s }, 2, s)
      g.setTransform(1, 0, 0, 1, 0, 0)
    }

    const stop = frameLoop(cv, (dt) => {
      const dpr = Math.min(2, devicePixelRatio), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr)
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; dirty = true }
      const r = section.current!.getBoundingClientRect(), t = clamp(-r.top / Math.max(1, r.height - innerHeight)) * STEPS
      // Only scrolling moves this. The short lag takes the notches out of a mouse wheel.
      const goal = reduced ? Math.round(t) : depthAt(t)
      T = reduced || T < 0 || Math.abs(goal - T) < 5e-4 ? goal : T + (goal - T) * (1 - Math.exp(-dt / 0.09))
      if (!dirty && T === drawn) return
      const i = Math.floor(T); for (let n = 0; n < 3; n++) want(i + n, false); for (let n = 0; n < 2; n++) want(i + n, true)
      draw(); drawn = T; dirty = false
      const front = Math.min(STEPS, Math.floor(T + 0.35)); if (front !== shown) { shown = front; setK(front) }
      const size = area[at(front).room] + (area[at(Math.min(STEPS, front + 1)).room] - area[at(front).room]) * easeInOut(clamp((T + 0.35 - front - 0.6) / 0.4))
      count.current!.textContent = String(Math.round(size)); ruler.current!.style.bottom = `${(size / 320) * 100}%`
    }, '10% 0px')
    return stop
  }, [reduced])

  /** The buttons scroll the page to a room, so the page and the picture never disagree. Any input from the visitor takes over. */
  const go = (i: number) => {
    const el = section.current!, r = el.getBoundingClientRect(), from = scrollY, to = from + r.top + (i / STEPS) * (r.height - innerHeight)
    cancelAnimationFrame(walk.current)
    if (reduced) return scrollTo({ top: to, behavior: 'instant' })
    const ms = Math.min(2600, 1100 + Math.abs(to - from) * 0.35), start = performance.now()
    let set = from
    const halt = () => { cancelAnimationFrame(walk.current); inputs.forEach((n) => removeEventListener(n, halt)) }
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown']
    inputs.forEach((n) => addEventListener(n, halt, { passive: true }))
    const step = (t: number) => {
      // A scrollbar drag sends no input event, only a position we did not set.
      if (Math.abs(scrollY - set) > 3) return halt()
      const p = clamp((t - start) / ms); scrollTo({ top: from + (to - from) * smooth(p), behavior: 'instant' }); set = scrollY
      if (p < 1) walk.current = requestAnimationFrame(step); else halt()
    }
    walk.current = requestAnimationFrame(step)
  }
  useEffect(() => () => cancelAnimationFrame(walk.current), [])
  return (
    <section ref={section} className="dive" aria-labelledby="dive-title">
      <h2 id="dive-title" className="sr-only">Rooms and suites</h2>
      <div className="dive-stage">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="dive-shade" />
        <div className="dive-copy">
          <p className="dive-label" key={`l${now.room}`}>{room.name}</p>
          <p className="dive-title" key={now.room}>{lines[now.room].map((l) => <span key={l}><b>{l}</b></span>)}</p>
          <ul aria-label="Go to a room">{rooms.map((r, i) => <li key={r.slug}><button aria-current={i === now.room} onClick={() => go(ring.findIndex((p) => p.room === i))}>{r.name}</button></li>)}</ul>
        </div>
        <div className="dive-cards">
          <button className="dive-card" onClick={() => go((k + 1) % N)}>
            <Img name={next.name} sizes="110px" alt="" /><span key={next.name}><small>Next</small><strong>{next.title}</strong><em>{next.line}</em></span><i><Arrow /></i>
          </button>
          <Link className="dive-card is-size" to={`/stay/${room.slug}`}>
            <b aria-hidden="true"><span ref={count}>48</span><small>sq m</small></b><em>See the {room.name}</em>
          </Link>
        </div>
        <div className="dive-ruler" aria-hidden="true">{[0, 80, 160, 240, 320].map((n) => <span key={n} style={{ bottom: `${n / 3.2}%` }}>{n}</span>)}<i ref={ruler as React.RefObject<HTMLElement>} /></div>
      </div>
    </section>
  )
}
