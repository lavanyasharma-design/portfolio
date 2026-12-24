/*
 * Draws the tape that holds the play page's photos: plain baby pink paper tape, realistic (hers, 2026-12-24, after two
 * photos of masking tape; it replaced a glossy one with pencil stars). Drawn from scratch, pixel by pixel: ribbed crepe
 * paper lit from the top left, torn ends showing pale fibres, and on the long
 * ones a crease with the bottom edge lifting beside it. Three pieces, so no two photos in a row wear the same one.
 *
 *   node scripts/play-tape.mjs        writes public/play/tape/pink-1.webp (long, creased), pink-2 (short), pink-3 (long, creased at the left)
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import ffmpeg from 'ffmpeg-static'

const H = 228, M = 14                     // the picture's height, and the clear margin round the tape for its shadow
const BASE = [252, 209, 226], SHADE = [214, 138, 171], LIGHT = [255, 238, 245]
const SS = 2                              // drawn at twice the size, then averaged down, for clean edges

const hash = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 }
let SEED = 0
const noise = (x, y, s) => {
  s += SEED
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  const p = hash(i, j, s), q = hash(i + 1, j, s), r = hash(i, j + 1, s), t = hash(i + 1, j + 1, s)
  return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b
}
const fbm = (x, y, s, n = 4) => { let v = 0, a = 0.5, k = 1; for (let i = 0; i < n; i++) { v += a * noise(x * k, y * k, s + i); a /= 2; k *= 2.1 } return v }
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

function draw({ name, W, seed = 0, fold, flat }) {
  const L = M + 6, R = W - M - 6, T = M + 4, B = H - M - 6
  // the outline: how far inside the tape a point is (negative outside), and how far from a torn end
  SEED = seed
  const left = (y) => L + 12 + (fbm(y / 34, 0, 5) - 0.5) * 46 + (noise(y / 5, 0, 9) - 0.5) * 9 + step(B - 74, B, y) * (flat ? 14 : 58)
  const right = (y) => R - 14 + (fbm(y / 30, 3, 21) - 0.5) * 40 + (noise(y / 4.5, 0, 25) - 0.5) * 9 - step(T + 90, T + 130, y) * 16
  const FOLD = fold ?? 1e5                          // where the crease meets the bottom edge
  const bottom = (x) => B + (noise(x / 7, 0, 31) - 0.5) * 2 - (x > FOLD ? 24 * step(FOLD, FOLD + 26, x) - 22 * step(FOLD + 30, Math.min(R - 10, FOLD + 240), x) : 0)
  const top = (x) => T + (noise(x / 9, 0, 41) - 0.5) * 2.2

  // creases: a point's signed distance to a curve, and where along it
  const crease = (p0, p1, p2) => {
    const pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]] })
    return (x, y) => {
      let best = [1e9, 0]
      for (let i = 0; i < 40; i++) {
        const [ax, ay] = pts[i], bx = pts[i + 1][0] - ax, by = pts[i + 1][1] - ay
        const k = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by)))
        const dx = x - ax - bx * k, dy = y - ay - by * k, d = Math.hypot(dx, dy)
        if (d < Math.abs(best[0])) best = [d * Math.sign(bx * dy - by * dx || 1), (i + k) / 40]
      }
      return best
    }
  }
  const main = crease([FOLD - 14, B + 4], [FOLD + 50, 112], [Math.min(R - 26, FOLD + 220), fold < 400 ? T + 6 : 66])
  const nick = crease([FOLD + 34, 62], [FOLD + 50, 78], [FOLD + 44, 108])
  const small = [crease([L + 62, B - 30], [L + 90, B - 26], [L + 142, B - 6]), crease([L + 78, B - 14], [L + 104, B - 14], [L + 124, B - 2])]

  function pixel(x, y) {
    const end = Math.min(x - left(y), right(y) - x), side = Math.min(y - top(x), bottom(x) - y)
    const inside = Math.min(end, side)
    if (inside <= 0) return null
    // the crepe: ribs along the tape, broken up, over a slower unevenness
    const rib = (a, b) => fbm(a / 17, b / 4.6, 51, 3) * 0.75 + noise(a / 3.2, b / 2.6, 61) * 0.25
    let lit = (rib(x, y) - rib(x + 1.6, y + 2.4)) * 1.05 + (rib(x, y) - 0.46) * 0.55 + (fbm(x / 120, y / 70, 71, 3) - 0.45) * 0.3
    // the crease: shadow under its lower side, a thin light on the ridge, softer towards its ends
    const [d, t] = main(x, y), k = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) ** 0.7
    const wob = d + (noise(x / 14, y / 14, 81) - 0.5) * 5
    lit += k * (-0.95 * Math.exp(-((wob - 3) ** 2) / 26) - 0.42 * (wob < 0 ? Math.exp(wob / 20) : Math.exp(-wob / 7)) + 0.75 * Math.exp(-((wob - 11) ** 2) / 22))
    const [n, u] = nick(x, y); lit += Math.sin(Math.PI * u) * (0.75 * Math.exp(-(n * n) / 16) - 0.35 * Math.exp(-((n + 7) ** 2) / 22))
    for (const c of small) { const [e, v] = c(x, y); lit += Math.sin(Math.PI * v) * (0.5 * Math.exp(-((e + 3) ** 2) / 6) - 0.6 * Math.exp(-(e * e) / 5)) }
    // the torn ends: thinner, paler paper with loose fibres
    const torn = 1 - step(0, 13 + noise(x / 6, y / 6, 91) * 12, end)
    lit += torn * 0.55
    const to = lit > 0 ? LIGHT : SHADE, a = Math.min(1, Math.abs(lit) * (lit > 0 ? 0.95 : 0.8))
    return [...BASE.map((v, i) => v + (to[i] - v) * a), 0.97 - torn * 0.12]
  }

  // colour and cover, averaged over SS x SS points
  const col = new Float32Array(W * H * 3), cover = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const p = pixel(x + (i + 0.5) / SS, y + (j + 0.5) / SS); if (p) { r += p[0] * p[3]; g += p[1] * p[3]; b += p[2] * p[3]; a += p[3] } }
    if (a) { const n = y * W + x; col[n * 3] = r / a; col[n * 3 + 1] = g / a; col[n * 3 + 2] = b / a; cover[n] = a / (SS * SS) }
  }
  // a soft shadow just under it: the cover, moved down 4 and blurred
  let sh = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sh[y * W + x] = y >= 4 ? cover[(y - 4) * W + x] : 0
  for (let pass = 0; pass < 2; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const o = new Float32Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -3; k <= 3; k++) { const X = x + dx * k, Y = y + dy * k; if (X >= 0 && Y >= 0 && X < W && Y < H) s += sh[Y * W + X] } o[y * W + x] = s / 7 }
    sh = o
  }
  const out = Buffer.alloc(W * H * 4)
  for (let n = 0; n < W * H; n++) {
    const a = cover[n], s = sh[n] * 0.26 * (1 - a), t = a + s
    if (t < 0.004) continue
    for (let i = 0; i < 3; i++) out[n * 4 + i] = Math.round((col[n * 3 + i] * a + [84, 40, 62][i] * s) / t)
    out[n * 4 + 3] = Math.round(t * 255)
  }
  mkdirSync('public/play/tape', { recursive: true })
  const run = spawnSync(ffmpeg, ['-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-c:v', 'libwebp', '-quality', '88', '-y', `public/play/tape/${name}.webp`], { input: out })
  if (run.status) throw new Error(String(run.stderr))
  console.log(name)
}

draw({ name: 'pink-1', W: 908, fold: 640 })
draw({ name: 'pink-2', W: 520, seed: 300, flat: true })
draw({ name: 'pink-3', W: 840, seed: 700, fold: 170, flat: true })
