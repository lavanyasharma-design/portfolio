/*
 * The pixel stamps (hers, 2026-12-24): chunky little pictures with a dark outline, stamped in their own colours.
 * Her references set the subjects and the style; every one is drawn here from scratch, none traced. Each is painted
 * onto a small grid part by part, back to front; a part gets its own outline, over whatever is behind it.
 */

const hyp = Math.hypot

function sprite(n, draw) {
  const g = Array.from({ length: n }, () => Array(n).fill(null))
  let cur = g
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < n && y < n) cur[y | 0][x | 0] = c }
  // paints every cell the test says yes to; `over` only recolours cells already painted (shading)
  const area = (test, c, over) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (test(x + 0.5, y + 0.5) && (!over || cur[y][x])) cur[y][x] = c
  }
  const inEll = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1
  const inPoly = (p) => (x, y) => {
    let is = false
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j]
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) is = !is
    }
    return is
  }
  const G = {
    set: (c, ...pts) => pts.forEach(([x, y]) => set(x, y, c)),
    ell: (cx, cy, rx, ry, c, over) => area(inEll(cx, cy, rx, ry), c, over),
    poly: (p, c, over) => area(inPoly(p), c, over),
    rect: (x, y, w, h, c, over) => area((a, b) => a > x && a < x + w && b > y && b < y + h, c, over),
    area,
    line: (x0, y0, x1, y1, c) => {
      const k = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
      for (let i = 0; i <= k; i++) set(Math.round(x0 + ((x1 - x0) * i) / k), Math.round(y0 + ((y1 - y0) * i) / k), c)
    },
    part: (outline, paint) => {
      const t = Array.from({ length: n }, () => Array(n).fill(null))
      cur = t; paint(); cur = g
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (t[y][x]) g[y][x] = t[y][x]
        else if (t[y - 1]?.[x] || t[y + 1]?.[x] || t[y][x - 1] || t[y][x + 1]) g[y][x] = outline
      }
    },
  }
  draw(G)
  return g
}

const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
const heart = (G, x, y, c, light) => {
  HEART.forEach((row, j) => [...row].forEach((k, i) => k === '#' && G.set(c, [x + i, y + j])))
  G.set(light, [x + 1, y + 1], [x + 1, y + 2], [x + 2, y + 1])
}

const DRAWINGS = {
  // a fawn mid-leap
  fawn: [30, (G) => {
    const O = '#3a1d0c', B = '#b5702c', D = '#8f5320', L = '#f3c08d', W = '#fff1dc'
    G.part(O, () => { G.poly([[19, 17], [22, 16], [29, 25], [27, 27]], D); G.rect(26, 25, 3, 2, '#4a3b3b') })      // far back leg
    G.part(O, () => { G.poly([[8, 19], [11, 19], [6, 26], [4, 25]], D); G.rect(3, 24, 3, 2, '#4a3b3b') })          // far front leg
    G.part(O, () => { G.poly([[23, 14], [26, 8], [28, 11], [26, 15]], B); G.poly([[25, 14], [27.4, 10], [28, 12], [26, 15]], W) })
    G.part(O, () => {
      G.ell(17, 16.5, 8.5, 4.6, B); G.poly([[8, 10], [14, 11], [14, 20], [9, 19]], B)
      G.ell(17, 21, 7.5, 2.6, L, true); G.ell(16.5, 12.2, 7, 1.2, '#c98541', true)
      G.set(W, [16, 14], [17, 14], [20, 13], [19, 16], [22, 15], [23, 15], [21, 18], [14, 16])
    })
    G.part(O, () => { G.poly([[20, 18], [24, 16], [26, 22], [23, 28], [21, 27], [22, 22]], B); G.rect(20, 26, 4, 2, '#4a3b3b') })
    G.part(O, () => { G.poly([[10, 18], [14, 18], [13, 24], [9, 27], [8, 25], [10, 23]], B); G.rect(7, 25, 3, 2, '#4a3b3b') })
    G.part(O, () => { G.poly([[11, 6], [18, 1.5], [20, 4], [14, 9]], B); G.poly([[13, 6.4], [17.6, 3.2], [18.4, 4.2], [14, 7.8]], '#e58f8f') })
    G.part(O, () => {
      G.ell(8.5, 8.5, 6, 5.4, B); G.ell(4, 11, 3, 2.4, B)
      G.ell(3.6, 12.2, 3.2, 1.8, L, true); G.ell(8.3, 13, 4, 1.4, D, true)
      G.ell(8, 8.6, 3, 3.2, L); G.ell(8, 8.7, 2.2, 2.6, '#1d1210'); G.set('#ffffff', [7, 7], [8, 7], [7, 8]); G.set('#7c5a4a', [9, 10])
      G.set('#2a1512', [1, 10], [2, 10], [1, 11]); G.set('#f2a0a0', [11, 11], [12, 11])
      G.set(W, [10, 4], [8, 4])
    })
  }],

  // a sprig of mistletoe, tied with a red bow (hers, 2026-12-24, in place of an iced matcha)
  mistletoe: [30, (G) => {
    const O = '#1f3d1c', B = '#5da345', D = '#3f7d33', L = '#93cf68'
    // a long leaf from its stem end to its tip, half in shade, with a light vein
    const leaf = (x0, y0, x1, y1, w) => G.part(O, () => {
      const len = hyp(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len
      const at = (x, y) => [(x - x0) * ux + (y - y0) * uy, (y - y0) * ux - (x - x0) * uy]
      const inside = (x, y) => { const [t, s] = at(x, y); return t > 0 && t < len && Math.abs(s) < w * Math.sin(Math.PI * (t / len) ** 0.75) }
      G.area(inside, B)
      G.area((x, y) => inside(x, y) && at(x, y)[1] * (ux < 0 ? -1 : 1) > 0.7, D)
      G.area((x, y) => { const [t, s] = at(x, y); return inside(x, y) && t > len * 0.25 && t < len * 0.8 && Math.abs(s) < 0.5 }, L)
    })
    leaf(14, 9, 1.4, 14.4, 3); leaf(16, 9, 28.6, 14.4, 3)
    leaf(13.4, 10, 5, 27.4, 3.3); leaf(16.6, 10, 25, 27.4, 3.3)
    // round white berries, on whole pixels so they stay round
    const berry = (x, y) => G.part('#566a8c', () => {
      G.rect(x - 1, y - 2, 3, 5, '#ffffff'); G.rect(x - 2, y - 1, 5, 3, '#ffffff')
      G.set('#cdd8ea', [x + 2, y + 1], [x + 1, y + 2], [x, y + 2], [x + 2, y], [x + 1, y + 1])
    })
    berry(15, 23); berry(11, 17); berry(18, 17)
    G.part('#5c0f24', () => {
      for (const m of [(x) => x, (x) => 30 - x]) { G.poly([[15, 6], [10, 2], [7, 2.4], [7, 9], [10, 9.6]].map(([x, y]) => [m(x), y]), '#e0313f'); G.poly([[15, 6.4], [7, 8], [7, 9], [10, 9.6]].map(([x, y]) => [m(x), y]), '#a81840') }
      G.set('#ff9aa6', [8, 3], [9, 3], [8, 4], [20, 3], [21, 3])
    })
    G.part('#5c0f24', () => { G.rect(13, 4, 4, 4, '#ff5b6a'); G.set('#ffc2c8', [13, 4], [14, 4], [13, 5]) })
  }],

  rainbow: [24, (G) => {
    G.part('#4a2a5e', () => ['#ff6f7d', '#ffab5c', '#ffe066', '#8fd98a', '#6cc6ee', '#b892ff'].forEach((c, i) => {
      const R = 10.6 - i * 1.25
      G.area((x, y) => y < 17 && hyp(x - 12, (y - 15) * 1.02) < R && hyp(x - 12, (y - 15) * 1.02) >= R - 1.3 || (y >= 15 && y < 17 && Math.abs(x - 12) < R && Math.abs(x - 12) >= R - 1.3), c)
    }))
    for (const m of [(x) => x, (x) => 24 - x]) G.part('#6d7fa6', () => {
      G.ell(m(2.8), 18, 1.9, 1.6, '#ffffff'); G.ell(m(5), 17, 2.6, 2.7, '#ffffff'); G.ell(m(7.6), 18, 1.6, 1.6, '#ffffff'); G.poly([[m(1.5), 18], [m(8.6), 18], [m(8.6), 20], [m(1.5), 20]], '#ffffff')
      G.area((x, y) => y > 18.9, '#d9e4f7', true)
    })
  }],

  // a takeaway coffee with a heart on its sleeve
  coffee: [24, (G) => {
    const O = '#3b2417'
    G.part(O, () => {
      G.poly([[4.4, 5], [19.6, 5], [17.4, 22], [6.6, 22]], '#ffffff'); G.poly([[15.4, 5], [19.6, 5], [17.4, 22], [14.6, 22]], '#e4dcd6', true)
      G.poly([[4, 10], [20, 10], [19, 18], [5, 18]], '#c8935f', true); G.poly([[15.6, 10], [20, 10], [19, 18], [15, 18]], '#a87343', true)
      G.rect(3, 10, 18, 1, '#dcae7e', true); G.rect(3, 17, 18, 1, '#8f5d33', true)
    })
    heart(G, 8, 11, '#fff4e6', '#ffffff')
    G.part(O, () => { G.ell(12, 5, 9, 3.4, '#ffffff'); G.ell(12, 5.2, 6.8, 2.1, '#5b3420'); G.ell(11, 5.6, 4, 1, '#7c4b2f'); G.set('#c99266', [8, 5], [9, 5], [13, 5]) })
  }],

  bolt: [24, (G) => {
    G.part('#2b1a3d', () => {
      G.poly([[13.5, 1], [18, 1], [14.6, 8.6], [20.4, 8.6], [7, 23], [10.2, 13.6], [4, 13.6]], '#ffe14d')
      G.poly([[18, 1], [14.6, 8.6], [20.4, 8.6], [7, 23], [9, 17], [16, 10.4], [12.4, 10.4], [16.4, 1]], '#ffa52e', true)
      G.line(12, 3, 7, 11, '#fff8c9'); G.line(13, 3, 8, 11, '#fff8c9')
    })
  }],

  // a mischievous ghost with a big grin
  ghost: [30, (G) => {
    const O = '#2b1747', B = '#8a63b8', D = '#5f3f97', L = '#b48fd6'
    G.part(O, () => { G.poly([[4, 14], [0.6, 9.6], [3, 10.4], [3.6, 8], [5.4, 10.4], [8, 10], [9, 16]], B) })
    G.part(O, () => { G.poly([[26, 14], [29.4, 9.6], [27, 10.4], [26.4, 8], [24.6, 10.4], [22, 10], [21, 16]], D) })
    G.part(O, () => { G.ell(9.5, 26.6, 4, 2.2, B); G.set(L, [7, 26], [8, 26]) })
    G.part(O, () => { G.ell(20.5, 26.6, 4, 2.2, D) })
    G.part(O, () => {
      G.poly([[5, 13], [3.6, 2], [11, 7]], B); G.poly([[25, 13], [26.4, 2], [19, 7]], B)
      G.poly([[10, 8], [11.6, 3.6], [13.2, 6], [15, 1.6], [16.8, 6], [18.4, 3.6], [20, 8]], B)
      G.ell(15, 16, 10.8, 10.6, B)
      G.area((x, y) => hyp(x - 12.6, y - 13.4) > 11.4, D, true)
      G.ell(10.4, 9.4, 3, 1.7, L, true); G.set(L, [5, 5], [5, 6], [6, 7], [24, 6], [23, 7])
      // eyes, slanted, then the grin
      G.poly([[7, 11], [13, 14], [12, 17], [8.4, 17]], '#ff5a5f'); G.poly([[23, 11], [17, 14], [18, 17], [21.6, 17]], '#ff5a5f')
      G.line(7, 11, 12, 13, O); G.line(22, 11, 17, 13, O)
      G.set('#ffd0c8', [8, 13], [21, 13]); G.set(O, [10, 14], [10, 15], [19, 14], [19, 15])
    })
    const grin = (x, y, k) => y > 18 + (x - 15) ** 2 * -0.02 + k && ((x - 15) / (8 - k)) ** 2 + ((y - 18) / (6 - k)) ** 2 < 1
    G.area((x, y) => grin(x, y, 0), O); G.area((x, y) => grin(x, y, 1), '#ffffff')
    for (const x of [10, 13, 16, 19]) G.area((a, b) => grin(a, b, 1) && (a | 0) === x, '#b9a6d6')
  }],

  // a swirly lollipop
  lolly: [24, (G) => {
    const O = '#4a0d22'
    G.part(O, () => { G.line(3, 21, 10, 14, '#ffffff'); G.line(4, 21, 11, 14, '#d9cfe0') })
    G.part(O, () => {
      G.ell(14.5, 9, 7.6, 7.6, '#e0313f')
      G.area((x, y) => {
        const d = hyp(x - 14.5, y - 9), a = Math.atan2(y - 9, x - 14.5)
        return Math.sin(a * 2 + d * 0.95) > 0.25
      }, '#ff8f9c', true)
      G.area((x, y) => hyp(x - 13, y - 7.4) > 7.7, '#a81840', true)
      G.set('#ffffff', [10, 5], [11, 4], [10, 6], [12, 4])
    })
  }],

  cherries: [24, (G) => {
    const O = '#4a0b1c', S = '#2f5a1e'
    G.line(7, 11, 12, 4, S); G.line(8, 11, 12, 5, S); G.line(16, 12, 13, 4, S); G.line(17, 12, 14, 5, S)
    G.part(S, () => { G.ell(17.4, 4, 4.4, 1.9, '#9ccc4a'); G.line(14, 4, 20, 4, '#6fa332') })
    const cherry = (x, y) => G.part(O, () => {
      G.ell(x, y, 5.1, 5, '#c8264a'); G.area((a, b) => hyp(a - x + 1.4, b - y + 1.4) > 5, '#94173a', true)
      G.set('#ff8ca0', [x - 3, y - 2], [x - 3, y - 1], [x - 2, y - 3]); G.set('#ffffff', [x - 2, y - 2])
    })
    cherry(7, 16); cherry(16, 17)
  }],

  // a sleepy star
  starry: [24, (G) => {
    const inStar = (R, r) => (x, y) => {
      const a = (Math.atan2(y - 12.8, x - 12) + Math.PI / 2 + Math.PI * 4) % ((Math.PI * 2) / 5), t = a / ((Math.PI * 2) / 5)
      return hyp(x - 12, y - 12.8) < (t < 0.5 ? R + (r - R) * t * 2 : r + (R - r) * (t - 0.5) * 2)
    }
    G.part('#7a4a14', () => {
      G.area(inStar(11.8, 6.4), '#f6b45c'); G.area(inStar(9.8, 5.4), '#ffe27a')
      G.set('#fff7d6', [11, 6], [11, 7], [10, 8], [6, 10], [7, 10])
      G.set('#7a4a14', [8, 13], [9, 13], [14, 13], [15, 13], [11, 15], [12, 15]); G.set('#ff9f8a', [7, 15], [16, 15])
    })
  }],

  // a speech bubble with a heart in it
  love: [24, (G) => {
    G.part('#6b4a52', () => {
      G.ell(12, 10, 10.6, 8, '#fff0e0'); G.poly([[6, 15], [12, 16], [6, 22.4]], '#fff0e0')
      G.area((x, y) => ((x - 11) / 10.4) ** 2 + ((y - 8.8) / 7.8) ** 2 > 1 && y < 18, '#eccdb6', true)
    })
    G.part('#7d1733', () => heart(G, 8, 7, '#e8415f', '#ff9aa8'))
  }],

  // the site's butterfly
  flutter: [24, (G) => {
    const O = '#3d2460'
    const pair = (paint) => { paint((x) => x); paint((x) => 24 - x) }
    pair((m) => G.part(O, () => {
      const wing = [[11.4, 13], [7, 13.4], [3.6, 16], [4.4, 20], [7.4, 21.4], [10.6, 18]].map(([x, y]) => [m(x), y])
      G.poly(wing, '#8fdcf0'); G.ell(m(7), 17.4, 1.8, 1.8, '#ffb3ea', true)
    }))
    pair((m) => G.part(O, () => {
      const wing = [[11.4, 12.4], [10, 6.4], [5.6, 2.6], [1.6, 3], [1.4, 8], [4, 12], [8, 13.8]].map(([x, y]) => [m(x), y])
      G.poly(wing, '#c3a0ff'); G.ell(m(5.4), 7, 2.8, 2.8, '#ff9fe5', true); G.ell(m(4.8), 6.2, 1.3, 1.3, '#fff2b8', true)
    }))
    G.line(11, 6, 9, 3, O); G.line(12, 6, 14, 3, O)
    G.rect(11, 6, 2, 13, O); G.set('#8a63b8', [11, 9], [11, 11], [11, 13])
  }],
}

const CACHE = {}
/** the stamp's grid of colours, rows of n cells; undefined for a name that isn't a pixel stamp */
export const pixelStamp = (name) => DRAWINGS[name] && (CACHE[name] ??= sprite(...DRAWINGS[name]))

/** stamps it centred on x, y, about `size` px across, on whole screen pixels so the squares stay sharp */
export function stampPixels(ctx, name, x, y, size) {
  const g = pixelStamp(name), n = g.length
  const k = ctx.getTransform().a || 1
  const cell = Math.max(1, Math.round((size * k) / n))
  const x0 = Math.round(x * k - (cell * n) / 2), y0 = Math.round(y * k - (cell * n) / 2)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  g.forEach((row, j) => row.forEach((c, i) => { if (c) { ctx.fillStyle = c; ctx.fillRect(x0 + i * cell, y0 + j * cell, cell, cell) } }))
  ctx.restore()
}
