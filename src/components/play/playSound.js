/*
 * The play window's own sounds, in the spirit of Tux Paint's (hers, 2026-12-17: a sound switch, off at
 * first). Synthesised here, nothing downloaded and nothing copied from Tux Paint: a pop for tools, a blip
 * for colours, a scratch while the crayon moves, a thunk and sparkle for stamps, a whoosh for a fresh
 * canvas, a shutter for saving, a rising chime for sending, a party popper once it's gone. They play in the site's one AudioContext (since
 * 2026-12-25; its own went silent for good once a phone had paused it); the site's mute (the home page footer)
 * silences them too.
 */
import { isMuted, unlockSound, audioContext } from '../../lib/sound/engine'

let ctx = null, out = null, noise = null
let on = false

export const soundOn = () => on

export function setSound(value) {
  on = value
  if (on) unlockSound()
}

// the sounds' own way out, made again if the site's context has been replaced
function ready() {
  const now = audioContext()
  if (!now || now.state !== 'running') return false
  if (now !== ctx) {
    ctx = now
    out = ctx.createGain(); out.gain.value = 0.35
    const comp = ctx.createDynamicsCompressor()
    out.connect(comp); comp.connect(ctx.destination)
    const n = ctx.sampleRate
    noise = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  }
  return true
}

function tone(freq, { at = 0, dur = 0.12, type = 'sine', gain = 0.5, to, attack = 0.005 } = {}) {
  const t = ctx.currentTime + at
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g); g.connect(out)
  o.start(t); o.stop(t + dur + 0.05)
}

function hiss({ at = 0, dur = 0.08, freq = 2000, q = 1, gain = 0.3, to } = {}) {
  const t = ctx.currentTime + at
  const s = ctx.createBufferSource(); s.buffer = noise
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q
  f.frequency.setValueAtTime(freq, t)
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  s.connect(f); f.connect(g); g.connect(out)
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02)
}

let lastScratch = 0
const SOUNDS = {
  tool: () => { tone(660, { to: 330, dur: 0.09, type: 'triangle', gain: 0.45 }) },
  colour: () => { tone(880, { dur: 0.06, gain: 0.3 }); tone(1320, { at: 0.05, dur: 0.08, gain: 0.25 }) },
  item: () => { tone(523, { dur: 0.08, type: 'triangle', gain: 0.35 }); tone(784, { at: 0.06, dur: 0.1, type: 'triangle', gain: 0.3 }) },
  scratch: () => {
    const now = performance.now()
    if (now - lastScratch < 70) return
    lastScratch = now
    hiss({ dur: 0.07, freq: 2600 + Math.random() * 1400, q: 0.8, gain: 0.12 })
  },
  erase: () => {
    const now = performance.now()
    if (now - lastScratch < 90) return
    lastScratch = now
    hiss({ dur: 0.1, freq: 900, q: 0.6, gain: 0.12 })
  },
  stamp: () => { tone(180, { to: 90, dur: 0.12, gain: 0.6 }); tone(1568, { at: 0.05, dur: 0.18, gain: 0.15 }); tone(2093, { at: 0.1, dur: 0.2, gain: 0.12 }) },
  new: () => { hiss({ dur: 0.45, freq: 400, to: 4000, q: 0.7, gain: 0.25 }) },
  undo: () => { tone(500, { to: 260, dur: 0.12, type: 'triangle', gain: 0.35 }) },
  save: () => { hiss({ dur: 0.04, freq: 3000, q: 2, gain: 0.4 }); hiss({ at: 0.08, dur: 0.06, freq: 1800, q: 2, gain: 0.35 }) },
  send: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.07, dur: 0.3, gain: 0.25 })) },
  // the party popper: a cork, the paper rushing out, a few bright specks after it (2026-12-26)
  pop: () => {
    tone(420, { to: 90, dur: 0.13, gain: 0.8, attack: 0.002 }); hiss({ dur: 0.05, freq: 1800, q: 0.6, gain: 0.7 }); hiss({ at: 0.03, dur: 0.4, freq: 3200, to: 900, q: 0.6, gain: 0.22 })
    ;[1568, 2093, 1760, 2637, 2349].forEach((f, i) => tone(f, { at: 0.12 + i * 0.075, dur: 0.22, gain: 0.1 }))
  },
}

export function sfx(name) {
  if (!on || isMuted()) return
  if (ready()) { SOUNDS[name]?.(); return }
  // paused by the phone: wake it, and play this one if that was quick
  const at = performance.now()
  unlockSound().then(() => { if (performance.now() - at < 400 && ready()) SOUNDS[name]?.() })
}
