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

/* What the browser says of the line (Chrome only; Safari never says). `saver`: the visitor asked for less data.
   `slow`: 2g/3g, or under 1.5 Mbps; nothing is fetched ahead there but code. */
export function line() {
  const c = navigator.connection
  return { saver: !!c?.saveData, slow: !!c && (/2g|3g/.test(c.effectiveType ?? '') || (c.downlink > 0 && c.downlink < 1.5)) }
}
