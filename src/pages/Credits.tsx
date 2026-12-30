import images from '../data/images.json'
import type { ImageName } from '../data/content'
import { Img } from '../components/Img'
import { Say } from '../components/Motion'

export default function Credits() {
  const seen = new Set<string>()
  const list = (Object.keys(images) as ImageName[]).filter((k) => { const s = images[k].credit.source; if (seen.has(s)) return false; seen.add(s); return true })
  return (
    <div className="page wrap credits">
      <header className="page-head"><Say as="h1">Photography credits</Say>
        <p>These photographs show real places across India and beyond, taken by the people named here. None of those places is connected with, or endorses, this fictional hotel.</p>
        <p>Every image has been cropped and colour graded. The home page courtyard is a composite: mirrored, relit for dusk and given a reflecting pool. Adapted versions of CC BY-SA photographs are shared under the same licence as the original.</p></header>
      <ul>{list.map((k) => { const c = images[k].credit; return (
        <li key={k}><Img name={k} alt="" sizes="120px" /><div><a href={c.source} rel="noreferrer">{c.title}</a><span>{c.by}</span>{c.licenceUrl ? <a href={c.licenceUrl} rel="noreferrer">{c.licence}</a> : <span>{c.licence}</span>}</div></li>) })}</ul>
      <p>Typefaces: Libre Caslon and Hanken Grotesk, both under the SIL Open Font License.</p>
    </div>
  )
}
