// Sound engine. Plain Web Audio, no dependencies.
// Public API: unlockSound(), audioContext(), playPlace(name), previewSound(sound, note, pattern), setMuted(bool),
// isMuted(), onSoundReady(fn), retune(), loadNeeded(), armUnlockOnFirstGesture(), holdSoundUntil(fn)
//
// Every press plays a place (config PLACES): its sound from the palette (SOUNDS), its note, its
// pattern. A sound is made of parts (samples, a synthesised handpan, a synthesised singing bowl),
// then shaped on its own way through: a lowpass (bright), a send to one of two reverbs (echo, room),
// and an envelope (soft, length). Everything meets at the warmth shelf, the compressor and the output.

import { SOUNDS, PLACES, PATTERNS, LADDER, TONE, SAMPLES, LIMITS } from './config';
import { WEBKIT } from '../webkit';
import { line } from '../warm';

const NOTE = { C:0, 'C#':1, D:2, 'D#':3, E:4, F:5, 'F#':6, G:7, 'G#':8, A:9, 'A#':10, B:11 };
const toMidi = (n) => NOTE[n.slice(0, -1)] + 12 * (Number(n.slice(-1)) + 1);
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

let ctx = null;
let post, shelf, comp, out;
const reverbs = {};          // 'room' | 'hall' -> { conv, seconds }
let noise = null;            // a short noise burst, the hand's thump on the handpan
let muted = false;
let ready = false;
let loading = null;
const buffers = {};          // folder -> { midi: AudioBuffer }
const inFlight = {};         // 'folder/midi' -> Promise
const active = [];
const lastFired = {};
const readyListeners = [];

/* ---------- graph ---------- */

// Kept once made. The small room is made ahead, while the page is idle (armUnlockOnFirstGesture), and the big hall
// only if a sound asks for it: making both on the first press froze a phone for a third of a second (2026-12-23).
const impulses = {};
function makeImpulse(seconds, rate) {
  const id = `${seconds}@${rate}`;
  if (impulses[id]) return impulses[id];
  const len = Math.floor(rate * seconds);
  const ir = impulses[id] = new AudioBuffer({ numberOfChannels: 2, length: len, sampleRate: rate });
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let z = 0;
    for (let i = 0; i < len; i++) {
      const t = i / rate;
      // darker as it decays, like a real room
      z += ((Math.random() * 2 - 1) - z) * (0.22 + 0.5 * Math.exp(-t * 3));
      d[i] = z * Math.exp((-t * 6.9) / seconds) * (t < 0.015 ? t / 0.015 : 1);
    }
  }
  return ir;
}

function buildGraph() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  post = ctx.createGain();
  shelf = ctx.createBiquadFilter(); shelf.type = 'lowshelf';
  comp = ctx.createDynamicsCompressor();
  out = ctx.createGain();
  post.connect(shelf); shelf.connect(comp); comp.connect(out); out.connect(ctx.destination);
  const n = Math.floor(ctx.sampleRate * 0.06);
  noise = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 5));
  retune();
}

function reverb(room) {
  const name = TONE.rooms[room] ? room : 'room';
  if (reverbs[name]) return reverbs[name];
  const conv = ctx.createConvolver();
  conv.buffer = makeImpulse(TONE.rooms[name], ctx.sampleRate);
  const send = ctx.createGain();
  send.connect(conv); conv.connect(post);
  return reverbs[name] = { conv, send, seconds: TONE.rooms[name] };
}

/* ---------- audio that has died ----------
   A phone can take audio away for good (a call, another app, a change of headphones): the context closes, stays
   stopped however often it's asked to resume, or says it runs while its clock stands still. Every note after that
   was silent until a reload (hers, 2026-12-23: "the sounds was completely off, right after working perfectly").
   So each press checks a moment later that the clock moved, and starts a new context if it didn't. The recordings
   and the reverb are kept: they work in any context. */
const CHECK_MS = 1000;   // Bluetooth headphones can take most of a second to start
let checking = false;

function restart() {
  try { if (ctx.state !== 'closed') ctx.close().catch(() => {}); } catch { /* already gone */ }
  ctx = null;
  active.length = 0;
  for (const room of Object.keys(reverbs)) delete reverbs[room];
  buildGraph();
  ctx.resume().catch(() => {});   // where only a gesture may start audio, the lift or the next press does
}

function checkClock() {
  if (checking || muted || !ctx) return;
  checking = true;
  const mine = ctx, from = ctx.currentTime;
  setTimeout(() => {
    checking = false;
    if (ctx === mine && !muted && !document.hidden && ctx.currentTime === from) restart();
  }, CHECK_MS);
}

// Re-applies TONE to the running graph, for the ?sound panel. A new reverb length builds a fresh
// convolver and swaps it in, since a convolver's impulse can't always be replaced in place.
export function retune() {
  if (!ctx) return;
  shelf.frequency.value = TONE.warmth.hz; shelf.gain.value = TONE.warmth.db;
  Object.entries(TONE.compressor).forEach(([k, v]) => { comp[k].value = v; });
  out.gain.value = Math.pow(10, TONE.outputDb / 20) * 0.9;
  for (const [room, r] of Object.entries(reverbs)) {
    if (TONE.rooms[room] === r.seconds) continue;
    const next = ctx.createConvolver();
    next.buffer = makeImpulse(TONE.rooms[room], ctx.sampleRate);
    r.send.connect(next); next.connect(post);
    r.send.disconnect(r.conv); r.conv.disconnect();
    r.conv = next; r.seconds = TONE.rooms[room];
  }
}

/* ---------- what a press plays ---------- */

// The notes a pattern plays from a starting note, as [midi, delay s, level]
function expand(note, pattern) {
  let i = LADDER.indexOf(note);
  if (i < 0) i = 0;
  return (PATTERNS[pattern] ?? PATTERNS.single).notes.map(([step, ms, lvl]) =>
    [toMidi(LADDER[Math.min(i + step, LADDER.length - 1)]), ms / 1000, lvl]);
}

/* ---------- loading: only the recordings the places need ---------- */

// Decoded without the context, which may not exist before the first press; a recording plays in any context.
let decoder = null;
function decode(ab) {
  decoder ??= new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
  return new Promise((resolve, reject) => {
    const p = decoder.decodeAudioData(ab, resolve, reject);
    if (p && p.then) p.then(resolve, reject);
  });
}

const nearestKey = (folder, midi) =>
  Object.keys(SAMPLES[folder]).map(Number).reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));

function loadSample(folder, key) {
  const id = `${folder}/${key}`;
  if (buffers[folder]?.[key]) return Promise.resolve();
  if (inFlight[id]) return inFlight[id];
  return inFlight[id] = fetch(`/sounds/${folder}/${SAMPLES[folder][key]}.mp3`)
    .then((r) => { if (!r.ok) throw new Error(`${r.status} ${id}`); return r.arrayBuffer(); })
    .then(decode)
    .then((buf) => { (buffers[folder] ||= {})[key] = buf; })
    .catch((e) => { delete inFlight[id]; throw e; });
}

// every recording a sound needs to play this note and pattern
function needs(soundId, note, pattern) {
  const list = [];
  for (const part of SOUNDS[soundId]?.parts ?? []) {
    if (part.kind !== 'samples') continue;
    for (const [midi] of expand(note, pattern)) list.push([part.folder, nearestKey(part.folder, midi)]);
  }
  return list;
}

// Loads whatever the current places need that isn't loaded yet (also after the panel changes one).
export function loadNeeded(extra = []) {
  const want = Object.values(PLACES).flatMap((p) => needs(p.sound, p.note, p.pattern)).concat(extra);
  return Promise.all(want.map(([f, k]) => loadSample(f, k)));
}

function loadAll() {
  if (!loading) {
    loading = loadNeeded()
      .then(() => { ready = true; readyListeners.forEach((fn) => fn()); })
      .catch(() => { loading = null; });
  }
  return loading;
}

/* ---------- voices ---------- */

function track(stop, until) {
  const rec = { stop, until };
  active.push(rec);
  setTimeout(() => { const i = active.indexOf(rec); if (i > -1) active.splice(i, 1); }, (until - ctx.currentTime + 0.2) * 1000);
  while (active.length > LIMITS.maxVoices) active.shift().stop();
}

// A note's own little chain: envelope -> lowpass -> dry to the output, and a send to its reverb.
function chain(s, when, vel) {
  const env = ctx.createGain();
  const soft = Math.max(s.soft, 2) / 1000;
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(vel, when + soft);
  env.gain.setTargetAtTime(0, when + soft + 0.04, s.length / 4.5);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.3;
  lp.frequency.value = s.bright;
  const dry = ctx.createGain(); dry.gain.value = 1 - s.echo * 0.55;
  const send = ctx.createGain(); send.gain.value = s.echo * 1.5;
  env.connect(lp); lp.connect(dry); dry.connect(post);
  lp.connect(send); send.connect(reverb(s.room).send);
  const end = when + s.length + 0.4;
  const stop = () => {
    const now = ctx.currentTime;
    env.gain.cancelScheduledValues(now);
    env.gain.setTargetAtTime(0, now, 0.03);
  };
  setTimeout(() => { env.disconnect(); lp.disconnect(); dry.disconnect(); send.disconnect(); }, (end - ctx.currentTime + 0.3) * 1000);
  return { env, end, stop };
}

function samplePart(folder, midi, when, dest, end, cents) {
  const key = buffers[folder] && nearestKey(folder, midi);
  const buf = key != null && buffers[folder][key];
  if (!buf) return false;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = Math.pow(2, (midi - key) / 12 + cents / 1200);
  src.connect(dest);
  src.start(when);
  src.stop(Math.min(end, when + buf.duration / src.playbackRate.value));
  return true;
}

// A handpan, synthesised: the fundamental with its tuned octave and compound fifth (the three
// partials a handpan maker tunes), each fading on its own clock, a faint detuned twin for the
// shimmer, a pitch that settles a few cents down after the strike, and a soft thump of the hand.
// dark: fewer upper partials, a rounder strike.
function handpanPart(midi, when, dest, s, part, cents) {
  const f = hz(midi) * Math.pow(2, cents / 1200);
  const partials = part.dark
    ? [[1, 1, 1], [2, 0.22, 0.55], [3, 0.06, 0.35]]
    : [[1, 1, 1], [2, 0.42, 0.62], [3, 0.16, 0.38], [1.0035, 0.22, 0.9]];
  for (const [ratio, gain, decay] of partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * ratio * 1.004, when);
    osc.frequency.exponentialRampToValueAtTime(f * ratio, when + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * 0.5, when);
    g.gain.setTargetAtTime(0, when + 0.02, (s.length * decay) / 4);
    osc.connect(g); g.connect(dest);
    osc.start(when); osc.stop(when + s.length + 0.3);
  }
  const thump = ctx.createBufferSource(); thump.buffer = noise;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.min(f * 1.5, 900); bp.Q.value = 1.2;
  const tg = ctx.createGain(); tg.gain.value = part.dark ? 0.08 : 0.16;
  thump.connect(bp); bp.connect(tg); tg.connect(dest);
  thump.start(when);
}

// A singing bowl, synthesised: a bowl's uneven partials, each a slowly beating pair, swelling in.
function bowlPart(midi, when, dest, s, cents) {
  const f = hz(midi) * Math.pow(2, cents / 1200);
  for (const [ratio, gain, decay] of [[1, 1, 1], [2.76, 0.4, 0.7], [5.4, 0.16, 0.45], [8.93, 0.05, 0.3]]) {
    for (const beat of [-0.35, 0.35]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * ratio + beat * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain * 0.28, when);
      g.gain.setTargetAtTime(0, when + 0.05, (s.length * decay) / 4);
      osc.connect(g); g.connect(dest);
      osc.start(when); osc.stop(when + s.length + 0.3);
    }
  }
}

function playNote(soundId, midi, when, level) {
  const s = SOUNDS[soundId];
  if (!s || !s.parts.length) return;
  const h = TONE.humanise;
  const cents = (Math.random() * 2 - 1) * 4 * h;
  const vel = level * s.level * (1 - Math.random() * 0.2 * h);
  const c = chain(s, when, vel);
  for (const part of s.parts) {
    const dest = ctx.createGain(); dest.gain.value = part.level;
    dest.connect(c.env);
    if (part.kind === 'samples') samplePart(part.folder, midi, when, dest, c.end, cents);
    else if (part.kind === 'handpan') handpanPart(midi, when, dest, s, part, cents);
    else if (part.kind === 'bowl') bowlPart(midi, when, dest, s, cents);
    setTimeout(() => dest.disconnect(), (c.end - ctx.currentTime + 0.3) * 1000);
  }
  track(c.stop, c.end);
}

// A place plays as soon as audio runs and *its own* recordings are in (2026-12-19: everything used to wait for every
// recording, which wait in turn for the page's pictures, up to 10 s; on a phone's first visit the handpans, which need
// no recordings at all, stayed silent until a reload had the pictures cached). The butterfly's piano still waits.
const hasAll = (list) => list.every(([f, k]) => buffers[f]?.[k]);
function canPlay(p) { return ctx && !muted && ctx.state === 'running' && hasAll(needs(p.sound, p.note, p.pattern)); }

function playPattern(soundId, note, pattern) {
  const t = ctx.currentTime;
  for (const [midi, delay, lvl] of expand(note, pattern)) playNote(soundId, midi, t + delay, 0.9 * lvl);
}

/* ---------- public API ---------- */

// Plays a place (config PLACES). Returns false if sound wasn't ready (muted, locked, loading).
export function playPlace(name) {
  const p = PLACES[name];
  if (!p || !canPlay(p)) return false;
  const now = performance.now();
  if (now - (lastFired[name] || 0) < (p.countsOne ? LIMITS.butterflyRetriggerMs : LIMITS.retriggerMs)) return false;
  lastFired[name] = now;
  playPattern(p.sound, p.note, p.pattern);
  return true;
}

// For the ?sound panel: hear any sound on any note and pattern (loads its recordings first)
export async function previewSound(soundId, note = 'D4', pattern = 'single') {
  await unlockSound();
  if (!ctx) return;
  Promise.all(needs(soundId, note, pattern).map(([f, k]) => loadSample(f, k)))
    .then(() => { if (ctx.state === 'running' && !muted) playPattern(soundId, note, pattern); });
}

// How many notes a place's press counts for the footer
export const notesIn = (name) => {
  const p = PLACES[name];
  return !p ? 0 : p.countsOne ? 1 : (PATTERNS[p.pattern] ?? PATTERNS.single).notes.length;
};

// The samples wait on this before downloading (2026-11-26): App sets it to the page's pictures being in
// (lib/pageSettled.js), so on a slow line the page a click opens isn't queued behind the notes.
let holdUntil = () => Promise.resolve();
export function holdSoundUntil(fn) { holdUntil = fn; }
let held = false, released = false;
function loadWhenHeld() {
  if (!held) {
    held = true;
    Promise.resolve().then(() => holdUntil()).catch(() => {}).then(() => { released = true; loadAll(); });
  } else if (released) loadAll();
}

// The context itself, for the play window's own sounds: one context for the site, so they come back with it when a
// phone has taken audio away. null until the first press (in Safari, until the page has been idle).
export const audioContext = () => ctx;

// Call from the first real gesture (the loader drag). Safe to call repeatedly.
export async function unlockSound() {
  if (!(window.AudioContext || window.webkitAudioContext)) return;   // no Web Audio: a silent site, not an error
  if (!ctx) buildGraph();
  else if (ctx.state === 'closed') restart();
  if (ctx.state !== 'running' && !muted) {
    try { await ctx.resume(); } catch (e) { /* retried on next gesture */ }
  }
  loadWhenHeld();
}

export async function setMuted(value) {
  muted = value;
  if (!ctx) return;
  if (muted) await ctx.suspend();
  else await ctx.resume();
}

export const isMuted = () => muted;

export function onSoundReady(fn) {
  if (ready) fn();
  else readyListeners.push(fn);
}

// Safari's engine only: the context and its reverb, made before the first press, which then only has to start them.
// Not in Chrome: there a context made ahead took 0.47 s to wake, one made on the press 0.19 s (2026-12-25).
function makeAhead() {
  if (ctx || !(window.AudioContext || window.webkitAudioContext)) return;
  buildGraph();
  new Set(Object.values(PLACES).map((p) => SOUNDS[p.sound]).filter((s) => s?.parts.length).map((s) => s.room)).forEach(reverb);
}

// Wires unlockSound to every gesture anywhere, for the whole visit (it used to stop after the first, so audio a
// phone paused later wasn't woken by an ordinary tap). Call once when the app mounts.
// touchend is included because some iOS versions only unlock audio on it.
export function armUnlockOnFirstGesture() {
  const wake = (e) => { unlockSound(); if (e.type !== 'touchend') checkClock(); };
  ['pointerdown', 'touchend', 'keydown'].forEach((e) => window.addEventListener(e, wake, true));
  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
  // Ready before the first press (hers, 2026-12-25: sound lagged on her iPhone). The recordings used to start
  // downloading on that press, so the butterfly's first run came about a second after it. They come in behind the
  // page's pictures now; a slow line, or a visitor saving data, still waits for the press.
  if ((window.AudioContext || window.webkitAudioContext) && !line().slow && !line().saver) {
    if (document.readyState === 'complete') loadWhenHeld();
    else window.addEventListener('load', loadWhenHeld, { once: true });
  }
  idle(() => {
    try {
      makeImpulse(TONE.rooms.room, 48000);
      if (WEBKIT) idle(makeAhead);
    } catch { /* made on the first press instead */ }
  });
}
