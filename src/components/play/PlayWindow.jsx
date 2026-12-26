import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { animate } from 'motion'
import { DUR, EASE } from '../../lib/motion'
import { warm, fetchAhead, line } from '../../lib/warm'
import { PixelIcon } from './pixelIcons'
import { rng, stroke, STAMPS } from './crayon'
import { stampPixels } from './pixelStamps'
import { STEPS, BOX } from './portraitSteps'
import { ALBUMS, BOOKS, POEMS, PHOTOS, TIPS, INSTAGRAM } from './playContent'
import { pop } from './popper'
import { sfx, setSound, soundOn } from './playSound'
import { AlbumView, BookView, PoemView, PhotoView, ChromaView } from './PlayViews'
import './PlayWindow.css'

/*
 * The play page's window (hers, 2026-12-17): Tux Paint's layout in the site's colours. Tools down the left
 * switch what the canvas shows (her portrait, a blank canvas, albums, photos, poems, Chroma Keys, books);
 * the right column lists the open section's items (or brushes and stamps when drawing); the colours along
 * the bottom paint; the butterfly gives tips on the last line, where the sound switch sits (off at first).
 * Visitors can draw on her portrait or a blank canvas, then save the drawing or send it to her (api/).
 */

const COLOURS = [
  '#1a1a1a', '#616161', '#ffffff', '#6729ae', '#b892ff', '#e8dbff', '#46b2d7', '#d7f5ff',
  '#ff33d0', '#ff9fe5', '#ffd3f5', '#ffd84a', '#9be3a1', '#ff9f6b', '#f3c7a5', '#6b4430',
]
const BRUSHES = [
  { id: 'dot1', size: 0.012 }, { id: 'dot2', size: 0.028 }, { id: 'dot3', size: 0.055 },
  { id: 'star', stamp: 'star' }, { id: 'heart', stamp: 'heart' }, { id: 'flower', stamp: 'flower' },
  { id: 'swirl', stamp: 'swirl' }, { id: 'sparkle', stamp: 'sparkle' }, { id: 'moon', stamp: 'moon' },
  // then the pixel stamps, in their own colours (hers, 2026-12-24)
  ...[['ghost', 'ghost'], ['flutter', 'butterfly'], ['mistletoe', 'mistletoe'], ['rainbow', 'rainbow'], ['fawn', 'fawn'], ['coffee', 'coffee'], ['bolt', 'lightning'], ['lolly', 'lollipop'], ['cherries', 'cherries'], ['starry', 'sleepy star'], ['love', 'heart in a speech bubble']]
    .map(([id, name]) => ({ id, stamp: id, name, pixel: true })),
]
const TOOLS = [
  { id: 'me', label: 'Me' }, { id: 'paint', label: 'Paint' },
  { id: 'albums', label: 'Albums' }, { id: 'photos', label: 'Photos' },
  { id: 'poems', label: 'Poems' }, { id: 'books', label: 'Books' },
  { id: 'chroma', label: 'Chroma Keys' }, { id: 'eraser', label: 'Eraser' },
  { id: 'undo', label: 'Undo', action: true }, { id: 'new', label: 'New', action: true },
  { id: 'save', label: 'Save', action: true }, { id: 'send', label: 'Send', action: true },
]
const DRAW = new Set(['me', 'paint', 'eraser'])
const RIGHT_LABEL = { me: 'Brushes', paint: 'Brushes', eraser: 'Brushes', albums: 'Albums', photos: 'Photos', poems: 'Poems', books: 'Books', chroma: 'Chroma Keys' }
const LISTS = { albums: ALBUMS, books: BOOKS, photos: PHOTOS }
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// the portrait draws itself in DRAW_MS, first stroke to last (hers, 2026-12-19: 3.4 s; it was about 3.9, a little slow)
const DRAW_MS = 3400
const STEP_MS = DRAW_MS / (STEPS.length - 1)

// each step of it is a ready-made picture (scripts/play-portrait.mjs), laid on the canvas in order. Drawn live it was
// 65,939 specks of crayon, and leaving while it drew stuck for half a second on her iPhone (2026-12-25)
let drawn = 0   // steps showing so far
const PORTRAIT = `/play/portrait-${matchMedia('(max-width:600px), (max-height:560px)').matches ? 1 : 2}x.webp`   // a phone's canvas is under 1000 px wide

// fetched while another page is idle, once this one's code is in (routes.js)
export const warmPortrait = () => { if (!line().slow) warm(PORTRAIT) }

function PlayWindow() {
  // a fresh portrait each time the play page opens, so it draws itself again for every visit (hers, 2026-12-18)
  useState(() => { drawn = 0; warm(PORTRAIT, 'high') })
  const sheet = useRef(null)
  const [tool, setTool] = useState('me')
  const [surface, setSurface] = useState('me')           // which drawing the canvas shows: 'me' or 'paint'
  const [brush, setBrush] = useState(BRUSHES[1])
  const [colour, setColour] = useState('#ff33d0')
  const [pick, setPick] = useState({ albums: 0, photos: 0, poems: 0, books: 0 })
  const [tip, setTip] = useState(null)
  const [sound, setSoundState] = useState(soundOn())
  const [sent, setSent] = useState(-Infinity)   // when the last one went; 0 made Send claim "Sent!" in the first seconds of a visit (2026-12-25)
  const [, bump] = useState(0)
  const [marks, setMarks] = useState(0)          // strokes and stamps made this visit
  const [sentOp, setSentOp] = useState(null)     // the last mark on the drawing that was sent
  const [party, setParty] = useState(false)      // Send wears the party popper for a moment

  const win = useRef(null), area = useRef(null), base = useRef(null), ink = useRef(null), list = useRef(null)
  const ops = useRef({ me: [], paint: [] })
  const wiped = useRef(null)   // the painting the last "New" cleared, so Undo can bring it back
  const sendBtn = useRef(null), nudged = useRef(false), popping = useRef(null)
  const live = useRef(null)
  const size = useRef({ w: 1, h: 1, dpr: 1 })
  const tipTimer = useRef(0)

  const drawing = DRAW.has(tool)
  const say = useCallback((text, ms = 3200) => {
    clearTimeout(tipTimer.current)
    setTip(text)
    if (ms) tipTimer.current = setTimeout(() => setTip(null), ms)
  }, [])

  // once a visitor stops drawing for a moment, Send hops and the butterfly asks for it, once a visit (hers, 2026-12-26:
  // more people should find it)
  useEffect(() => {
    if (!marks || nudged.current || !drawing) return
    const t = setTimeout(() => {
      if (nudged.current || live.current || !ops.current[surface].length) return   // sent meanwhile, still drawing, or undone
      nudged.current = true
      say(TIPS.nudge, 5000)
      if (!reduce()) animate(sendBtn.current, { y: [0, -8, 0, -4, 0] }, { duration: DUR.slow, ease: EASE })
    }, 3500)   // longer than picking another stamp takes
    return () => clearTimeout(t)
  }, [marks, drawing, surface, say])
  useEffect(() => {
    if (!party) return
    const t = setTimeout(() => setParty(false), 2600)
    return () => clearTimeout(t)
  }, [party])
  useEffect(() => () => popping.current?.(), [])

  /* ---------- the pictures, fetched ahead (hers, 2026-12-25) ----------
     Once the window is up: every list's thumbnails (264 KB in all) and each section's first picture. Then, in an open
     section, the pictures nearest the one showing first, two at a time, so the next tap finds its picture in.
     A line the browser calls slow gets only what's opened. */
  useEffect(() => {
    if (line().slow || line().saver) return
    let gone = false
    const t = setTimeout(async () => {
      const queue = [...Object.values(LISTS).map((l) => l[0].src), ...Object.values(LISTS).flat().map((x) => x.thumb)]
      const next = async () => { while (queue.length && !gone) await fetchAhead(queue.shift()) }
      next(); next(); next()
    }, 600)   // after the page change has played
    return () => { gone = true; clearTimeout(t) }
  }, [])
  const near = pick[tool]
  useEffect(() => {
    const all = LISTS[tool]
    if (!all || line().slow || line().saver) return
    let gone = false
    const queue = all.map((x, i) => [Math.abs(i - near - 0.1), x.src]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    const next = async () => { while (queue.length && !gone) await warm(queue.shift()) }
    next(); next()
    return () => { gone = true }
  }, [tool, near])
  // the finger is down: ask for its picture now, not on the lift
  const ahead = (x) => { if (x) warm(x.src, 'high') }

  /* ---------- painting the canvases ---------- */

  // steps `from` to `to` of the portrait, over what's there
  const paintSteps = useCallback((from, to) => {
    const img = sheet.current, c = base.current
    if (!img || !c) return
    const { w, h, dpr } = size.current
    const g = c.getContext('2d')
    const s = Math.min(w / BOX.w, h / BOX.h) * 0.98
    const k = img.naturalWidth / 1024   // the sheet's pixels to a unit of the drawing
    g.imageSmoothingQuality = 'high'
    g.setTransform(s * dpr, 0, 0, s * dpr, ((w - BOX.w * s) / 2) * dpr, ((h - BOX.h * s) / 2) * dpr)
    for (const [fx, fy, sw, sh, x, y] of STEPS.slice(from, to)) g.drawImage(img, fx * k, fy * k, sw * k, sh * k, x, y, sw, sh)
  }, [])

  const paintBase = useCallback(() => {
    const c = base.current
    if (!c) return
    const g = c.getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, c.width, c.height)
    if (surface === 'me') paintSteps(0, drawn)
  }, [surface, paintSteps])

  const replay = useCallback((op, g) => {
    const { w, h } = size.current
    const r = rng(op.seed)
    if (op.pixel) stampPixels(g, op.stamp, op.x * w, op.y * h, op.s * h * 2)
    else if (op.stamp) STAMPS[op.stamp](g, op.x * w, op.y * h, op.s * h, r, op.colour)
    else stroke(g, op.pts.map(([x, y]) => [x * w, y * h]), { colour: op.colour, size: Math.max(2, op.size * h), rand: r, erase: op.erase, wobble: 0.4 })
  }, [])

  const paintInk = useCallback(() => {
    const c = ink.current
    if (!c) return
    const g = c.getContext('2d')
    const { dpr } = size.current
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, c.width, c.height)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    ops.current[surface].forEach((op) => replay(op, g))
  }, [surface, replay])

  // sizing: the canvases follow the canvas area, at the screen's sharpness (at most 2x)
  useLayoutEffect(() => {
    if (!drawing) return
    const el = area.current
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight
      const dpr = Math.min(2, devicePixelRatio || 1)
      size.current = { w, h, dpr }
      for (const c of [base.current, ink.current]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
      paintBase(); paintInk()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [drawing, paintBase, paintInk])

  // her portrait draws itself when the page opens, a step every few frames; leaving and coming back carries on
  // where it stopped (finishing it at once on cleanup made it never play in development, which runs effects twice)
  useEffect(() => {
    if (!drawing || surface !== 'me') return
    // steps follow the clock, not the frames, so it takes DRAW_MS on any screen (60 or 120 a second)
    let raf = 0, start = 0, gone = false
    const tick = (t) => {
      const due = Math.min(STEPS.length, Math.floor((t - start) / STEP_MS) + 1)
      if (due > drawn) { paintSteps(drawn, due); drawn = due }
      if (drawn < STEPS.length) raf = requestAnimationFrame(tick)
    }
    // (one more try if the picture didn't come; without it the canvas is blank, and still there to draw on)
    warm(PORTRAIT, 'high').then((img) => img ?? warm(PORTRAIT, 'high')).then((img) => {
      if (gone || !img) return
      sheet.current = img
      if (reduce()) drawn = STEPS.length
      paintBase()
      start = performance.now() - drawn * STEP_MS
      raf = requestAnimationFrame(tick)
    })
    return () => { gone = true; cancelAnimationFrame(raf) }
  }, [drawing, surface, paintBase, paintSteps])

  /* ---------- drawing ---------- */

  // where the pointer is on the canvas, in its own pixels; on an upright phone the window is turned a
  // quarter (PlayWindow.css), so the axes swap
  const local = (e) => {
    const r = ink.current.getBoundingClientRect()
    const turned = getComputedStyle(win.current).getPropertyValue('--turned').trim() === '1'
    return turned ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top]
  }

  const down = (e) => {
    if (e.button > 0) return
    e.preventDefault()
    ink.current.setPointerCapture(e.pointerId)
    const { w, h, dpr } = size.current
    const [x, y] = local(e)
    const g = ink.current.getContext('2d')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const seed = (Math.random() * 1e9) | 0
    if (brush.stamp && tool !== 'eraser') {
      const op = { stamp: brush.stamp, pixel: brush.pixel, x: x / w, y: y / h, s: brush.pixel ? 0.085 : 0.06, colour, seed }
      ops.current[surface].push(op)
      replay(op, g)
      sfx('stamp')
      setMarks((n) => n + 1)
      return
    }
    const erase = tool === 'eraser'
    const op = { pts: [[x / w, y / h]], colour, size: erase ? 0.06 : (brush.size ?? 0.028), erase, seed }
    live.current = { op, rand: rng(seed), carry: 0, g }
    live.current.carry = stroke(g, [[x, y]], { colour, size: Math.max(2, op.size * h), rand: live.current.rand, erase, wobble: 0.4 })
  }
  const move = (e) => {
    const L = live.current
    if (!L) return
    const { w, h } = size.current
    const [x, y] = local(e)
    const prev = L.op.pts.at(-1)
    L.op.pts.push([x / w, y / h])
    L.carry = stroke(L.g, [[prev[0] * w, prev[1] * h], [x, y]], { colour: L.op.colour, size: Math.max(2, L.op.size * h), rand: L.rand, erase: L.op.erase, wobble: 0.4, carry: L.carry })
    sfx(L.op.erase ? 'erase' : 'scratch')
  }
  const up = () => {
    const L = live.current
    if (!L) return
    live.current = null
    ops.current[surface].push(L.op)
    // replay it, so what's on screen is exactly what an undo or a resize will draw
    paintInk()
    setMarks((n) => n + 1)
  }

  /* ---------- the drawing, as a picture ---------- */

  const picture = (maxW) => {
    const { w, h } = size.current
    const k = Math.min(1, maxW / w)
    const c = document.createElement('canvas')
    c.width = Math.round(w * k); c.height = Math.round(h * k)
    const g = c.getContext('2d')
    g.drawImage(base.current, 0, 0, c.width, c.height)
    g.drawImage(ink.current, 0, 0, c.width, c.height)
    return c
  }

  const save = () => {
    const a = document.createElement('a')
    a.download = surface === 'me' ? 'lavanya-and-me.png' : 'my-drawing-for-lavanya.png'
    a.href = picture(2400).toDataURL('image/png')
    a.click()
    sfx('save'); say(TIPS.saved)
  }

  const send = async () => {
    if (performance.now() - sent < 8000) { say(TIPS.sent); return }
    sfx('send'); say(TIPS.sending, 0)
    nudged.current = true   // they've found it
    const last = ops.current[surface].at(-1) ?? null
    try {
      const res = await fetch('/api/send-drawing', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ image: picture(1400).toDataURL('image/png'), on: surface }),
      })
      if (!res.ok) throw new Error(String(res.status))
      setSent(performance.now()); say(TIPS.sent, 5000)
      // only once it has really gone: the party popper (it took over from the butterfly's hop: the two together froze a new browser 0.2 s)
      setSentOp(last); setParty(true); sfx('pop')
      if (!reduce() && win.current) { popping.current?.(); popping.current = pop(win.current, sendBtn.current) }
    } catch { say(TIPS.sendFailed, 6000) }
  }

  /* ---------- tools ---------- */

  const choose = (id) => {
    const t = TOOLS.find((x) => x.id === id)
    if (t.action) {
      // back to the drawing first, there and then: Save and Send read its canvases, which another section takes away
      if (!drawing) flushSync(() => setTool(surface))
      if (id === 'undo') {
        if (ops.current[surface].length) ops.current[surface].pop()
        else if (surface === 'paint' && wiped.current) { ops.current.paint = wiped.current; wiped.current = null }
        paintInk(); sfx('undo'); bump((n) => n + 1)
      }
      if (id === 'new') { if (ops.current.paint.length) wiped.current = ops.current.paint; ops.current.paint = []; bump((n) => n + 1); setSurface('paint'); setTool('paint'); if (surface === 'paint') paintInk(); sfx('new'); say(TIPS.cleared) }
      if (id === 'save' || id === 'send') {
        if (!ops.current[surface].length && surface === 'paint') { say(TIPS.empty); return }
        if (id === 'save') save(); else send()
      }
      return
    }
    if (id === 'me' || id === 'paint') setSurface(id)
    setTool(id)
    setTip(null)
  }

  const chooseColour = (c) => {
    setColour(c)
    if (!drawing) { setTool(surface) }
    else if (tool === 'eraser') setTool(surface)
    sfx('colour')
  }

  const toggleSound = () => {
    const next = !sound
    setSound(next); setSoundState(next)
    say(next ? TIPS.soundOn : TIPS.soundOff, 1600)
    if (next) sfx('colour')
  }

  const scrollList = (dir) => {
    const el = list.current
    el.scrollBy({ top: dir * el.clientHeight * 0.75, behavior: reduce() ? 'auto' : 'smooth' })
  }

  const empty = !ops.current[surface].length
  const disabled = { undo: empty && !(surface === 'paint' && wiped.current), save: surface === 'paint' && empty, send: surface === 'paint' && empty }

  const ask = !empty && !party && ops.current[surface].at(-1) !== sentOp   // a drawing that hasn't been sent

  /* ---------- the right column ---------- */

  let items = null
  if (drawing) {
    items = BRUSHES.map((b) => (
      <button key={b.id} type="button" className={b.pixel ? 'pw-btn pw-pix' : 'pw-btn'} aria-pressed={brush.id === b.id && tool !== 'eraser'} aria-label={b.stamp ? `${b.name ?? b.stamp} stamp` : `crayon, size ${b.id.slice(-1)}`}
        onClick={() => { setBrush(b); if (tool === 'eraser') setTool(surface); sfx('tool') }}>
        <PixelIcon name={b.id} />
      </button>
    ))
  } else if (tool === 'albums' || tool === 'books' || tool === 'photos') {
    const src = LISTS[tool]
    items = src.map((x, i) => (
      <button key={x.id} type="button" className={`pw-btn pw-thumb ${tool}`} aria-pressed={pick[tool] === i} aria-label={x.caption ?? `${x.title}, ${x.artist ?? x.author}`}
        onPointerDown={() => ahead(x)} onClick={() => { sfx('item'); setPick({ ...pick, [tool]: i }) }}>
        <img src={x.thumb} alt="" width={x.w} height={x.h} decoding="async" onLoad={(e) => { e.currentTarget.style.backgroundImage = 'none' }} style={{ backgroundImage: `url(${x.tiny})` }} />
      </button>
    ))
  } else if (tool === 'poems') {
    const src = POEMS
    items = src.map((x, i) => (
      <button key={x.id} type="button" className="pw-btn pw-named" aria-pressed={pick[tool] === i}
        onClick={() => { setPick({ ...pick, [tool]: i }); sfx('item') }}>
        <PixelIcon name="poems" />
        <span>{x.title}</span>
      </button>
    ))
  } else {
    items = Array.from({ length: 8 }, (_, i) => <span key={i} className="pw-btn pw-blank" aria-hidden="true" />)
  }

  /* ---------- the canvas ---------- */

  let view = null
  if (drawing) {
    view = (
      <>
        <canvas ref={base} className="pw-canvas" aria-hidden="true" />
        <canvas ref={ink} className="pw-canvas pw-ink" role="img"
          aria-label={surface === 'me' ? 'A crayon drawing of Lavanya waving, which you can draw on' : 'A blank canvas to draw on'}
          data-tool={tool} data-stamp={brush.stamp ? '' : undefined}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      </>
    )
  } else if (tool === 'albums') view = <AlbumView album={ALBUMS[pick.albums]} />
  else if (tool === 'books') view = <BookView book={BOOKS[pick.books]} />
  else if (tool === 'poems') view = <PoemView poem={POEMS[pick.poems]} instagram={INSTAGRAM} />
  else if (tool === 'photos') view = <PhotoView photo={PHOTOS[pick.photos]} />
  else if (tool === 'chroma') view = <ChromaView />

  return (
    <section ref={win} className="pw" aria-label="Lavanya’s quests: everything I love outside product design">
      <div className="pw-title">
        <span className="pw-dots" aria-hidden="true"><i /><i /><i /></span>
        <span>Lavanya’s quests</span>
      </div>
      <div className="pw-body">
        <div className="pw-left">
          <span className="pw-pill">Tools</span>
          <div className="pw-grid">
            {TOOLS.map((t) => (
              <button key={t.id} type="button" ref={t.id === 'send' ? sendBtn : undefined} className={`pw-btn pw-tool${t.label.includes(' ') ? ' two' : ''}${t.id === 'send' && ask ? ' pw-ask' : ''}`} disabled={disabled[t.id]}
                aria-pressed={t.action ? undefined : tool === t.id} aria-label={t.label}
                onPointerDown={(e) => { if (e.button) return; ahead(LISTS[t.id]?.[pick[t.id]]); if (!t.action) sfx('tool') }}   // on the press, as the page links
                onClick={(e) => { if (e.detail === 0 && !t.action) sfx('tool'); choose(t.id) }}>
                <PixelIcon name={t.id === 'send' && party ? 'party' : t.id} />
                {/* on a phone's short buttons only the first word shows ("Chroma"), so its icon fits */}
                <span>{t.id === 'send' && party ? 'Sent!' : t.label.split(' ')[0]}{t.label.includes(' ') && <span className="pw-more"> {t.label.split(' ')[1]}</span>}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="pw-area" ref={area} data-view={drawing ? 'draw' : tool}>{view}</div>

        <div className="pw-right">
          <span className="pw-pill">{RIGHT_LABEL[tool]}</span>
          <button type="button" className="pw-arrow" aria-label="scroll up" onClick={() => scrollList(-1)}><PixelIcon name="up" /></button>
          <div className="pw-grid pw-list" ref={list}>{items}</div>
          <button type="button" className="pw-arrow" aria-label="scroll down" onClick={() => scrollList(1)}><PixelIcon name="down" /></button>
        </div>

        <div className="pw-colours">
          <span className="pw-pill">Colours</span>
          <div className="pw-swatches">
            {COLOURS.map((c) => (
              <button key={c} type="button" className="pw-btn pw-colour" aria-label={`colour ${c}`}
                aria-pressed={drawing && tool !== 'eraser' && colour === c} onClick={() => chooseColour(c)}>
                <i style={{ background: c }} />
              </button>
            ))}
          </div>
        </div>

        <div className="pw-tip">
          <img className="pw-bfly" src="/assets/butterfly.png" alt="" width="669" height="373" decoding="async" />
          <p aria-live="polite">{tip ?? TIPS[tool]}</p>
          <button type="button" className="pw-sound" aria-pressed={sound} onClick={toggleSound}>
            <PixelIcon name={sound ? 'soundOn' : 'soundOff'} />
            <span>{sound ? 'sound on' : 'sound off'}</span>
          </button>
        </div>
      </div>
    </section>
  )
}

export default PlayWindow
