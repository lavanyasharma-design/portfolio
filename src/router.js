import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { jumpToTop } from './lib/smoothScroll'
import { pageReady } from './pages/routes'
import { DUR, EASE } from './lib/motion'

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
/* Safari's engine (every browser on an iPhone, DuckDuckGo and Chrome included) doesn't use View Transitions:
   in Playwright's WebKit, opening About inside one crashed the page every time (2026-12-23), and a crashed page
   reloads itself, sound and all. There the new page rises in on its own, the same 8px over the same time; the
   nav bar stays outside it, so its pill still glides. */
const WEBKIT = 'GestureEvent' in window || (/AppleWebKit/.test(navigator.userAgent) && !/Chrom(e|ium)\//.test(navigator.userAgent))
function riseIn() {
  for (const el of document.querySelectorAll('main')) {
    el.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: DUR.base * 1000, easing: `cubic-bezier(${EASE})` })
  }
}

const STALLED = 4000   // ms a click waits for a page's code; a download that never ends used to hold it for good (2026-12-23)
let pending = null   // the page last asked for, so only the last click wins
let changing = null  // that wait, until the new page is up (lib/pageSettled.js waits on it)
export const pageChange = () => changing ?? Promise.resolve()

export function navigate(path) {
  // already here: call off a change to another page that hasn't happened yet
  if (getPath() === path) { pending = path; return }
  if (changing && pending === path) return   // the same page asked for twice (a press and its click)
  navigatedInSite = true
  // pages load as their own files (pages/routes.js). Usually already fetched in the background, pictures
  // too; if not, the old page stays up (and usable) until the new one's code and first pictures have
  // arrived, then the change plays. If the code can't be fetched (a dropped connection, or a new deploy
  // replaced the file), load the page the ordinary way.
  const swap = () => {
    if (pending !== target || getPath() === path) return   // another click came in before the change played
    history.pushState(null, '', path)
    flushSync(() => dispatchEvent(new PopStateEvent('popstate')))
    jumpToTop()
  }
  const target = path
  let timer
  const stalled = new Promise((_, no) => { timer = setTimeout(no, STALLED) })
  const wait = changing = Promise.race([pageReady(path), stalled]).then(() => {
    if (pending !== target) return   // another click came in while this one waited
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (document.startViewTransition && !WEBKIT && !still) return document.startViewTransition(swap).updateCallbackDone.catch(() => {})
    swap()
    if (WEBKIT && !still && path !== '/') riseIn()   // home has its own rises
  }, () => { if (pending === target) location.assign(path) }).finally(() => { clearTimeout(timer); if (changing === wait) changing = null })
  pending = target
}
