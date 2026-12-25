/* The play page's portrait, painted ahead: `node scripts/play-portrait.mjs`, after any change to portrait.js or crayon.js.
   Drawn live it was 65,939 little drawImage calls in 3.4 s (one a speck of crayon), and leaving Play while it drew
   stuck for up to half a second on her iPhone (2026-12-25). Here the same code draws each step once, alone on a clear
   canvas; the page lays the steps down in order, one picture each, which gives the same drawing.
   Writes public/play/portrait-1x.webp (phones), portrait-2x.webp and src/components/play/portraitSteps.js. */
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'

const server = await createServer({ server: { port: 4391, host: '127.0.0.1' }, logLevel: 'silent' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
await page.goto('http://127.0.0.1:4391/blank')
const out = await page.evaluate(async () => {
  const { STEPS, BOX } = await import('/src/components/play/portrait.js')
  const { rng } = await import('/src/components/play/crayon.js')
  const S = 2, W = 2048
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })] }
  const rand = rng(20261217)   // one run of random numbers through every step, as it was drawn live
  const cut = STEPS.map((step) => {
    const [c, g] = canvas(BOX.w * S, BOX.h * S)
    g.setTransform(S, 0, 0, S, 0, 0)
    step(g, rand)
    const d = g.getImageData(0, 0, c.width, c.height).data
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1) }
    // on even pixels, so half size lands on whole ones
    x0 -= x0 % 2; y0 -= y0 % 2; x1 += x1 % 2; y1 += y1 % 2
    return { c, x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  })
  // packed in rows, tallest first, 4 apart so scaling never picks up a neighbour
  let x = 0, y = 0, row = 0
  for (const p of [...cut].sort((a, b) => b.h - a.h)) {
    if (x + p.w > W) { x = 0; y += row + 4; row = 0 }
    p.ax = x; p.ay = y; x += p.w + 4; row = Math.max(row, p.h)
  }
  const H = y + row + ((y + row) % 2)
  const [two, g2] = canvas(W, H), [one, g1] = canvas(W / 2, H / 2)
  for (const p of cut) g2.drawImage(p.c, p.x, p.y, p.w, p.h, p.ax, p.ay, p.w, p.h)
  g1.imageSmoothingQuality = 'high'
  g1.drawImage(two, 0, 0, W / 2, H / 2)
  return { steps: cut.map((p) => [p.ax, p.ay, p.w, p.h, p.x, p.y].map((v) => v / S)), size: [W, H], two: two.toDataURL('image/webp', 1), one: one.toDataURL('image/webp', 1)   /* 1 is lossless: at 0.86 her hair lost its warmth and showed seams */ }
})
for (const k of ['one', 'two']) {
  const b = Buffer.from(out[k].split(',')[1], 'base64')
  writeFileSync(`public/play/portrait-${k === 'one' ? 1 : 2}x.webp`, b)
  console.log(k, Math.round(b.length / 1024) + ' KB')
}
writeFileSync('src/components/play/portraitSteps.js', `// written by scripts/play-portrait.mjs: each step of the portrait, where it sits in portrait-1x.webp and where it goes
// in the drawing's 1000 x 600 box: [from x, from y, width, height, to x, to y], in the box's units
export const BOX = { w: 1000, h: 600 }
export const STEPS = ${JSON.stringify(out.steps)}
`)
console.log(out.steps.length + ' steps, sheet ' + out.size.join(' x '))
await browser.close(); await server.close(); process.exit()
