import 'lenis/dist/lenis.css'

/**
 * Smooth scrolling (Lenis, pinned 1.3.27; on her motion shortlist since 2026-10-05, added 2026-11-22 for the
 * polish pass). A mouse wheel or trackpad glides the page instead of stepping it; touch screens keep their own
 * native scroll (Lenis leaves touch alone by default), and reduced motion scrolls 1:1 (Lenis honours it).
 * It runs on every page but home: the home page is one screen, and its window intro uses a scroll up as a
 * way in while the page is locked. The tune panels (.tune-panel) scroll natively, so their own scrollbars work.
 * Everything that listens for `scroll` (the nav bar stepping aside, the rise-ins, the garden) keeps working:
 * Lenis moves the real window scroll.
 */
let lenis = null, wanted = false

// Lenis is fetched the first time a page needs it, so the home page (which never smooth-scrolls) doesn't
// download it (2026-11-23, the performance pass). Until it arrives the page scrolls natively.
export function startSmoothScroll() {
  wanted = true
  if (lenis) return
  import('lenis').then(({ default: Lenis }) => {
    if (!wanted || lenis) return
    lenis = new Lenis({
      autoRaf: true,
      lerp: 0.1,                                  // how much of the way it catches up each frame: soft, not floaty
      prevent: (node) => !!node.closest?.('.tune-panel'),
    })
  })
}

export function stopSmoothScroll() {
  wanted = false
  lenis?.destroy()
  lenis = null
}

/** to the top at once (a page change), without Lenis gliding back from where the last page was */
export function jumpToTop() {
  dropMomentum()
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  else scrollTo(0, 0)
}

/* A page opened while the last one's scroll is still rolling starts at its top and stays there (hers,
   2026-12-25; found on Work, where the bar stays put while you scroll down): a trackpad keeps sending wheel
   events for a second or two after the fingers lift, and they threw the new page to its footer. That roll is
   ignored until it pauses, picks up again or turns round (a new scroll by the visitor), at most ROLL_MAX.
   Most of it reaches the page only after the change: the browser is busy then and holds the events back, so
   an event made before the new page was up counts as the old roll too. */
const PAUSE = 150, ROLL_MAX = 1500   // ms
const SETTLE = 600   // ms after the change when gaps and bigger steps mean nothing: held back events come late and lumped
let lastWheel = -1e9, size = 0, rolling = null
addEventListener('wheel', (e) => { lastWheel = e.timeStamp; size = e.deltaY }, { passive: true, capture: true })

function dropMomentum() {
  rolling?.()
  const start = performance.now()
  let on = start - lastWheel < PAUSE, last = start, was = on ? size : 0
  const drop = (e) => {
    if (e.timeStamp <= start) on = true
    const settled = e.timeStamp - start > SETTLE
    const fresh = !on || e.deltaY * was < 0 || e.timeStamp - start > ROLL_MAX ||
      (settled && (e.timeStamp - last > PAUSE || Math.abs(e.deltaY) > Math.abs(was) * 1.5 + 10))
    if (fresh) { stop(); return }
    last = Math.max(last, e.timeStamp)
    was = e.deltaY || was
    e.preventDefault()
    e.stopImmediatePropagation()   // before Lenis hears it
  }
  const stop = rolling = () => { removeEventListener('wheel', drop, true); rolling = null }
  addEventListener('wheel', drop, { passive: false, capture: true })
}
