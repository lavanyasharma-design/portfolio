// How long the play window's canvas stays empty after a tap, and the longest freeze, at phone size, each run in a
// brand-new browser (first-draw graphics programs only freeze once per browser). Pictures answer 250 ms late, as on
// a phone's connection. 2026-12-25: her iPhone showed an empty polaroid for a second.
// node scripts/checks/play-lag.mjs [url] [chrome|webkit]
import { chromium, webkit } from 'playwright'
const U = process.argv[2] ?? 'http://localhost:4190', LATE = 250
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function run(engine) {
  const chrome = engine === 'chrome'
  const b = chrome ? await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] }) : await webkit.launch()
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  const p = await c.newPage()
  await p.route(/\/play\/.*\.webp/, async (r) => { await wait(LATE); r.continue().catch(() => {}) })
  await p.addInitScript(() => {
    window.__lt = []
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([e.startTime, e.duration]))).observe({ type: 'longtask' }) } catch { /* not in Safari */ }
    // from the press: when the big picture is in, and how long its card had nothing in it
    window.__watch = (sel) => new Promise((done) => {
      const t0 = performance.now(); let empty = 0, last = t0, gap = 0, card = 0
      const f = (t) => {
        gap = Math.max(gap, t - last)
        const i = document.querySelector(sel), full = i && i.complete && i.naturalWidth
        const box = i?.getBoundingClientRect()
        const standIn = i && box.width > 60 && box.height > 60 && getComputedStyle(i).backgroundImage !== 'none'
        if (i && !full && !standIn) empty += Math.max(0, t - last)
        last = t; if (i && !card) card = t - t0
        if (full || t - t0 > 4000) done({ card: Math.round(card), sharp: Math.round(t - t0), empty: Math.round(empty), gap: Math.round(gap) })
        else requestAnimationFrame(f)
      }
      requestAnimationFrame(f)
    })
  })
  await p.goto(U + '/play'); await wait(5500)
  if (chrome) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const tap = async (label, sel) => {
    const w = p.evaluate((s) => window.__watch(s), sel), from = await p.evaluate(() => performance.now())
    await p.locator(label).first().tap()
    const r = await w; await wait(700)
    const lt = await p.evaluate((f) => Math.max(0, ...window.__lt.filter((l) => l[0] >= f - 5).map((l) => l[1])), from)
    return { ...r, freeze: Math.round(lt) }
  }
  const out = {}
  const T = (n) => `.pw-tool[aria-label="${n}"]`, nth = (n) => `.pw-list .pw-btn:nth-child(${n})`
  out.photos = await tap(T('Photos'), '.pv-polaroid img')
  out['photo 2'] = await tap(nth(2), '.pv-polaroid img')
  out['photo 4'] = await tap(nth(4), '.pv-polaroid img')
  out.albums = await tap(T('Albums'), '.pv-album-cover')
  out['album 3'] = await tap(nth(3), '.pv-album-cover')
  out.books = await tap(T('Books'), '.pv-album-cover')
  out['book 3'] = await tap(nth(3), '.pv-album-cover')
  if (chrome) {
    const f = async (n) => { const from = await p.evaluate(() => performance.now()); await p.locator(T(n)).tap(); await wait(1200); return { freeze: Math.round(await p.evaluate((f) => Math.max(0, ...window.__lt.filter((l) => l[0] >= f - 5).map((l) => l[1])), from)) } }
    out.poems = await f('Poems'); out.chroma = await f('Chroma Keys'); out.me = await f('Me')
  }
  await b.close()
  return out
}
let ok = true, only = process.argv[3]   // one engine: chrome or webkit
for (const e of only ? [only] : ['chrome', 'webkit']) {
  const r = await run(e).catch((x) => ({ error: x.message.split('\n')[0] }))
  for (const [k, v] of Object.entries(r)) {
    const bad = k === 'error' || v.empty > 50 || v.freeze > 400   // on a processor slowed 4x: first opens measured 245 to 307 on 2026-12-25 (Poems was 505)
    ok &&= !bad
    console.log(bad ? 'FAIL' : 'PASS', e.padEnd(7), k.padEnd(9), JSON.stringify(v))
  }
}
process.exit(ok ? 0 : 1)
