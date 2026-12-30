import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(query); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) },
    () => matchMedia(query).matches,
  )
}
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

/** True once the element has entered the viewport. */
export function useSeen<T extends Element>(margin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, margin])
  return [ref, seen] as const
}

/**
 * Reports how far a tall section has scrolled past its sticky child, 0 to 1.
 * Listens to native scroll and only works while the section is on screen.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, onChange: (p: number) => void, enabled = true) {
  const cb = useRef(onChange)
  useEffect(() => { cb.current = onChange })
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let raf = 0, last = -1
    const read = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))
      if (p !== last) { last = p; cb.current(p) }
    }
    const queue = () => { raf ||= requestAnimationFrame(read) }
    const resize = () => { last = -1; queue() }
    read()
    addEventListener('scroll', queue, { passive: true })
    addEventListener('resize', resize)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', queue); removeEventListener('resize', resize) }
  }, [ref, enabled])
}
