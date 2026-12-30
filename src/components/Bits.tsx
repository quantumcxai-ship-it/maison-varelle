import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { archPath } from '../lib/arch'
import { useSeen } from '../lib/hooks'

export const Arrow = () => (
  <svg className="arrow" viewBox="0 0 24 10" width="24" height="10" aria-hidden="true"><path d="M0 5h22M18 1l4 4-4 4" fill="none" stroke="currentColor" /></svg>
)

export const TextLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link className="text-link" to={to}><span>{children}</span><Arrow /></Link>
)

/** Fine-line elevation of a palace front. Draws itself once. */
export function Elevation() {
  const [ref, seen] = useSeen<SVGSVGElement>()
  const dome = (x: number, y: number, r: number) =>
    `M${x - r} ${y}C${x - r * 1.15} ${y - r * 0.9} ${x - r * 0.3} ${y - r * 1.1} ${x} ${y - r * 1.55}C${x + r * 0.3} ${y - r * 1.1} ${x + r * 1.15} ${y - r * 0.9} ${x + r} ${y}M${x} ${y - r * 1.55}v-${r * 0.5}`
  const kiosk = (x: number) => `${dome(x, 74, 17)}M${x - 24} 76h48l-5 5h-38ZM${x - 17} 81v29M${x - 6} 81v29M${x + 6} 81v29M${x + 17} 81v29`
  const lines = [
    'M20 230H620M34 230v-120H606v120M26 110H614M34 122H606M48 230V122M592 230V122',
    [110, 215, 425, 530].map((x) => archPath(x, 230, 62, 86)).join(''),
    [110, 215, 425, 530].map((x) => archPath(x, 230, 46, 70)).join(''),
    archPath(320, 230, 96, 128) + archPath(320, 230, 76, 108),
    'M256 230V72H384V230M248 72h144l-8-8H256Z' + dome(320, 62, 30),
    kiosk(70) + kiosk(570),
  ]
  return (
    <svg ref={ref} className={`elevation ${seen ? 'is-seen' : ''}`} viewBox="0 0 640 240" aria-hidden="true">
      {lines.map((d, i) => <path key={i} d={d} pathLength={1} style={{ transitionDelay: `${i * 0.18}s` }} />)}
    </svg>
  )
}

/** Accessible tabs: arrow keys, Home and End move between them. */
export function Tabs({ label, tabs }: { label: string; tabs: { id: string; label: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(0)
  const uid = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const i = (to + tabs.length) % tabs.length
    setActive(i); refs.current[i]?.focus()
  }
  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el }} role="tab" id={`${uid}-t${i}`} aria-controls={`${uid}-p${i}`}
            aria-selected={i === active} tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`${uid}-p${i}`} aria-labelledby={`${uid}-t${i}`} hidden={i !== active} tabIndex={0}>{t.panel}</div>
      ))}
    </div>
  )
}
