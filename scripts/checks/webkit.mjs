// The page links in Safari's engine, at iPhone size (2026-12-23: opening About inside a view transition crashed it).
// Needs `npx playwright install webkit` once. On Windows this engine has no Web Audio, so sound isn't covered here.
// node scripts/checks/webkit.mjs [url]
import { webkit } from 'playwright'
const N = process.argv[2] ?? 'http://localhost:4190'
const run = async (label, start, pairs) => {
  const b = await webkit.launch(), p = await (await b.newContext({ viewport: { width: 393, height: 700 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage()
  const bad = []
  p.on('crash', () => bad.push('CRASH')); p.on('pageerror', (e) => bad.push(e.message))
  try {
    await p.goto(N + start); await p.waitForTimeout(2200)
    const at = (n) => p.evaluate((n) => { const r = document.querySelector(`.navbar [data-nav="${n}"]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }, n)
    for (const s of pairs) {
      for (const n of s) { await p.touchscreen.tap(...await at(n)); await p.waitForTimeout(200) }
      await p.waitForTimeout(1200)
      const g = await p.evaluate(() => location.pathname)
      if (g !== s.at(-1)) bad.push(`${s.join(' then ')} ended at ${g}`)
    }
  } catch (e) { bad.push(e.message.split('\n')[0]) }
  console.log(bad.length ? 'FAIL' : 'PASS', 'webkit', label.padEnd(12), bad.join(' | ') || 'every tap opened its page')
  await b.close().catch(() => {})
  return !bad.length
}
const W = '/work', A = '/about', P = '/play'
// one at a time: Vite's local server drops this engine's connections when several open at once
const ok = []
for (const r of [['single taps', A, [[W], [P], [A], [W], [A]]], ['quick pairs', W, [[A, P], [W, A], [P, W], [A, W]]], ['from a case', '/work/bolt', [[A], [W], [P, A]]]]) ok.push(await run(...r))
process.exit(ok.every(Boolean) ? 0 : 1)
