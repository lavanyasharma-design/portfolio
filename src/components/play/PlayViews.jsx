import { useLayoutEffect, useRef } from 'react'

/*
 * What the play window's canvas shows for each section (PlayWindow.jsx).
 * Albums: the whole cover, its edges spread across the rest of the canvas; a click on it opens Spotify.
 */

// The cover sits whole in the canvas, top to bottom (hers, 2026-12-18: a crop to fill the canvas cut the covers),
// and the canvas either side takes the cover's own edge: its leftmost and rightmost columns spread outward and
// softened, so the colours run on from the cover like a gradient (blurring the whole cover put the middle of
// it there instead: Graduation's cream skull made a white strip).
export function AlbumView({ album }) {
  const edge = { backgroundImage: `url(${album.src})` }
  return (
    <div className="pv pv-album" key={album.id}>
      <i className="pv-edge pv-edge-l" style={edge} aria-hidden="true" />
      <i className="pv-edge pv-edge-r" style={edge} aria-hidden="true" />
      <a className="pv-album-link" href={album.spotify} target="_blank" rel="noopener noreferrer"
        aria-label={`${album.title} by ${album.artist}: listen on Spotify (opens in a new tab)`}>
        <img className="pv-album-cover" src={album.src} alt="" decoding="async" />
      </a>
    </div>
  )
}

// a book, as an album: the whole cover, top to bottom, centred, its edges spread across the canvas behind it
// (hers, 2026-12-18: no words beside it). Nothing to click, so the pointer stays an arrow.
export function BookView({ book }) {
  const edge = { backgroundImage: `url(${book.src})` }
  return (
    <div className="pv pv-album" key={book.id}>
      {book.bg
        ? <i className="pv-bg" style={{ background: book.bg }} aria-hidden="true" />
        : <>
            <i className="pv-edge pv-edge-l" style={edge} aria-hidden="true" />
            <i className="pv-edge pv-edge-r" style={edge} aria-hidden="true" />
          </>}
      <img className="pv-album-cover" src={book.src} alt={`${book.title} by ${book.author}, cover`} decoding="async" />
    </div>
  )
}

// a poem: title, then its stanzas in two columns so the whole poem shows at once, no scrolling; plain, no
// notebook lines (hers, 2026-12-18). The text takes the largest size that fits the canvas, 18 down to 13; where
// even 13 won't fit (the turned phone's short canvas) it falls back to one column at 14 that scrolls.
const stanzas = (lines) => lines.reduce((all, l) => { if (l) all[all.length - 1].push(l); else all.push([]); return all }, [[]]).filter((s) => s.length)

function useFitText(page, key) {
  useLayoutEffect(() => {
    const el = page.current
    if (!el) return
    const fit = () => {
      const lines = el.querySelector('.pv-lines')
      el.classList.remove('pv-scroll')
      let size = 18
      lines.style.fontSize = size + 'px'
      while (size > 13 && (el.scrollHeight > el.clientHeight + 1 || lines.scrollWidth > lines.clientWidth + 1)) {
        size -= 0.5
        lines.style.fontSize = size + 'px'
      }
      if (el.scrollHeight > el.clientHeight + 1 || lines.scrollWidth > lines.clientWidth + 1) {
        el.classList.add('pv-scroll')
        lines.style.fontSize = '14px'
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement)
    return () => ro.disconnect()
  }, [page, key])
}

export function PoemView({ poem, instagram }) {
  const page = useRef(null)
  useFitText(page, poem.id)
  return (
    <div className="pv pv-poem" key={poem.id}>
      <div className="pv-page" ref={page}>
        <h3>{poem.title}</h3>
        <div className="pv-lines">
          {stanzas(poem.lines).map((s, i) => <p key={i}>{s.map((l, j) => <span key={j}>{l}</span>)}</p>)}
        </div>
        {/* inside the page, so where the poem scrolls (a phone) it comes after the last line, not over the words */}
        <a className="pv-handle" href={instagram.url} target="_blank" rel="noopener noreferrer">@{instagram.handle}</a>
      </div>
    </div>
  )
}

/* how each photo is stuck down, every one differently, as by hand (hers, 2026-12-24). A tape is
   [piece, across, down, turn in degrees, mirrored]; piece 1 and 3 are long and creased, 2 is short (scripts/play-tape.mjs).
   across / down: [% of the photo's card, plus so many tape widths], the middle of the tape. */
const TAPING = {
  ph1: { tilt: 1.5, tapes: [[2, [0, 0.55], [0, 0.65], -42], [2, [100, -0.5], [0, 0.65], 40, true]] },     // both top corners
  ph2: { tilt: -1.5, tapes: [[1, [50, -0.3], [0, 0.1], -4]] },                                          // one long strip
  ph3: { tilt: -1, tapes: [[2, [0, 0.5], [0, 0.5], -38], [2, [100, -0.4], [100, -0.5], -44, true]] },   // opposite corners
  ph4: { tilt: 1.8, tapes: [[3, [100, -1], [0, 0.8], 32]] },                                            // one corner
  ph5: { tilt: 1, tapes: [[2, [18, 0], [0, 0.65], 82], [2, [82, 0], [0, 0.65], 97, true]] },              // hung by two
  ph6: { tilt: 1.2, tapes: [[2, [0, 0], [42, 0], -6], [2, [100, 0], [34, 0], 5, true]] },               // by its sides
  ph7: { tilt: -1.5, tapes: [[3, [64, 0], [0, 0.1], 3]] },
  ph8: { tilt: 1, tapes: [[2, [30, 0], [0, 0.15], 11, true]] },                                        // one short, off to the left
  ph9: { tilt: 1.2, tapes: [[2, [100, -0.5], [0, 0.5], 42], [2, [0, 0.5], [100, -0.5], 38, true]] },
  ph10: { tilt: -1.8, tapes: [[3, [0, 0.9], [0, 0.8], -30]] },
  ph11: { tilt: 1.6, tapes: [[2, [48, 0], [0, 0.4], 86]] },                                             // one short, upright
  ph12: { tilt: -0.8, tapes: [[2, [0, 0.4], [0, 0.45], -48], [3, [100, -1.1], [0, 0.75], 24]] },
  ph13: { tilt: 1.8, tapes: [[1, [38, 0], [0, 0.05], 5, true]] },
  ph14: { tilt: -1.2, tapes: [[2, [0, 0], [20, 0], 8], [2, [100, 0], [62, 0], -7, true]] },
  ph15: { tilt: 1, tapes: [[2, [40, 0], [0, 0], -9], [2, [58, 0], [0, 0.1], 6, true]] },                // two, overlapping
  ph16: { tilt: -1.4, tapes: [[2, [0, 0.5], [0, 0.5], -45], [2, [100, 0], [52, 0], 9, true]] },
}
const at = ([pct, n]) => `calc(${pct}% + var(--t) * ${n})`

export function PhotoView({ photo }) {
  const { tilt, tapes } = TAPING[photo.id]
  const edge = { backgroundImage: `url(${photo.src})` }
  return (
    <div className="pv pv-photo" key={photo.id}>
      <i className="pv-edge pv-edge-l" style={edge} aria-hidden="true" />
      <i className="pv-edge pv-edge-r" style={edge} aria-hidden="true" />
      <figure className="pv-polaroid" style={{ rotate: `${tilt}deg` }}>
        <img src={photo.src} alt={photo.caption} decoding="async" />
        <figcaption>{photo.caption}</figcaption>
        {tapes.map(([piece, x, y, turn, flip], i) => (
          <i key={i} className={`pv-tape t${piece}`} aria-hidden="true"
            style={{ left: at(x), top: at(y), transform: `translate(-50%, -50%) rotate(${turn}deg)${flip ? ' scaleX(-1)' : ''}` }} />
        ))}
      </figure>
    </div>
  )
}

// her Chroma Keys experiment, as it is, in a compact layout for the window (?embed)
export function ChromaView() {
  return (
    <iframe className="pv-chroma" src="/play/chroma-keys.html?embed" title="Chroma Keys: type to paint a watercolour and play notes" />
  )
}
