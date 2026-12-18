/*
 * Crayon on a canvas, for the play window: her portrait (portrait.js) and whatever visitors draw.
 * A stroke is a run of small "tips" stamped along a line: each tip a speckled disc (a few variants, chosen
 * at random), so the colour catches like wax on paper, never a smooth vector line. Fills are hatched with
 * the same strokes inside a clipped shape, as a child colours in. Everything takes a seeded random, so a
 * drawing re-renders the same after a resize or an undo.
 */

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const VARIANTS = 4
const masks = new Map()   // size -> [canvas]   (the speckled shapes, white)
const tips = new Map()    // size|colour -> [canvas]

function mask(size) {
  const key = Math.max(2, Math.round(size))
  if (masks.has(key)) return masks.get(key)
  const r = rng(key * 977)
  const list = []
  for (let v = 0; v < VARIANTS; v++) {
    const c = document.createElement('canvas')
    const s = key + 4
    c.width = c.height = s
    const g = c.getContext('2d')
    const img = g.createImageData(s, s)
    const cx = s / 2, R = key / 2
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cx)
      const edge = R * (0.82 + r() * 0.3)
      if (d > edge) continue
      // the grain: most pixels take colour, some skip, the edge thins out
      const keep = r() < 0.78 - Math.max(0, d / R - 0.6) * 0.9
      if (!keep) continue
      const i = (y * s + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = 150 + r() * 105
    }
    g.putImageData(img, 0, 0)
    list.push(c)
  }
  masks.set(key, list)
  return list
}

function tip(size, colour) {
  const key = `${Math.max(2, Math.round(size))}|${colour}`
  if (tips.has(key)) return tips.get(key)
  const list = mask(size).map((m) => {
    const c = document.createElement('canvas')
    c.width = m.width; c.height = m.height
    const g = c.getContext('2d')
    g.drawImage(m, 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = colour
    g.fillRect(0, 0, c.width, c.height)
    return c
  })
  tips.set(key, list)
  return list
}

/**
 * Draws a crayon line through pts ([[x, y], ...]) on ctx.
 * opts: colour, size (px), rand (a seeded random), erase (rubs out instead), wobble (px of hand shake)
 * Returns the distance left over, so a live stroke can carry on from where it stopped.
 */
export function stroke(ctx, pts, { colour, size, rand, erase = false, wobble = 0, carry = 0 }) {
  const list = tip(size, erase ? '#000' : colour)
  const step = Math.max(1, size * 0.18)
  const half = list[0].width / 2
  ctx.save()
  if (erase) ctx.globalCompositeOperation = 'destination-out'
  let left = carry
  if (pts.length === 1) {
    ctx.drawImage(list[(rand() * VARIANTS) | 0], pts[0][0] - half, pts[0][1] - half)
  }
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
    const len = Math.hypot(x1 - x0, y1 - y0)
    let t = left
    while (t <= len) {
      const k = len ? t / len : 0
      const jx = wobble ? (rand() - 0.5) * wobble : 0, jy = wobble ? (rand() - 0.5) * wobble : 0
      ctx.drawImage(list[(rand() * VARIANTS) | 0], x0 + (x1 - x0) * k - half + jx, y0 + (y1 - y0) * k - half + jy)
      t += step
    }
    left = t - len
  }
  ctx.restore()
  return left
}

/**
 * Colours in a shape the way a child does: back-and-forth hatching, clipped to the outline.
 * path(ctx) builds the outline; box is [x0, y0, x1, y1] around it.
 */
export function fill(ctx, path, box, { colour, size = 10, rand, angle = -0.6, density = 0.5 }) {
  ctx.save()
  ctx.beginPath()
  path(ctx)
  ctx.clip()
  const [x0, y0, x1, y1] = box
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const R = Math.hypot(x1 - x0, y1 - y0) / 2 + size
  const ca = Math.cos(angle), sa = Math.sin(angle)
  const gap = size * density
  for (let o = -R; o <= R; o += gap) {
    const pts = []
    for (let s = -R; s <= R; s += size * 2) {
      const w = (rand() - 0.5) * size * 0.35
      pts.push([cx + ca * s - sa * (o + w), cy + sa * s + ca * (o + w)])
    }
    stroke(ctx, pts, { colour, size, rand })
  }
  ctx.restore()
}

/* ---------- shapes, used by the portrait and the stamps ---------- */

export const ellipse = (cx, cy, rx, ry) => (ctx) => ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
export const poly = (pts) => (ctx) => { ctx.moveTo(...pts[0]); pts.slice(1).forEach((p) => ctx.lineTo(...p)); ctx.closePath() }

// a smooth closed path through points (Catmull-Rom), for hair and clothes
export function smooth(pts, closed = true) {
  return (ctx) => {
    const P = closed ? [pts.at(-1), ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts.at(-1)]
    ctx.moveTo(...P[1])
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]]
      ctx.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
        p2[0], p2[1])
    }
    if (closed) ctx.closePath()
  }
}

// points along a smooth curve, for crayon outlines that follow it
export function curve(pts, closed = false, per = 10) {
  const P = closed ? [pts.at(-1), ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts.at(-1)]
  const out = []
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]]
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)))
    }
  }
  out.push(closed ? pts[0] : pts.at(-1))
  return out
}

export function starPts(cx, cy, R, r = R * 0.45, turn = 0) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + turn + (i * Math.PI) / 5, d = i % 2 ? r : R
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]
  })
}

export function heartPts(cx, cy, s) {
  return Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * Math.PI * 2
    return [cx + s * 0.06 * 16 * Math.sin(t) ** 3, cy - s * 0.06 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]
  })
}

export function spiralPts(cx, cy, R, turns = 2.4) {
  const n = 60
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = t * turns * Math.PI * 2
    return [cx + Math.cos(a) * R * t, cy + Math.sin(a) * R * t]
  })
}

const bbox = (pts) => pts.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity])

// a filled crayon shape with an outline: the building block of stamps and the portrait
// no dark outline by default (hers, 2026-12-18: crayon and drawn lines together clashed): crayon only
export function shape(ctx, pts, { colour, line = null, size = 6, rand, lineSize = size * 0.7, smoothEdge = false }) {
  const path = smoothEdge ? smooth(pts) : poly(pts)
  fill(ctx, path, bbox(pts), { colour, size, rand })
  if (line) stroke(ctx, smoothEdge ? curve(pts, true, 8) : [...pts, pts[0]], { colour: line, size: lineSize, rand, wobble: 0.6 })
}

/* ---------- the stamps a visitor can press onto the canvas ---------- */

export const STAMPS = {
  star: (ctx, x, y, s, rand, colour) => shape(ctx, starPts(x, y, s, s * 0.45, (rand() - 0.5) * 0.4), { colour: colour ?? '#ffd84a', size: Math.max(4, s / 6), rand }),
  heart: (ctx, x, y, s, rand, colour) => shape(ctx, heartPts(x, y, s), { colour: colour ?? '#ff7ccf', size: Math.max(4, s / 6), rand, smoothEdge: true }),
  flower: (ctx, x, y, s, rand, colour) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rand() * 0.3
      const px = x + Math.cos(a) * s * 0.55, py = y + Math.sin(a) * s * 0.55
      shape(ctx, curve([[px - s * 0.3, py], [px, py - s * 0.3], [px + s * 0.3, py], [px, py + s * 0.3]], true, 4), { colour: colour ?? '#ff9fe5', size: Math.max(3, s / 7), rand, smoothEdge: false })
    }
    shape(ctx, curve([[x - s * 0.3, y], [x, y - s * 0.3], [x + s * 0.3, y], [x, y + s * 0.3]], true, 4), { colour: '#ffd84a', size: Math.max(3, s / 7), rand })
  },
  swirl: (ctx, x, y, s, rand, colour) => stroke(ctx, spiralPts(x, y, s), { colour: colour ?? '#46b2d7', size: Math.max(4, s / 5), rand, wobble: 0.8 }),
  moon: (ctx, x, y, s, rand, colour) => {
    // a crescent: a disc with a smaller one taken out of its side
    const pts = []
    for (let i = 0; i <= 20; i++) { const a = Math.PI / 2 + (i / 20) * Math.PI; pts.push([x + Math.cos(a) * s, y + Math.sin(a) * s]) }
    for (let i = 20; i >= 0; i--) { const a = Math.PI / 2 + (i / 20) * Math.PI; pts.push([x + s * 0.35 + Math.cos(a) * s * 0.72, y + Math.sin(a) * s * 0.85]) }
    shape(ctx, pts, { colour: colour ?? '#ffd84a', size: Math.max(4, s / 6), rand, smoothEdge: true })
  },
  sparkle: (ctx, x, y, s, rand, colour) => {
    const c = colour ?? '#b892ff'
    stroke(ctx, [[x, y - s], [x, y + s]], { colour: c, size: Math.max(4, s / 5), rand })
    stroke(ctx, [[x - s, y], [x + s, y]], { colour: c, size: Math.max(4, s / 5), rand })
    stroke(ctx, [[x - s * 0.5, y - s * 0.5], [x + s * 0.5, y + s * 0.5]], { colour: c, size: Math.max(3, s / 7), rand })
    stroke(ctx, [[x + s * 0.5, y - s * 0.5], [x - s * 0.5, y + s * 0.5]], { colour: c, size: Math.max(3, s / 7), rand })
  },
}
