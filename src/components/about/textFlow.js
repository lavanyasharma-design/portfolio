import { prepare, measureNaturalWidth, clearCache } from '@chenglou/pretext'
import { prepareRichInline, layoutNextRichInlineLineRange, materializeRichInlineLineRange } from '@chenglou/pretext/rich-inline'

/**
 * The About page's words, laid out line by line, with
 * Pretext (chenglou/pretext, pinned 1.0.0), the text-flow pick from her motion shortlist.
 * - The paragraphs start under her photo, on its left edge, in one column that stops short of the Experience
 *   box (hers, 2026-12-27, after a friend's review: they ran beside the photo and the first one over the box,
 *   which read dense, with two left edges), and wrap as the window narrows.
 * - On desktop the line under the pointer turns teal, one line at a time (after Pretext's dynamic-layout
 *   demo). A round space that opened round the pointer was tried and dropped the same day (hers: it made
 *   the words hard to read).
 * Pretext breaks the lines (it measures on a canvas, no DOM reflow), the page paints each line as one
 * absolutely placed row of spans. The real paragraphs stay in the page for screen readers and as the
 * fallback until the fonts are in; the painted rows are aria-hidden.
 *
 * The canvas can't take DM Sans's optical size (the site sets opsz 14), so widths are corrected by the
 * ratio of a DOM-measured paragraph to Pretext's own measure of it.
 */

const HOVER = '(hover: hover) and (pointer: fine)'
const BOX_LIFT = 16   // the box starts its own padding above the words, so {experience} sits on their first line and, with
                      // --words-gap at 16, its top stroke runs level with her photo's bottom one (hers, 2026-12-27)
const BOX_SIDE = 32   // px between the words and the box

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const cls = (r) => (typeof r === 'string' ? '' : [r.u && 'u', r.i && 'i'].filter(Boolean).join(' '))

const fontsFor = (size) => ({
  regular: `400 ${size}px "DM Sans Variable"`,
  italic: `italic 400 ${size}px "DM Sans Variable"`,
})
const prepareRuns = (runs, f) => prepareRichInline(runs.map(r => (typeof r === 'string' ? { text: r, font: f.regular } : { text: r.t, font: r.i ? f.italic : f.regular })))

/** Measures the words before the page is opened (Pretext keeps what it has measured), so the click that opens About
    doesn't wait on it: it stuck for a moment the first time (hers, 2026-12-25). Only with the real fonts in. */
export function measureAhead(paragraphs, size) {
  const f = fontsFor(size)
  if (!document.fonts.check(f.regular) || !document.fonts.check(f.italic)) return
  paragraphs.forEach((runs) => prepareRuns(runs, f))
}

/**
 * root: .ab-flow (.ab-hello with her photo and the intro, the real paragraphs, the lines layer); box: the Experience box.
 * paragraphs: run lists (aboutContent.js). Returns a cleanup.
 */
export function mountTextFlow(root, box, paragraphs) {
  const hello = root.querySelector('.ab-hello')
  const firstP = root.querySelector('.ab-paras p')
  const layer = root.querySelector('.ab-lines')

  let prepared = null, preparedFor = ''
  let ratio = 1, lh = 23, W = 0
  let startY = 0, paraGap = 16
  const pool = []           // painted rows, reused
  let alive = true

  // ---------- fonts and measuring ----------
  function prep() {
    const cs = getComputedStyle(firstP)
    const size = parseFloat(cs.fontSize)
    lh = parseFloat(cs.lineHeight) || Math.round(size * 1.28)
    const key = `${size}`
    if (key === preparedFor) return
    const f = fontsFor(size)
    prepared = paragraphs.map((runs) => ({ runs, prep: prepareRuns(runs, f) }))
    // the correction for opsz: all the words on one line, in the page and on Pretext's canvas
    const probe = document.createElement('span')
    probe.className = 'ab-line ab-probe'
    const sample = [...root.querySelectorAll('.ab-paras p')].map(p => p.textContent).join(' ')
    probe.textContent = sample
    layer.append(probe)
    const dom = probe.getBoundingClientRect().width
    probe.remove()
    const canvas = measureNaturalWidth(prepare(sample, f.regular))
    ratio = canvas > 0 && dom > 0 ? dom / canvas : 1
    preparedFor = key
  }

  // ---------- layout ----------
  /** lays every paragraph out in a column `width` wide; returns the rows and where the words end */
  function layoutAll(width) {
    const rows = []
    const max = Math.max(1, (width * 0.99 - 1) / ratio)
    let y = startY, end = startY
    prepared.forEach(({ prep }, p) => {
      let cursor, range, guard = 0
      while (guard++ < 400 && (range = layoutNextRichInlineLineRange(prep, max, cursor))) {
        rows.push({ p, x: 0, y, w: range.width * ratio, range })
        cursor = range.end
        y += lh
        end = y
      }
      y += paraGap
    })
    return { rows, end }
  }

  // ---------- painting ----------
  // a row keeps its element while its words stay the same, so a resize only moves what didn't change
  function paint(rows) {
    const keyOf = (row) => { const e = row.range.end; return `${row.p}|${row.startKey}|${e.itemIndex},${e.segmentIndex},${e.graphemeIndex}` }
    const byKey = new Map(pool.filter(el => !el.hidden && el._key).map(el => [el._key, el]))
    const used = new Set()
    rows.forEach((row) => { row.key = keyOf(row); const el = byKey.get(row.key); if (el && !used.has(el)) { row.el = el; used.add(el) } })
    const free = pool.filter(el => !used.has(el))
    rows.forEach((row) => {
      let el = row.el
      if (!el) {
        el = free.shift()
        if (!el) { el = document.createElement('div'); el.className = 'ab-line'; layer.append(el); pool.push(el) }
        const { runs, prep } = prepared[row.p]
        const line = materializeRichInlineLineRange(prep, row.range)
        el.innerHTML = line.fragments.map(f =>
          (f.gapBefore > 0 ? `<span class="${cls(runs[f.gapItemIndex] ?? '')}"> </span>` : '')
          + `<span class="${cls(runs[f.itemIndex])}">${esc(f.text)}</span>`).join('')
        el._key = row.key
        row.el = el
      }
      const pos = `translate(${row.x.toFixed(1)}px, ${row.y}px)`
      if (el._pos !== pos) { el.style.transform = pos; el._pos = pos }
      el.hidden = false
    })
    free.forEach(el => { el.hidden = true; el._key = '' })
  }

  // each row's start cursor, so a row's text is only rebuilt when its words change
  function keyRows(rows) {
    const last = {}
    for (const row of rows) {
      const s = last[row.p]
      row.startKey = s ? `${s.itemIndex},${s.segmentIndex},${s.graphemeIndex}` : '0'
      last[row.p] = row.range.end
    }
    return rows
  }

  // ---------- the still layout (on load and resize) ----------
  let pointer = null        // { x, y } in client px, while over the page
  let raf = 0
  let rows = []

  function measure() {
    if (!alive) return
    prep()
    W = root.clientWidth
    paraGap = parseFloat(getComputedStyle(root).getPropertyValue('--para-gap')) || 16
    const wordsGap = parseFloat(getComputedStyle(root).getPropertyValue('--words-gap')) || 16
    startY = hello.offsetTop + hello.offsetHeight + wordsGap
    const beside = getComputedStyle(box).position === 'absolute'   // false once the box drops under the words
    const end = layoutAll(beside ? W - box.offsetWidth - BOX_SIDE : W)
    const top = startY - BOX_LIFT
    box.style.top = beside ? `${top}px` : ''
    const height = beside ? Math.max(end.end, top + box.offsetHeight) : end.end
    root.style.height = `${Math.ceil(height)}px`
    rows = keyRows(end.rows)
    paint(rows)
    light()
  }

  // ---------- the line under the pointer ----------
  // turns teal (hers, 2026-11-22, after Pretext's dynamic-layout demo), one line at a time, only while the
  // pointer is on its words (desktop; reduced motion too, it's only a colour)
  function light() {
    raf = 0
    let at = -1
    if (pointer && matchMedia(HOVER).matches) {
      const b = root.getBoundingClientRect()
      const x = pointer.x - b.left, y = pointer.y - b.top
      const row = rows.find(r => y >= r.y && y < r.y + lh && x >= r.x - 4 && x <= r.x + r.w + 4)
      if (row) at = row.y
    }
    rows.forEach(r => r.el?.classList.toggle('lit', r.y === at))
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(light) }

  const onMove = (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { pointer = { x: e.clientX, y: e.clientY }; run() } }
  const onLeave = () => { pointer = null; run() }
  const onScroll = () => { if (pointer) run() }

  // ---------- start once the fonts are in ----------
  // Already in (the page waits for them, routes.js), it starts at once, before the first paint: started a
  // moment later, the stand-in layout painted first and the gallery jumped (2026-11-23).
  const f = fontsFor(parseFloat(getComputedStyle(firstP).fontSize))
  const ro = new ResizeObserver(() => measure())
  const begin = () => {
    if (!alive || root.classList.contains('flowing')) return
    root.classList.add('flowing')
    measure()
    ro.observe(root); ro.observe(hello); ro.observe(box)
    addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    addEventListener('scroll', onScroll, { passive: true })
  }
  // Never waits forever (2026-11-26): a friend's Dia showed the stand-in layout on every visit, with one
  // Cormorant weight in Times. A font that failed made Promise.all reject, so the words never flowed. Now a
  // failed font, or one still on its way after FONTS_MAX, starts the flow with what the page has, and every
  // font that lands or fails later lays the words out again (Pretext's widths were taken with the old font).
  const FONTS_MAX = 3000
  if (document.fonts.status === 'loaded' && document.fonts.check(f.regular) && document.fonts.check(f.italic)) begin()
  else Promise.race([
    Promise.allSettled([document.fonts.load(f.regular), document.fonts.load(f.italic)]).then(() => document.fonts.ready),
    new Promise((r) => setTimeout(r, FONTS_MAX)),
  ]).then(begin, begin)
  const onFonts = () => { if (alive && root.classList.contains('flowing')) { clearCache(); measure() } }
  document.fonts.addEventListener('loadingdone', onFonts)
  document.fonts.addEventListener('loadingerror', onFonts)

  const stop = () => {
    alive = false
    cancelAnimationFrame(raf)
    ro.disconnect()
    document.fonts.removeEventListener('loadingdone', onFonts)
    document.fonts.removeEventListener('loadingerror', onFonts)
    removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    removeEventListener('scroll', onScroll)
    root.classList.remove('flowing')
    root.style.height = ''
    box.style.top = ''
    pool.forEach(el => el.remove())
  }
  // for the ?about panel: gaps changed, lay the words out again
  stop.relayout = () => { if (root.classList.contains('flowing')) measure() }
  return stop
}
