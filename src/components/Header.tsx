import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { experiences, rooms, venues } from '../data/content'
import { Img } from './Img'
import { MotionToggle } from './Footer'
import routes from '../data/routes.json'

const menus = ['stay', 'dining', 'experiences'] as const
type Menu = (typeof menus)[number]
const labels: Record<Menu, string> = { stay: 'Stay', dining: 'Dining', experiences: 'Experiences' }
const PAD = 20

const Chevron = () => <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true"><path d="M1 1l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>

export function Header() {
  const { pathname, hash, key } = useLocation()
  const overPhoto = !/^\/(enquire|credits)/.test(pathname) && routes.some((r) => r.path === (pathname.replace(/\/+$/, '') || '/'))
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [menu, setMenu] = useState<Menu | null>(null)
  const [room, setRoom] = useState(0)
  const [sheet, setSheet] = useState(false)
  const header = useRef<HTMLElement>(null)
  const nav = useRef<HTMLElement>(null)
  const dd = useRef<HTMLDivElement>(null)
  const sheetBtn = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)
  const current = useRef<Menu | null>(null)

  useEffect(() => {
    let last = scrollY
    // Out of the way going down, back at the first move up.
    const read = () => {
      const y = scrollY
      setScrolled(y > 40)
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > innerHeight * 0.5); last = y }
    }
    read(); addEventListener('scroll', read, { passive: true })
    return () => removeEventListener('scroll', read)
  }, [pathname])

  /** One panel serves every menu. It moves and resizes to fit, rather than closing and reopening. */
  const place = useCallback((id: Menu) => {
    const box = dd.current!, panel = box.querySelector<HTMLElement>(`[data-panel=${id}]`)!
    const trigger = nav.current!.querySelector(`[data-menu=${id}]`)!.getBoundingClientRect()
    const h = header.current!.getBoundingClientRect()
    const x = Math.min(Math.max(trigger.left - PAD, h.left + 16), h.right - panel.offsetWidth - 16) - h.left
    box.style.setProperty('--x', `${x}px`); box.style.setProperty('--w', `${panel.offsetWidth}px`); box.style.setProperty('--h', `${panel.offsetHeight}px`)
  }, [])

  const close = useCallback(() => { clearTimeout(timer.current); current.current = null; setMenu(null) }, [])
  const closeSoon = (ms = 160) => { clearTimeout(timer.current); timer.current = window.setTimeout(close, ms) }
  const open = (id: Menu) => {
    clearTimeout(timer.current)
    if (current.current === id) return
    const box = dd.current!
    if (!current.current) { box.classList.add('snap'); place(id); void box.offsetWidth; box.classList.remove('snap') } else place(id)
    current.current = id; setMenu(id)
  }

  useEffect(() => { close(); setSheet(false) }, [pathname, hash, key, close])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (current.current) { nav.current?.querySelector<HTMLElement>(`[data-menu=${current.current}]`)?.focus(); close() }
      setSheet((s) => { if (s) sheetBtn.current?.focus(); return false })
    }
    const onDown = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) close() }
    const onResize = () => { if (current.current) place(current.current); if (innerWidth > 900) setSheet(false) }
    addEventListener('keydown', onKey); addEventListener('pointerdown', onDown); addEventListener('resize', onResize)
    return () => { removeEventListener('keydown', onKey); removeEventListener('pointerdown', onDown); removeEventListener('resize', onResize) }
  }, [close, place])
  useEffect(() => { document.documentElement.classList.toggle('no-scroll', sheet) }, [sheet])

  /**
   * Focus follows what is on screen: trigger, then its panel, then the next trigger.
   * Every step is handled here because Safari leaves links out of the Tab order by default.
   */
  const onTab = (e: ReactKeyboardEvent) => {
    const id = current.current
    const back = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey)
    if (!id || !(back || e.key === 'Tab' || e.key === 'ArrowDown')) return
    const trigger = nav.current!.querySelector<HTMLElement>(`[data-menu=${id}]`)!
    const next = trigger.parentElement!.nextElementSibling!.querySelector<HTMLElement>('a, button')!
    const stops = [trigger, ...dd.current!.querySelectorAll<HTMLElement>(`[data-panel=${id}] a`), next]
    const to = stops[stops.indexOf(e.target as HTMLElement) + (back ? -1 : 1)]
    if (!stops.includes(e.target as HTMLElement) || !to || (to === next && e.key !== 'Tab')) return
    e.preventDefault(); to.focus()
    if (to === next) close()
  }

  const state = (id: Menu) => {
    if (menu === id) return 'active'
    if (!menu) return undefined
    return menus.indexOf(id) < menus.indexOf(menu) ? 'before' : 'after'
  }
  const light = overPhoto && !scrolled && !sheet

  return (
    <header ref={header} className={`header ${light ? 'is-light' : !scrolled && !sheet ? 'is-paper' : ''} ${hidden && !menu && !sheet ? 'is-hidden' : ''}`} onFocus={() => setHidden(false)}>
      <div className="bar">
        <Link to="/" className="wordmark" aria-label="Maison Varelle, home">Maison Varelle</Link>
        <nav ref={nav} className="desktop-nav" aria-label="Main" onKeyDown={onTab}
          onPointerEnter={() => clearTimeout(timer.current)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && closeSoon()}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeSoon(0) }}>
          <ul>
            {menus.map((id) => (
              <li key={id}>
                <button data-menu={id} aria-expanded={menu === id} aria-controls={`menu-${id}`} className={pathname.startsWith(`/${id}`) ? 'is-current' : ''}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && open(id)}
                  onClick={(e) => (menu === id && e.detail === 0 ? close() : open(id))}>{labels[id]}<Chevron /></button>
              </li>
            ))}
            <li onPointerEnter={(e) => e.pointerType === 'mouse' && closeSoon(60)}><NavLink to="/gallery">Gallery</NavLink></li>
            <li onPointerEnter={(e) => e.pointerType === 'mouse' && closeSoon(60)}><NavLink to="/about">The House</NavLink></li>
          </ul>
          <div ref={dd} className={`dd ${menu ? 'open' : ''}`}>
            <div className="panel p-stay" id="menu-stay" data-panel="stay" data-state={state('stay')}>
              <div className="p-list">
                {rooms.map((r, i) => (
                  <Link key={r.slug} to={`/stay/${r.slug}`} className={i === room ? 'is-active' : ''} onPointerEnter={() => setRoom(i)} onFocus={() => setRoom(i)}>
                    <strong>{r.name}</strong><span>{r.line}</span>
                  </Link>
                ))}
                <Link className="p-all" to="/stay">All rooms and suites</Link>
              </div>
              <div className="p-media" aria-hidden="true">
                {rooms.map((r, i) => <div key={r.slug} className={i === room ? 'is-active' : ''}><Img name={r.hero} sizes="380px" alt="" near={menu === 'stay'} /></div>)}
              </div>
            </div>
            <div className="panel p-dining" id="menu-dining" data-panel="dining" data-state={state('dining')}>
              {venues.map((v) => (
                <Link key={v.id} to={`/dining#${v.id}`}><Img name={v.image} sizes="230px" alt="" /><strong>{v.name}</strong><span>{v.kind}</span></Link>
              ))}
            </div>
            <div className="panel p-exp" id="menu-experiences" data-panel="experiences" data-state={state('experiences')}>
              {experiences.map((x) => <Link key={x.id} to={`/experiences#${x.id}`}>{x.title}</Link>)}
              <Link className="p-all" to="/experiences">All experiences</Link>
            </div>
          </div>
        </nav>
        <div className="actions">
          <MotionToggle />
          <Link to="/enquire" className="btn btn-small">Enquire</Link>
          <button ref={sheetBtn} className="menu-btn" aria-expanded={sheet} aria-controls="sheet" onClick={() => setSheet((s) => !s)}>{sheet ? 'Close' : 'Menu'}</button>
        </div>
      </div>
      <nav id="sheet" className={`sheet ${sheet ? 'open' : ''}`} aria-label="Mobile">
        <Link className="sheet-main" to="/stay">Stay</Link>
        <div>{rooms.map((r) => <Link key={r.slug} to={`/stay/${r.slug}`}>{r.name}</Link>)}</div>
        <Link className="sheet-main" to="/dining">Dining</Link>
        <Link className="sheet-main" to="/experiences">Experiences</Link>
        <Link className="sheet-main" to="/gallery">Gallery</Link>
        <Link className="sheet-main" to="/about">The House</Link>
        <Link className="sheet-main" to="/walk">Walk the House</Link>
        <Link className="sheet-main" to="/enquire">Enquire</Link>
      </nav>
    </header>
  )
}
