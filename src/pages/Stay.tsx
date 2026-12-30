import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { rooms } from '../data/content'
import { Img, Photo, imageData } from '../components/Img'
import { Arrow, TextLink } from '../components/Bits'
import { Lightbox } from '../components/Lightbox'
import NotFound from './NotFound'
import { PageHero } from '../components/PageHero'
import { Say } from '../components/Motion'

export default function Stay() {
  return (
    <div className="page">
      <PageHero name="pool" title="Rooms and suites" text="Thirty-one rooms in four kinds. All of them open to a court, a garden or the lake, and none of them has a number on the door." />
      <ol className="stay-list wrap">
        {rooms.map((r) => (
          <li key={r.slug}>
            <Link to={`/stay/${r.slug}`} tabIndex={-1} aria-hidden="true"><Photo name={r.hero} ratio={1.5} sizes="(max-width: 900px) 100vw, 58vw" /></Link>
            <div>
              <Say>{r.name}</Say><p>{r.intro}</p>
              <dl><div><dt>Size</dt><dd>{r.size}</dd></div><div><dt>Sleeps</dt><dd>{r.guests}</dd></div><div><dt>Outlook</dt><dd>{r.outlook}</dd></div></dl>
              <TextLink to={`/stay/${r.slug}`}>See the {r.name}</TextLink>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function RoomPage() {
  const { slug } = useParams()
  const i = rooms.findIndex((r) => r.slug === slug)
  const room = rooms[i]
  const [shot, setShot] = useState(0)
  const [box, setBox] = useState<number | null>(null)
  useEffect(() => { setShot(0); setBox(null) }, [slug])
  if (!room) return <NotFound />
  const next = rooms[(i + 1) % rooms.length]
  const shots = room.gallery.filter((n) => n !== room.hero)
  const items = shots.map((name) => ({ name }))
  return (
    <article className="page room">
      <PageHero key={room.slug} name={room.hero} title={room.name} text={room.line} />
      <div className="wrap room-head"><Link className="back" to="/stay">All rooms and suites</Link></div>
      <section className="room-gallery wrap" aria-label={`Photographs of the ${room.name}`}>
        <button className="room-main" onClick={() => setBox(shot)} aria-label={`Enlarge photograph: ${imageData(shots[shot]).alt}`}>
          {shots.map((n, k) => <Img key={n} className={k === shot ? 'is-active' : ''} name={n} eager={k === 0} alt="" sizes="(max-width: 1400px) 96vw, 1320px" />)}
        </button>
        <div className="room-thumbs" role="group" aria-label="Choose a photograph">
          {shots.map((n, k) => <button key={n} aria-pressed={k === shot} aria-label={imageData(n).alt} onClick={() => setShot(k)}><Img name={n} alt="" sizes="160px" /></button>)}
        </div>
      </section>
      <div className="wrap room-body">
        <div className="room-text"><Say key={room.slug}>{room.intro}</Say><p>{room.body}</p><Link className="btn" to={`/enquire?room=${room.slug}`}>Enquire about this room <Arrow /></Link></div>
        <div className="room-facts">
          <dl><div><dt>Size</dt><dd>{room.size}</dd></div><div><dt>Sleeps</dt><dd>{room.guests}</dd></div><div><dt>Bed</dt><dd>{room.bed}</dd></div><div><dt>Outlook</dt><dd>{room.outlook}</dd></div><div><dt>Rates</dt><dd>On enquiry</dd></div></dl>
          <h3>In the room</h3>
          <ul>{room.amenities.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      </div>
      <Link className="room-next" to={`/stay/${next.slug}`}><Img name={next.hero} alt="" /><span className="wrap"><span>Continue to</span><Say as="strong" key={next.slug}>{next.name}</Say></span></Link>
      <Lightbox items={items} index={box} onIndex={(n) => { setBox(n); if (n !== null) setShot(n) }} />
    </article>
  )
}
