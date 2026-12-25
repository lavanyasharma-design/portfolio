import { useLayoutEffect, useRef } from 'react'
import { POEM_PAPER } from './playPictures'

/*
 * What the play window's canvas shows for each section (PlayWindow.jsx).
 * Albums: the whole cover, its edges spread across the rest of the canvas; a click on it opens Spotify.
 */

// The cover sits whole in the canvas, top to bottom (hers, 2026-12-18: a crop to fill the canvas cut the covers),
// and the canvas either side takes the cover's own edge: its leftmost and rightmost columns spread outward and
// softened, so the colours run on from the cover like a gradient (blurring the whole cover put the middle of
// it there instead: Graduation's cream skull made a white strip).
//
// No picture is ever an empty card (hers, 2026-12-25: her iPhone showed an empty polaroid for a second): the edges
// come softened with the code (playPictures.js), the picture has its size before its file arrives, and until then
// its thumbnail shows in its place (a tiny version of it, if even that isn't in yet). decoding="sync": one that has
// already arrived appears in the same frame as its card.
function Edges({ of }) {
  return (
    <>
      <i className="pv-edge pv-edge-l" style={{ backgroundImage: `url(${of.l})` }} aria-hidden="true" />
      <i className="pv-edge pv-edge-r" style={{ backgroundImage: `url(${of.r})` }} aria-hidden="true" />
      {of.m && <i className="pv-edge pv-edge-m" style={{ backgroundImage: `url(${of.m})` }} aria-hidden="true" />}
    </>
  )
}
// the stand-in goes once the picture is in, so none of it shows beside a narrow cover
const clearStandIn = (e) => { e.currentTarget.style.backgroundImage = 'none' }
function Picture({ of, ...rest }) {
  return <img {...rest} onLoad={clearStandIn} src={of.src} width={of.w} height={of.h} decoding="sync" fetchPriority="high" style={{ backgroundImage: `url(${of.thumb}), url(${of.tiny})` }} />
}

export function AlbumView({ album }) {
  return (
    <div className="pv pv-album" key={album.id}>
      <Edges of={album} />
      <a className="pv-album-link" href={album.spotify} target="_blank" rel="noopener noreferrer"
        aria-label={`${album.title} by ${album.artist}: listen on Spotify (opens in a new tab)`}>
        <Picture className="pv-album-cover" of={album} alt="" />
      </a>
    </div>
  )
}

// a book, as an album: the whole cover, top to bottom, centred, its edges spread across the canvas behind it
// (hers, 2026-12-18: no words beside it). Nothing to click, so the pointer stays an arrow.
export function BookView({ book }) {
  return (
    <div className="pv pv-album" key={book.id}>
      {book.bg
        ? <i className="pv-bg" style={{ background: book.bg }} aria-hidden="true" />
        : <Edges of={book} />}
      <Picture className="pv-album-cover" of={book} alt={`${book.title} by ${book.author}, cover`} />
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
      // the ends first, then halving between them, in half pixels: every try lays the whole poem out, and going down
      // from 18 one step at a time took up to 12 of them, which froze a phone for half a second (2026-12-25)
      const fits = (half) => {
        lines.style.fontSize = half / 2 + 'px'
        return el.scrollHeight <= el.clientHeight + 1 && lines.scrollWidth <= lines.clientWidth + 1
      }
      if (fits(36)) return
      if (!fits(26)) {
        el.classList.add('pv-scroll')
        lines.style.fontSize = '14px'
        return
      }
      let good = 26, bad = 36
      while (bad - good > 1) { const mid = (good + bad) >> 1; if (fits(mid)) good = mid; else bad = mid }
      lines.style.fontSize = good / 2 + 'px'
    }
    fit()
    let first = true   // an observer always reports once as it starts: already fitted
    const ro = new ResizeObserver(() => { if (first) first = false; else fit() })
    ro.observe(el.parentElement)
    return () => ro.disconnect()
  }, [page, key])
}

export function PoemView({ poem, instagram }) {
  const page = useRef(null)
  useFitText(page, poem.id)
  return (
    <div className="pv pv-poem" key={poem.id} style={{ backgroundImage: `url(${POEM_PAPER})` }}>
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

/* how each photo is stuck down, varied as by hand (hers, 2026-12-24). The photo is the highlight, so the tape stays on
   the white border as far as it can, and only two ways are allowed (hers, 2026-12-25; upright strips and tape on the
   sides hid the pictures): a short piece across a corner, or one piece along the top edge. A tape is
   [piece, across, down, turn in degrees, mirrored]; piece 2 is short, 3 long and creased (scripts/play-tape.mjs).
   across / down: [% of the photo's card, plus so many tape widths], the middle of the tape. */
const TL = (turn = -42) => [2, [0, 0.35], [0, 0.45], turn]
const TR = (turn = 42) => [2, [100, -0.35], [0, 0.45], turn, true]
const BR = (turn = -42) => [2, [100, -0.35], [100, -0.35], turn, true]
const BL = (turn = 42) => [2, [0, 0.35], [100, -0.35], turn]
const TOP = (across, turn, flip) => [2, [across, 0], [0, 0.1], turn, flip]
const TAPING = {
  ph1: { tilt: 0.7, tapes: [TL(-40), TR(40)] },
  ph2: { tilt: -1.5, tapes: [TOP(50, -4)] },
  ph3: { tilt: -1, tapes: [TL(-38), BR(-44)] },
  ph4: { tilt: 1.8, tapes: [TR(38)] },
  ph5: { tilt: 1, tapes: [TR(44), BL(39)] },
  ph6: { tilt: -1.2, tapes: [TL(-40)] },
  ph7: { tilt: -1.5, tapes: [[3, [64, 0], [0, 0.1], 3]] },             // hers to keep
  ph8: { tilt: 1, tapes: [[2, [30, 0], [0, 0.15], 11, true]] },        // hers to keep
  ph9: { tilt: -0.6, tapes: [TL(-44), TR(37)] },
  ph10: { tilt: -1.8, tapes: [TOP(54, 5, true)] },
  ph11: { tilt: 1.6, tapes: [TR(47)] },
  ph12: { tilt: -0.8, tapes: [TOP(36, -7)] },
  ph13: { tilt: -1.6, tapes: [TL(-46)] },
  ph14: { tilt: -1.2, tapes: [TOP(62, 8, true)] },
  ph15: { tilt: 0.8, tapes: [TL(-43), TR(38)] },
  ph16: { tilt: -1.4, tapes: [TOP(48, -3, true)] },
}
const at = ([pct, n]) => `calc(${pct}% + var(--t) * ${n})`

export function PhotoView({ photo }) {
  const { tilt, tapes } = TAPING[photo.id]
  return (
    <div className="pv pv-photo" key={photo.id}>
      <Edges of={photo} />
      <figure className="pv-polaroid" style={{ rotate: `${tilt}deg` }}>
        <Picture of={photo} alt={photo.caption} />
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
