/**
 * Bolt's and FCI's clips, posters and still screens again, all or one study (after a change to the shared phone,
 * say). Bundles once, two clips at a time; EMI Card has its own render-emi.mjs. Run from PowerShell.
 *   node render-studies.mjs bolt
 *   node render-studies.mjs fci
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { toWebp } from './tools/webp.mjs';

const CLIPS = {
  bolt: ['menu', 'fleet', 'geofence', 'devices', 'poi', 'subscriptions', 'geofence-slider', 'terrain', 'vehicle'].map((c) => [c, 'tall']),
  fci: [...['dsm', 'solution', 'transporter', 'li', 'driver', 'godown', 'dec-transporter', 'dec-li'].map((c) => [c, 'tall']), ['dsm', 'wide'], ['solution', 'wide']],
};
const STILLS = { bolt: ['low-balance', 'grace-period'], fci: [] };
const tmp = mkdtempSync(join(tmpdir(), 'clips-')), site = join(tmp, 'site');
execFileSync('npx', ['remotion', 'bundle', `--out-dir=${site}`, '--log=error'], { stdio: 'inherit', shell: true });

const npx = (...args) => new Promise((done) => spawn('npx', ['remotion', ...args, '--log=error'], { stdio: 'inherit', shell: true }).on('exit', done));
const jobs = process.argv.slice(2).flatMap((study) => {
  const out = `../public/work/${study}`;
  return [
    ...CLIPS[study].map(([clip, variant]) => async () => {
      const props = join(tmp, `${variant}.json`), png = join(tmp, `${clip}-${variant}.png`);
      writeFileSync(props, JSON.stringify({ variant }));
      const a = await npx('render', site, clip, `${out}/${clip}-${variant}.mp4`, `--props=${props}`, '--scale=1.2', '--codec=h264', '--crf=20', '--x264-preset=slow', '--color-space=bt709', '--concurrency=2');
      const b = await npx('still', site, clip, png, `--props=${props}`, '--scale=1.2', '--frame=0', '--image-format=png');
      if (!b) toWebp(png, `${out}/${clip}-${variant}.webp`);
      return [`${study} ${clip}-${variant}`, a || b];
    }),
    ...STILLS[study].map((id) => async () => {
      const png = join(tmp, `${id}.png`), code = await npx('still', site, id, png, '--scale=1.2', '--image-format=png');
      if (!code) toWebp(png, `${out}/${id}.webp`);
      return [`${study} ${id}`, code];
    }),
  ];
});
let bad = 0;
await Promise.all([0, 1].map(async () => { while (jobs.length) { const [name, code] = await jobs.shift()(); if (code) bad++; console.log(`${name}: exit ${code}`); } }));
console.log(bad ? `${bad} FAILED` : 'ALL DONE');
process.exit(bad ? 1 : 0);
