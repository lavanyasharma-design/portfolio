/*
 * The party popper that goes off as a drawing is really sent (hers, 2026-12-26): pixel confetti, hearts and stars in
 * the play window's colours, out of the Send button, up and over the canvas. One canvas laid over the window for as
 * long as it takes, drawn with plain filled squares only (no gradients, blurs or DOM pieces: PlayWindow.css says why).
 */
const COLOURS = ['#ff33d0', '#ff9fe5', '#b892ff', '#cdb5f7', '#5ec4e6', '#ffd84a', '#9be3a1', '#ff9f6b']
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
const STAR = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.']
const LIFE = 2.5, PIECES = 64
const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a)

// how high a piece thrown up at `v` gets, and how far below its start it is after `t` seconds (`k` the air, `g` its weight)
const peak = (v, k, g) => { const e = g / k / (v + g / k); return (v * (1 - e)) / k - (g / k) * ((-Math.log(e) - (1 - e)) / k) }
const below = (v, k, g, t) => { const e = (1 - Math.exp(-k * t)) / k; return (g / k) * (t - e) - v * e }
// the largest x under `hi` that keeps f(x) (which grows with x) within `limit`
const most = (f, limit, hi) => { let lo = 0; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m) > limit) hi = m; else lo = m } return lo }

/** From the middle of `button`, inside `win`. Both are read in the window's own px, so a turned phone needs nothing. */
export function pop(win, button) {
  let x0 = button.offsetWidth * 0.6, y0 = button.offsetHeight * 0.4
  for (let el = button; el && el !== win; el = el.offsetParent) { x0 += el.offsetLeft; y0 += el.offsetTop }
  const w = win.clientWidth, h = win.clientHeight, dpr = Math.min(2, devicePixelRatio || 1)
  const c = document.createElement('canvas')
  c.className = 'pw-popper'
  c.setAttribute('aria-hidden', 'true')
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr)
  // over the window, not in it: inside its rounded, clipped frame the first piece of confetti froze a new browser for
  // 0.2 s. It takes the window's place and, on an upright phone, its quarter turn
  c.style.cssText = `left:${win.offsetLeft + win.clientLeft}px;top:${win.offsetTop + win.clientTop}px;width:${w}px;height:${h}px;transform:${getComputedStyle(win).transform}`
  win.parentElement.append(c)
  const g = c.getContext('2d')

  const unit = Math.max(5, h / 90)
  const bits = Array.from({ length: PIECES }, (_, i) => {
    // every piece stays inside the window (hers, 2026-12-26: some flew out of the top): it's given a height to reach and
    // the speed that takes, and it's light enough not to be past the bottom before it has faded
    const drag = rand(2.3, 3.2), up = (y0 - unit * 3) * rand(0.2, 1), room = h - y0 - unit * 3
    const speed = (g) => most((v) => peak(v, drag, g), up, h * 12)
    const fall = Math.min(h * rand(1.1, 1.7), most((g) => below(speed(g), drag, g, LIFE), room, h * 2))
    return {
      vx: Math.min(w - x0 - unit * 4, h * 1.15) * drag * rand(0, 1), vy: -speed(fall), late: rand(0, 0.06), drag, fall,
      map: i % 6 === 0 ? HEART : i % 6 === 3 ? STAR : null, size: unit * rand(0.8, 1.5), long: rand(1, 2),
      turn: rand(0, TAU), spin: rand(-5, 5), flip: rand(5, 11), sway: rand(0, TAU), colour: COLOURS[i % COLOURS.length],
    }
  })

  let raf = 0, start = 0
  const done = () => { cancelAnimationFrame(raf); c.remove() }
  const draw = (now) => {
    start ||= now
    const t = (now - start) / 1000
    if (t > LIFE || !c.isConnected) { done(); return }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, c.width, c.height)
    for (const b of bits) {
      const s = t - b.late
      if (s <= 0) continue
      const e = (1 - Math.exp(-b.drag * s)) / b.drag   // the burst slows in the air, then it drifts down
      const x = x0 + b.vx * e + Math.sin(b.sway + s * 4) * unit * Math.min(1, s)
      const y = y0 + b.vy * e + (b.fall / b.drag) * (s - e)
      const grow = Math.min(1, s / 0.12)
      g.globalAlpha = Math.min(1, (LIFE - t) / 0.5)
      g.fillStyle = b.colour
      const r = b.map ? Math.sin(b.turn + s * b.spin * 0.5) * 0.4 : b.turn + s * b.spin
      g.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr)
      g.rotate(r); g.scale(grow, grow)
      if (b.map) {
        const p = (b.size * 2.6) / 7
        b.map.forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') g.fillRect((i - 3.5) * p, (j - 3.5) * p, p + 0.3, p + 0.3) })
      } else {
        const hh = b.size * b.long * Math.max(0.15, Math.abs(Math.cos(s * b.flip)))   // paper turning over
        g.fillRect(-b.size / 2, -hh / 2, b.size, hh)
      }
    }
    raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  return done
}
