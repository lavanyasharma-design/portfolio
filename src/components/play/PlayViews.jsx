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

export function PhotoView({ photo }) {
  const edge = { backgroundImage: `url(${photo.src})` }
  return (
    <div className="pv pv-photo" key={photo.id}>
      <i className="pv-edge pv-edge-l" style={edge} aria-hidden="true" />
      <i className="pv-edge pv-edge-r" style={edge} aria-hidden="true" />
      <figure className="pv-polaroid">
        <img src={photo.src} alt={photo.caption} decoding="async" />
        <figcaption>{photo.caption}</figcaption>
        <i className="pv-tape" aria-hidden="true" />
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
