import { useLayoutEffect } from 'react'
import { useReducedMotion } from './hooks'

/**
 * Every piece of text arrives once, in one of four ways, as it comes into view:
 *   say   headings rise word by word from behind an edge (markup from <Say>)
 *   lit   paragraphs are uncovered by a soft sweep of light
 *   row   lists, facts and fields are drawn along their hairline
 *   rise  links, buttons and small labels lift into place
 *   hold  keeps an element's own entrance waiting until it can be seen
 * State lives in data attributes, which React leaves alone. Without this script everything is simply visible.
 */
const kinds: [string, string][] = [
  ['say', '[data-say]'],
  ['hold', '.dive-copy'],
  ['row', 'dl > div, .course li, .exp-items li, .room-facts li, .field'],
  ['rise', '.btn, .text-link, .back, .jump a, .filters button, [role=tab], h3, h4, .footer h2, .footer-cols a, .credits li, .gallery li, .room-thumbs button, .why-card, .weft-badge, .weft-card, .dive-card, .dive-ruler, .band form, .glass, .room-next span > span'],
  ['lit', 'p:not(.sr-only, .error, [role], [aria-hidden])'],
]
const all = kinds.map(([, s]) => s).join(', ')
// These run their own scenes. Headings and the first card in the tour still wait to be seen.
const scenes = '.hero-area, .why:not(.is-still), .header, dialog, .sr-only, .prologue-copy > p'
const kindOf = (el: Element) => kinds.find(([, s]) => el.matches(s))![0]

let quietUntil = 0
/** After a page change, the first text waits for the curtain to lift. */
export const holdText = (ms: number) => { quietUntil = performance.now() + ms }

function start(root: HTMLElement) {
  const finish = (el: HTMLElement) => { el.dataset.in = 'done'; el.style.removeProperty('--d') }
  const play = (el: HTMLElement, delay = 0) => {
    near.unobserve(el); edge.unobserve(el)
    el.style.setProperty('--d', `${Math.round(delay)}ms`); el.dataset.in = 'go'
    void Promise.allSettled(el.getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished)).then(() => finish(el))
  }
  const seen: IntersectionObserverCallback = (entries) => {
    let n = 0
    const wait = Math.max(0, quietUntil - performance.now())
    for (const e of entries) {
      const el = e.target as HTMLElement
      // Things that arrive together follow one another, but never keep a reader waiting.
      if (!e.isIntersecting) continue
      if (e.boundingClientRect.bottom < 0) { near.unobserve(el); edge.unobserve(el); finish(el) }
      else play(el, wait + Math.min(660, n++ * 110))
    }
  }
  // Reaches far above the screen, so text jumped past in one go is still noticed.
  const near = new IntersectionObserver(seen, { rootMargin: '100000px 0px -14% 0px' })
  // The foot of the page can never scroll higher, so it does not wait to.
  const edge = new IntersectionObserver(seen, { rootMargin: '100000px 0px 0px 0px' })
  const watch = (el: HTMLElement) => (el.closest('.footer') ? edge : near).observe(el)

  const scan = (top: Element) => {
    for (const el of [top, ...top.querySelectorAll(all)]) {
      if (!(el instanceof HTMLElement) || !el.matches(all) || el.dataset.in || el.closest(scenes) || el.parentElement!.closest('[data-in]')) continue
      if (el.closest('.tour') && !el.matches('[data-say], .glass')) continue
      el.dataset.kind = kindOf(el); el.dataset.in = 'wait'; if (ready) watch(el); else held.push(el)
    }
  }
  // Words wait for their typeface, briefly, so no letter changes shape on the way up.
  let ready = document.fonts.status === 'loaded'
  const held: HTMLElement[] = []
  if (!ready) void Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]).then(() => { ready = true; held.splice(0).forEach((el) => el.isConnected && el.dataset.in === 'wait' && watch(el)) })
  scan(root)
  const added = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => n instanceof HTMLElement && n.isConnected && scan(n))
      // A tab that opens shows its text again.
      else if (m.target instanceof HTMLElement && !m.target.hidden) m.target.querySelectorAll<HTMLElement>('[data-in=done]').forEach((el) => { el.dataset.in = 'wait'; watch(el) })
    }
  })
  added.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] })
  // Nothing the keyboard lands on may still be hidden.
  const focus = (e: FocusEvent) => { const el = (e.target as Element).closest<HTMLElement>('[data-in=wait]'); if (el) play(el) }
  root.addEventListener('focusin', focus)
  return () => {
    added.disconnect(); near.disconnect(); edge.disconnect(); root.removeEventListener('focusin', focus)
    root.querySelectorAll<HTMLElement>('[data-in]').forEach((el) => { delete el.dataset.in; delete el.dataset.kind })
  }
}

export function useReveals() {
  const reduced = useReducedMotion()
  useLayoutEffect(() => (reduced ? undefined : start(document.getElementById('root')!)), [reduced])
}
