import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { jumpToTop } from './lib/smoothScroll'
import { pageReady } from './pages/routes'

// A minimal client-side router: no library, two pages. Moving between pages without a reload
// keeps the AudioContext alive and means returning home doesn't replay the window intro.

const subscribe = (fn) => {
  addEventListener('popstate', fn)
  return () => removeEventListener('popstate', fn)
}
const getPath = () => location.pathname.replace(/\/$/, '') || '/'

export const usePath = () => useSyncExternalStore(subscribe, getPath)

// true once the visitor has moved between pages in this load. Arriving home that way skips the
// window intro; a reload starts fresh, so reloading the home page lands on the intro again.
export let navigatedInSite = false

/* The page change (hers, 2026-11-22: one page transition, soft): the old page fades out quickly and the new
   one fades in with a small rise, through the browser's View Transitions (CSS in index.css). The nav bar sits
   outside it, so its highlight's glide shows. React paints the new page inside the transition (flushSync),
   at the top of the page. Browsers without View Transitions (Firefox for now) and reduced motion: straight
   to the new page, as before. */
let pending = null   // the page a click is waiting on, so only the last click wins
let changing = null  // that wait, until the new page is up (lib/pageSettled.js waits on it)
export const pageChange = () => changing ?? Promise.resolve()

// when the page change's new frame is on screen. During a View Transition the screen holds the old page
// until the new one has rendered and been captured, which can take a good part of a second (the next page
// setting itself up); an animation started inside the swap runs unseen meanwhile. The nav bar's glide waits
// on this so it plays where you can see it (hers, 2026-12-07: the highlight sat on the old item, then jumped)
let shown = Promise.resolve()
export const pageShown = () => shown

export function navigate(path) {
  if (getPath() === path) return
  navigatedInSite = true
  // pages load as their own files (pages/routes.js). Usually already fetched in the background, pictures
  // too; if not, the old page stays up (and usable) until the new one's code and first pictures have
  // arrived, then the change plays. If the code can't be fetched (a dropped connection, or a new deploy
  // replaced the file), load the page the ordinary way.
  const swap = () => {
    history.pushState(null, '', path)
    flushSync(() => dispatchEvent(new PopStateEvent('popstate')))
    jumpToTop()
  }
  const target = path
  const wait = changing = pageReady(path).then(() => {
    if (pending !== target) return   // another click came in while this one waited
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const vt = document.startViewTransition(swap)   // runs swap later, so `shown` is set by then
      shown = vt.ready.catch(() => {})
    } else { shown = Promise.resolve(); swap() }
  }, () => location.assign(path)).finally(() => { if (changing === wait) changing = null })
  pending = target
}
