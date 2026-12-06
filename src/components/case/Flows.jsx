import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { igProps, igColour } from './infographic'
import './Flows.css'

/**
 * FCI's two flow charts (2026-11-23), from the BRD's flowcharts, inside infographic panels so they sit with the
 * research and compare panels (the same wash, edge, radius and contour lines; slots `miles` and `locks`, group Flow
 * in ?infographic). Drawn after the references she sent: the miles as one winding journey line with numbered stops
 * and grain running along it; the locks as a timeline, the trip along the axis as coloured pills above it and the
 * side roads hanging below on dashed stems. Each stop has its own colour (flow1..flow7), none repeated.
 */

// each stop its own colour, none repeated within a chart (hers, 2026-11-23): flow1..flow7 in infographic.js
const stopColour = n => ({ '--c': igColour(`flow${n}`) })

function usePhoneWidth() {
  const q = '(max-width:600px)'
  const [phone, setPhone] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q), on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return phone
}

/* ---------- through both miles: one winding line, depot to shop ---------- */

const STOPS = [
  { start: true, place: 'FCI depot' },
  { role: 'District Supply Manager', tag: 'first mile', text: 'Creates Release Order for transporters' },
  { role: 'Transporter', text: 'Assigns a vehicle and driver, with its GPS checked' },
  { role: 'Driver', text: 'Gets the assignment by SMS and in the app' },
  { role: 'Lifting Inspector', text: 'Checks the vehicle in at the gate' },
  { role: 'Godown Manager', tag: 'state godown', text: 'Confirms what arrived' },
  { role: 'Transporter', tag: 'last mile', text: 'Assigns a vehicle and driver, with its GPS checked' },
  { role: 'Driver', text: 'Leaves for delivery' },
  { end: true, place: 'Fair Price Shop', text: 'Delivered with an OTP, a photo and a signature' },
]

const TURN = 28  // the radius of the line's corners where it turns down to the next row

/** a line through the stops' marks, row by row; between rows it runs out to the side, down and back */
function windingPath(points, cols, width) {
  let d = `M${points[0].x} ${points[0].y}`
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1], b = points[k]
    if (cols === 1 || Math.abs(a.y - b.y) < 1) { d += ` L${b.x} ${b.y}`; continue }
    const right = Math.floor((k - 1) / cols) % 2 === 0
    const X = right ? width - 12 : 12, s = right ? 1 : 0, r = Math.min(TURN, (b.y - a.y) / 2)
    const dx = right ? -r : r
    d += ` L${X + dx} ${a.y} A${r} ${r} 0 0 ${s} ${X} ${a.y + r} L${X} ${b.y - r} A${r} ${r} 0 0 ${s} ${X + dx} ${b.y} L${b.x} ${b.y}`
  }
  return d
}

export function MileFlow() {
  const root = useRef(null), list = useRef(null)
  const phone = usePhoneWidth()
  const cols = phone ? 1 : 3
  const [d, setD] = useState('')

  useLayoutEffect(() => {
    const ol = list.current
    const draw = () => {
      const o = ol.getBoundingClientRect()
      const pts = [...ol.querySelectorAll('.wp-mark')].map(m => {
        const r = m.getBoundingClientRect()
        return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top }
      })
      setD(windingPath(pts, cols, o.width))
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(ol)
    return () => ro.disconnect()
  }, [cols])

  // grain runs along the line only while the panel is on screen (and not at all with reduced motion)
  useEffect(() => {
    const el = root.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => el.classList.toggle('flowing', e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  let n = 0
  return (
    <figure className="fl wp" ref={root} data-rise {...igProps('miles')}
      aria-label="How grain moves: the first mile from the FCI depot to the state godown, the last mile on to the Fair Price Shop">
      <div className="wp-body" ref={list}>
      <svg className="wp-line" aria-hidden="true">
        <path className="wp-base" d={d} />
        <path className="wp-grain" d={d} />
      </svg>
      <ol style={{ '--cols': cols }}>
        {STOPS.map((s, k) => {
          const row = Math.floor(k / cols), pos = k % cols
          const col = row % 2 === 0 ? pos : cols - 1 - pos
          const place = s.start || s.end
          if (!place) n += 1
          return (
            <li key={k} className={`wp-stop${place ? ' place' : ''}`} style={{ gridRow: row + 1, gridColumn: col + 1, ...(place ? {} : stopColour(n)) }}>
              {/* desktop: the mile tags sit over the number, so every title in a row lines up (hers, 2026-12-06),
                  each stop keeping the tag's room so the numbers stay on one line. Phones: over the role name, so
                  the numbers stay in one column and the line runs straight down past the words */}
              {!phone && <p className="wp-tag wp-over" aria-hidden={!s.tag || undefined}>{s.tag ?? ' '}</p>}
              <span className="wp-mark" aria-hidden="true">
                {place
                  ? <svg viewBox="0 0 20 20"><path d="M10 0l2.4 4.2L17 3l-1.2 4.6L20 10l-4.2 2.4L17 17l-4.6-1.2L10 20l-2.4-4.2L3 17l1.2-4.6L0 10l4.2-2.4L3 3l4.6 1.2z" /></svg>
                  : n}
              </span>
              <div className="wp-text">
                {place && <p className="wp-tag">{s.place}</p>}
                {phone && s.tag && <p className="wp-tag">{s.tag}</p>}
                {s.role && <h4>{s.role}</h4>}
                {s.text && <p>{s.text}</p>}
              </div>
            </li>
          )
        })}
      </ol>
      </div>
    </figure>
  )
}

/* ---------- the backend locks: a timeline ---------- */

const STEPS = [
  // side roads run across two columns; the first hangs lower, under the second's, so no stem crosses words
  { step: 'Vehicle assigned', role: 'Transporter', branch: ['Change of vehicle', 'Update to a new one, or cancel back to the pending pool'], deep: true },
  { step: 'GPS checked', role: 'Transporter', branch: ['Tracker not working', 'Manual approval before the vehicle can move'] },
  { step: 'Gate in and Transport Permit', role: 'Lifting Inspector' },
  { step: 'Trip started', role: 'Driver' },
  { step: 'Proof of delivery', role: 'Godown Manager', branch: ['Not delivered', 'A reason and a photo, before it can close'] },
  { step: 'Trip closed', role: 'Driver' },
]

export function LockFlow() {
  return (
    <figure className="fl tl" data-rise {...igProps('locks')}
      aria-label="The backend locks: each step opens only once the one before it is logged">
      <ol style={{ '--n': STEPS.length }}>
        <li className="tl-axis" role="presentation" />
        {STEPS.map(({ step, role, branch, deep }, i) => (
          <li key={step} className="tl-step" style={{ '--i': i + 1, ...stopColour(i + 1) }}>
            <div className="tl-up">
              <p className="tl-role"><span className="tl-dot" />{role}</p>
              <p className="tl-pill">{step}</p>
            </div>
            {i > 0 && <span className="tl-lock on-axis" aria-hidden="true"><Lock /></span>}
            {branch && (
              <div className={`tl-down${deep ? ' deep' : ''}`}>
                <h5><span className="tl-bdot" />{branch[0]}</h5>
                <p>{branch[1]}</p>
              </div>
            )}
          </li>
        ))}
      </ol>
      {/* the key, last, in the bottom right corner (hers) */}
      <p className="fl-key"><span className="tl-lock"><Lock aria-hidden="true" /></span>opens only once the step before is logged</p>
    </figure>
  )
}
