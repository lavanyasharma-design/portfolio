import { rng } from '../components/play/crayon'

/**
 * The hover captions' crayon label (hers, 2026-12-24): a rectangle with slightly rounded, uneven edges, coloured in
 * with pencil strokes in the page's own colour (the fill of a hand-painted bubble she sent), the words in its
 * deep shade (white words on the full colour read too dark, hers).
 * A speech bubble with a tail was tried first; she kept its fill and dropped the shape.
 * Drawn on a canvas behind the words, to their size; the same words always get the same drawing. The colour is the
 * host's --crayon. Painted on the processor (willReadFrequently), so a first hover never waits for Chrome to
 * build a graphics program.
 */
const PAD = 8   // room round the words' box for the stray strokes

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`

export function paintLabel(host, words) {
  let c = host.querySelector(':scope > canvas')
  if (!c) {
    c = document.createElement('canvas')
    c.setAttribute('aria-hidden', 'true')
    c.style.cssText = `position:absolute;left:${-PAD}px;top:${-PAD}px;z-index:-1;pointer-events:none;max-width:none`
    host.prepend(c)
  }
  const w = host.offsetWidth, h = host.offsetHeight, k = Math.min(3, Math.max(2, devicePixelRatio || 1))
  if (!w || !h) return c
  const key = `${words}|${w}|${h}|${k}`
  if (c.dataset.key === key) return c
  c.dataset.key = key
  c.width = Math.round((w + PAD * 2) * k); c.height = Math.round((h + PAD * 2) * k)
  c.style.width = `${w + PAD * 2}px`; c.style.height = `${h + PAD * 2}px`

  const r = rng([...words].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7))
  const hex = getComputedStyle(host).getPropertyValue('--crayon').trim() || '#e8dbff'
  const base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const ink = getComputedStyle(host).color.match(/\d+/g).slice(0, 3).map(Number)   // the words' colour tints the strokes
  const pale = mix(base, [255, 255, 255], 0.75), deep = mix(base, ink, 0.22)
  const g = c.getContext('2d', { willReadFrequently: true })
  g.setTransform(k, 0, 0, k, PAD * k, PAD * k)
  g.lineCap = g.lineJoin = 'round'

  // the rectangle, by hand: points round it, each a touch off
  const R = 4, sway = r() * 6
  const outline = (off, shake) => {
    const pts = [], corner = (cx, cy, from) => { for (let i = 0; i <= 3; i++) { const a = from + (i / 3) * (Math.PI / 2); pts.push([cx + Math.cos(a) * (R + off), cy + Math.sin(a) * (R + off)]) } }
    const side = (x0, y0, x1, y1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 28)); for (let i = 1; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]) }
    corner(R, R, Math.PI); side(R, -off, w - R, -off)
    corner(w - R, R, -Math.PI / 2); side(w + off, R, w + off, h - R)
    corner(w - R, h - R, 0); side(w - R, h + off, R, h + off)
    corner(R, h - R, Math.PI / 2); side(-off, h - R, -off, R)
    return pts.map(([x, y]) => [x + (r() - 0.5) * shake, y + Math.sin(x / 34 + sway) * 0.6 + (r() - 0.5) * shake])
  }
  const trace = (pts) => {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    g.beginPath(); g.moveTo(...mid(pts.at(-1), pts[0]))
    pts.forEach((p, i) => g.quadraticCurveTo(...p, ...mid(p, pts[(i + 1) % pts.length])))
    g.closePath()
  }
  const body = outline(0, 0.9)
  g.fillStyle = css(base)
  trace(body); g.fill()

  // coloured in along its length: pencil strokes, paler where the paint is thin, a few heavier
  g.save(); trace(body); g.clip()
  const tilt = -0.05 - r() * 0.05
  for (let i = 0, n = Math.round((w * h) / 34); i < n; i++) {
    const x = r() * (w + 30) - 30, y = r() * h, len = 14 + r() * 58, light = r() < 0.45
    g.strokeStyle = css(light ? pale : deep, light ? 0.25 + r() * 0.45 : 0.12 + r() * 0.26)
    g.lineWidth = 0.5 + r() * 1.1
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + len * tilt * 0.5 + (r() - 0.5) * 2, x + len, y + len * tilt); g.stroke()
  }
  g.restore()
  // the edge gone over a few times, never quite on the same line
  for (let i = 0; i < 4; i++) {
    trace(outline(i < 2 ? 0.2 : -1.2, 1.2))
    g.strokeStyle = css(i === 3 ? deep : base, 0.5); g.lineWidth = 0.8 + r() * 0.6; g.stroke()
  }
  return c
}
