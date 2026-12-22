/**
 * Quick look at the EMI clips (src/emi/Peek.tsx): every clip's frames, half a second apart, as one contact sheet
 * per clip, all from one browser start (peek.sh renders a whole clip each time, a minute and a half here).
 * Run from PowerShell (headless Chrome crashes from Claude's bash shell):
 *   node tools/peek-all.mjs <outdir> emi-bills:13.7 emi-emis:7.9 ...      clip:length (s); STEP=0.5 to change
 *   node tools/peek-all.mjs <outdir> emi-bills@9 emi-left@0@long ...      those moments, full size, on one sheet
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [dir, ...args] = process.argv.slice(2);
if (!dir || !args.length) throw new Error('usage: node tools/peek-all.mjs <outdir> <clip>:<length> ... | <clip>@<second>[@shape] ...');
const out = resolve(dir), STEP = +(process.env.STEP || 0.5);
mkdirSync(out, { recursive: true });
const big = args[0].includes('@');
const pages = big
  ? [args.map((a) => { const [id, s, shape = 'tall'] = a.split('@'); return [id, +s, shape]; })]
  : args.map((a) => { const [id, len] = a.split(':'); return Array.from({ length: Math.ceil(+len / STEP) }, (_, i) => [id, i * STEP, 'tall']); });
const scale = big ? 1 : 0.3, cols = big ? Math.min(args.length, 4) : 8, tall = args.some((a) => a.endsWith('@long')) ? 1940 : 1320;
const height = Math.ceil(Math.max(...pages.map((p) => p.length)) / cols) * tall * scale;
const props = join(out, 'props.json');
writeFileSync(props, JSON.stringify({ pages, scale, cols, height: Math.round(height / 2) * 2 }));
execFileSync('npx', ['remotion', 'render', 'emi-peek', join(out, big ? 'big' : 'sheets'), '--sequence', '--image-format=jpeg', '--concurrency=1',
  `--props=${props}`, '--log=error', '--muted'], { stdio: 'inherit', shell: true });
