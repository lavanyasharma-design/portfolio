/*
 * The play window's pixel icons, after her colour reference (pastel pink and lilac pixel icons with a dark
 * outline, 2026-12-17). Each icon is a 16 x 16 grid painted by a small shape function, then outlined
 * automatically: any empty pixel touching a painted one turns dark. Drawn as SVG squares, crisp at any size.
 */

import { pixelStamp } from './pixelStamps'

const PAL = {
  k: '#7a1f5c',   // outline, a deep plum pink (the play page is pink)
  e: '#2a1f3d',   // near black
  p: '#ff9fe5',   // pink
  l: '#ffd3f5',   // pink, light
  r: '#ff5fa8',   // pink, deep
  v: '#b892ff',   // lilac
  w: '#e8dbff',   // lilac, light
  o: '#ffffff',
  b: '#5ec4e6',   // teal
  c: '#d7f5ff',   // teal, light
  y: '#ffe27a',   // yellow
  g: '#cfc6de',   // grey lilac
  d: '#8c82a6',   // grey, darker
  n: '#6b4430',   // brown
  h: '#3b2417',   // hair
  s: '#f6cfae',   // skin
}

const N = 16
const hyp = Math.hypot
const inR = (x, y, x0, y0, x1, y1) => x >= x0 && x < x1 && y >= y0 && y < y1
const ang = (x, y, cx, cy) => Math.atan2(y - cy, x - cx)

// a star with five points: inside if the polar distance is under the star's edge at that angle
function inStar(x, y, cx, cy, R, r) {
  const a = (ang(x, y, cx, cy) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)
  const seg = (Math.PI * 2) / 5
  const t = (a % seg) / seg
  const edge = t < 0.5 ? R + (r - R) * (t * 2) : r + (R - r) * ((t - 0.5) * 2)
  return hyp(x - cx, y - cy) < edge
}
const inHeart = (x, y, cx, cy, s) => {
  const u = (x - cx) / s, v = -(y - cy) / s + 0.25
  return (u * u + v * v - 1) ** 3 - u * u * v * v * v < 0
}

const SHAPES = {
  me(x, y) {
    const face = hyp(x - 8, (y - 9) * 0.92) < 4.4
    if (face) {
      if ((x | 0) === 6 && (y | 0) === 9) return 'e'
      if ((x | 0) === 10 && (y | 0) === 9) return 'e'
      if ((y | 0) === 11 && x > 6.5 && x < 9.5) return 'r'
      if ((y | 0) === 10 && ((x | 0) === 5 || (x | 0) === 11)) return 'l'
      if (y < 7 && hyp(x - 8, y - 8) < 5) return 'h'
      return 's'
    }
    if (hyp(x - 8, y - 7.5) < 6.2 && y > 1.5) return 'h'
    if (y >= 8 && y < 14.5 && ((x > 1.8 && x < 4.5) || (x > 11.5 && x < 14.2))) return 'h'
    return null
  },
  paint(x, y) { // a crayon lying diagonally
    const u = (x - y) / Math.SQRT2, v = (x + y) / Math.SQRT2 - 11.3
    if (Math.abs(u) < 1.9 && v > -3.5 && v < 6) return v > -0.5 && v < 2 ? 'l' : 'p'
    if (v <= -3.5 && v > -7 && Math.abs(u) < (v + 7) * 0.55) return 'r'
    return null
  },
  albums(x, y) { // a CD with a rainbow sheen
    const d = hyp(x - 7.5, y - 8.5)
    if (d < 1.5) return null
    if (d < 2.7) return 'g'
    if (d < 6.6) {
      const a = ang(x, y, 7.5, 8.5)
      if (a > -2.4 && a < -1.9) return 'y'
      if (a > -1.9 && a < -1.5) return 'b'
      if (a > 0.7 && a < 1.1) return 'p'
      if (a > 1.1 && a < 1.5) return 'y'
      return d > 5 ? 'w' : 'o'
    }
    // a note at the top right
    if (inR(x, y, 12, 1, 13, 6)) return 'e'
    if (inR(x, y, 13, 1, 15, 2)) return 'e'
    if (hyp(x - 11.3, y - 6) < 1.3) return 'e'
    return null
  },
  photos(x, y) { // a camera
    if (inR(x, y, 5, 3, 9, 5)) return 'v'
    if (inR(x, y, 1, 5, 15, 13)) {
      const d = hyp(x - 8, y - 9)
      if (d < 1.4) return 'e'
      if (d < 2.8) return 'b'
      if (d < 3.6) return 'w'
      if (inR(x, y, 11.5, 6, 13.5, 7.5)) return 'y'
      return y < 7 ? 'l' : 'p'
    }
    return null
  },
  poems(x, y) { // a notepad
    if (y >= 2 && y < 4 && (x | 0) % 2 === 0 && x > 3 && x < 13) return 'g'
    if (inR(x, y, 3, 3, 13, 14.5)) {
      if ([6, 8, 10, 12].includes(y | 0) && x > 4.5 && x < 11.5) return 'v'
      return 'o'
    }
    return null
  },
  books(x, y) { // an open book
    const top = 4 + Math.abs(x - 8) * -0.2 + 1
    if (x > 1.5 && x < 14.5 && y > top && y < 12.5) {
      if (x > 7.5 && x < 8.5) return 'v'
      if ([7, 9].includes(y | 0) && (x > 2.5 && x < 6.5 || x > 9.5 && x < 13.5)) return 'w'
      return 'o'
    }
    if (x > 1.5 && x < 14.5 && y >= 12.5 && y < 14) return 'p'
    return null
  },
  chroma(x, y) { // piano keys
    if (!inR(x, y, 1, 4, 15, 12.5)) return null
    const c = x | 0
    if (y < 9 && [3, 5, 8, 10, 12].includes(c)) return 'e'
    if ([4, 7, 10, 13].includes(c) && y >= 9) return 'g'
    return (y | 0) === 4 ? 'w' : 'o'
  },
  eraser(x, y) {
    const u = (x - y) / Math.SQRT2, v = (x + y) / Math.SQRT2 - 11.3
    if (Math.abs(u) < 2.6 && Math.abs(v) < 5) return v < 0 ? 'p' : 'w'
    return null
  },
  undo(x, y) {
    const d = hyp(x - 9, y - 9.5), a = ang(x, y, 9, 9.5)
    if (d > 3 && d < 5.2 && !(a > 1.9 && a < 3.2)) return 'v'
    // the arrow head, pointing down at the open end
    if (y > 8.5 && y < 13 && Math.abs(x - 4.5) < (13 - y) * 0.8) return 'v'
    return null
  },
  new(x, y) { // a blank page with a sparkle
    if (Math.abs(x - 11.5) + Math.abs(y - 11.5) < 2.2 && (Math.abs(x - 11.5) < 0.6 || Math.abs(y - 11.5) < 0.6)) return 'y'
    if (!inR(x, y, 3, 1.5, 13, 14.5)) return null
    if (x > 9 && y < 5.5) return x - 9 < y - 1.5 ? 'w' : null
    return 'o'
  },
  save(x, y) { // a floppy
    if (!inR(x, y, 2, 2, 14, 14) || (x > 12.5 && y < 3.5)) return null
    if (inR(x, y, 5, 2, 11, 6.5)) return inR(x, y, 8.5, 3, 10, 5.5) ? 'e' : 'g'
    if (inR(x, y, 4, 8.5, 12, 14)) return [10, 12].includes(y | 0) && x > 5 && x < 11 ? 'w' : 'o'
    return 'v'
  },
  send(x, y) { // an envelope
    if (!inR(x, y, 1.5, 4, 14.5, 12.5)) return null
    const flap = y - 4 < (6.5 - Math.abs(x - 8)) * 0.75
    return flap ? 'p' : 'l'
  },
  party(x, y) { // a party popper: Send wears it once a drawing has gone (2026-12-26)
    const t = ((x - 2) + (14 - y)) / Math.SQRT2, s = ((x - 2) - (14 - y)) / Math.SQRT2
    if (t > 0.4 && t < 9 && Math.abs(s) < 0.5 + t * 0.42) return t > 7.6 ? 'y' : (t / 1.9 | 0) % 2 ? 'v' : 'p'
    if (inR(x, y, 3, 2, 5, 4)) return 'b'
    if (inR(x, y, 8, 1, 10, 3)) return 'r'
    if (inR(x, y, 13, 2, 15, 4)) return 'y'
    if (inR(x, y, 13, 8, 15, 10)) return 'v'
    return null
  },
  soundOn(x, y) {
    if (inR(x, y, 2, 6, 5, 10.5)) return 'g'
    if (x >= 5 && x < 9 && Math.abs(y - 8.2) < 1.8 + (x - 5) * 1.05) return 'w'
    const d = hyp(x - 8, y - 8.2), a = Math.abs(ang(x, y, 8, 8.2))
    if (a < 0.8 && ((d > 3.3 && d < 4.4) || (d > 5.4 && d < 6.5))) return 'v'
    return null
  },
  soundOff(x, y) {
    if (inR(x, y, 2, 6, 5, 10.5)) return 'g'
    if (x >= 5 && x < 9 && Math.abs(y - 8.2) < 1.8 + (x - 5) * 1.05) return 'w'
    if (x > 10 && x < 15 && y > 5.7 && y < 10.7 && (Math.abs((x - 12.5) - (y - 8.2)) < 0.8 || Math.abs((x - 12.5) + (y - 8.2)) < 0.8)) return 'r'
    return null
  },
  up(x, y) { return y > 4 && y < 12 && Math.abs(x - 8) < (y - 4) * 0.9 ? 'p' : null },
  down(x, y) { return y > 4 && y < 12 && Math.abs(x - 8) < (12 - y) * 0.9 ? 'p' : null },
  dot1(x, y) { return hyp(x - 8, y - 8) < 1.6 ? 'e' : null },
  dot2(x, y) { return hyp(x - 8, y - 8) < 3.2 ? 'e' : null },
  dot3(x, y) { return hyp(x - 8, y - 8) < 5.4 ? 'e' : null },
  star(x, y) { return inStar(x, y, 8, 8.6, 6.8, 2.9) ? 'y' : null },
  heart(x, y) { return inHeart(x, y, 8, 8, 5.6) ? 'r' : null },
  flower(x, y) {
    const d = hyp(x - 8, y - 8)
    if (d < 2.2) return 'y'
    const a = ang(x, y, 8, 8)
    return d < 3.3 + 2.8 * Math.abs(Math.cos(a * 2.5)) ? 'p' : null
  },
  swirl(x, y) {
    const d = hyp(x - 8, y - 8), a = ang(x, y, 8, 8) + Math.PI
    for (let k = 0; k < 3; k++) {
      const target = 1 + (a + k * Math.PI * 2) / (Math.PI * 2) * 2.1
      if (Math.abs(d - target) < 0.75 && d < 7) return 'b'
    }
    return null
  },
  moon(x, y) {
    return hyp(x - 8, y - 8) < 6 && hyp(x - 10.8, y - 6.6) > 4.6 ? 'y' : null
  },
  sparkle(x, y) {
    const u = Math.abs(x - 8), v = Math.abs(y - 8)
    return (u < 1 && v < 6.5) || (v < 1 && u < 6.5) || (u + v < 3) ? 'v' : null
  },
}

function grid(fn) {
  const g = Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => fn(x + 0.5, y + 0.5)))
  const out = g.map((row) => row.slice())
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (g[y][x]) continue
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== 'k')
    if (near) out[y][x] = 'k'
  }
  return out
}

// one path per colour, in horizontal runs
function paths(g, n = N) {
  const by = {}
  for (let y = 0; y < n; y++) {
    let x = 0
    while (x < n) {
      const c = g[y][x]
      if (!c) { x++; continue }
      let end = x
      while (end < n && g[y][end] === c) end++
      by[c] = (by[c] ?? '') + `M${x} ${y}h${end - x}v1h${x - end}z`
      x = end
    }
  }
  return Object.entries(by).map(([c, d]) => ({ fill: PAL[c] ?? c, d }))
}

const CACHE = {}
const iconPaths = (name) => (CACHE[name] ??= pixelStamp(name) ? paths(pixelStamp(name), pixelStamp(name).length) : paths(grid(SHAPES[name])))

export function PixelIcon({ name, className }) {
  const n = pixelStamp(name)?.length ?? N
  return (
    <svg className={className} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {iconPaths(name).map((p) => <path key={p.fill} fill={p.fill} d={p.d} />)}
    </svg>
  )
}


