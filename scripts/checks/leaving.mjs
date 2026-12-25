// Leaving a page never empties the site (2026-12-25: About came up blank after EMI, on her laptop and her iPhone:
// EMI's counter threw while the page was being taken down, and React removed everything).
//   counting  EMI is left while its number is between two amounts, over and over
//   crash     something is made to throw during that clean-up: the site must come back by itself, on the new page
//   taken     a tap on [about] that the browser takes back to stop a glide opens the page on the lift; one the phone
//             ends, or that lifts far away, doesn't; one that lands on a glide opens it at once (made-up events: only a real iPhone glides)
//   wander    pages opened at uneven moments, mid scroll, every page to every other
// node scripts/checks/leaving.mjs [url] [chrome|webkit] [counting|crash|taken|wander] [0|1|2]
import { chromium, webkit } from 'playwright'
const U = process.argv[2] ?? 'http://localhost:4190', only = process.argv[3], one = process.argv[4], PART = process.argv[5]   // PART 0, 1 or 2: a third of `wander`, to run side by side
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const PAGES = ['/work', '/about', '/play', '/work/emi', '/work/bolt', '/work/fci']
async function open(b, path, errs) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await c.newPage()
  p.on('pageerror', (e) => errs.push(e.message)); p.on('crash', () => errs.push('CRASH'))
  await p.addInitScript(() => {
    window.__go = (path) => { history.pushState(null, '', path); dispatchEvent(new PopStateEvent('popstate')) }
    window.__there = () => !!document.querySelector('.navbar') && !!document.querySelector('main') && document.body.innerText.length > 40
  })
  await p.goto(U + path); await wait(2500)
  return p
}
const toEmi = async (p) => {
  await p.evaluate(() => window.__go('/work/emi')); await p.waitForSelector('.el-amount b')
  await p.evaluate(() => document.querySelector('.el').scrollIntoView({ block: 'center' }))
}
const T = {
  async counting(b) {
    const errs = [], p = await open(b, '/about', errs)
    let blank = 0, hits = 0
    for (let i = 0; i < 8; i++) {
      await toEmi(p)
      const r = await p.evaluate(() => new Promise((done) => {
        const el = document.querySelector('.el-amount b'), t0 = performance.now()
        const f = () => {
          const mid = !['₹999', '₹6,000', '₹60,000'].includes(el.textContent)
          if (!mid && performance.now() - t0 < 5000) return requestAnimationFrame(f)
          window.__go('/about'); setTimeout(() => done({ mid, there: window.__there() }), 400)
        }
        requestAnimationFrame(f)
      }))
      if (r.mid) hits++
      if (!r.there) { blank++; await p.goto(U + '/about'); await wait(1200) }
    }
    return [!blank && hits >= 6 && !errs.length, `left mid-count ${hits} times, blank ${blank}${errs.length ? ', errors: ' + errs[0] : ''}`]
  },
  async crash(b) {
    const errs = [], p = await open(b, '/about', errs), out = []
    for (const to of ['/about', '/work', '/play']) {
      await toEmi(p)
      out.push(await p.evaluate(async (to) => {
        window.__same = true   // gone if the page was reloaded
        const real = IntersectionObserver.prototype.disconnect
        let threw = false
        IntersectionObserver.prototype.disconnect = function () { if (!threw) { threw = true; throw new Error('on purpose') } return real.call(this) }
        try { window.__go(to) } catch { /* the page's own business */ }
        await new Promise((r) => setTimeout(r, 1500))
        IntersectionObserver.prototype.disconnect = real
        return threw && window.__there() && location.pathname === to && window.__same
      }, to).catch(() => false))
    }
    return [out.every(Boolean), `came back by itself, without a reload: ${out.join(', ')}`]
  },
  async taken(b) {
    const errs = [], p = await open(b, '/work/emi', errs), out = []
    for (const [how, want] of [['lift', '/about'], ['far', '/work/emi'], ['phone', '/work/emi'], ['glide', '/about'], ['shifted', '/about'], ['swiped', '/work/emi']]) {
      await p.evaluate(() => window.__go('/work/emi')); await wait(600)
      const got = await p.evaluate(async (how) => {
        const el = document.querySelector('.navbar .sec.about'), r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2
        const pointer = (t, at) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y, ...at }))
        const touch = (t, y) => { const e = new Event(t, { bubbles: true }); Object.assign(e, { touches: [], changedTouches: [{ clientX: x, clientY: y }] }); el.dispatchEvent(e) }
        if (how === 'glide') {   // lands on a glide, and the lift never comes
          scrollBy(0, 400); await new Promise((r) => setTimeout(r, 60)); pointer('pointerdown')
          await new Promise((r) => setTimeout(r, 900)); return location.pathname
        }
        if (how === 'shifted' || how === 'swiped') {   // the lift is told 300 px off: the finger still, or really gone
          pointer('pointerdown', { screenX: 200, screenY: 700 })
          pointer('pointerup', { clientY: y - 300, screenX: 200, screenY: how === 'swiped' ? 400 : 702 })
          await new Promise((r) => setTimeout(r, 900)); return location.pathname
        }
        pointer('pointerdown'); pointer('pointercancel')
        if (how === 'phone') touch('touchcancel', y)
        touch('touchend', how === 'far' ? y - 200 : y)
        await new Promise((r) => setTimeout(r, 900))
        return location.pathname
      }, how)
      out.push([how, got, got === want])
    }
    return [out.every((o) => o[2]) && !errs.length, out.map((o) => `${o[0]}: ${o[1]}`).join(', ')]
  },
  async wander(b) {
    const errs = [], p = await open(b, '/work', errs)
    let n = 0, blank = []
    const t0 = Date.now()
    for (let gap = 1; gap < PAGES.length; gap++) for (let i = 0; i < PAGES.length; i++) {
      if (PART !== undefined && gap % 3 !== +PART) continue
      const from = PAGES[i], to = PAGES[(i + gap) % PAGES.length]
      const ok = await p.evaluate(async ([from, to, ms]) => {
        const sleep = (t) => new Promise((r) => setTimeout(r, t))
        window.__go(from); await sleep(150)
        const end = document.documentElement.scrollHeight - innerHeight
        for (let k = 1; k <= 6; k++) { scrollTo(0, end * Math.random()); await sleep(ms / 6) }
        window.__go(to); await sleep(250)
        return window.__there() && location.pathname === to
      }, [from, to, 200 + ((i * 7 + gap * 13) % 10) * 90]).catch((e) => { throw new Error(`${from} to ${to}, change ${n + 1}, ${((Date.now() - t0) / 1000).toFixed(0)} s in: ${e.message.split('\n')[0]} ${errs.join('; ')}`) })
      n++
      if (process.env.VERBOSE) console.log(((Date.now() - t0) / 1000).toFixed(1), from, to, ok)
      if (!ok) { blank.push(`${from} to ${to}`); await p.goto(U + '/work'); await wait(1200) }
    }
    return [!blank.length && !errs.length, `${n} page changes, blank: ${blank.join('; ') || 'none'}; errors: ${[...new Set(errs)].join('; ') || 'none'}`]
  },
}
let ok = true
await Promise.all((only ? [only] : ['chrome', 'webkit']).map(async (e) => {
  for (const [k, f] of Object.entries(T)) {
    if (one && k !== one) continue
    const b = e === 'chrome' ? await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] }) : await webkit.launch()
    const [pass, say] = await f(b).catch((x) => [false, 'ERR ' + x.message.split('\n')[0]])
    ok &&= pass
    console.log(pass ? 'PASS' : 'FAIL', e.padEnd(7), k.padEnd(9), say)
    await b.close().catch(() => {})
  }
}))
process.exit(ok ? 0 : 1)
