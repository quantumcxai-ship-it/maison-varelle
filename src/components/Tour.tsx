import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { rooms, type ImageName } from '../data/content'
import { AerialMap } from './AerialMap'
import { Img, Photo } from './Img'
import { Arrow } from './Bits'
import { Count, Say } from './Motion'
import { clamp, easeInOut } from '../lib/ambient'
import { useReducedMotion } from '../lib/hooks'

type Stop = { photo: ImageName; go: string; x: number; y: number }
type Way = { name: string; count: string; view: string; street: ImageName; door: [number, number]; room: number; inside: [ImageName, ...ImageName[]]; hot: Stop[] }
// The places on the map are in lib/aerial.ts, in the same order. Doors and stops are in percent of their photograph.
const ways: Way[] = [
  { name: 'Palm Court', count: '14', view: 'First court', street: 'verandah', door: [22, 50], room: 0, inside: ['bed-court'], hot: [{ photo: 'vanity', go: 'View the washroom', x: 84, y: 52 }, { photo: 'lanterns', go: 'View outside', x: 24, y: 40 }] },
  { name: 'Upper Gallery', count: '09', view: 'West garden', street: 'enfilade', door: [50.5, 50], room: 1, inside: ['dressing'], hot: [{ photo: 'bed-heritage', go: 'View the bedroom', x: 52, y: 40 }, { photo: 'balcony', go: 'View the balcony', x: 80, y: 36 }] },
  { name: 'Garden Gate', count: '06', view: 'Walled garden', street: 'garden', door: [33, 42], room: 2, inside: ['bed-garden'], hot: [{ photo: 'twin-vanity', go: 'View the washroom', x: 22, y: 40 }, { photo: 'plunge-pool', go: 'View the pool', x: 78, y: 44 }] },
  { name: 'West Walk', count: '02', view: 'The lake', street: 'corridor', door: [49.5, 50], room: 3, inside: ['royal-bed'], hot: [{ photo: 'salon', go: 'View the salon', x: 72, y: 38 }, { photo: 'library', go: 'View the library', x: 50, y: 36 }] },
]
type State = 'pin' | 'street' | 'house' | 'inside' | 'ask' | 'yes'
const names = ways.map((w) => w.name)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** After the Dar Ambar tour: drop a pin on the hotel from the air, walk the passage, enter the room, decide. Photographs stand in for its films. */
export function Tour({ as: H = 'h2' }: { as?: 'h1' | 'h2' }) {
  const [state, setState] = useState<State>('pin')
  const [hover, setHover] = useState<number | null>(null)
  const [pick, setPick] = useState<number | null>(null)
  const [scene, setScene] = useState<{ photo: ImageName | 'map'; id: number; ox: number; oy: number }>({ photo: 'map', id: 0, ox: 50, oy: 50 })
  const [gone, setGone] = useState<typeof scene | null>(null)
  const [stop, setStop] = useState(0)
  const [walk, setWalk] = useState(0)
  const [busy, setBusy] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const raf = useRef(0)
  const reduced = useReducedMotion()
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const way = ways[pick ?? 0], room = rooms[way.room], shown = hover ?? pick
  /** Moves through a point in the current photograph and arrives in the next one. */
  const travel = async (photo: ImageName, x: number, y: number, then: State, extra?: () => void) => {
    setBusy(true); setGone({ ...scene, ox: x, oy: y }); setScene({ photo, id: scene.id + 1, ox: x, oy: y })
    extra?.(); await wait(reduced ? 0 : scene.photo === 'map' ? 1750 : 1100)
    setGone(null); setState(then); setBusy(false)
    requestAnimationFrame(() => card.current?.focus({ preventScroll: true }))
  }
  const fly = () => travel(way.street, 50, 50, 'street', () => setWalk(0))
  const stroll = () => {
    if (walk > 0.95 || reduced) { setWalk(1); setState('house'); return }
    const from = walk, ms = 2600 * (1 - from), t0 = performance.now()
    const step = (t: number) => { const p = clamp((t - t0) / ms); setWalk(from + (1 - from) * easeInOut(p)); if (p < 1) raf.current = requestAnimationFrame(step); else setState('house') }
    raf.current = requestAnimationFrame(step)
  }
  const enter = () => travel(way.inside[0], way.door[0], way.door[1], 'inside', () => setStop(0))
  const onward = () => { const h = way.hot[stop]; if (h) void travel(h.photo, h.x, h.y, stop === way.hot.length - 1 ? 'ask' : 'inside', () => setStop(stop + 1)) }
  /** Back to the whole hotel: from a pin the camera rises again; from a passage or a room the map returns over the photograph. */
  const back = async () => {
    cancelAnimationFrame(raf.current)
    setPick(null); setHover(null)
    if (state !== 'pin') {
      setBusy(true); setGone({ ...scene, ox: 50, oy: 50 }); setScene({ photo: 'map', id: scene.id + 1, ox: 50, oy: 50 }); setState('pin'); setStop(0); setWalk(0)
      await wait(reduced ? 0 : 700)
      setGone(null); setBusy(false)
    }
    requestAnimationFrame(() => card.current?.focus({ preventScroll: true }))
  }
  const hot = way.hot[stop]
  const Sub = H === 'h1' ? 'h2' : 'h3'
  const zoom = 1 + walk * 1.5

  return (
    <section className={`tour is-${state} ${busy ? 'is-busy' : ''} ${pick !== null ? 'is-picked' : ''}`} aria-labelledby="tour-title">
      {(scene.photo === 'map' || gone?.photo === 'map') && <AerialMap names={names} hover={hover} pick={pick} leaving={gone?.photo === 'map'} onPick={setPick} onHover={setHover} />}
      <div className="tour-camera">
        {gone && gone.photo !== 'map' && <div key={gone.id} className="tour-shot is-leaving" style={{ transformOrigin: `${gone.ox}% ${gone.oy}%` }}><Img name={gone.photo} alt="" eager /></div>}
        {scene.photo !== 'map' && <div key={scene.id} className={`tour-shot ${scene.id && gone ? 'is-arriving' : ''}`}>
          <Img name={scene.photo} near sizes="(max-aspect-ratio: 16/10) 160vh, 100vw" position={state === 'street' || state === 'house' ? `${way.door[0]}% ${way.door[1]}%` : undefined} />
        </div>}
        {(state === 'street' || state === 'house') && <style>{`.tour .tour-shot:not(.is-leaving) img{transform:scale(${zoom.toFixed(4)});transform-origin:${way.door[0]}% ${way.door[1]}%}`}</style>}
        {scene.photo !== 'map' && <div className="tour-shade" />}
      </div>

      <Say as={H} id="tour-title" className={state === 'pin' ? 'tour-title' : 'sr-only'}>Drop your pin</Say>
      {(state !== 'pin' || pick !== null) && <div className="tour-exit"><button className="tour-back" disabled={busy} onClick={() => void back()}><Arrow />Back to the map</button></div>}
      <div className="tour-ui" ref={card} tabIndex={-1} aria-live="polite">
        {state === 'pin' && (
          <div className="glass">
            <div className="ways" role="group" aria-label="Choose a way in">{ways.map((w, i) => <button key={w.name} aria-pressed={pick === i} onClick={() => setPick(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)} onPointerLeave={() => setHover(null)}>{w.name}</button>)}</div>
            <div className="glass-swap" key={shown ?? 'all'}>
              <Count className="big" to={shown === null ? '31' : ways[shown].count} />
              <p className="dot">{shown === null ? 'rooms around four courts' : 'rooms on this side'}</p>
              <Sub>{shown === null ? 'Inside the walls' : rooms[ways[shown].room].name}</Sub>
              <dl><div><dt>Size</dt><dd>{shown === null ? '48 to 310 sq m' : rooms[ways[shown].room].size.split(',')[0]}</dd></div><div><dt>View</dt><dd>{shown === null ? 'Court, garden, lake' : ways[shown].view}</dd></div></dl>
            </div>
            <button className="btn btn-sand" disabled={pick === null} onClick={() => void fly()}>{pick === null ? 'Choose a way in' : 'Go down to the door'} {pick !== null && <Arrow />}</button>
          </div>
        )}
        {state === 'street' && (
          <div className="stroll">
            <label className="sr-only" htmlFor="stroll">Walk towards the {room.name}</label>
            <input id="stroll" type="range" min={0} max={1} step={0.01} value={walk} onChange={(e) => { cancelAnimationFrame(raf.current); setWalk(Number(e.target.value)) }} style={{ '--p': `${walk * 100}%` } as React.CSSProperties} />
            <button className="btn btn-sand" onClick={stroll}>{walk > 0.95 ? `View the ${room.name}` : `Walk to the ${room.name}`} <Arrow /></button>
          </div>
        )}
        {state === 'house' && (
          <div className="glass">
            <button className="glass-close" aria-label="Back to the passage" onClick={() => { setWalk(0); setState('street') }}>×</button>
            <p className="dot">{way.name}</p><Sub className="is-big">{room.name}</Sub><p>{room.line}.</p>
            <dl><div><dt>Size</dt><dd>{room.size.split(',')[0]}</dd></div><div><dt>Sleeps</dt><dd>{room.guests}</dd></div><div><dt>View</dt><dd>{way.view}</dd></div><div><dt>Rates</dt><dd>On enquiry</dd></div></dl>
            <button className="btn btn-sand" onClick={() => void enter()}>Enter the room <Arrow /></button>
          </div>
        )}
        {(state === 'inside' || state === 'ask') && <div className="room-pill"><strong>{room.name}</strong><span>{room.size.split(',')[0]}, {way.view.toLowerCase()}</span></div>}
        {state === 'inside' && hot && !busy && <button className="hotspot" style={{ left: `${hot.x}%`, top: `${hot.y}%` }} onClick={onward}><i><Arrow /></i>{hot.go}</button>}
        {state === 'ask' && (
          <div className="ask"><Say as={Sub}>Is this your room?</Say><div><button className="btn btn-sand" onClick={() => setState('yes')}>Yes</button><button className="btn btn-line" onClick={() => void travel(way.street, 50, 50, 'street', () => { setWalk(0); setStop(0) })}>No</button></div></div>
        )}
        {state === 'yes' && (
          <div className="summary-card">
            <div><Sub>{room.name}</Sub><p>{way.name}, Maison Varelle</p>
              <dl><div><dt>Size</dt><dd>{room.size.split(',')[0]}</dd></div><div><dt>Sleeps</dt><dd>{room.guests}</dd></div><div><dt>Bed</dt><dd>{room.bed}</dd></div><div><dt>Rates</dt><dd>On enquiry</dd></div></dl>
              <div className="summary-go"><Link className="btn btn-sand" to={`/enquire?room=${room.slug}`}>Enquire about this room</Link><button className="btn btn-line" onClick={() => void back()}>Start again</button></div></div>
            <Photo name={room.hero} sizes="460px" />
          </div>
        )}
      </div>
    </section>
  )
}
