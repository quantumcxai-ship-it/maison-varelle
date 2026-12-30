import { useEffect, useRef } from 'react'
import type { ImageName } from '../data/content'
import { slat, type Layer } from '../lib/slat'
import { useReducedMotion, useSeen } from '../lib/hooks'
import { clamp } from '../lib/ambient'
import { Img, imageUrl } from './Img'

/** Canvas host for a slat scene. `make` builds the layers and an optional per-frame update. */
export function SlatCanvas({ ink, make, className }: { ink: string; className?: string; make: () => { layers: Layer[]; frame?: (dt: number, t: number) => void } }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const maker = useRef(make)
  useEffect(() => {
    const { layers, frame } = maker.current()
    return slat(ref.current!, layers, ink, frame).destroy
  }, [ink])
  return <canvas ref={ref} className={`slat ${className ?? ''}`} aria-hidden="true" />
}

/** Tall bars that thicken into the next section's colour. */
export function SlatBand({ from, to }: { from: string; to: string }) {
  return (
    <div className="slat-band" style={{ background: from }}>
      <SlatCanvas ink={to} make={() => {
        const c = document.createElement('canvas'); c.width = 600; c.height = 200
        const g = c.getContext('2d')!
        let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
        for (let i = 0; i < 600; i++) {
          const lift = 0.5 + 0.3 * Math.sin((i / 600) * 2.2 * Math.PI + 1.3) + rand() * 0.12
          const f = g.createLinearGradient(0, 0, 0, 200)
          f.addColorStop(0, 'rgb(4,4,4)'); f.addColorStop(clamp(0.6 - lift * 0.4, 0.05, 0.9), 'rgb(60,60,60)'); f.addColorStop(1, '#fff')
          g.fillStyle = f; g.fillRect(i, 0, 1, 200)
        }
        return { layers: [{ src: c, x: 0, y: 0, w: 1, h: 1, grid: innerWidth < 820 ? [70, 40] : [150, 40], bp: 240, wp: 5 }] }
      }} />
    </div>
  )
}

/** A photograph that arrives as an engraving, bar by bar, then becomes the photograph. */
export function SlatPhoto({ name, ratio, className = '', sizes, position, dark }: { name: ImageName; ratio?: number; className?: string; sizes?: string; position?: string; dark?: boolean }) {
  const [ref, seen] = useSeen<HTMLElement>('0px 0px -18% 0px')
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!seen || reduced || !canvas.current) return
    const layer: Layer = { src: imageUrl(name, 640), x: 0, y: 0, w: 1, h: 1, grid: innerWidth < 820 ? [60, 60] : [110, 90], bp: dark ? 190 : 20, wp: dark ? 25 : 205, draw: 0 }
    let t = 0
    const s = slat(canvas.current, [layer], dark ? '#f5f0e8' : '#211b17', (dt) => { t += dt; layer.draw = clamp(t / 1.1) })
    const stop = setTimeout(s.destroy, 3200)
    return () => { clearTimeout(stop); s.destroy() }
  }, [seen, reduced, name, dark])
  return (
    <figure ref={ref} className={`slat-photo ${seen ? 'is-seen' : ''} ${className}`} style={{ aspectRatio: ratio }}>
      <Img name={name} sizes={sizes} position={position} near={seen} />
      {!reduced && <canvas ref={canvas} aria-hidden="true" />}
    </figure>
  )
}
