import { useEffect, useRef, useState, type CSSProperties, type ElementType } from 'react'
import { useReducedMotion } from '../lib/hooks'
import { easeOut } from '../lib/ambient'
import { holdText } from '../lib/reveal'

/** A heading set so that each word can rise into place. Screen readers get it as one plain sentence. */
export function Say({ as: T = 'h2', id, className, children }: { as?: ElementType; id?: string; className?: string; children: string | string[] }) {
  const lines = [children].flat(), count = lines.join(' ').split(' ').length
  let i = 0
  return (
    <T id={id} className={className} data-say="" aria-label={/^h\d$/.test(String(T)) ? lines.join(' ') : undefined} style={{ '--s': `${Math.min(120, Math.round(900 / count))}ms` } as CSSProperties}>
      {lines.map((line, k) => {
        const words = line.split(' ').flatMap((w, n) => [n ? ' ' : '', <i key={n} className="w"><i style={{ '--i': i++ } as CSSProperties}>{w}</i></i>])
        return lines.length > 1 ? [k ? ' ' : '', <span key={k} className="ln">{words}</span>] : words
      })}
    </T>
  )
}

/** Page changes: tall slats stand over the new page and lift away, like the ones between sections. */
export function Curtain({ path }: { path: string }) {
  const reduced = useReducedMotion()
  const [last, setLast] = useState(path)
  const [turns, setTurns] = useState(0)
  if (last !== path) { setLast(path); setTurns(turns + 1); if (!reduced) holdText(260) }
  if (!turns || reduced) return null
  return <div className="curtain" key={turns} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': Math.abs(i - 4) } as CSSProperties} />)}</div>
}

let before = 0
/** A figure that counts from the last one shown. Only the final number is read aloud. */
export function Count({ to, className }: { to: string; className?: string }) {
  const el = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const end = Number(to), from = before; before = end
    if (reduced || from === end) return
    let raf = 0; const t0 = performance.now()
    const step = (t: number) => { const p = Math.min(1, Math.max(0, (t - t0) / 700)); el.current!.textContent = String(Math.round(from + (end - from) * easeOut(p))).padStart(to.length, '0'); if (p < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, reduced])
  return <b className={className}><span className="sr-only">{to}</span><span ref={el} aria-hidden="true">{to}</span></b>
}
