import { useSyncExternalStore } from 'react'

/** Movement that runs on its own (drift, birds, the corridor). Scroll-driven movement is separate. */
let paused = false
const subs = new Set<() => void>()
const still = matchMedia('(prefers-reduced-motion: reduce)')
export const ambientOn = () => !paused && !still.matches
export const toggleAmbient = () => { paused = !paused; document.documentElement.classList.toggle('is-paused', paused); subs.forEach((f) => f()) }
export const useAmbient = () => useSyncExternalStore((f) => { subs.add(f); still.addEventListener('change', f); return () => { subs.delete(f); still.removeEventListener('change', f) } }, ambientOn)

/** Calls back every frame while the element is near the screen. Time step is capped so a background tab cannot jump. */
export function frameLoop(el: Element, tick: (dt: number, t: number) => void, margin = '0px') {
  let raf = 0, last = 0
  const run = (t: number) => { raf = requestAnimationFrame(run); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; tick(dt, t / 1000) }
  const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(run) } }, { rootMargin: margin })
  io.observe(el)
  return () => { cancelAnimationFrame(raf); io.disconnect() }
}

export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a))
export const easeOut = (t: number) => 1 - (1 - t) ** 4
export const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2)
