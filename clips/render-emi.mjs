/**
 * Every EMI Card clip, its poster and the edge screens, into ../public/work/emi/ (render.mjs says why 1.2x and
 * CRF 20). Bundles once, renders clips two at a time, and makes all posters and screens from one browser start
 * (src/emi/Peek.tsx). Run from PowerShell; close any tab that has played these clips first (Windows locks them).
 *   node render-emi.mjs                     everything
 *   node render-emi.mjs bills foreclose     those clips and their posters
 *   node render-emi.mjs stills              posters and edge screens only
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { toWebp } from './tools/webp.mjs';

const ALL = ['solution', 'onboarding', 'home', 'bills', 'emis', 'stepper', 'calculator', 'on-its-way', 'activated', 'foreclose'];
const asked = process.argv.slice(2), OUT = '../public/work/emi';
const clips = !asked.length ? ALL : asked.filter((a) => a !== 'stills');
const screens = !asked.length || asked.includes('stills');
const tmp = mkdtempSync(join(tmpdir(), 'emi-')), site = join(tmp, 'site');
mkdirSync(OUT, { recursive: true });
const npx = (args) => execFileSync('npx', ['remotion', ...args], { stdio: 'inherit', shell: true });
npx(['bundle', `--out-dir=${site}`, '--log=error']);

/** single shots, [composition, shape, file], full size */
function shots(list, h, name) {
  if (!list.length) return;
  const props = join(tmp, `${name}.json`), dir = join(tmp, name);
  writeFileSync(props, JSON.stringify({ pages: list.map(([id, shape]) => [[`emi-${id}`, 0, shape]]), scale: 1.2, cols: 1, height: h }));
  npx(['render', site, 'emi-peek', dir, '--sequence', '--image-format=png', '--concurrency=1', `--props=${props}`, '--log=error', '--muted']);
  const files = readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  if (files.length !== list.length) throw new Error(`${files.length} pictures for ${list.length} shots`);
  files.forEach((f, i) => toWebp(join(dir, f), `${OUT}/${list[i][2]}.webp`));
  console.log(`${name}: ${files.length}`);
}
const kyc = ['vkyc-failed', 'aadhaar-expired', 'left']; // decision 01: 44:97 on desktop, the usual 2:3 on phones
shots([...(screens ? ALL : clips).map((c) => [c, 'tall', `${c}-tall`]), ...(screens ? [...kyc, 'bill-pending', 'too-close'].map((s) => [s, 'tall', s]) : [])], 1584, 'tall');
if (screens) shots(kyc.map((s) => [s, 'long', `${s}-long`]), 2328, 'long');

const queue = [...clips];
let bad = 0;
const run = (clip) => new Promise((done) => {
  const t0 = Date.now();
  spawn('npx', ['remotion', 'render', site, `emi-${clip}`, `${OUT}/${clip}-tall.mp4`, '--scale=1.2', '--codec=h264', '--crf=20',
    '--x264-preset=slow', '--color-space=bt709', '--concurrency=2', '--log=error',
    // card home is one long scroll: 1.7 Mbps at CRF 20, over the export rule, so its peaks are capped
    ...(clip === 'home' ? ['--max-rate=1300k', '--buffer-size=2600k'] : [])], { stdio: 'inherit', shell: true })
    .on('exit', (code) => { if (code) bad++; console.log(`${clip}: exit ${code}, ${Math.round((Date.now() - t0) / 1000)}s`); done(); });
});
await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); }));
console.log(bad ? `${bad} FAILED` : 'ALL DONE');
process.exit(bad ? 1 : 0);
