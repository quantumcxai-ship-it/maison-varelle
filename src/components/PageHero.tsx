import type { ImageName } from '../data/content'
import { SlatPhoto } from './Slat'
import { Say } from './Motion'

/** Inner pages open like the homepage: an engraving that becomes a photograph, with the title set large over it. */
export function PageHero({ name, title, text, position }: { name: ImageName; title: string; text?: string; position?: string }) {
  return (
    <header className="page-hero">
      <SlatPhoto dark name={name} sizes="100vw" position={position} />
      <div><Say as="h1" key={title}>{title}</Say>{text && <p>{text}</p>}</div>
    </header>
  )
}
