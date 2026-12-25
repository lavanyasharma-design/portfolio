import { useEffect } from 'react'
import Home from './pages/Home'
import PageGuard from './components/PageGuard'
import { pages, preloadPagesWhenIdle } from './pages/routes'
import { SOON } from './site'
import { usePath } from './router'
import { armUnlockOnFirstGesture, holdSoundUntil } from './lib/sound/engine'
import { watchNavPresses } from './lib/navPress'
import { play } from './lib/sound/notes'
import { pageSettled } from './lib/pageSettled'
import { startSmoothScroll, stopSmoothScroll } from './lib/smoothScroll'

// ?soon shows the Coming Soon face on every path (site.js)
function App() {
  const path = usePath()
  // sound wakes on the first click, tap or key (dragging the window open counts) and loads then.
  // The Coming Soon face has nothing to play, so it never downloads the samples. The samples wait for the
  // page on screen to have its pictures (pageSettled), so a click that opens a page isn't queued behind them.
  useEffect(() => { if (!SOON) { holdSoundUntil(() => pageSettled()); armUnlockOnFirstGesture(); preloadPagesWhenIdle() } }, [])
  useEffect(() => SOON ? undefined : watchNavPresses(play), [])
  // ?sound: the sound panel (lib/sound/soundPanel.js), on every page so the nav bar's sounds can be tried in place
  useEffect(() => {
    if (SOON || !new URLSearchParams(location.search).has('sound')) return
    let el = null, gone = false
    import('./lib/sound/soundPanel').then(({ mountSoundPanel }) => { if (!gone) el = mountSoundPanel() })
    return () => { gone = true; el?.remove() }
  }, [])
  // ?perf: how the page runs on this machine (lib/perfProbe.js), fetched only when asked for
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('perf')) return
    let stop = null, gone = false
    import('./lib/perfProbe').then(({ mountPerfProbe }) => { if (!gone) stop = mountPerfProbe() })
    return () => { gone = true; stop?.() }
  }, [])
  // ?taps: what the browser reports of each tap on the page links (lib/tapLog.js), to read off a phone
  useEffect(() => {
    // once on, it stays on in that tab: moving between pages drops the ?taps, and a crash's reload has to show
    let was = false
    try { was = sessionStorage.getItem('tap-log') !== null } catch { /* private mode */ }
    if (!was && !new URLSearchParams(location.search).has('taps')) return
    let stop = null, gone = false
    import('./lib/tapLog').then(({ mountTapLog }) => { if (!gone) stop = mountTapLog() })
    return () => { gone = true; stop?.() }
  }, [])
  // smooth scrolling on every page but home (one screen, and the intro's scroll lock): smoothScroll.js
  const home = SOON || !['/work', '/work/bolt', '/work/fci', '/work/emi', '/about', '/play'].includes(path)
  useEffect(() => {
    if (home) stopSmoothScroll()
    else startSmoothScroll()
  }, [home])
  const Page = SOON ? null : pages[path]
  // a mistyped address goes home quietly (hers, 2026-11-23: no "not found" page), and the address bar says so
  const lost = !SOON && !Page && path !== '/'
  useEffect(() => { if (lost) history.replaceState(null, '', '/' + location.search) }, [lost])
  if (!Page) return <PageGuard key="/"><Home /></PageGuard>
  // only waits on a first visit straight to a page (a link or a reload), for its own file; a page that fails
  // reloads itself rather than leaving a blank screen (PageGuard.jsx)
  return <PageGuard key={path}><Page /></PageGuard>
}

export default App
