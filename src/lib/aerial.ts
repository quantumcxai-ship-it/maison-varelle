import { clamp, frameLoop, lerp } from './ambient'

/**
 * The aerial map: photographic renders of the hotel, made offline. At rest it shows a still; dragging steps
 * through 61 views of a slow circle; choosing a place plays a short flight. Pins and walks are drawn on top
 * with the same cameras the pictures were made with, so they stay on their spot throughout.
 */
type V = [number, number, number]
type Shape = 'wide' | 'tall'
/** Rows that give x, y and depth on screen for a point in metres (x east, y up, z south). */
type Cam = number[]
type Data = { size: [number, number]; cams: Record<string, Cam[]>; walks: V[][]; seen: string[][] }
export type Aerial = { set: (hover: number | null, pick: number | null) => void; dive: () => void; stop: () => void }

/** Where each way in stands, the middle of its wing, and how far the wing reaches. */
const spots: { pin: V; mid: V; reach: [number, number] }[] = [
  { pin: [0, 1, 15], mid: [0, 3, 18], reach: [31, 30] },
  { pin: [0, 26, -38], mid: [0, 8, -24], reach: [33, 27] },
  { pin: [59, 1.5, 27], mid: [59, 2, 2], reach: [34, 44] },
  { pin: [-62, 1.5, 20], mid: [-54, 3, 4], reach: [31, 38] },
]
const base = `${import.meta.env.BASE_URL}map/`
export const shapeFor = (w: number, h: number): Shape => (w < 900 && h > w ? 'tall' : 'wide')
/** Which part of the picture to keep when the screen is a different shape, in percent, as in object-position. */
const keep = (shape: Shape, at: number | null): [number, number] => (shape === 'tall' ? [50, 34] : at === null ? [60, 58] : [75, 50])
const MID = 30, LIMIT = 30

export async function aerial(canvas: HTMLCanvasElement, markers: (HTMLElement | null)[], still: boolean, onPick: (i: number) => void, onHover: (i: number | null) => void, gone: () => boolean): Promise<Aerial | null> {
  const g = canvas.getContext('2d', { alpha: false })
  if (!g) return null
  const thrifty = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true
  let shape = shapeFor(canvas.clientWidth, canvas.clientHeight), data: Data
  const abort = new AbortController()
  const bitmap = async (path: string) => { const r = await fetch(base + path, { signal: abort.signal }); if (!r.ok) throw new Error(path); return createImageBitmap(await r.blob()) }

  // Stills, turning views and flights, each fetched once per screen shape.
  let stills = new Map<number, ImageBitmap>(), files = new Map<number, Blob>(), views = new Map<number, ImageBitmap>(), films = new Map<string, HTMLVideoElement>(), waiting = new Set<string>()
  const once = (key: string, job: () => Promise<void>) => { if (waiting.has(key)) return; waiting.add(key); const s = shape; job().catch(() => { if (s === shape) waiting.delete(key) }) }
  const getStill = (k: number) => once(`s${k}`, async () => { const s = shape, b = await bitmap(`${s}/still-${k}.webp`); if (s === shape) { stills.set(k, b); dirty = true } else b.close() })
  const getView = (k: number) => once(`v${k}`, async () => { const s = shape, r = await fetch(`${base}${s}/turn/${String(k).padStart(3, '0')}.webp`, { signal: abort.signal }); if (!r.ok) throw new Error(); const b = await r.blob(); if (s === shape) files.set(k, b) })
  const decode = (k: number) => { const f = files.get(k); if (!f || views.has(k)) return; once(`d${k}`, async () => { const s = shape, b = await createImageBitmap(f); waiting.delete(`d${k}`); if (s !== shape) return b.close(); views.set(k, b); dirty = true
    // Only the views around the current one stay decoded.
    for (const [n, old] of views) if (views.size > 16 && old !== shown && old !== under?.pic && Math.abs(n - (turn + MID)) > 7) { old.close(); views.delete(n) } }) }
  const film = (name: string) => {
    let v = films.get(name)
    if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = `${base}${shape}/${name}.mp4`; v.load(); films.set(name, v) }
    return v
  }
  const clear = () => { for (const m of [stills, views]) for (const b of m.values()) b.close(); for (const v of films.values()) { v.removeAttribute('src'); v.load() } stills = new Map(); files = new Map(); views = new Map(); films = new Map(); waiting = new Set() }
  const open = async (s: Shape) => { const r = await fetch(`${base}${s}/cams.json`, { signal: abort.signal }); if (!r.ok) throw new Error('cams'); return (await r.json()) as Data }

  let hover: number | null = null, pick: number | null = null, at: number | null = null, dirty = true, diving = false, sunk = 0
  let turn = 0, spin = 0, drag: number | null = null, moved = 0, asked = 0
  let clip: { film: HTMLVideoElement; cams: Cam[]; from: number | null; to: number | null; t: number; down: boolean } | null = null
  /** The picture being replaced, while the next one fades in over it. */
  let under: { pic: CanvasImageSource; fade: number } | null = null, shown: CanvasImageSource | null = null
  let cam: Cam = [], walked = [0, 0, 0, 0], some = 0, lit = 0, box = [0, 0, 1, 1]

  try { data = await open(shape); getStill(0); await new Promise<void>((ok, no) => { const t0 = performance.now(), look = () => (stills.has(0) || gone() ? ok() : performance.now() - t0 > 15000 ? no(new Error('slow')) : setTimeout(look, 40)); look() }) } catch { abort.abort(); return null }
  if (gone()) { abort.abort(); clear(); return null }

  const nearestView = (k: number) => { let best: ImageBitmap | null = null, d = 99; for (const [n, b] of views) if (Math.abs(n - k) < d) { d = Math.abs(n - k); best = b } return [best, d] as const }
  const between = (cams: Cam[], t: number) => { const f = clamp(t) * (cams.length - 1), i = Math.min(cams.length - 2, Math.floor(f)); return cams[i].map((v, k) => lerp(v, cams[i + 1][k], f - i)) }
  const project = (p: V): [number, number] => {
    const [x, y, w] = [0, 4, 8].map((r) => cam[r] * p[0] + cam[r + 1] * p[1] + cam[r + 2] * p[2] + cam[r + 3])
    return w <= 0.5 ? [-9999, -9999] : [box[0] + ((x / w) * 0.5 + 0.5) * box[2], box[1] + (0.5 - (y / w) * 0.5) * box[3]]
  }
  const fit = (w: number, h: number) => {
    const [W, H] = data.size, s = Math.max(w / W, h / H) * (1 + sunk * 0.7)
    let [px, py] = keep(shape, at)
    if (clip && !clip.down) { const a = keep(shape, clip.from), b = keep(shape, clip.to), k = clip.t * clip.t * (3 - 2 * clip.t); px = lerp(a[0], b[0], k); py = lerp(a[1], b[1], k) }
    box = [((w - W * s) * px) / 100, ((h - H * s) * py) / 100, W * s, H * s]
  }
  const paint = (w: number, h: number, scale: number) => {
    fit(w, h)
    g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingQuality = 'high'
    // The best picture for this moment.
    let pic: CanvasImageSource | null = null
    if (clip) { pic = clip.film; cam = between(clip.cams, clip.t) }
    else if (at !== null) { pic = stills.get(at + 1) ?? null; cam = data.cams[`to${at}`].at(-1)! }
    else if (Math.abs(turn) < 0.5) { pic = stills.get(0) ?? null; cam = data.cams.turn[MID] }
    else { const [v, d] = nearestView(Math.round(turn + MID)); if (v && d < 1) { pic = v; cam = data.cams.turn[Math.round(turn + MID)] } else pic = null }
    if (pic && pic !== shown) { const turning = shown && [...views.values()].includes(shown as ImageBitmap); under = shown && !clip && !turning && ![...views.values()].includes(pic as ImageBitmap) ? { pic: shown, fade: 0 } : null; shown = pic }
    if (!shown) return
    const put = (p: CanvasImageSource) => g.drawImage(p, ...(box as [number, number, number, number]))
    if (under && under.fade < 1) { put(under.pic); g.globalAlpha = under.fade }
    put(shown); g.globalAlpha = 1
    const on = hover ?? pick
    if (cam.length && some > 0.01 && !diving) {
      // The other wings fall into shade.
      const { mid, reach } = spots[lit], [x, y] = project(mid), [x1] = project([mid[0] + reach[0], mid[1], mid[2]]), [, y1] = project([mid[0], mid[1], mid[2] + reach[1]]), rx = Math.max(40, Math.abs(x1 - x)) * 1.5, ry = Math.max(30, Math.abs(y1 - y)) * 1.5
      g.save(); g.translate(x, y); g.scale(1, ry / rx)
      const shade = g.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx * 1.25); shade.addColorStop(0, 'rgb(26 17 10 / 0)'); shade.addColorStop(1, `rgb(26 17 10 / ${(some * (at === null ? 0.46 : 0.26)).toFixed(3)})`)
      g.fillStyle = shade; g.fillRect(-x, (-y * rx) / ry, w, (h * rx) / ry); g.restore()
    }
    if (cam.length && on !== null && walked[on] > 0 && !diving) {
      // The walk from the outer gate: solid in the open, faint where a building stands in front.
      const seen = data.seen[at === null ? 0 : at + 1][on], pts = data.walks[on].map(project), upTo = walked[on] * (pts.length - 1)
      g.lineCap = 'round'; g.lineJoin = 'round'
      for (const [colour, wide] of [['40 26 16', 6], ['250 243 230', 2.6]] as const) for (let i = 0; i < upTo && i + 1 < pts.length; i++) {
        const f = Math.min(1, upTo - i), [a, b] = [pts[i], pts[i + 1]], clear = seen[i] === '1' && seen[i + 1] === '1'
        g.strokeStyle = `rgb(${colour} / ${(wide > 3 ? 0.3 : 0.95) * (clear ? 1 : 0.28)})`; g.lineWidth = wide; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); g.stroke()
      }
    }
    if (cam.length) spots.forEach((s, i) => {
      const el = markers[i]; if (!el) return
      const [px, py] = project(s.pin), half = (el.lastElementChild as HTMLElement | null)?.tagName === 'B' ? widths[i] / 2 + 10 : w < 900 ? 72 : 0
      // High on a phone the pin's label would sit under the way back, so it moves beside the pin.
      el.classList.toggle('is-high', w < 900 && py < 230)
      el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; el.style.setProperty('--nudge', `${half ? (clamp(px, half, w - half) - px).toFixed(1) : 0}px`); el.style.visibility = px < -20 || px > w + 20 || py < 0 || py > h || (i !== pick && (at !== null || clip) && py < (w < 900 ? 170 : 120)) || (i !== pick && w >= 900 && px > w - 400 && py > h - 500) ? 'hidden' : 'visible'
    })
  }
  // Label widths are read once per size, not every frame.
  const widths = [0, 0, 0, 0], measure = () => markers.forEach((m, i) => { widths[i] = m?.querySelector('b')?.offsetWidth ?? widths[i] })

  const arrive = (to: number | null) => { at = to; clip = null; turn = spin = 0; asked = 0; getStill(to === null ? 0 : to + 1); if (to !== null) { film(`down${to}`); if (!thrifty) film(`back${to}`) } dirty = true }
  const start = (name: string, to: number | null, down: boolean) => {
    const v = film(name); v.currentTime = 0; clip = { film: v, cams: data.cams[name], from: at, to, t: 0, down }
    void v.play().catch(() => { if (clip?.film === v && !down) arrive(to) })
  }

  const end = frameLoop(canvas, (dt) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(w < 900 ? 2 : 1.5, devicePixelRatio)
    if (!w || !h) return
    const now = shapeFor(w, h)
    if (now !== shape) { shape = now; clear(); shown = null; under = null; clip = null; turn = 0; const s = now; void open(s).then((d) => { if (s !== shape) return; data = d; at = pick; getStill(at === null ? 0 : at + 1); dirty = true }).catch(() => {}); return }
    if (data.size[0] > data.size[1] !== (shape === 'wide')) return
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); measure(); dirty = true }
    let live = false
    const ease = (from: number, to: number, rate: number, tiny = 2e-3) => { if (still || Math.abs(to - from) < tiny) { if (from !== to) live = true; return to } live = true; return lerp(from, to, 1 - Math.exp(-dt * rate)) }

    if (clip) {
      const v = clip.film, was = clip.t; clip.t = v.duration ? clamp(v.currentTime / (v.duration - 1 / 30)) : 0; live = live || clip.t !== was || !v.paused
      if ((v.ended || clip.t >= 1) && !clip.down) { const to = clip.to; shown = v; arrive(to) }
    } else if (diving && at !== null) {
      const name = `down${at}`; if (!still && film(name).readyState >= 3 && !sunk) start(name, at, true); else sunk = ease(sunk, 1, 1.6)
    } else if (pick !== at) {
      // Swing back to the resting view, then fly. A slow connection gets the picture without the flight.
      const name = at === null ? `to${pick}` : pick === null ? `back${at}` : `go${at}${pick}`, next = pick === null ? 0 : pick + 1, v = data.cams[name] ? film(name) : null
      asked += dt; turn = ease(turn, 0, 9, 0.4); getStill(next); live = true
      // Phones have no flights from place to place: they fade.
      if (still || !v) { if (stills.has(next)) arrive(pick) }
      else if (turn === 0 && v.readyState >= 3) start(name, pick, false)
      else if (asked > 1.2 && stills.has(next)) arrive(pick)
    }
    if (under) { under.fade = still ? 1 : Math.min(1, under.fade + dt / 0.45); live = true; if (under.fade >= 1) under = null }
    if (at === null && !clip) {
      if (drag === null && Math.abs(spin) > 0.05) { turn = clamp(turn + spin * dt, -LIMIT, LIMIT); spin *= Math.exp(-dt * 3.2); live = true }
      const k = Math.round(turn + MID); if (k !== MID || drag !== null) for (const n of [0, 1, -1, 2, -2, 3, -3]) if (k + n >= 0 && k + n <= 60) decode(k + n)
    }
    const on = hover ?? pick
    if (on !== null) lit = on
    for (let i = 0; i < 4; i++) { const settled = on === i && !clip && (pick === null || pick === at); walked[i] = settled ? (still ? 1 : Math.min(1, walked[i] + dt / 1.5)) : 0; if (settled && walked[i] < 1) live = true }
    some = ease(some, on === null ? 0 : 1, 5)
    if (live || dirty) { dirty = false; paint(w, h, dpr) }
  }, '15% 0px')

  // The turning views follow once the first picture is up: every fourth, then the rest when someone starts to turn it.
  const fetchViews = (step: number) => { for (let k = 0; k <= 60; k += step) getView(k) }
  const later = setTimeout(() => { if (!thrifty) fetchViews(4) }, 1200)

  /** The way in nearest to a point on screen, measured to the middle of its wing so whole wings respond. */
  const nearest = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best: number | null = null, d = Math.max(90, r.width * 0.13); spots.forEach((s, i) => { const [a, b] = project(s.mid), q = Math.hypot(a - x, (b - y) * 1.2); if (q < d) { d = q; best = i } }); return best }
  const down = (e: PointerEvent) => { drag = e.clientX; moved = 0; spin = 0; canvas.setPointerCapture(e.pointerId); if (at === null) fetchViews(1) }
  const move = (e: PointerEvent) => {
    if (drag !== null) { const d = e.clientX - drag; drag = e.clientX; moved += Math.abs(d); if (at === null && !clip) { const per = 60 / Math.max(420, canvas.clientWidth * 0.8); turn = clamp(turn - d * per, -LIMIT, LIMIT); spin = still ? 0 : -d * per * 34; dirty = true } return }
    if (e.pointerType === 'mouse') { const n = clip ? null : nearest(e); canvas.style.cursor = n !== null ? 'pointer' : at === null ? 'grab' : 'default'; onHover(n); if (n !== null && at === null && !thrifty) film(`to${n}`) }
  }
  const up = (e: PointerEvent) => { if (drag !== null && moved < 6 && e.type === 'pointerup') { const n = nearest(e); if (n !== null) onPick(n) } drag = null }
  const leave = () => onHover(null)
  const on: [string, (e: PointerEvent) => void][] = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', leave]]
  on.forEach(([n, f]) => canvas.addEventListener(n, f as EventListener))
  return {
    set: (a, b) => { hover = a; pick = b; dirty = true; if (a !== null && at === null && !thrifty) film(`to${a}`) },
    dive: () => { diving = true; dirty = true },
    stop: () => { end(); clearTimeout(later); abort.abort(); on.forEach(([n, f]) => canvas.removeEventListener(n, f as EventListener)); clip?.film.pause(); clear() },
  }
}
