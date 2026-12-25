import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion'
import { DUR, EASE } from '../../lib/motion'
import { igProps } from './infographic'
import './EmiLogic.css'

/**
 * EMI Card's moving infographic (hers, 2026-12-22): one unpaid spend slides through three amounts; on the left
 * the bank's rule for it lights up, on the right the one answer the user gets. The panels are the compare
 * blocks (slots `logic` and `screen` in ?infographic). It runs only while on screen; with reduced motion it
 * stays on the last amount.
 */
const RULES = [
  'Unpaid spends convert on the bill date',
  'Under ₹1,000 is paid in full',
  '₹1,000 to ₹9,999 becomes 3 EMIs',
  '₹10,000 and above can run up to 12 EMIs',
]
const SEEN = ['A short table of amounts and EMIs', 'A stepper to pick the number of EMIs', 'A calculator to try it before agreeing']

// amount, the rules that apply to it, and what the user is told (under ₹1,000 nothing converts)
const STEPS = [
  { amount: 999, rules: [1], answer: 'Pay in full' },
  { amount: 6000, rules: [0, 2], answer: '3 EMIs' },
  { amount: 60000, rules: [0, 3], answer: '3 to 12 EMIs' },
]
const HOLD = [1.4, 1.4, 2.2] // s on each amount (hers, 2026-12-22: at 2.6 it felt stuck on the second); the last rests longer before it starts over
const FIRST = 0.8 // s before the first move once it's on screen (hers, 2026-12-22: it felt slow to begin)

const rupees = n => `₹${Math.round(n).toLocaleString('en-IN')}`
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function EmiLogic() {
  const root = useRef(null), number = useRef(null)
  const [step, setStep] = useState(() => (still() ? STEPS.length - 1 : 0))

  const at = useRef(step)
  // on to the next amount after its HOLD, only while the infographic is on screen
  useEffect(() => {
    if (still()) return
    let timer = 0
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      const next = () => { at.current = (at.current + 1) % STEPS.length; setStep(at.current); timer = setTimeout(next, (HOLD[at.current] + DUR.slow) * 1000) }
      if (e.isIntersecting) timer = setTimeout(next, FIRST * 1000)
    }, { threshold: 0.3 })
    io.observe(root.current)
    return () => { io.disconnect(); clearTimeout(timer) }
  }, [])

  // the amount counts to its new value as the marker slides (written straight to the page, not through state)
  const shown = useRef(STEPS[step].amount)
  // (`el` is held here, never read from the ref as it runs: stop() writes the number one last time, and when the page
  // is left mid-count the ref is already empty by then. That threw, and took the whole site off the screen: the blank
  // About page of 2026-12-25)
  useEffect(() => {
    const el = number.current
    const run = animate(shown.current, STEPS[step].amount, {
      duration: DUR.slow, ease: EASE,
      onUpdate: (v) => { shown.current = v; el.textContent = rupees(v) },
    })
    return () => run.stop()
  }, [step])

  const now = STEPS[step]
  return (
    <figure className="el" ref={root} data-rise
      aria-label="How one unpaid spend is handled. ₹999: pay in full. ₹6,000: 3 EMIs. ₹60,000: 3 to 12 EMIs.">
      <div className="el-spend" aria-hidden="true">
        <p className="el-amount"><span>Unpaid spend</span><b ref={number}>{rupees(STEPS[0].amount)}</b></p>
        <div className="el-track">
          {STEPS.map((s, i) => <i key={s.amount} style={{ left: `${(i / (STEPS.length - 1)) * 100}%` }} />)}
          <span className="el-runner" style={{ transform: `translateX(${(step / (STEPS.length - 1)) * 100}%)` }}><span className="el-dot" /></span>
        </div>
      </div>
      <div className="cs-compare">
        <div className="cs-side left" {...igProps('logic')}>
          <p className="cs-label">the logic</p>
          <h3>What the bank calculates</h3>
          <ul className="el-rules">
            {RULES.map((r, i) => <li key={r} className={now.rules.includes(i) ? 'lit' : undefined}>{r}</li>)}
          </ul>
        </div>
        <div className="cs-side right" {...igProps('screen')}>
          <p className="cs-label">the screen</p>
          <h3>What the user sees</h3>
          {/* all three sit in one cell, so the panel never changes size as they swap */}
          <p className="el-answer" aria-hidden="true">
            {STEPS.map((s, i) => <span key={s.answer} className={i === step ? 'on' : undefined}>{s.answer}</span>)}
          </p>
          <ul>{SEEN.map(p => <li key={p}>{p}</li>)}</ul>
        </div>
      </div>
    </figure>
  )
}
