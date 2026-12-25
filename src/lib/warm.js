/* Pictures fetched and decoded ahead, and kept referenced so the browser holds them ready for the page's own <img>s
   (pages/routes.js for the page a click opens, the play window for its sections). */
const warmed = new Map()
export function warm(src, priority = 'low') {
  if (!warmed.has(src)) {
    const img = new Image()
    img.fetchPriority = priority
    img.src = src
    // one that failed (a dropped connection) is forgotten, so the next ask tries again
    warmed.set(src, img.decode().then(() => img, () => { warmed.delete(src) }))
  }
  return warmed.get(src)
}

/* Only downloaded, not decoded, one after another: for pictures that may never be opened. Decoding a batch of them as
   the play window opened is the likeliest cause of About sticking for a third of a second on her iPhone, on the two
   taps that left Play 0.6 s after it opened (2026-12-25). `warm` decodes one when it's about to show. */
const fetched = new Map()
export function fetchAhead(src) {
  if (warmed.has(src)) return Promise.resolve()
  if (!fetched.has(src)) fetched.set(src, new Promise((done) => {
    const img = new Image()
    img.fetchPriority = 'low'
    img.onload = () => done(img)
    img.onerror = () => { fetched.delete(src); done() }
    img.src = src
  }))
  return fetched.get(src)
}

/* What the browser says of the line (Chrome only; Safari never says). `saver`: the visitor asked for less data.
   `slow`: 2g/3g, or under 1.5 Mbps; nothing is fetched ahead there but code. */
export function line() {
  const c = navigator.connection
  return { saver: !!c?.saveData, slow: !!c && (/2g|3g/.test(c.effectiveType ?? '') || (c.downlink > 0 && c.downlink < 1.5)) }
}
