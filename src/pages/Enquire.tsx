import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { experiences, rooms } from '../data/content'
import { Photo } from '../components/Img'
import { Arrow } from '../components/Bits'
import { Say } from '../components/Motion'
import { isEmail } from '../components/Footer'

type Values = { name: string; email: string; arrival: string; departure: string; guests: string; room: string; message: string }
type Errors = Partial<Record<keyof Values, string>>
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDay = (s: string) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + 1)) }
const pretty = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) }

export function validate(v: Values, today = iso(new Date())): Errors {
  const e: Errors = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your name.'
  if (!isEmail(v.email)) e.email = 'Please enter a full email address, such as name@example.com.'
  if (!v.arrival) e.arrival = 'Please choose an arrival date.'
  else if (v.arrival < today) e.arrival = 'Arrival cannot be in the past.'
  if (!v.departure) e.departure = 'Please choose a departure date.'
  else if (v.arrival && v.departure <= v.arrival) e.departure = 'Departure must be after arrival.'
  const g = Number(v.guests)
  if (!Number.isInteger(g) || g < 1 || g > 12) e.guests = 'Please enter between 1 and 12 guests.'
  if (v.message.trim().length < 10) e.message = 'Please tell us a little more, in at least 10 characters.'
  return e
}

export default function Enquire() {
  const [params] = useSearchParams()
  const { state } = useLocation() as { state: { email?: string } | null }
  const about = experiences.find((x) => x.id === params.get('about'))
  const [v, setV] = useState<Values>({
    name: '', email: state?.email ?? '', arrival: '', departure: '', guests: '2',
    room: rooms.find((r) => r.slug === params.get('room'))?.name ?? 'No preference',
    message: about ? `I would like to know more about: ${about.title}. ` : '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [done, setDone] = useState(false)
  const result = useRef<HTMLDivElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const today = iso(new Date())

  const set = (k: keyof Values) => (e: { target: { value: string } }) => {
    const value = e.target.value
    setV((o) => ({ ...o, [k]: value })); setErrors((o) => ({ ...o, [k]: undefined }))
  }
  // Preview only: validated in the browser, never sent, never stored.
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(v)
    setErrors(found)
    const first = (Object.keys(v) as (keyof Values)[]).find((k) => found[k])
    if (first) { form.current!.querySelector<HTMLElement>(`[name=${first}]`)?.focus(); return }
    setDone(true)
    requestAnimationFrame(() => result.current?.focus())
  }
  const field = (k: keyof Values, label: string, control: (a: { id: string; name: string; value: string; onChange: ReturnType<typeof set>; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode, wide = false) => (
    <div className={`field ${wide ? 'is-wide' : ''}`}>
      <label htmlFor={`f-${k}`}>{label}</label>
      {control({ id: `f-${k}`, name: k, value: v[k], onChange: set(k), 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `e-${k}` : undefined })}
      {errors[k] && <p className="error" id={`e-${k}`}>{errors[k]}</p>}
    </div>
  )

  return (
    <div className="page wrap enquire">
      <div className="enq-side">
        <Say as="h1">Enquire</Say>
        <p>Tell us who is coming, when, and what would make it a good stay.</p>
        <Photo arch name="entrance" ratio={0.8} sizes="(max-width: 900px) 80vw, 34vw" eager />
      </div>
      <div className="enq-main">
        <p className="preview-note"><strong>Preview only.</strong> Maison Varelle is a portfolio concept. This form checks what you enter and shows a summary. Nothing is sent, stored or reserved.</p>
        {done ? (
          <div className="summary" ref={result} tabIndex={-1} aria-labelledby="sum-t">
            <Say id="sum-t">This is where your enquiry would leave the page</Say>
            <p>No enquiry has been sent and no room is being held. On a live site, the reservations team would receive the following:</p>
            <dl>
              <div><dt>Name</dt><dd>{v.name}</dd></div><div><dt>Email</dt><dd>{v.email}</dd></div>
              <div><dt>Arrival</dt><dd>{pretty(v.arrival)}</dd></div><div><dt>Departure</dt><dd>{pretty(v.departure)}</dd></div>
              <div><dt>Guests</dt><dd>{v.guests}</dd></div><div><dt>Room</dt><dd>{v.room}</dd></div>
              <div><dt>Message</dt><dd>{v.message}</dd></div>
            </dl>
            <button className="btn" onClick={() => setDone(false)}>Edit the details</button>
          </div>
        ) : (
          <form ref={form} noValidate onSubmit={submit} aria-label="Enquiry, preview only">
            {field('name', 'Name', (a) => <input {...a} type="text" autoComplete="name" />)}
            {field('email', 'Contact email', (a) => <input {...a} type="email" autoComplete="email" />)}
            {field('arrival', 'Arrival', (a) => <input {...a} type="date" min={today} />)}
            {field('departure', 'Departure', (a) => <input {...a} type="date" min={v.arrival ? addDay(v.arrival) : today} />)}
            {field('guests', 'Guests', (a) => <input {...a} type="number" inputMode="numeric" min={1} max={12} />)}
            {field('room', 'Room preference', (a) => <select {...a}><option>No preference</option>{rooms.map((r) => <option key={r.slug}>{r.name}</option>)}</select>)}
            {field('message', 'Your message', (a) => <textarea {...a} rows={4} />, true)}
            <button className="btn">Preview my enquiry <Arrow /></button>
          </form>
        )}
      </div>
    </div>
  )
}
