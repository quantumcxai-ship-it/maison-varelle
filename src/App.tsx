import { useEffect, useRef } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import routes from './data/routes.json'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Curtain } from './components/Motion'
import { useReveals } from './lib/reveal'
import Home from './pages/Home'
import Stay, { RoomPage } from './pages/Stay'
import Dining from './pages/Dining'
import Experiences from './pages/Experiences'
import Gallery from './pages/Gallery'
import About from './pages/About'
import Walk from './pages/Walk'
import Enquire from './pages/Enquire'
import Credits from './pages/Credits'
import NotFound from './pages/NotFound'

/** Title, scroll position and focus on every navigation. */
function useNavigationEffects(main: React.RefObject<HTMLElement | null>) {
  const { pathname, hash, key } = useLocation()
  const first = useRef(true)
  const lastPath = useRef('')
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const r = routes.find((x) => x.path === path)
    document.title = r?.title ?? 'Page not found | Maison Varelle'
    document.querySelector('meta[name=description]')?.setAttribute('content', r?.description ?? '')
    const changed = lastPath.current !== path
    lastPath.current = path
    const target = hash ? document.getElementById(hash.slice(1)) : null
    if (target) target.scrollIntoView({ behavior: 'instant' })
    else if (changed && !first.current) scrollTo({ top: 0, behavior: 'instant' })
    if (changed && !first.current) main.current?.focus({ preventScroll: true })
    first.current = false
  }, [pathname, hash, key, main])
  return pathname
}

export default function App() {
  const main = useRef<HTMLElement>(null)
  const pathname = useNavigationEffects(main)
  useReveals()
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
      <Header />
      <Curtain path={pathname} />
      <main id="main" ref={main} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/stay" element={<Stay />} />
          <Route path="/stay/:slug" element={<RoomPage />} />
          <Route path="/dining" element={<Dining />} />
          <Route path="/experiences" element={<Experiences />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/about" element={<About />} />
          <Route path="/walk" element={<Walk />} />
          <Route path="/enquire" element={<Enquire />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer band={!/^\/(enquire|credits|walk)/.test(pathname)} />
    </>
  )
}
