import { StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/libre-caslon-display/latin.css'
import '@fontsource/libre-caslon-text/latin-400-italic.css'
import '@fontsource-variable/hanken-grotesk/wght.css'
import './styles/base.css'
import './styles/chrome.css'
import './styles/home.css'
import './styles/pages.css'
import './styles/motion.css'
import App from './App'

// The homepage arrives with its first screen as HTML. If the keyboard is already on one of its links, stay there.
let held = document.activeElement?.closest('#root a')?.classList[0]
const hold = (e: FocusEvent) => { held = (e.target as Element).closest('#root a')?.classList[0] }
document.addEventListener('focusin', hold)
function KeepFocus() {
  useLayoutEffect(() => {
    document.removeEventListener('focusin', hold)
    if (held && !document.activeElement?.closest('#root')) document.querySelector<HTMLElement>(`${held === 'skip' ? '' : '.hero '}.${held}`)?.focus({ preventScroll: true })
  }, [])
  return null
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}><App /><KeepFocus /></BrowserRouter></StrictMode>,
)
