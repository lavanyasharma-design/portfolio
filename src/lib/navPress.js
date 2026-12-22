import { navigate } from '../router'

/* A press on a page link ([data-nav], the path it opens) always opens its page (hers, 2026-12-23: "i tapped
   work, it played the sound but didnt open the page"). The browser's own click isn't sent when:
   - the finger slides ~15px as it taps (it counts as a scroll: `touch-action` in NavBar.css stops that part),
   - the page changes under the finger, so the bar it came down on has been replaced by the next page's,
   - a page change is playing: its pictures cover the page, and presses land on <html>.
   So the page opens on the lift itself, if that's on or near the link. The click that usually follows asks
   for the same page again, which navigate() ignores. Keyboard clicks go the ordinary way (SectionLink). */
const NEAR = 24   // px outside the link a lift may land

let press = null
const over = (b, e, by = 0) => e.clientX >= b.left - by && e.clientX <= b.right + by && e.clientY >= b.top - by && e.clientY <= b.bottom + by

export function watchNavPresses(onCovered) {
  const down = (e) => {
    press = null
    if (e.button !== 0 || !e.isPrimary || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    let link = e.target.closest?.('[data-nav]')
    if (!link && e.target === document.documentElement) {
      link = [...document.querySelectorAll('[data-nav]')].find((l) => !l.closest('.hidden') && over(l.getBoundingClientRect(), e))
      if (link) onCovered(link.dataset.sound)   // the link never saw this press, so its sound is played for it
    }
    if (link) press = { id: e.pointerId, path: link.dataset.nav, box: link.getBoundingClientRect() }
  }
  const up = (e) => {
    const p = press
    press = null
    if (p && p.id === e.pointerId && over(p.box, e, NEAR)) navigate(p.path)
  }
  const cancel = () => { press = null }
  addEventListener('pointerdown', down, true)
  addEventListener('pointerup', up, true)
  addEventListener('pointercancel', cancel, true)
  return () => {
    removeEventListener('pointerdown', down, true)
    removeEventListener('pointerup', up, true)
    removeEventListener('pointercancel', cancel, true)
  }
}
