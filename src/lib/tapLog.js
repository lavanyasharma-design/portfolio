import { notesPlayed } from './sound/notes'
import { audioContext } from './sound/engine'

/* ?taps (any page; it stays up as you move between pages): every tap that starts on a page link, as the browser
   tells it, with ms since the finger landed, when the new page came, whether its note played, and how long the page
   stood still; also any freeze, error or reload in between. For a phone, where a tap misbehaves and nothing here can
   copy it (2026-12-25: EMI on an iPhone needed two taps). Kept through a reload, so a page that crashes and comes
   back shows as one. "copy" gives it as text. */
const KEY = 'tap-log'
const STUCK = 200   // ms without a frame that counts as a freeze
export function mountTapLog() {
  const el = document.createElement('div')
  el.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99;max-height:32vh;overflow:auto;padding:8px;border-radius:8px;background:#fffffff2;border:1px solid #dac2ff;font:12px/16px ui-monospace,monospace;color:#1a1a1a;white-space:pre-wrap'
  const bar = document.createElement('div'), copy = document.createElement('button'), clear = document.createElement('button'), text = document.createElement('div')
  copy.textContent = 'copy'; clear.textContent = 'clear'
  bar.style.cssText = 'float:right;display:flex;gap:8px'
  for (const b of [copy, clear]) { b.style.cssText = 'padding:8px 12px;border:1px solid #dac2ff;border-radius:4px;background:#f6f0ff;font:inherit'; bar.append(b) }
  el.append(bar, text)
  document.body.append(el)
  let lines = []
  try { lines = JSON.parse(sessionStorage.getItem(KEY)) ?? [] } catch { /* private mode */ }
  let tap = null, moved = 0, path = location.pathname, last = performance.now(), raf = 0, touched = '', count = lines.filter((l) => /^\d/.test(l)).length
  const show = () => {
    text.textContent = lines.slice(-8).reverse().join('\n') || 'tap a page link'
    try { sessionStorage.setItem(KEY, JSON.stringify(lines.slice(-200))) } catch { /* private mode */ }
  }
  const note = (s) => { lines.push(s); show() }
  const add = (s, t = tap) => { if (!t) return; t.line += ` | ${s}`; lines[t.i] = t.line; show() }
  const since = () => Math.round(performance.now() - tap.t)
  const step = (s) => { if (tap) add(`${s} ${since()}`) }
  const place = (p) => `(${Math.round(p.clientX)},${Math.round(p.clientY)})`
  const on = {
    scroll: () => { moved = performance.now() },
    pointerdown: (e) => {
      const link = e.target.closest?.('[data-nav]')
      if (!link) { tap = null; touched = (e.target.closest?.('button, a')?.innerText || e.target.className || e.target.tagName).toString().trim().slice(0, 24); return }
      const now = performance.now(), before = notesPlayed()
      tap = { t: now, i: lines.length, line: `${++count}. ${path} > ${link.dataset.nav} ${place(e)} page moved ${Math.round(now - moved)} ago, late ${Math.round(now - e.timeStamp)}${e.isPrimary ? '' : ', not primary'}` }
      step('down')
      const mine = tap, clock = audioContext()?.currentTime
      setTimeout(() => {
        const ctx = audioContext()
        add(`${notesPlayed() > before ? 'note' : 'NO NOTE'}, audio ${ctx?.state ?? 'none'}${ctx && ctx.currentTime === clock ? ' BUT STOPPED' : ''}`, mine)
      }, 700)
    },
    pointerup: (e) => step('up' + place(e)),
    pointercancel: () => step('taken back'),
    touchend: (e) => step('lift' + place(e.changedTouches[0])),
    touchcancel: () => step('touch ended by phone'),
    click: () => step('click'),
    popstate: () => { if (location.pathname !== path) { path = location.pathname; step('OPENED ' + path) } },
    error: (e) => note(`ERROR on ${path}: ${e.message ?? 'a file: ' + (e.target?.src ?? e.target?.href)}`),
    unhandledrejection: (e) => note(`ERROR on ${path}: ${e.reason?.message ?? e.reason}`),
  }
  for (const [k, f] of Object.entries(on)) addEventListener(k, f, { capture: true, passive: true })
  const frame = (t) => {
    const now = performance.now(), gap = now - last
    last = now
    if (gap > STUCK && !document.hidden && t) note(`stuck ${Math.round(gap)} ms on ${path}${tap ? `, ${since()} after tap ${count}` : touched ? `, last touched ${touched}` : ''}`)
    raf = requestAnimationFrame(frame)
  }
  const onShow = () => { last = performance.now() }   // away in another app isn't a freeze
  document.addEventListener('visibilitychange', onShow)
  raf = requestAnimationFrame(frame)
  copy.addEventListener('click', () => { navigator.clipboard?.writeText(lines.join('\n')).then(() => { copy.textContent = 'copied' }, () => { copy.textContent = 'take a screenshot' }) })
  clear.addEventListener('click', () => { lines = []; count = 0; tap = null; show() })
  note(`--- page loaded: ${path}`)
  return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onShow); for (const [k, f] of Object.entries(on)) removeEventListener(k, f, { capture: true }); el.remove() }
}
