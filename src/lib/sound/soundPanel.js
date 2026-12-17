import { SOUNDS, PLACES, PATTERNS, LADDER, TONE } from './config'
import { previewSound, retune, loadNeeded } from './engine'

/*
 * ?sound (any page): pick what plays where, and shape each sound by ear. Every change applies to the
 * next press, survives a reload on this device, and "copy settings" gives JSON ready for config.js.
 * "reset" goes back to config.js. Plain DOM, outside React, like the other tuning panels.
 * Written for someone who isn't a musician: plain words, a hint under each control.
 */

const KEY = 'sound-panel-v7'   // bumped when config.js changes shape, so old tuning doesn't hide it

const where = (n) => (LADDER.indexOf(n) < 5 ? 'deep' : LADDER.indexOf(n) < 10 ? 'middle' : 'high')
const noteOptions = LADDER.map((n) => ({ value: n, label: `${n} ${where(n)}` }))
const soundOptions = Object.entries(SOUNDS).map(([id, s]) => ({ value: id, label: s.label }))
const patternOptions = Object.entries(PATTERNS).map(([id, p]) => ({ value: id, label: p.label }))

// shaping one sound
const SOUND_SLIDERS = [
  { k: 'bright', label: 'brightness', min: 500, max: 8000, step: 100, unit: 'Hz',
    hint: 'low: soft and muffled, like through a wall. High: crisp, can get shrill' },
  { k: 'echo', label: 'echo', min: 0, max: 100, step: 1, unit: '%', to: (v) => v / 100, from: (v) => Math.round(v * 100),
    hint: 'how much of it rings in the room around it' },
  { k: 'length', label: 'note length', min: 0.5, max: 8, step: 0.1, unit: 's',
    hint: 'how long each note keeps sounding' },
  { k: 'soft', label: 'soft start', min: 0, max: 120, step: 1, unit: 'ms',
    hint: '0: a clear strike. Higher: the note swells in gently' },
  { k: 'level', label: 'volume', min: 0, max: 200, step: 5, unit: '%', to: (v) => v / 100, from: (v) => Math.round(v * 100),
    hint: 'this sound against the others' },
]
// shared by everything
const TONE_SLIDERS = [
  { k: 'outputDb', label: 'volume', min: -24, max: 3, step: 0.5, unit: 'dB', get: () => TONE.outputDb, set: (v) => { TONE.outputDb = v },
    hint: 'everything at once. Every 6 down is about half as loud' },
  { k: 'warmth', label: 'warmth', min: 0, max: 12, step: 0.5, unit: 'dB', get: () => TONE.warmth.db, set: (v) => { TONE.warmth.db = v },
    hint: 'body at the bottom of every sound. Too much gets boomy' },
  { k: 'hall', label: 'hall size', min: 1.5, max: 8, step: 0.1, unit: 's', get: () => TONE.rooms.hall, set: (v) => { TONE.rooms.hall = v },
    hint: 'how long the big echo hangs: a hall to a cathedral' },
  { k: 'room', label: 'room size', min: 0.5, max: 4, step: 0.1, unit: 's', get: () => TONE.rooms.room, set: (v) => { TONE.rooms.room = v },
    hint: 'how long the small echo hangs' },
  { k: 'humanise', label: 'human touch', min: 0, max: 100, step: 1, unit: '%', get: () => Math.round(TONE.humanise * 100), set: (v) => { TONE.humanise = v / 100 },
    hint: 'tiny random changes in pitch and loudness, so repeats never sound robotic' },
]

const clone = (x) => JSON.parse(JSON.stringify(x))
const snapshot = () => clone({ places: PLACES, sounds: SOUNDS, tone: TONE })
const restore = (s) => {
  for (const [id, p] of Object.entries(s.places ?? {})) if (PLACES[id]) Object.assign(PLACES[id], p)
  for (const [id, x] of Object.entries(s.sounds ?? {})) if (SOUNDS[id]) Object.assign(SOUNDS[id], x)
  Object.assign(TONE, clone(s.tone ?? {}))
  retune(); loadNeeded().catch(() => {})
}

// config.js's shape, minus the labels it already has
function exportSettings() {
  const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]))
  return {
    places: Object.fromEntries(Object.entries(PLACES).map(([id, p]) => [id, pick(p, ['sound', 'note', 'pattern'])])),
    sounds: Object.fromEntries(Object.entries(SOUNDS).filter(([id]) => id !== 'none')
      .map(([id, s]) => [id, pick(s, ['bright', 'echo', 'room', 'length', 'soft', 'level'])])),
    tone: { rooms: TONE.rooms, warmth: TONE.warmth, outputDb: TONE.outputDb, humanise: TONE.humanise },
  }
}

export function mountSoundPanel() {
  const fromConfig = snapshot()
  try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) restore(saved) } catch { /* private mode */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(snapshot())) } catch { /* private mode */ } }
  let shaping = 'handpan'

  const el = document.createElement('div')
  el.className = 'tune-panel sound-panel'
  el.dataset.noMotif = ''
  el.dataset.lenisPrevent = ''
  el.style.cssText = 'top:auto;bottom:12px;left:12px;right:auto;width:min(360px, calc(100vw - 24px));max-height:min(80vh, 720px);overflow:auto;touch-action:auto;overscroll-behavior:contain'

  const hint = (t) => `<small style="display:block;margin:-2px 0 4px;color:#616161;line-height:1.35">${t}</small>`
  const options = (list, value) => list.map((o) => `<option value="${o.value}"${o.value === value ? ' selected' : ''}>${o.label}</option>`).join('')
  const slider = ({ k, label, min, max, step, hint: h }, group) =>
    `<div><label><span>${label}</span><input type="range" data-${group}="${k}" min="${min}" max="${max}" step="${step}"><output></output></label>${hint(h)}</div>`
  const small = 'style="padding:2px 4px;font:inherit;border:1px solid #d9cdf0;border-radius:4px;background:#fff"'

  const placeRow = (id) => {
    const p = PLACES[id]
    return `<div data-place="${id}" style="display:grid;gap:4px;padding:6px 0;border-top:1px solid #eee6f8">
      <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-weight:500">${p.label}</b>
        <button type="button" data-hear="${id}" title="hear it">play ▸</button></div>
      <div style="display:grid;grid-template-columns:1.2fr 1fr 1.2fr;gap:4px">
        <select data-p="sound" ${small} aria-label="sound">${options(soundOptions, p.sound)}</select>
        <select data-p="note" ${small} aria-label="note">${options(noteOptions, p.note)}</select>
        <select data-p="pattern" ${small} aria-label="pattern">${options(patternOptions, p.pattern)}</select>
      </div></div>`
  }

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center"><b>sound</b><button type="button" data-a="fold">hide</button></div>
    <div class="sp-body" style="display:grid;gap:6px">
      <b style="margin-top:4px">where it plays</b>
      ${hint('each place sound is wired, with its own sound, note and pattern. All the notes come from one family, so any mix stays in tune. Changes apply to the next press on the site too.')}
      <div class="sp-places">${Object.keys(PLACES).map(placeRow).join('')}</div>
      <b style="margin-top:8px">shape a sound</b>
      ${hint('pick a sound to adjust; every place using it changes with it. Soft handpan: darker, further away. Felt piano: muffled and close. Hall piano: a big echo. Old harp: what the site had before, to compare')}
      <div style="display:grid;grid-template-columns:1fr auto;gap:6px">
        <select data-a="shaping" ${small}>${options(soundOptions.filter((o) => o.value !== 'none'), shaping)}</select>
        <button type="button" data-a="hearShaping">play ▸</button>
      </div>
      <div><label><span>which echo</span><select data-s="room" ${small} style="grid-column:2 / span 2">
        <option value="room">small room</option><option value="hall">big hall</option></select></label></div>
      ${SOUND_SLIDERS.map((s) => slider(s, 's')).join('')}
      <b style="margin-top:8px">everything</b>
      ${TONE_SLIDERS.map((s) => slider(s, 't')).join('')}
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="play" data-a="copy">copy settings</button>
        <button type="button" data-a="reset">reset to config</button>
      </div>
    </div>`

  const body = el.querySelector('.sp-body')

  const sync = () => {
    for (const row of el.querySelectorAll('[data-place]')) {
      const p = PLACES[row.dataset.place]
      for (const sel of row.querySelectorAll('[data-p]')) sel.value = p[sel.dataset.p]
    }
    const s = SOUNDS[shaping]
    el.querySelector('[data-a=shaping]').value = shaping
    el.querySelector('[data-s=room]').value = s.room
    for (const { k, unit, from = (v) => v } of SOUND_SLIDERS) {
      const input = el.querySelector(`[data-s=${k}]`)
      input.value = from(s[k]); input.nextElementSibling.textContent = input.value + unit
    }
    for (const { k, unit, get } of TONE_SLIDERS) {
      const input = el.querySelector(`[data-t=${k}]`)
      input.value = get(); input.nextElementSibling.textContent = input.value + unit
    }
  }

  const hearPlace = (id) => { const p = PLACES[id]; previewSound(p.sound, p.note, p.pattern) }

  el.addEventListener('click', (e) => {
    const hear = e.target.closest('[data-hear]')
    if (hear) { hearPlace(hear.dataset.hear); return }
    const a = e.target.closest('[data-a]')?.dataset.a
    if (a === 'fold') { const hide = body.style.display !== 'none'; body.style.display = hide ? 'none' : 'grid'; e.target.textContent = hide ? 'show' : 'hide' }
    if (a === 'hearShaping') previewSound(shaping, 'D4', 'single')
    if (a === 'copy') { navigator.clipboard?.writeText(JSON.stringify(exportSettings(), null, 2)); e.target.textContent = 'copied'; setTimeout(() => { e.target.textContent = 'copy settings' }, 1500) }
    if (a === 'reset') { restore(fromConfig); try { localStorage.removeItem(KEY) } catch { /* private mode */ } sync() }
  })
  el.addEventListener('input', (e) => {
    const sk = e.target.dataset.s, tk = e.target.dataset.t
    if (sk && sk !== 'room') {
      const { to = (v) => v } = SOUND_SLIDERS.find((x) => x.k === sk)
      SOUNDS[shaping][sk] = to(+e.target.value)
    } else if (tk) {
      TONE_SLIDERS.find((x) => x.k === tk).set(+e.target.value)
      retune()
    } else return
    save(); sync()
  })
  // a slider let go plays the sound, so each change is heard
  el.addEventListener('change', (e) => {
    const t = e.target
    if (t.dataset.a === 'shaping') { shaping = t.value; sync(); previewSound(shaping, 'D4', 'single'); return }
    if (t.dataset.s === 'room') { SOUNDS[shaping].room = t.value; save(); sync() }
    if (t.dataset.s) { previewSound(shaping, 'D4', 'single'); return }
    if (t.dataset.t) { previewSound(shaping, 'D4', 'single'); return }
    const field = t.dataset.p, id = t.closest('[data-place]')?.dataset.place
    if (!field || !id) return
    PLACES[id][field] = t.value
    loadNeeded().catch(() => {})
    save(); sync(); hearPlace(id)
  })

  sync()
  document.body.append(el)
  return el
}
