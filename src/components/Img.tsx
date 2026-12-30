import type { CSSProperties, ReactNode } from 'react'
import images from '../data/images.json'
import type { ImageName } from '../data/content'
import { useSeen } from '../lib/hooks'
import { archMask } from '../lib/arch'

type Data = { w: number; h: number; widths: number[]; alt: string; color: string }
export const imageData = (name: ImageName) => images[name] as Data
export const imageUrl = (name: ImageName, width: number) => `${import.meta.env.BASE_URL}images/${name}-${width}.webp`
export const srcSet = (name: ImageName) => imageData(name).widths.map((w) => `${imageUrl(name, w)} ${w}w`).join(', ')

type Props = { name: ImageName; sizes?: string; eager?: boolean; near?: boolean; alt?: string; className?: string; position?: string }

export function Img({ name, sizes = '100vw', eager, near, alt, className, position }: Props) {
  const d = imageData(name)
  return (
    <img
      className={className} src={imageUrl(name, d.widths[Math.min(1, d.widths.length - 1)])} srcSet={srcSet(name)} sizes={sizes}
      width={d.w} height={d.h} alt={alt ?? d.alt} loading={eager || near ? 'eager' : 'lazy'} decoding="async"
      fetchPriority={eager ? 'high' : 'auto'} style={{ backgroundColor: d.color, objectPosition: position }}
    />
  )
}

/**
 * A photograph that uncovers once on entry. Browsers do not lazy-load an image that is fully clipped,
 * so loading is started here, a screen early, rather than left to loading="lazy".
 * `ratio` is width / height.
 */
export function Photo({ ratio, arch, className = '', caption, ...img }: Props & { ratio?: number; arch?: boolean; caption?: ReactNode }) {
  const [ref, seen] = useSeen<HTMLElement>()
  const [frame, near] = useSeen<HTMLDivElement>('900px 0px')
  const d = imageData(img.name)
  const r = ratio ?? d.w / d.h
  const style: CSSProperties = { aspectRatio: String(r), ...(arch && { mask: archMask(1 / r), WebkitMask: archMask(1 / r) }) }
  return (
    <figure ref={ref} className={`photo ${seen ? 'is-seen' : ''} ${className}`}>
      <div ref={frame} className="photo-frame" style={style}><Img {...img} near={near} /></div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
