// Everything the play window needs so a picture is never an empty card, and never drawn with a live blur
// (hers, 2026-12-25: on her iPhone the photos showed an empty polaroid for a second):
//   public/play/thumbs/<set>-<id>.webp        the list's small pictures (they were the full ones), also the first
//                                             stand-in for the big one
//   src/components/play/playPictures.js       per picture: its size (the card keeps its shape before the file is in),
//                                             a tiny stand-in, and its left and right edges, already softened, as
//                                             inline strips. The softness was a CSS blur of 48px, which froze a
//                                             browser's first visit about 0.3 s and is heavy on a phone.
//                                             And the poems' four faint pink corners (radial gradients froze it 0.5 s).
// node scripts/play-pictures.mjs     run it again after adding or swapping an album, book or photo
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { deflateSync } from 'node:zlib'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const FF = createRequire(import.meta.url)('ffmpeg-static')
const SETS = ['albums', 'books', 'photos'], THUMBS = 'public/play/thumbs'
const ff = (args) => new Promise((yes, no) => {
  const p = spawn(FF, ['-nostdin', '-v', 'error', ...args], { stdio: ['ignore', 'pipe', 'inherit'] }), out = []
  p.stdout.on('data', (b) => out.push(b))
  p.on('close', (code) => code ? no(new Error('ffmpeg ' + code)) : yes(Buffer.concat(out)))
})
const webpSize = (file) => {   // width and height from the file's own header
  const b = fs.readFileSync(file)
  const kind = b.toString('latin1', 12, 16)
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
  const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]
}

/* a plain RGB PNG */
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0 }
const chunk = (type, data) => {
  const b = Buffer.concat([Buffer.from(type, 'latin1'), data]), out = Buffer.alloc(b.length + 8)
  out.writeUInt32BE(data.length, 0); b.copy(out, 4); out.writeUInt32BE(crc(b), b.length + 4)
  return out
}
function png(w, h, rgb) {
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2
  const rows = Buffer.alloc(h * (w * 3 + 1))
  for (let y = 0; y < h; y++) for (let i = 0; i < w * 3; i++) rows[y * (w * 3 + 1) + 1 + i] = Math.max(0, Math.min(255, Math.round(rgb[y * w * 3 + i])))
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]).toString('base64')
}

/* one edge: the outermost column softened down its length (as blur(48px) did on a canvas about 600 tall with its
   120px overhang), with the 1.1 saturation it had */
const ROWS = 32, SIGMA = Number(process.env.SIGMA ?? 48 / 840), SAT = 1.1
function strip(raw, w, h, x) {
  const out = []
  for (let r = 0; r < ROWS; r++) {
    const c = (r + 0.5) / ROWS, sum = [0, 0, 0]
    let W = 0
    for (let y = -h; y < 2 * h; y++) {
      const g = Math.exp(-(((y + 0.5) / h - c) ** 2) / (2 * SIGMA * SIGMA))
      if (g < 1e-4) continue
      const i = (Math.max(0, Math.min(h - 1, y)) * w + x) * 3
      W += g; for (let k = 0; k < 3; k++) sum[k] += raw[i + k] * g
    }
    const [R, G, B] = sum.map((v) => v / W), grey = 0.213 * R + 0.715 * G + 0.072 * B
    out.push(...[R, G, B].map((v) => grey + (v - grey) * SAT))
  }
  return out
}
// the two side by side: stretched over the middle of the canvas, one runs into the other (above and below a photo)
const middle = (l, r) => png(2, ROWS, Array.from({ length: ROWS }, (_, y) => [...l.slice(y * 3, y * 3 + 3), ...r.slice(y * 3, y * 3 + 3)]).flat())

/* the poems' paper: the faintest pink from each corner, gone at 45% of the way across */
function corners() {
  const W = 80, H = 48, AR = 1.75, out = []
  const at = [[0, 0, [255, 240, 248]], [1, 0, [255, 244, 250]], [1, 1, [255, 240, 248]], [0, 1, [255, 244, 250]]].reverse()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let p = [255, 255, 255]
    for (const [cx, cy, col] of at) {
      const d = Math.hypot(((x + 0.5) / W - cx) * AR, (y + 0.5) / H - cy) / Math.hypot(AR, 1)
      const a = Math.max(0, 1 - d / 0.45)
      p = p.map((v, k) => v + (col[k] - v) * a)
    }
    out.push(...p)
  }
  return png(W, H, out)
}

fs.mkdirSync(THUMBS, { recursive: true })
const jobs = SETS.flatMap((set) => fs.readdirSync(`public/play/${set}`).filter((f) => f.endsWith('.webp')).map((f) => [set, f.slice(0, -5)]))
const all = Object.fromEntries(jobs.map((j) => [j.join('/'), null]))   // keeps the order the same every run
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'play-pictures-'))
async function one([set, id]) {
  const src = `public/play/${set}/${id}.webp`, [w, h] = webpSize(src), tinyFile = path.join(tmp, `${set}-${id}.webp`)
  const webp = (q) => ['-c:v', 'libwebp', '-quality', q]
  const raw = await ff(['-y', '-i', src,   // one ffmpeg a picture: starting it is the slow part
    '-vf', `scale=${w < h ? '160:-2' : '-2:160'}:flags=lanczos`, ...webp('78'), `${THUMBS}/${set}-${id}.webp`,
    '-vf', `scale=${w < h ? '-2:16' : '16:-2'}:flags=area`, ...webp('50'), tinyFile,
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
  const l = strip(raw, w, h, 0), r = strip(raw, w, h, w - 1)
  all[`${set}/${id}`] = { w, h, l: png(1, ROWS, l), r: png(1, ROWS, r), ...(set === 'photos' && { m: middle(l, r) }), tiny: 'data:image/webp;base64,' + fs.readFileSync(tinyFile).toString('base64') }
}
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await one(jobs.shift()) }))
fs.rmSync(tmp, { recursive: true })
fs.writeFileSync('src/components/play/playPictures.js',
  '// Written by scripts/play-pictures.mjs: run that, don’t edit this. Sizes, softened edges and tiny stand-ins.\n'
  + `export const PICTURES = {\n${Object.entries(all).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n}\n`
  + `export const POEM_PAPER = '${corners()}'\n`)
console.log(Object.keys(all).length, 'pictures', fs.statSync('src/components/play/playPictures.js').size, 'bytes of js')
