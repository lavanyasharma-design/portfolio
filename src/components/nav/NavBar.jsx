import { useLayoutEffect, useRef } from 'react'
import { DUR, EASE } from '../../lib/motion'
import { applyNavLook, mountNavPanel } from './navLook'
import SectionLink from '../home/SectionLink'
import Butterfly from '../home/Butterfly'
import { navigate, pageShown } from '../../router'
import { playButterflySound } from '../../lib/sound/notes'
import './NavBar.css'

/**
 * The floating navigation bar on every page but home. Figma: the Work page's own component
 * "navigation bar/desktop" (298:12907, instance 298:12910), and its phone version in
 * "Work - port view" (346:9412), which sits at the bottom of the screen on a page-coloured band.
 *
 * The butterfly goes home, and is the home page's butterfly: hover or tap and it twitches, glows
 * and plays its wing flutter. [work] [about] [play] are the home page's section links (same press
 * animation and sound), with the current page highlighted.
 * `hidden` slides it away (phones, near the footer: see Work.jsx).
 *
 * Moving between pages (hers, 2026-11-22: "smart animate", soft rather than a plain tap): the highlight
 * is one pill that remembers where it sat on the page you came from and glides sideways to the new
 * page's item, easing out and turning from that section's colour to this one's, while the bar's outline
 * fades over to the new section's colours. Reduced motion: it's simply there.
 */
const SLIDE = {
  duration: DUR.slow,            // s, the glide (the site's slow timing)
  ease: EASE,                    // the site's ease out
}

// the section the bar shows (or showed), and when it went away (null while it's still up), so the next
// page's bar can start there. The next page renders before this bar's cleanup runs, so it's kept
// while the bar is up, not written as it goes
let last = null

const HIGHLIGHT = { work: '--color-purple-highlight', about: '--color-teal-highlight', play: '--color-pink-highlight' }
const colourOf = (name) => getComputedStyle(document.documentElement).getPropertyValue(HIGHLIGHT[name]).trim()

function NavBar({ active, hidden = false }) {
  const bflyRef = useRef(null)
  const navRef = useRef(null)
  const pillRef = useRef(null)
  // where the glide starts: the page you came from, if you came from one a moment ago
  const from = useRef(
    last && last.section !== active && (last.at === null || performance.now() - last.at < 600)
      && !matchMedia('(prefers-reduced-motion: reduce)').matches ? last.section : null,
  )
  const fromRef = useRef(null)

  // the outline and float (navLook.js); ?nav opens its panel
  // before the first paint, so the glow layers sit on the stroke as drawn from the start; again on a resize
  // or zoom (the stroke's drawn width follows the screen's pixel ratio)
  useLayoutEffect(() => {
    applyNavLook()
    const panel = new URLSearchParams(location.search).has('nav') ? mountNavPanel() : null
    const refit = () => applyNavLook()
    addEventListener('resize', refit)
    return () => { panel?.remove(); removeEventListener('resize', refit) }
  }, [])

  useLayoutEffect(() => {
    const nav = navRef.current, pill = pillRef.current
    const at = (name) => {
      const el = name && nav.querySelector(`.sec.${name}`)
      return el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null
    }
    const place = (p, name) => {
      pill.style.transform = `translate(${p.x}px, ${p.y}px)`
      pill.style.width = `${p.w}px`; pill.style.height = `${p.h}px`
      pill.style.background = colourOf(name)
    }
    const to = at(active)
    pill.style.opacity = to ? '1' : '0'
    if (!to) return undefined
    place(to, active)
    const start = at(from.current)
    if (start) {
      // only what the compositor moves on its own (transform, opacity), so the glide stays smooth while
      // the new page is still setting itself up: the pill slides and stretches from the old item to the
      // new one, and the old section's colour, on a layer inside it, fades away
      const old = pill.firstElementChild
      old.style.background = colourOf(from.current)
      // the bar's outline and glow crossfade with it, by opacity (NavBar.css, .nav-from): the old section's
      // fade off over the new, and the new glow fades in
      const outline = fromRef.current
      const fade = { duration: SLIDE.duration * 1000, easing: `cubic-bezier(${SLIDE.ease.join(',')})` }
      const moves = [
        pill.animate({
          transform: [`translate(${start.x}px, ${start.y}px) scaleX(${start.w / to.w})`, `translate(${to.x}px, ${to.y}px) scaleX(1)`],
        }, fade),
        old.animate({ opacity: [1, 0] }, fade),
        outline.animate({ opacity: [1, 0] }, fade),
        nav.animate({ opacity: [0, 1] }, { ...fade, pseudoElement: '::before' }),
      ]
      // held on their first frame (the bar as it was on the page you came from) until the new page is on
      // screen, then they play: started here they ran while the screen still held the old page (router.js)
      moves.forEach(a => a.pause())
      let live = true
      pageShown().then(() => { if (live) moves.forEach(a => a.play()) })
      return () => { live = false; moves.forEach(a => a.cancel()) }
    }
    // the items can change size (fonts arriving, a phone turning): follow them
    const ro = new ResizeObserver(() => { const p = at(active); if (p) place(p, active) })
    ro.observe(nav)
    return () => ro.disconnect()
  }, [active])

  // remember this section while the bar is up, and when it went (a page without the bar, home, in between: no glide)
  useLayoutEffect(() => {
    const mine = { section: active, at: null }
    last = mine
    return () => { mine.at = performance.now() }
  }, [active])

  const home = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return
    e.preventDefault()
    navigate('/')
  }
  return (
    <div className={`nav-dock${hidden ? ' hidden' : ''}`}>
      <nav ref={navRef} className="navbar" aria-label="Sections" data-section={active} data-no-motif>
        <span ref={fromRef} className="nav-from" data-section={from.current ?? active} aria-hidden="true" />
        <span ref={pillRef} className="nav-pill" aria-hidden="true"><span className="nav-pill-from" /></span>
        <a className="nav-logo" href="/" onClick={home} aria-label="Home">
          <span className="nav-logo-turn">
            <Butterfly bflyRef={bflyRef} onPress={playButterflySound} />
          </span>
        </a>
        <SectionLink name="work" to="/work" current={active === 'work'} />
        <SectionLink name="about" to="/about" current={active === 'about'} />
        <SectionLink name="play" current={active === 'play'} />
      </nav>
    </div>
  )
}

export default NavBar
