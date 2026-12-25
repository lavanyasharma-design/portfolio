import { animate, inView, scroll } from 'motion'
import { EASE } from '../../lib/motion'   // the site's ease out (--ease-out)

/**
 * Motion on a case study page, set up once per page (imperative, like the rest of the site):
 * - blocks marked data-rise rise in as they reach the screen (opacity, 12px, 0.4s; no blur since
 *   2026-12-25: on a first visit Chrome stalled building its graphics program, 183 to 200 ms on Bolt, 83 to 117 without;
 *   her values from ?parallax, 2026-11-19);
 * - panels' contents marked data-parallax drift against the scroll, so the clips and pictures
 *   move a touch slower than the words around them;
 * - clips (data-clip) play only while on screen, like Mavis Lo's, starting once (nearly) whole on screen.
 * Reduced motion: no rise, no drift; clips still play when on screen but don't loop forever.
 * `?parallax` opens a live panel with "copy values".
 */
export const CASE_MOTION = {
  drift: 10,        // px each way the panel contents travel across a full pass of the screen
  driftMax: 0.05,   // ...but never more than this share of the panel's height (small panels on phones)
  rise: 12,         // px a block rises from
  riseTime: 0.4,    // s
  riseAt: 0.05,     // how far up from the bottom of the screen a block starts rising (fraction)
}


// with ?parallax open, the panel's values persist on this device so a reload shows the rise again
const KEY = 'case-motion-v1'
if (new URLSearchParams(location.search).has('parallax')) {
  try { Object.assign(CASE_MOTION, JSON.parse(localStorage.getItem(KEY)) || {}) } catch { /* private mode */ }
}

export function mountCaseMotion(root) {
  const M = CASE_MOTION
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const stops = []

  if (!reduce) {
    root.classList.add('cs-motion')
    const rise = (el) => animate(el, { opacity: [0, 1], y: [M.rise, 0] },
      { duration: M.riseTime, ease: EASE })
    // a block already on the first screen when the page opens, even only its top edge, rises with the page;
    // the rest wait until they're `riseAt` up the screen (hers, 2026-12-07: About's gallery title sat at the
    // foot of the screen, inside that strip, and stayed hidden until a scroll). Measured a frame later, once
    // the page has laid itself out (About's words flow in after this mounts)
    const raf = requestAnimationFrame(() => {
      root.querySelectorAll('[data-rise]').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.top < innerHeight && r.bottom > 0) rise(el)
        else stops.push(inView(el, () => { rise(el) }, { margin: `0px 0px -${M.riseAt * 100}% 0px` }))
      })
    })
    stops.push(() => cancelAnimationFrame(raf))
    // each panel's height, measured when it changes rather than on every scroll frame: reading it there
    // made the browser recalculate styles once per panel per frame (2026-11-23, the performance pass)
    const heights = new Map()
    const ro = new ResizeObserver((entries) => entries.forEach((e) => heights.set(e.target, e.borderBoxSize?.[0]?.blockSize ?? e.target.offsetHeight)))
    stops.push(() => ro.disconnect())
    root.querySelectorAll('[data-parallax]').forEach((el) => {
      const panel = el.parentElement
      heights.set(panel, panel.offsetHeight)   // once now, so a panel already on screen drifts from the start
      ro.observe(panel)
      let last = null
      // progress 0 as the panel enters at the bottom, 1 as it leaves at the top
      stops.push(scroll((p) => {
        const drift = Math.min(M.drift, (heights.get(panel) ?? 0) * M.driftMax)
        const y = ((0.5 - p) * 2 * drift).toFixed(2)
        if (y === last) return   // off screen the progress sits at 0 or 1: nothing to write
        last = y
        el.style.transform = `translate3d(0, ${y}px, 0)`
      }, { target: panel, offset: ['start end', 'end start'] }))
    })
  }

  root.querySelectorAll('video[data-clip]').forEach((v) => {
    if (reduce) v.loop = false
    // load a screen ahead, so a clip is ready to play when it arrives (it sat empty while it loaded on phones)
    stops.push(inView(v, () => {
      if (v.preload === 'auto') return
      v.preload = 'auto'
      if (v.paused && v.readyState === 0) v.load()  // never when it has already started playing
    }, { margin: '0px 0px 100% 0px' }))
    // play once the clip is (nearly) whole on screen, so it starts where you can see it from the beginning
    // (hers, 2026-11-21: at 35% on screen the subscriptions clip began before she reached it); a panel taller
    // than the window starts once it fills most of it. It keeps playing until less than a quarter is left in
    // view, so a small scroll while watching doesn't stop it
    const h = v.getBoundingClientRect().height || 1
    const start = Math.min(0.9, (innerHeight * 0.85) / h)
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= start - 0.01) v.play().catch(() => {})
      else if (e.intersectionRatio < 0.25) v.pause()
    }, { threshold: [0, 0.25, start] })
    io.observe(v)
    stops.push(() => io.disconnect())
    // once the page has gone, let its clips go too: a phone holds a removed clip in memory until it gets round to it,
    // and going in and out of case studies piled them up (2026-12-25). Later, and only if it really left the page:
    // development runs this clean-up once with the page still up
    stops.push(() => setTimeout(() => {
      if (v.isConnected) return
      v.pause(); v.removeAttribute('src'); v.load()
    }, 1000))
  })

  return () => stops.forEach(stop => stop())
}

/** ?parallax: sliders for the drift and the rise; changes apply to blocks that rise after them. */
export function mountCaseMotionPanel() {
  const M = CASE_MOTION
  const rows = [
    ['drift', 'drift (px each way)', 0, 80, 1],
    ['driftMax', 'drift cap (of panel)', 0, 0.3, 0.01],
    ['rise', 'rise (px)', 0, 40, 1],
    ['riseTime', 'rise time (s)', 0.2, 1.6, 0.05],
    ['riseAt', 'rise starts (screen)', 0, 0.4, 0.01],
  ]
  const el = document.createElement('div')
  el.className = 'tune-panel'
  el.style.cssText = 'left:12px;top:auto;bottom:100px'
  el.innerHTML = `<b>case study motion</b>
    ${rows.map(([k, label, min, max, step]) =>
      `<label><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${M[k]}"><output>${M[k]}</output></label>`).join('')}
    <small style="color:#616161">drift shows as you scroll; reload to see a new rise (values are kept)</small>
    <button type="button" class="copy">copy values</button>`
  el.addEventListener('input', (e) => {
    const k = e.target.dataset.k; if (!k) return
    M[k] = +e.target.value
    e.target.nextElementSibling.textContent = e.target.value
    try { localStorage.setItem(KEY, JSON.stringify(M)) } catch { /* private mode */ }
    dispatchEvent(new Event('scroll'))
  })
  el.querySelector('.copy').addEventListener('click', (e) => {
    navigator.clipboard?.writeText(JSON.stringify(M, null, 2)); e.target.textContent = 'copied'
  })
  document.body.append(el)
  return el
}
