import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Img } from './Img'
import { Arrow } from './Bits'
import { Say } from './Motion'
import { useSeen, useReducedMotion } from '../lib/hooks'
import { toggleAmbient, useAmbient } from '../lib/ambient'

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

/** After Orris: a photographic band with one underlined field, then links beside a photograph. */
export function Footer({ band = true }: { band?: boolean }) {
  const go = useNavigate()
  const [error, setError] = useState('')
  const [ref, seen] = useSeen<HTMLElement>('0px 0px -30% 0px')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const input = e.currentTarget.elements.namedItem('email') as HTMLInputElement
    if (!isEmail(input.value)) { setError('Please enter a full email address, such as name@example.com.'); input.focus(); return }
    go('/enquire', { state: { email: input.value.trim() } })
  }
  return (
    <>
      {band && (
        <section ref={ref} className={`band ${seen ? 'is-seen' : ''}`} aria-labelledby="band-title"
          onPointerMove={(e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`); e.currentTarget.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`) }}>
          <Img name="lake" alt="" sizes="100vw" position="50% 62%" />
          <div className="band-copy">
            <Say id="band-title">Come and stay, quietly.</Say>
            <p>Tell us where to write and the enquiry form will open. This is a concept site, so nothing you type is sent or stored.</p>
            <form noValidate onSubmit={submit}>
              <label className="sr-only" htmlFor="band-email">Email address</label>
              <input id="band-email" name="email" type="email" autoComplete="email" placeholder="Email" aria-invalid={!!error} aria-describedby="band-error" onInput={() => setError('')} />
              <button aria-label="Continue to the enquiry form"><Arrow /></button>
            </form>
            <p id="band-error" className="band-error" role="alert">{error}</p>
          </div>
        </section>
      )}
      <footer className="footer">
        <div className="footer-links">
          <div className="footer-cols">
            <div><h2>The hotel</h2><Link to="/stay">Stay</Link><Link to="/dining">Dining</Link><Link to="/experiences">Experiences</Link></div>
            <div><h2>The house</h2><Link to="/about">Our story</Link><Link to="/walk">Walk the house</Link><Link to="/gallery">Gallery</Link></div>
            <div><h2>Contact</h2><Link to="/enquire">Enquire</Link><Link to="/credits">Photo credits</Link></div>
          </div>
          <p className="footer-legal"><strong>A portfolio concept by QuantumCX.</strong> Maison Varelle is fictional. It is not a real hotel or a commissioned project, and it takes no bookings.</p>
        </div>
        <div className="footer-photo"><Img name="candle" sizes="(max-width: 820px) 100vw, 50vw" alt="" /><p><span>stay@maisonvarelle.example</span><span>Rajasthan, India</span></p></div>
      </footer>
    </>
  )
}

/** Savarra's five-bar icon, given a job: it stops everything that moves by itself. */
export function MotionToggle() {
  const on = useAmbient(), reduced = useReducedMotion()
  if (reduced) return null
  return <button className={`motion ${on ? '' : 'is-off'}`} onClick={toggleAmbient} aria-pressed={!on} aria-label="Pause moving images" title={on ? 'Pause moving images' : 'Resume moving images'}><i /><i /><i /><i /><i /></button>
}
