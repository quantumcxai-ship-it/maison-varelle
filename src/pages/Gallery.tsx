import { useMemo, useState } from 'react'
import { categories, gallery, type Category } from '../data/content'
import { Img, imageData } from '../components/Img'
import { Lightbox } from '../components/Lightbox'
import { PageHero } from '../components/PageHero'

export default function Gallery() {
  const [cat, setCat] = useState<Category | 'All'>('All')
  const [box, setBox] = useState<number | null>(null)
  const items = useMemo(() => gallery.filter((g) => cat === 'All' || g.category === cat), [cat])
  return (
    <div className="page">
      <PageHero name="jharokha" title="Gallery" text="Stone, water, cloth and lamplight. Choose a photograph to see it full size." />
      <div className="wrap">
      <div className="filters" role="group" aria-label="Filter photographs">
        {(['All', ...categories] as const).map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      <p className="sr-only" role="status">{items.length} photographs shown</p>
      <ul className="gallery">
        {items.map((g, i) => {
          const d = imageData(g.name)
          return (
            <li key={g.name}>
              <button onClick={() => setBox(i)} aria-label={`Enlarge: ${g.caption}. ${d.alt}`}><Img name={g.name} alt="" sizes="(max-width: 700px) 50vw, 33vw" eager={i < 3} /></button>
              <span aria-hidden="true">{g.caption}</span>
            </li>
          )
        })}
      </ul>
      </div>
      <Lightbox items={items} index={box} onIndex={setBox} />
    </div>
  )
}
