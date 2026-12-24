// Draws the washi tape on the play page's photos: node scripts/play-tape.mjs [gingham|stars]
// Baked to a picture (public/play/tape/<name>.webp) so the page draws no gradients or blurs of its own.
import { chromium } from 'playwright'
import fs from 'node:fs'
const names = process.argv[2] ? [process.argv[2]] : ['gingham', 'stars']
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage()
fs.mkdirSync('public/play/tape', { recursive: true })
for (const name of names) {
  const url = await p.evaluate((name) => {
    let a = name === 'stars' ? 71 : 29
    const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    const j = (n) => (r() - 0.5) * 2 * n
    const W = 880, H = 200, M = 14
    const make = () => { const c = document.createElement('canvas'); c.width = W + 2 * M; c.height = H + 2 * M; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(M, M); return [c, g] }
    // the strip: straight long sides with a slight wander, ends torn in uneven teeth
    const shape = new Path2D(), pts = []
    for (let x = 26; x <= W - 26; x += 60) pts.push([x, 3 + j(1.6)])
    let glass = null   // the star tape's smooth base
    const soft = name === 'stars', teeth = soft ? 22 : 9
    const lean = [0, 5, 9, 8, 12, 18, 15, 10, 12, 16, 11, 6, 8, 13, 17, 14, 9, 11, 7, 4, 6, 3, 0]   // a slow wander, not a zigzag
    const end = (i) => (soft ? 6 + lean[i] + j(1.2) : i % 2 ? 24 + r() * 10 : 2 + r() * 8)
    for (let i = 0; i <= teeth; i++) pts.push([W - end(i), 3 + (H - 6) * (i / teeth)])
    for (let x = W - 26; x >= 26; x -= 60) pts.push([x, H - 3 + j(1.6)])
    for (let i = 0; i <= teeth; i++) pts.push([end(teeth - i) * (soft ? 1.4 : 1), H - 3 - (H - 6) * (i / teeth)])
    pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y))); shape.closePath()

    let [c, g] = make()
    g.save(); g.clip(shape)
    if (name === 'gingham') {
      g.fillStyle = '#fffafd'; g.fillRect(0, 0, W, H)
      g.globalCompositeOperation = 'multiply'
      // one brushed stripe: a few see-through passes with uneven edges, so the paint pools and thins
      const band = (vertical, at, w, len) => {
        for (let k = 0; k < 4; k++) {
          g.beginPath(); const e = []
          for (let s = -10; s <= len + 10; s += 9) e.push([at + j(2.6), s])
          for (let s = len + 10; s >= -10; s -= 9) e.push([at + w + j(2.6), s])
          e.forEach(([u, v], i) => { const q = vertical ? [u, v] : [v, u]; i ? g.lineTo(...q) : g.moveTo(...q) }); g.closePath()
          g.fillStyle = `rgba(255,${120 + j(14)},${196 + j(10)},${0.17 + r() * 0.06})`; g.fill()
        }
      }
      const cell = H / 5
      for (let y = 0; y < H; y += cell * 2) band(false, y, cell, W)
      for (let x = cell * 0.6; x < W; x += cell * 2) band(true, x, cell, H)
      g.globalCompositeOperation = 'source-over'
    } else {
      // the window's glass (orbField.js: the three section colours, lifted and mixed with white), laid as soft pools
      g.fillStyle = '#f0ebfb'; g.fillRect(0, 0, W, H)
      const pool = (x, y, R, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(${c},${a * Math.pow(Math.cos((i / 8) * Math.PI / 2), 2)})`); g.fillStyle = q; g.fillRect(0, 0, W, H) }
      const LILAC = [214, 190, 246], SKY = [186, 225, 243], PINK = [248, 194, 232]
      pool(90, 40, 270, LILAC, 1); pool(330, 190, 250, PINK, 1); pool(520, 10, 230, SKY, 1); pool(690, 170, 230, LILAC, 0.9); pool(880, 60, 230, PINK, 0.95); pool(200, 220, 150, SKY, 0.7)
      // the gloss: a soft light along the top, a thin bright line in it, a little shade at the foot
      const shine = g.createLinearGradient(0, 0, 0, H)
      for (const [at, k] of [[0, 'rgba(255,255,255,.28)'], [0.1, 'rgba(255,255,255,.62)'], [0.2, 'rgba(255,255,255,.5)'], [0.42, 'rgba(255,255,255,.08)'], [0.7, 'rgba(255,255,255,0)'], [0.9, 'rgba(150,110,205,.07)'], [1, 'rgba(150,110,205,.16)']]) shine.addColorStop(at, k)
      g.fillStyle = shine; g.fillRect(0, 0, W, H)
      g.restore(); glass = c   // smooth, finished; the stars go on their own layer so the pencil grain never touches it
      ;[c, g] = make(); g.save(); g.clip(shape)
      const LINE = [198, 152, 122]   // the frame's wood
      // a pencil line: small soft dabs whose size and pressure drift, so no edge is ever even
      const pencil = (q, w) => {
        let press = r() * 6
        for (let i = 0; i < q.length; i++) {
          const [x0, y0] = q[i], [x1, y1] = q[(i + 1) % q.length], L = Math.hypot(x1 - x0, y1 - y0), bow = j(L * 0.05)
          for (let d = 0; d < L; d += 0.7) {
            const t = d / L, b = Math.sin(Math.PI * t) * bow; press += 0.03
            const x = x0 + (x1 - x0) * t - ((y1 - y0) / L) * b, y = y0 + (y1 - y0) * t + ((x1 - x0) / L) * b
            g.fillStyle = `rgba(${LINE},${0.46 + 0.14 * Math.sin(press) + r() * 0.2})`
            g.beginPath(); g.arc(x + j(0.55), y + j(0.55), w * (0.5 + 0.12 * Math.sin(press * 1.7) + r() * 0.12), 0, 7); g.fill()
          }
        }
      }
      const star = (x, y, R, n, [cr, cg, cb]) => {
        const turn = r() * 6.28, q = []
        for (let i = 0; i < n * 2; i++) { const t = turn + (i * Math.PI) / n + j(0.1), d = (i % 2 ? 0.42 + j(0.05) : 0.98 + j(0.2)) * R; q.push([x + Math.cos(t) * d, y + Math.sin(t) * d]) }
        const path = () => { g.beginPath(); q.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.closePath() }
        g.save(); path(); g.clip()
        g.fillStyle = `rgba(${cr},${cg},${cb},.9)`; g.fillRect(x - R * 1.4, y - R * 1.4, R * 2.8, R * 2.8)
        // coloured pencil: many faint overlapping strokes, a little paper left showing
        const a0 = -0.9 + j(0.25)
        for (let k = 0; k < R * 5; k++) {
          const u = x + j(R * 1.2), v = y + j(R * 1.2), l = R * (0.3 + r() * 0.5), a1 = a0 + j(0.14), dark = r() < 0.5
          g.strokeStyle = dark ? `rgba(${cr - 16},${cg - 26},${cb - 20},.16)` : 'rgba(255,225,244,.24)'; g.lineWidth = 1.6 + r() * 2
          g.beginPath(); g.moveTo(u, v); g.lineTo(u + Math.cos(a1) * l, v + Math.sin(a1) * l); g.stroke()
        }
        g.restore()
        pencil(q, R > 40 ? 5.2 : R > 20 ? 4.6 : 3.2)
      }
      const P = [[246, 120, 196], [250, 150, 210], [238, 98, 180]]
      ;[[104, 80, 42, 6, 0], [240, 136, 50, 6, 2], [366, 58, 38, 5, 1], [490, 140, 44, 7, 0], [622, 74, 58, 6, 2], [752, 142, 42, 6, 1], [830, 50, 32, 6, 0], [238, 2, 26, 6, 1], [366, 200, 28, 6, 0], [738, 0, 25, 7, 2], [172, 26, 14, 5, 1], [168, 172, 15, 5, 0], [300, 66, 13, 5, 2], [432, 86, 14, 5, 2], [486, 30, 15, 5, 1], [574, 176, 14, 5, 1], [688, 170, 13, 5, 0], [44, 156, 15, 5, 2], [838, 156, 15, 5, 2]]
        .forEach(([x, y, R, n, c]) => star(x, y, R, n, P[c]))
    }
    g.restore()
    // paper: fine tooth and a few long fibres
    const img = g.getImageData(0, 0, c.width, c.height), d = img.data
    for (let y = 0; y < c.height; y++) { const f = j(2); for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (!d[i + 3]) continue; const n = f + j(6) + (r() < 0.02 ? -8 : 0); d[i] += n; d[i + 1] += n; d[i + 2] += n } }
    g.putImageData(img, 0, 0)
    // a faint shadow, so a pale tape still reads on the white card
    if (soft) {
      // the garden's paper tooth (gardenScene.js) on the stars only, coarser: this is drawn about four times the
      // size it's shown at
      const lat = Array.from({ length: 400 * 100 }, () => r()), px = g.getImageData(0, 0, c.width, c.height), q = px.data, src = new Uint8ClampedArray(q)
      const at = (u, v) => lat[(v % 100) * 400 + (u % 400)], ease = (t) => t * t * (3 - 2 * t)
      const noise = (X, Y) => { const u = X | 0, v = Y | 0, a1 = ease(X - u), b1 = ease(Y - v); return (at(u, v) * (1 - a1) + at(u + 1, v) * a1) * (1 - b1) + (at(u, v + 1) * (1 - a1) + at(u + 1, v + 1) * a1) * b1 }
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4; if (!q[i + 3]) continue
        const v = noise(x / 3.2, y / 3.2) * 0.5 + noise(x / 11 + 90, y / 3 + 40) * 0.35 + r() * 0.15
        const k = Math.max(0, Math.min(1, (v - 0.5) / 0.3)), rub = k * k * (3 - 2 * k) * 0.5
        q[i + 3] *= 1 - rub * 1.3   // rubbed off the star, so the glass shows through the pencil
      }
      g.putImageData(px, 0, 0)
    }
    const [o, h] = make()
    h.setTransform(1, 0, 0, 1, 0, 0); h.shadowColor = 'rgba(42,31,61,.3)'; h.shadowBlur = 9; h.shadowOffsetY = 3
    h.globalAlpha = 0.96; if (glass) { h.drawImage(glass, 0, 0); h.shadowColor = 'transparent' }
    h.drawImage(c, 0, 0)
    return o.toDataURL('image/webp', 0.92)
  }, name)
  const d = Buffer.from(url.split(',')[1], 'base64')
  fs.writeFileSync(`public/play/tape/${name}.webp`, d); console.log(name, d.length, 'bytes')
}
await b.close()
