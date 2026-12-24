/* The favicon (hers, 2026-12-25): the butterfly on its own, colours a little richer so it holds up at 16px.
   node scripts/favicon.mjs   writes public/favicon-32.png, -96, -192, favicon.ico and apple-touch-icon.png
   (iPhones need a solid background, so that one sits on the site's white). */
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const COLOURS = 'saturate(1.7) brightness(1.03)'
const at = (f) => new URL(`../public/${f}`, import.meta.url)

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const icons = await page.evaluate(async ([src, filter]) => {
  const img = new Image(); img.src = src; await img.decode()
  const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g] }
  // trim the picture's empty sides
  const [a, ag] = canvas(img.width, img.height)
  ag.filter = filter; ag.drawImage(img, 0, 0)
  const d = ag.getImageData(0, 0, a.width, a.height).data
  let l = 1e9, t = 1e9, r = 0, b = 0
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (d[(y * a.width + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
  const w = r - l + 1, h = b - t + 1
  const draw = (px, fill = 1, back) => {
    // halved step by step, or the fine wing lines break up
    let [c, g] = canvas(px * 8)
    if (back) { g.fillStyle = back; g.fillRect(0, 0, c.width, c.width) }
    const k = c.width * fill / Math.max(w, h)
    g.drawImage(a, l, t, w, h, (c.width - w * k) / 2, (c.width - h * k) / 2, w * k, h * k)
    while (c.width > px) { const [n, ng] = canvas(c.width / 2); ng.drawImage(c, 0, 0, n.width, n.width); c = n }
    return c.toDataURL().split(',')[1]
  }
  return { 'favicon-32.png': draw(32), 'favicon-96.png': draw(96), 'favicon-192.png': draw(192), 'apple-touch-icon.png': draw(180, 0.8, '#fcfaff') }
}, ['data:image/png;base64,' + readFileSync(at('assets/butterfly.png'), 'base64'), COLOURS])
await browser.close()

for (const [name, data] of Object.entries(icons)) writeFileSync(at(name), Buffer.from(data, 'base64'))
// favicon.ico, for whatever still asks for it by name: the 32px PNG in an .ico wrapper
const png = Buffer.from(icons['favicon-32.png'], 'base64'), head = Buffer.alloc(22)
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 32; head[7] = 32
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18)
writeFileSync(at('favicon.ico'), Buffer.concat([head, png]))
