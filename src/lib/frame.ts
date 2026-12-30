type Box = { x: number; y: number; w: number; h: number }

const MOUNT = 0.075, WOOD = 0.06
/** Mount plus moulding on each side, as a fraction of the picture's shorter side. */
export const RIM = MOUNT + WOOD

let shadow: HTMLCanvasElement | null = null
/** A soft shadow, blurred once and stretched after that. The solid middle covers 60% of it. */
function softShadow() {
  if (shadow) return shadow
  shadow = document.createElement('canvas'); shadow.width = shadow.height = 200
  const c = shadow.getContext('2d')!
  c.shadowColor = 'rgba(20,12,6,.62)'; c.shadowBlur = 16; c.shadowOffsetX = 400; c.fillRect(-360, 40, 120, 120)
  return shadow
}

const grow = (b: Box, n: number): Box => ({ x: b.x - n, y: b.y - n, w: b.w + 2 * n, h: b.h + 2 * n })

/**
 * A picture hung on a wall: shadow, mitred teak moulding, brass slip, cream mount and glass around whatever `inside` draws.
 * `hung` runs from 1 (on the wall, in the room's light) to 0 (you are inside it), and takes the light and glass away.
 */
export function pictureFrame(g: CanvasRenderingContext2D, o: Box, light: string, hung: number, inside: () => void) {
  const u = Math.min(o.w, o.h), mount = grow(o, MOUNT * u), out = grow(mount, WOOD * u), px = 0.004 * u
  const dx = out.w / 0.6, dy = out.h / 0.6
  g.drawImage(softShadow(), out.x - (dx - out.w) / 2 + 0.012 * u, out.y - (dy - out.h) / 2 + 0.035 * u, dx, dy)

  // Moulding: four mitred lengths, lit from above.
  const [L, T, R, B] = [out.x, out.y, out.x + out.w, out.y + out.h], [l, t, r, b] = [mount.x, mount.y, mount.x + mount.w, mount.y + mount.h]
  const side = (pts: number[], from: [number, number], to: [number, number], tones: string[]) => {
    const s = g.createLinearGradient(...from, ...to); tones.forEach((c, i) => s.addColorStop(i / (tones.length - 1), c))
    g.fillStyle = s; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill()
  }
  g.fillStyle = '#4a2b19'; g.fillRect(out.x, out.y, out.w, out.h)
  side([L, T, R, T, r, t, l, t], [0, T], [0, t], ['#8a5a38', '#6b4025', '#4b2a18', '#7a4c2e'])
  side([L, T, l, t, l, b, L, B], [L, 0], [l, 0], ['#6d4329', '#5a351f', '#3f2314', '#65402a'])
  side([R, T, R, B, r, b, r, t], [R, 0], [r, 0], ['#4a2b1a', '#54311d', '#38200f', '#5c3822'])
  side([L, B, l, b, r, b, R, B], [0, B], [0, b], ['#2f1a0d', '#472817', '#563320', '#3a2012'])
  // Brass slip, then the mount with the moulding's shadow along its top edge.
  const slip = g.createLinearGradient(l, t, r, b); ['#e9cf9c', '#a57f47', '#d9b77c', '#8d6a39'].forEach((c, i) => slip.addColorStop(i / 3, c))
  g.fillStyle = slip; g.fillRect(l, t, mount.w, mount.h)
  const m = grow(mount, -3 * px)
  g.fillStyle = '#efe7d9'; g.fillRect(m.x, m.y, m.w, m.h)
  const fall = g.createLinearGradient(0, m.y, 0, m.y + 0.05 * u); fall.addColorStop(0, 'rgba(40,26,14,.42)'); fall.addColorStop(1, 'rgba(40,26,14,0)')
  g.fillStyle = fall; g.fillRect(m.x, m.y, m.w, 0.05 * u)
  // Bevelled edge of the mount around the picture.
  const e = grow(o, 2 * px); g.fillStyle = '#fffaf0'; g.fillRect(e.x, e.y, e.w, e.h); g.fillStyle = '#b9ab95'; g.fillRect(e.x, e.y, e.w, 2 * px); g.fillRect(e.x, e.y, 2 * px, e.h)

  g.save(); g.beginPath(); g.rect(o.x, o.y, o.w, o.h); g.clip(); inside(); g.restore()

  if (hung <= 0) return
  g.save()
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.75 * hung; g.fillStyle = light; g.fillRect(out.x, out.y, out.w, out.h)
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.16 * hung
  const glass = g.createLinearGradient(m.x, m.y, m.x + m.w * 0.75, m.y + m.h); glass.addColorStop(0, 'rgba(255,250,240,.9)'); glass.addColorStop(0.34, 'rgba(255,250,240,.35)'); glass.addColorStop(0.345, 'rgba(255,250,240,0)')
  g.fillStyle = glass; g.fillRect(m.x, m.y, m.w, m.h); g.restore()
}
