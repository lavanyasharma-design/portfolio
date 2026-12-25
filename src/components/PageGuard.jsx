import { Component, Fragment, Suspense, useEffect, useState } from 'react'
import './PageGuard.css'

/**
 * A page is never left blank (hers, 2026-12-25: "about was blank"). When a page's file can't be fetched or
 * the page itself fails, React takes everything off the screen and nothing puts it back. So:
 * - an error reloads the page once, which also picks up a new deploy's files;
 * - if it fails again straight after, or its file still hasn't come after SLOW, a line offers "Try again".
 * Keyed by path in App.jsx, so another page starts clean.
 */
const SLOW = 8000      // ms on an empty screen before the line shows
const AGAIN = 30000    // ms: a second failure this soon after a reload shows the line instead of reloading in a loop

// true if this path hasn't just been reloaded (and notes that it now is); no storage, no automatic reload
function mayReload() {
  try {
    const key = 'page-reloaded:' + location.pathname
    if (Date.now() - Number(sessionStorage.getItem(key) ?? 0) < AGAIN) return false
    sessionStorage.setItem(key, String(Date.now()))
    return true
  } catch { return false }
}

const Message = () => (
  <main className="page-lost" role="alert">
    <p>This page didn’t load.</p>
    <button type="button" onClick={() => location.reload()}>Try again</button>
  </main>
)

// empty while the page's file is on its way, as before; the line only if it takes far too long
function Waiting() {
  const [late, setLate] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setLate(true), SLOW)
    return () => clearTimeout(t)
  }, [])
  return late ? <Message /> : null
}

/**
 * Round the whole site, and never replaced (main.jsx). PageGuard is keyed by path, so it goes with the page it guards:
 * an error thrown while an old page is being taken down has no guard left to land in, and React empties the site for
 * good (hers, 2026-12-25: leaving EMI while its number counted, About came up blank, on her laptop and her iPhone).
 * Here the site is put straight back, on the page asked for, sound and all; if it fails again at once, the message.
 */
export class SiteGuard extends Component {
  state = { failed: false, lost: false, n: 0 }
  at = -Infinity

  static getDerivedStateFromError() { return { failed: true } }

  componentDidCatch() {
    const now = performance.now(), again = now - this.at < 1000
    this.at = now
    this.setState((s) => (again ? { lost: true } : { failed: false, n: s.n + 1 }))
  }

  render() {
    if (this.state.lost) return <Message />
    return this.state.failed ? null : <Fragment key={this.state.n}>{this.props.children}</Fragment>
  }
}

export default class PageGuard extends Component {
  state = { failed: false, reloading: false }

  static getDerivedStateFromError() { return { failed: true } }

  componentDidCatch() {
    if (mayReload()) { this.setState({ reloading: true }); location.reload() }
  }

  render() {
    if (this.state.failed) return this.state.reloading ? null : <Message />
    return <Suspense fallback={<Waiting />}>{this.props.children}</Suspense>
  }
}
