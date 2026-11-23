import { useEffect, useRef } from 'react'
import { igColour } from './infographic'
import './RoleChain.css'

/**
 * The roles in a chain (FCI overview, hers 2026-11-23, after Mavis Lo's plain inline diagrams): plain on the page,
 * no panel. Each role is a person in the flat org chart style she sent, standing on one line. A light runs along the line, each person takes their colour as it arrives (her infographic pastels,
 * `role1`..`role5` in infographic.js / ?infographic), the line behind it fills, all hold, fade together, and it
 * starts again. Runs only while on screen; reduced motion shows the chain lit and still.
 */
const RUN = { start: 0.2, across: 4, hold: 1.2, fade: 0.6, rest: 0.4 }  // seconds

/**
 * A person, bust length, in the flat org chart style she sent (2026-11-23): faceless head with ears and hair, a
 * neck, a shirt in the role's colour with a white collar; a tie for `look: 'man'`, long hair and an open neck for
 * 'woman'. Drawn twice: grey (`off`) and in colour (`on`), which fades in when the light arrives.
 */
function Person({ look, lit }) {
  const woman = look === 'woman'
  return (
    <svg viewBox="0 0 100 100" className={lit ? 'rc-on' : 'rc-off'} aria-hidden="true">
      {woman && <path className="rc-hair" d="M31 42c-2-18 7-28 19-28s21 10 19 28l2 22c-5 4-11 4-15 0H44c-4 4-10 4-15 0z" />}
      <path className="rc-shirt" d="M8 100c0-19 13-29 30-31h24c17 2 30 12 30 31z" />
      <path className="rc-shirt-shade" d="M50 69h12c17 2 30 12 30 31H50z" />
      <path className="rc-neck" d="M43 52h14v18c-4 3-10 3-14 0z" />
      {woman
        ? <path className="rc-neck" d="M41 69h18c-1 7-5 11-9 11s-8-4-9-11z" />
        : <>
            <path className="rc-collar" d="M41 67 50 77l-4 9-9-14z" />
            <path className="rc-collar" d="M59 67 50 77l4 9 9-14z" />
            <path className="rc-tie" d="M47.6 76h4.8l1.6 14-4 7-4-7z" />
          </>}
      <ellipse className="rc-skin" cx="35.5" cy="43" rx="3" ry="4.5" />
      <ellipse className="rc-skin" cx="64.5" cy="43" rx="3" ry="4.5" />
      <ellipse className="rc-skin" cx="50" cy="41" rx="14.5" ry="17.5" />
      {woman
        ? <path className="rc-hair" d="M35 40c0-14 7-21 15-21s15 7 15 21c-4-8-10-12-19-10-5 1-8 5-11 10z" />
        : <path className="rc-hair" d="M35.5 40c-2-15 5-22 14.5-22 10 0 17 6 14.5 22-1-6-3-9-6-10-5 2-12 2-18 0-3 1-4.5 4-5 10z" />}
    </svg>
  )
}

export default function RoleChain({ roles, label }) {
  const root = useRef(null)

  useEffect(() => {
    const el = root.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.classList.add('still'); return }
    const { start, across, hold, fade, rest } = RUN
    const end = start + across, off = end + hold, L = off + fade + rest
    const at = t => Math.min(1, t / L)
    const opts = { duration: L * 1000, iterations: Infinity }
    const n = roles.length
    const arrive = i => start + (across * i) / (n - 1)
    const anims = []
    // the light runs the line from the first person to the last, taking on the colour of whoever it's heading to
    anims.push(el.querySelector('.rc-runner').animate([
      { transform: 'translateX(0%)', offset: 0 }, { transform: 'translateX(0%)', offset: at(start) },
      { transform: 'translateX(100%)', offset: at(end) }, { transform: 'translateX(100%)', offset: 1 },
    ], opts))
    const deep = [...el.querySelectorAll('.rc-role')].map(r => getComputedStyle(r).getPropertyValue('--rc-deep').trim())
    anims.push(el.querySelector('.rc-light').animate([
      { opacity: 0, backgroundColor: deep[0], offset: 0 },
      ...deep.map((c, i) => ({ opacity: 1, backgroundColor: c, offset: at(arrive(i)) })),
      { opacity: 0, backgroundColor: deep[n - 1], offset: at(end + 0.4) },
      { opacity: 0, backgroundColor: deep[n - 1], offset: 1 },
    ], opts))
    anims.push(el.querySelector('.rc-trail').animate([
      { transform: 'scaleX(0)', opacity: 1, offset: 0 }, { transform: 'scaleX(0)', opacity: 1, offset: at(start) },
      { transform: 'scaleX(1)', opacity: 1, offset: at(end) }, { transform: 'scaleX(1)', opacity: 1, offset: at(off) },
      { transform: 'scaleX(1)', opacity: 0, offset: at(off + fade) }, { transform: 'scaleX(1)', opacity: 0, offset: 1 },
    ], opts))
    // each person colours in as the light reaches them, and stays so until the chain fades
    el.querySelectorAll('.rc-role').forEach((role, i) => {
      const t = arrive(i)
      const keys = (a, b) => [
        { offset: 0, ...a }, { offset: at(t), ...a }, { offset: at(t + 0.4), ...b },
        { offset: at(off), ...b }, { offset: at(off + fade), ...a }, { offset: 1, ...a },
      ]
      anims.push(role.querySelector('.rc-on').animate(keys({ opacity: 0 }, { opacity: 1 }), opts))
      const name = role.querySelector('.rc-name'), cs = getComputedStyle(name)
      anims.push(name.animate(keys({ color: cs.getPropertyValue('--rc-off').trim() }, { color: cs.getPropertyValue('--rc-on').trim() }), opts))
    })
    // paused off screen
    const io = new IntersectionObserver(([e]) => anims.forEach(a => (e.isIntersecting ? a.play() : a.pause())))
    io.observe(el)
    return () => { io.disconnect(); anims.forEach(a => a.cancel()) }
  }, [roles.length])

  const colours = roles.map(r => igColour(r.slot))
  return (
    <figure className="rc" ref={root} data-rise aria-label={label}
      style={{ '--rc-n': roles.length, '--rc-trail': `linear-gradient(90deg, ${colours.map(c => `color-mix(in oklab, ${c} 80%, #1a1a1a)`).join(', ')})` }}>
      <ol>
        {roles.map((r, i) => (
          <li key={r.name} className="rc-role" data-ig-role={r.slot} style={{ '--c': colours[i] }}>
            <span className="rc-person">
              <Person look={r.look} lit={false} />
              <Person look={r.look} lit />
            </span>
            <span className="rc-name">{r.name}</span>
          </li>
        ))}
      </ol>
      <div className="rc-line" aria-hidden="true">
        <span className="rc-trail" />
        <span className="rc-runner"><span className="rc-light" /></span>
      </div>
    </figure>
  )
}
