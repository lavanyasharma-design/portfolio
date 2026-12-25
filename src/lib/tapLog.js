/* ?taps (any page; it stays up as you move between pages): every tap that starts on a page link, as the browser
   tells it, with ms since the finger landed, and when the new page came. For a phone, where a tap misbehaves and
   nothing here can copy it (2026-12-25: EMI on an iPhone needed two taps). "copy" gives it as text. */
export function mountTapLog() {
  const el = document.createElement('div')
  el.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99;max-height:32vh;overflow:auto;padding:8px;border-radius:8px;background:#fffffff2;border:1px solid #dac2ff;font:12px/16px ui-monospace,monospace;color:#1a1a1a;white-space:pre-wrap'
  const copy = document.createElement('button'), text = document.createElement('div')
  copy.textContent = 'copy'
  copy.style.cssText = 'float:right;padding:8px 12px;border:1px solid #dac2ff;border-radius:4px;background:#f6f0ff;font:inherit'
  el.append(copy, text)
  document.body.append(el)
  const taps = []
  let tap = null, moved = 0, path = location.pathname
  const show = () => { text.textContent = taps.slice(-6).reverse().join('\n') || 'tap a page link' }
  const add = (s) => { if (!tap) return; tap.line += ` | ${s} ${Math.round(performance.now() - tap.t)}`; taps[tap.i] = tap.line; show() }
  const place = (p) => `(${Math.round(p.clientX)},${Math.round(p.clientY)})`
  const on = {
    scroll: () => { moved = performance.now() },
    pointerdown: (e) => {
      const link = e.target.closest?.('[data-nav]')
      if (!link) { tap = null; return }
      const now = performance.now()
      tap = { t: now, i: taps.length, line: `${taps.length + 1}. ${path} > ${link.dataset.nav} ${place(e)} page moved ${Math.round(now - moved)} ago, late ${Math.round(now - e.timeStamp)}${e.isPrimary ? '' : ', not primary'}` }
      add('down')
    },
    pointerup: (e) => add('up' + place(e)),
    pointercancel: () => add('taken back'),
    touchend: (e) => add('lift' + place(e.changedTouches[0])),
    touchcancel: () => add('touch ended by phone'),
    click: () => add('click'),
    popstate: () => { if (location.pathname !== path) { path = location.pathname; add('OPENED ' + path); requestAnimationFrame(() => setTimeout(() => add('drawn'))) } },
  }
  for (const [k, f] of Object.entries(on)) addEventListener(k, f, { capture: true, passive: true })
  const onCopy = () => { navigator.clipboard?.writeText(taps.join('\n')).then(() => { copy.textContent = 'copied' }, () => { copy.textContent = 'take a screenshot' }) }
  copy.addEventListener('click', onCopy)
  show()
  return () => { for (const [k, f] of Object.entries(on)) removeEventListener(k, f, { capture: true }); el.remove() }
}
