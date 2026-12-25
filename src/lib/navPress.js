import { navigate } from '../router'

/* A press on a page link ([data-nav], the path it opens) always opens its page (hers, 2026-12-23: "i tapped
   work, it played the sound but didnt open the page"). The browser's own click isn't sent when:
   - the finger slides ~15px as it taps (it counts as a scroll: `touch-action` in NavBar.css stops that part),
   - the page changes under the finger, so the bar it came down on has been replaced by the next page's,
   - a page change is playing: its pictures cover the page, and presses land on <html>.
   - the page is still gliding from a scroll on an iPhone (hers, 2026-12-25: on EMI the note played and nothing
     opened, two taps): Safari may take the press back to stop the glide, or give the lift a place on the moving
     page. So a finger landing on the bar during a glide opens the page there and then, without its lift.
   So the page opens on the lift itself, if that's on or near the link. The click that usually follows asks
   for the same page again, which navigate() ignores. Keyboard clicks go the ordinary way (SectionLink). */
const NEAR = 24   // px outside the link a lift may land
const GLIDE = 300   // ms since the page last moved, for a press to count as landing on a glide

let press = null
const over = (b, e, by = 0) => e.clientX >= b.left - by && e.clientX <= b.right + by && e.clientY >= b.top - by && e.clientY <= b.bottom + by

export function watchNavPresses(onCovered) {
  let moved = -Infinity
  const onScroll = () => { moved = performance.now() }
  // a finger that hasn't gone anywhere, by the glass rather than the page (which may be moving under it)
  const still = (p, e) => (p.sx || p.sy) && (e.screenX || e.screenY) && Math.hypot(e.screenX - p.sx, e.screenY - p.sy) <= NEAR
  const down = (e) => {
    const held = press
    press = null
    if (e.button !== 0 || (!e.isPrimary && held) || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    let link = e.target.closest?.('[data-nav]')
    if (!link && e.target === document.documentElement) {
      link = [...document.querySelectorAll('[data-nav]')].find((l) => !l.closest('.hidden') && over(l.getBoundingClientRect(), e))
      if (link) onCovered(link.dataset.sound)   // the link never saw this press, so its sound is played for it
    }
    if (!link) return
    // only in the nav bar: it's there on the next page too, so the lift can't land on something new
    if (e.pointerType === 'touch' && link.closest('.navbar') && Math.min(e.timeStamp, performance.now()) - moved < GLIDE && link.dataset.nav !== '/') {
      // a moment later, once the link has had this press: in Safari's engine the page changed between the two, and the
      // link was gone before it could play its note; the click that would have played it never comes on an iPhone (hers, 2026-12-25: "about lost its sound after 5-6 taps")
      setTimeout(navigate, 0, link.dataset.nav)
      return
    }
    press = { id: e.pointerId, path: link.dataset.nav, box: link.getBoundingClientRect(), sx: e.screenX, sy: e.screenY }
  }
  const up = (e) => {
    const p = press
    press = null
    if (p && p.id === e.pointerId && (over(p.box, e, NEAR) || still(p, e))) navigate(p.path)
  }
  // taken back: wait for the finger to lift. A touch the phone itself ends (a call, the app switcher) sends touchcancel
  const cancel = (e) => { if (press && press.id === e.pointerId && e.pointerType === 'touch') press.taken = true; else press = null }
  const lift = (e) => {
    const p = press
    if (!p?.taken) return
    press = null
    const t = e.changedTouches[0]
    if (!e.touches.length && t && (over(p.box, t, NEAR) || still(p, t))) navigate(p.path)
  }
  const drop = () => { press = null }
  addEventListener('scroll', onScroll, { passive: true, capture: true })
  addEventListener('pointerdown', down, true)
  addEventListener('pointerup', up, true)
  addEventListener('pointercancel', cancel, true)
  addEventListener('touchend', lift, true)
  addEventListener('touchcancel', drop, true)
  return () => {
    removeEventListener('scroll', onScroll, { capture: true })
    removeEventListener('pointerdown', down, true)
    removeEventListener('pointerup', up, true)
    removeEventListener('pointercancel', cancel, true)
    removeEventListener('touchend', lift, true)
    removeEventListener('touchcancel', drop, true)
  }
}
