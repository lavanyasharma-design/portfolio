/**
 * FCI's laptop clips (scripts locked 2026-11-23), in the wide 2:1 panel on the Work tile's laptop:
 * - dsm (decision 01): a spreadsheet dragged onto the drop zone, the Create RO drawer opens with the RO already
 *   filled from it, Continue, the first lifting target (also from the file), Add target, the second filled by
 *   hand, Confirm, Save RO; the drawer closes, "RO created successfully" and the new RO tops the table.
 * - solution: the DSM saves the RO, then the laptop steps aside for two phones: the RO arrives on the
 *   Transporter's home and opens, and the Lifting Inspector checks the vehicle in.
 * Her cursor (hot pink, "it'll look like I recorded the clip"), her data fixes: the header's "User Name" gets a
 * name, the table's repeated numbers vary, Abcd / pqrs are Rice (the RO's commodity), the Qwerty address is real.
 * Positions are the DSM frames' design px (1440 wide; 930 of the 1024 show in the laptop, as below a fold).
 */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { VARIANTS, ease, keys, pressed, seg } from '../phone/engine';
import type { ClipProps } from '../phone/schema';
import { Crop, Cursor, DEVICE, Android, Laptop, LAPTOP, Panel, Patch, Retext, VIEW_H, web, useSampled } from './kit';
import { DriverDetail, DriverHome, FpsEpod, GodownEpod, LiGate, MapsNav, TrDetail, TransporterHome } from './Phones';

const useT = () => useCurrentFrame() / useVideoConfig().fps;
const D = {
  landing: web('dsm/landing'), ro: web('dsm/ro-filled', 1081), t1: web('dsm/t1'),
  t2e: web('dsm/t2-empty'), t2: web('dsm/t2-filled'), created: web('dsm/created'),
};
const DRAWER = 740; // the drawer's left edge
const FOOT = VIEW_H - 92; // its button band, pinned to the bottom of the screen

// the table: rows 55 apart, text tops at 402.5; each RO its own numbers (newest first)
const ROWS = [
  ['31207459886214', '11223319', '564539'], ['31207459886198', '11223302', '564522'], ['31207459886176', '11223287', '564507'],
  ['31207459886153', '11223265', '564488'], ['31207459886137', '11223241', '564470'], ['31207459886120', '11223226', '564453'],
  ['31207459886102', '11223208', '564431'], ['31207459886089', '11223191', '564416'], ['31207459886071', '11223174', '564402'],
];
const NEW_RO = ['31207459886230', '11223344', '564564', '100', '55']; // from the form: RO ID, number, 100 MT, 25 + 30 allocated
const ROW_TOP = 386, ROW_H = 55, TABLE_END = 881;

type View = {
  hover?: number; drawer?: number; step?: number; add?: number; fields?: number[]; typed?: number[];
  confirmed?: number; scroll?: number; out?: number; toast?: number; insert?: number;
};

/** the cells of one table row, retexted (y: the row's text top) */
const RowText: React.FC<{ y: number; v: string[]; bg: string }> = ({ y, v, bg }) => (
  <>
    <Retext box={[163, y, 172, 22]} text={v[0]} bg={bg} color="#4e4e4e" font="Inter" size={14} lh={22} ls={0.2} />
    <Retext box={[363, y, 77, 22]} text={v[1]} bg={bg} color="#3a3937" font="Inter" size={14} lh={22} ls={0.2} />
    <Retext box={[563, y, 77, 22]} text={v[2]} bg={bg} color="#3a3937" font="Inter" size={14} lh={22} ls={0.2} />
    {v[3] && <Retext box={[923, y, 69, 22]} text={v[3]} bg={bg} color="#3a3937" font="Inter" size={14} lh={22} ls={0.2} />}
    {v[4] && <Retext box={[1123, y, 48, 22]} text={v[4]} bg={bg} color="#3a3937" font="Inter" size={14} lh={22} ls={0.2} />}
  </>
);

/** the drawer's look for one frame: its top part and its button band pinned to the screen's bottom */
const HEAD = 72; // the drawer's title row, which stays when its content scrolls
const Drawer: React.FC<{ img: ReturnType<typeof web>; scroll?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ img, scroll = 0, style, children }) => (
  <div style={{ position: 'absolute', inset: 0, ...style }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: FOOT, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: img.h, transform: `translateY(${-scroll}px)` }}>
        <Crop img={img} x={DRAWER} y={0} w={1440 - DRAWER} h={img.h - 92} />
        {children}
      </div>
    </div>
    <Crop img={img} x={DRAWER} y={0} w={1440 - DRAWER} h={HEAD} />
    {/* once scrolled, a hairline under the title, as a drawer shows, so what slides under it reads as scrolled */}
    <Patch x={DRAWER} y={HEAD} w={1440 - DRAWER} h={1} color="#e5e7eb" style={{ opacity: Math.min(1, scroll / 12) }} />
    <Crop img={img} x={DRAWER} y={img.h - 92} w={1440 - DRAWER} h={92} at={[DRAWER, FOOT]} />
  </div>
);

/** a typed or picked value in the second target: covers the empty field, then shows the text from the left */
const Field: React.FC<{ box: [number, number, number, number]; on: number; k: number; bg: string; text?: string }> = ({ box, on, k, bg, text }) => {
  if (on <= 0) return null;
  const [x, y, w, h] = box;
  return (
    <>
      <Patch x={x - 2} y={y - 2} w={w + 2} h={h + 4} color={bg} />
      <div style={{ position: 'absolute', left: x - 2, top: y - 2, width: (w + 2) * k, height: h + 4, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: -(x - 2), top: -(y - 2), width: 1440, height: 1024 }}>
          {text
            ? <Retext box={box} text={text} bg={bg} color="#4b5563" font="Inter" size={14} lh={17} />
            : <Crop img={D.t2} x={x} y={y} w={w} h={h} />}
        </div>
      </div>
    </>
  );
};
// the drawer scrolls up this much once the second target is in, so Confirm clears the button band
const SCROLL = 48;
// the second target's fields: commodity, quantity, date, destination godown, address
const FIELDS: { box: [number, number, number, number]; text?: string; click: [number, number] }[] = [
  { box: [774.5, 574.5, 272.5, 17], text: 'Rice', click: [900, 584 - SCROLL] },
  { box: [1108.5, 574.5, 297, 17], click: [1250, 584 - SCROLL] },
  { box: [774.5, 659.5, 272.5, 17], click: [900, 669 - SCROLL] },
  { box: [1108.5, 659.5, 272.5, 17], click: [1250, 669 - SCROLL] },
  { box: [774.5, 744.5, 631, 17], text: 'Taluka Godown, Station Road, Bhavnagar', click: [1000, 754 - SCROLL] },
];

/** the DSM's screen in any state of the clip */
const DsmScreen: React.FC<View> = ({ hover = 0, drawer = 0, step = 0, add = 0, fields = [], typed = [], confirmed = 0, scroll = 0, out = 0, toast = 0, insert = 0 }) => {
  const c = useSampled({
    white: [D.landing, 700, 300], side: [D.landing, 10, 70], dim: [D.ro, 700, 300], input: [D.t2e, 770, 568], drop: [D.landing, 120, 270],
  });
  if (!c) return null;
  const lum = (s: string) => +s.match(/\d+/)![0];
  const scrim = 1 - lum(c.dim) / lum(c.white);
  const open = drawer * (1 - out);
  const abcd = <Retext box={[774.5, 271, 273, 17]} text="Rice" bg={c.input} color="#4b5563" font="Inter" size={14} lh={17} />;
  return (
    <AbsoluteFill style={{ background: '#fff' }}>
      <Crop img={D.landing} x={0} y={0} w={1440} h={ROW_TOP} />
      <Crop img={D.landing} x={0} y={TABLE_END} w={1440} h={1024 - TABLE_END} at={[0, TABLE_END]} />
      <Crop img={D.landing} x={0} y={ROW_TOP} w={80} h={TABLE_END - ROW_TOP} />
      {/* the table, pushed down a row as the new RO comes in on top */}
      <div style={{ position: 'absolute', left: 80, top: ROW_TOP, width: 1440 - 80, height: TABLE_END - ROW_TOP, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: -80, top: -ROW_TOP, width: 1440, height: 1024, transform: `translateY(${ROW_H * insert}px)` }}>
          <Crop img={D.landing} x={0} y={ROW_TOP} w={1440} h={TABLE_END - ROW_TOP} />
          {ROWS.map((v, k) => <RowText key={k} y={402.5 + ROW_H * k} v={v} bg={c.white} />)}
        </div>
        {insert > 0 && (
          <div style={{ position: 'absolute', left: -80, top: -ROW_TOP, width: 1440, height: 1024, opacity: seg(insert, 0.5, 1) }}>
            {/* a Not Started row (the 7th) for the new RO */}
            <Crop img={D.landing} x={0} y={ROW_TOP + 6 * ROW_H} w={1440} h={ROW_H} at={[0, ROW_TOP]} />
            <RowText y={402.5} v={NEW_RO} bg={c.white} />
          </div>
        )}
      </div>
      {/* the grey avatar circle at the top of the sidebar, painted out as on the tile; a name in the header */}
      <Patch x={16} y={49} w={46} h={46} color={c.side} />
      <Retext box={[1340, 16.5, 77, 17]} coverW={80} text="Jignesh Patel" bg={c.white} color="#3a3937" font="Inter" weight={600} size={14} lh={17} />
      {/* the drop zone lights up while a file is over it */}
      <Patch x={107} y={216} w={248} h={64} r={4} color="#0036900f" style={{ opacity: hover }} />
      {/* the drawer: the page dims behind it (not the sidebar), it slides in from the right */}
      <div style={{ position: 'absolute', left: 80, top: 0, right: 0, bottom: 0, background: '#000', opacity: scrim * open }} />
      {open > 0 && (
        <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(1 - open) * (1440 - DRAWER)}px)` }}>
          {/* the shadow on the drawer's own edge (it was on this full-width layer, whose left edge swept across the
              page as the drawer slid: her "motion glitch", 2026-12-06) */}
          <div style={{ position: 'absolute', left: DRAWER, top: 0, width: 1440 - DRAWER, height: VIEW_H, boxShadow: '-12px 0 32px #00000014', background: '#fff' }} />
          <Drawer img={D.ro} />
          {step > 0 && <Drawer img={D.t1} style={{ opacity: step }}>{abcd}</Drawer>}
          {add > 0 && (
            <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 ${(1 - add) * (VIEW_H - 470)}px 0)` }}>
              <Drawer img={D.t2e} scroll={scroll}>
                {abcd}
                {FIELDS.map((f, i) => <Field key={i} box={f.box} text={f.text} bg={c.input} on={fields[i] ?? 0} k={typed[i] ?? 0} />)}
              </Drawer>
              {/* Confirm done: Save RO wakes up */}
              <Crop img={D.t2} x={DRAWER} y={D.t2.h - 92} w={1440 - DRAWER} h={92} at={[DRAWER, FOOT]} style={{ opacity: confirmed }} />
            </div>
          )}
        </div>
      )}
      {/* "RO created successfully" */}
      {toast > 0 && <Crop img={D.created} x={1040} y={70} w={345} h={80} style={{ opacity: toast, transform: `translateY(${(1 - toast) * -8}px)` }} />}
    </AbsoluteFill>
  );
};

/** the spreadsheet as Windows shows a file being dragged: a little card beside the cursor */
const FileGhost: React.FC<{ x: number; y: number; k: number }> = ({ x, y, k }) => (
  <div style={{
    position: 'absolute', left: x + 20, top: y + 26, opacity: k, zIndex: 40, display: 'flex', alignItems: 'center', gap: 10,
    padding: '8px 14px 8px 10px', background: '#ffffffee', borderRadius: 6, boxShadow: '0 4px 14px #0000002e', font: '500 15px/20px Inter, sans-serif', color: '#3a3937',
  }}>
    <svg width="26" height="30" viewBox="0 0 26 30">
      <path d="M2 2h15l7 7v19H2z" fill="#fff" stroke="#1f7a4a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M17 2v7h7" fill="none" stroke="#1f7a4a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 14h14M6 19h14M6 24h14M13 14v10" stroke="#1f7a4a" strokeWidth="1.5" />
    </svg>
    RO_Bhavnagar.xlsx
  </div>
);

/* ---------------- dsm (decision 01) ---------------- */

const T = {
  carry: [0.3, 1.9], hover: 1.6, drop: 2.1, drawer: [2.4, 2.95],
  toContinue: [3.6, 4.3], cont: 4.4, step: [4.55, 4.85],
  toAdd: [5.3, 5.9], add: 6.0, addOpen: [6.15, 6.45], scroll: [6.45, 6.8],
  // each field: [move from, at the field (click), typed from, typed by]
  fields: [[6.6, 7.0, 7.1, 7.2], [7.4, 7.7, 7.85, 8.05], [8.25, 8.6, 8.75, 9.1], [9.3, 9.6, 9.7, 9.8], [10.0, 10.4, 10.55, 11.2]],
  toConfirm: [11.4, 11.8], confirm: 11.85, toSave: [12.2, 12.7], save: 12.8,
  out: [12.95, 13.45], toast: 13.55, insert: [13.8, 14.2], rest: [13.6, 14.4],
};
const P = { start: [1500, 900], drop: [230, 250], cont: [1361, 860], add: [1361, 506], confirm: [1370, 810 - SCROLL], save: [1365, 860], rest: [880, 196] };

function cursorPath(t: number): [number, number] {
  const list: [number, number[]][] = [[T.carry[0], P.start], [T.carry[1], P.drop], [T.toContinue[0], P.drop], [T.toContinue[1], P.cont], [T.toAdd[0], P.cont], [T.toAdd[1], P.add]];
  let last = P.add;
  for (const [a, b] of T.fields.map((f, i) => [f, FIELDS[i].click] as const)) { list.push([a[0], last], [a[1], b]); last = b; }
  list.push([T.toConfirm[0], last], [T.toConfirm[1], P.confirm], [T.toSave[0], P.confirm], [T.toSave[1], P.save], [T.rest[0], P.save], [T.rest[1], P.rest]);
  return keys(t, list) as [number, number];
}

/** the laptop, whole, centred in the wide panel */
const LAP = (() => { const v = VARIANTS.wide; const h = v.h * 0.94; const w = (h * LAPTOP.w) / LAPTOP.h; return { x: (v.w - w) / 2, y: (v.h - h) / 2, w }; })();

export const Dsm: React.FC<ClipProps> = (p) => {
  const t = useT();
  const [cx, cy] = cursorPath(t);
  const clicks = [T.drop, T.cont, T.add, ...T.fields.map((f) => f[1]), T.confirm, T.save];
  const k = Math.max(...clicks.map((a) => pressed(t, a, 0.18)));
  const view: View = {
    hover: seg(t, T.hover, T.hover + 0.2) * (1 - seg(t, T.drop, T.drop + 0.3)),
    drawer: seg(t, T.drawer[0], T.drawer[1], ease.ios),
    step: seg(t, T.step[0], T.step[1]),
    add: seg(t, T.addOpen[0], T.addOpen[1], ease.out),
    fields: T.fields.map((f) => (t >= f[1] + 0.05 ? 1 : 0)),
    typed: T.fields.map((f) => seg(t, f[2], f[3], ease.linear)),
    confirmed: seg(t, T.confirm + 0.1, T.confirm + 0.35),
    scroll: SCROLL * seg(t, T.scroll[0], T.scroll[1]),
    out: seg(t, T.out[0], T.out[1], ease.inOut),
    toast: seg(t, T.toast, T.toast + 0.3, ease.out),
    insert: seg(t, T.insert[0], T.insert[1], ease.out),
  };
  // tall (phones, hers 2026-12-06: the same panel height as the solution clip): the laptop as the solution clip's
  // tall cut has it, 92% of the width, centred
  const tv = VARIANTS.tall, tw = tv.w * 0.92, th = (tw * LAPTOP.h) / LAPTOP.w;
  const lap = p.variant === 'tall' ? { x: (tv.w - tw) / 2, y: (tv.h - th) / 2, w: tw } : LAP;
  return (
    <Panel background={p.background}>
      <Laptop x={lap.x} y={lap.y} width={lap.w} edge={<DsmScreen {...view} />}>
        <DsmScreen {...view} />
        <FileGhost x={cx} y={cy} k={t < T.drop ? 1 : 1 - seg(t, T.drop, T.drop + 0.15)} />
        <Cursor x={cx} y={cy} k={k} />
      </Laptop>
    </Panel>
  );
};

/* ---------------- solution ---------------- */

/*
 * Hers (2026-12-06): no laptop and phones side by side (on a phone they'd be too small to see). The DSM saves the
 * RO on the laptop; then one phone takes the stage, and under it the "RO created successfully" toast stays on as
 * a widget that names each next step of the chain while the phone shows it, one role at a time: Transporter,
 * Driver, Lifting Inspector, Godown Manager, the Driver's navigation, and the delivery at the Fair Price Shop,
 * signed for. The widget's words are the flow chart's. Wide for desktop, tall for phones (same timings).
 */
type Step = { at: number; role?: string; text: string };
const STEPS: Step[] = [
  { at: 3.6, text: 'RO created successfully' },
  { at: 4.4, role: 'Transporter', text: 'Assigns a vehicle and driver' },
  { at: 6.6, role: 'Driver', text: 'Gets the assignment by SMS and in the app' },
  { at: 8.8, role: 'Lifting Inspector', text: 'Checks the vehicle in at the gate' },
  { at: 10.8, role: 'Godown Manager', text: 'Confirms what arrived' },
  { at: 12.4, role: 'Driver', text: 'Leaves for delivery' },
  { at: 14.0, role: 'Fair Price Shop', text: 'Delivered with an OTP, a photo and a signature' },
];
const S = {
  toSave: [0.5, 1.0], save: 1.1, out: [1.25, 1.75], toast: 1.85, insert: [2.1, 2.5], cursorOff: [2.6, 2.9],
  laptopOut: [3.1, 3.55], phoneIn: [3.3, 3.9],
  tr: { arrive: [4.0, 4.4], tapRO: 4.9, toDetail: [5.1, 5.65] },
  dr: { tap: 6.9, toDetail: [7.1, 7.65], open: [7.8, 8.2] },
  li: { fields: [9.1, 9.35, 9.6, 9.85], ready: 10.0, tap: 10.3 },
  gd: { fields: [10.9, 11.2, 11.5], ready: 11.65, tap: 11.9 },
  nav: { drive: [12.0, 13.6] },
  fps: { tap: 14.2, sheet: [14.4, 14.75], draw: [14.9, 16.1], save: 16.4, sheetOff: [16.55, 16.85], done: [16.85, 17.25], complete: 17.7 },
};
const SWAP = 0.35; // one role's screen to the next: a crossfade

/** the toast, as the DSM shows it (mint, a green bar, a tick), carrying each step's words; `size` its type in panel px */
const Widget: React.FC<{ step: Step; size: number; max: number; style?: React.CSSProperties }> = ({ step, size, max, style }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: size * 0.6, padding: `${size * 0.7}px ${size * 1.1}px ${size * 0.7}px ${size * 0.9}px`,
    background: '#edfbf5', borderLeft: `${size * 0.22}px solid #1ea97c`, borderRadius: size * 0.2, maxWidth: max, boxSizing: 'border-box', textWrap: 'balance' as never,
    font: `400 ${size}px/1.3 Inter, sans-serif`, color: '#1ea97c', boxShadow: '0 4px 16px #1ea97c1f', ...style,
  }}>
    <svg width={size * 1.05} height={size * 1.05} viewBox="0 0 24 24" fill="none" stroke="#1ea97c" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5 5L20 6.5" /></svg>
    <span>{step.role && <span style={{ fontWeight: 600 }}>{step.role} · </span>}{step.text}</span>
  </div>
);

export const Solution: React.FC<ClipProps> = (p) => {
  const t = useT();
  const v = VARIANTS[p.variant];
  const tall = p.variant === 'tall';
  // the laptop: centred, as large as the panel allows (tall: 92% of its width)
  const lw = tall ? v.w * 0.92 : LAP.w, lh = (lw * LAPTOP.h) / LAPTOP.w;
  const lx = (v.w - lw) / 2, ly = (v.h - lh) / 2;
  const out = seg(t, S.laptopOut[0], S.laptopOut[1], ease.inOut);
  // the phone, with room under it for the widget
  const ph = v.h * (tall ? 0.8 : 0.78), ps = ph / DEVICE.h, pw = DEVICE.w * ps;
  const px = (v.w - pw) / 2, py = v.h * (tall ? 0.045 : 0.03);
  const inK = seg(t, S.phoneIn[0], S.phoneIn[1], ease.out);
  const size = tall ? 28 : 22;
  const [cx, cy] = keys(t, [[S.toSave[0], P.confirm], [S.toSave[1], P.save], [S.cursorOff[0], P.save], [S.cursorOff[1], P.rest]]) as [number, number];

  // which role's screen shows: each from its step's time, faded in over the last
  const on = (i: number) => seg(t, STEPS[i].at - 0.4, STEPS[i].at - 0.4 + SWAP);
  const layer = (i: number, node: React.ReactNode) => {
    const next = i + 1 < STEPS.length ? on(i + 1) : 0;
    const vis = i === 1 ? 1 : on(i); // the Transporter's home is there as the phone comes in
    if (vis <= 0 || next >= 1) return null;
    return <AbsoluteFill style={{ opacity: vis, zIndex: i }}>{node}</AbsoluteFill>;
  };
  const tr = seg(t, S.tr.toDetail[0], S.tr.toDetail[1], ease.ios);
  const dr = seg(t, S.dr.toDetail[0], S.dr.toDetail[1], ease.ios);
  const filled = (a: number[]) => a.reduce((n, x) => n + seg(t, x, x + 0.25, ease.out), 0);
  const view: View = {
    drawer: 1, step: 1, add: 1, confirmed: 1, scroll: SCROLL, fields: [1, 1, 1, 1, 1], typed: [1, 1, 1, 1, 1],
    out: seg(t, S.out[0], S.out[1], ease.inOut), toast: seg(t, S.toast, S.toast + 0.3, ease.out), insert: seg(t, S.insert[0], S.insert[1], ease.out),
  };

  // the widget: in as the phone arrives, its words changing with each step (the old ones fade as the new rise)
  const cur = STEPS.reduce((k, s, i) => (t >= s.at ? i : k), 0);
  const change = seg(t, STEPS[cur].at, STEPS[cur].at + 0.3, ease.out);
  const wIn = seg(t, STEPS[0].at, STEPS[0].at + 0.4, ease.out);
  const wy = py + ph + (v.h - py - ph) / 2;
  return (
    <Panel background={p.background}>
      {out < 1 && (
        <Laptop x={lx} y={ly} width={lw} edge={<DsmScreen {...view} />}
          style={{ opacity: 1 - out, transform: `scale(${1 - 0.05 * out})`, transformOrigin: '50% 50%' }}>
          <DsmScreen {...view} />
          <div style={{ opacity: 1 - seg(t, S.cursorOff[0], S.cursorOff[1]) }}><Cursor x={cx} y={cy} k={pressed(t, S.save, 0.18)} /></div>
        </Laptop>
      )}
      {inK > 0 && (
        <div style={{ position: 'absolute', inset: 0, opacity: inK, transform: `translateY(${(1 - inK) * 40}px)` }}>
          <Android x={px} y={py} scale={ps}>
            {layer(1, (
              <>
                <TransporterHome arrive={seg(t, S.tr.arrive[0], S.tr.arrive[1], ease.out)} press={pressed(t, S.tr.tapRO)}
                  style={{ transform: `translateX(${-25 * tr}%)`, filter: `brightness(${1 - 0.08 * tr})` }} />
                <TrDetail style={{ transform: `translateX(${(1 - tr) * 100}%)`, visibility: tr > 0 ? 'visible' : 'hidden' }} />
              </>
            ))}
            {layer(2, (
              <>
                <DriverHome press={pressed(t, S.dr.tap)} style={{ transform: `translateX(${-25 * dr}%)`, filter: `brightness(${1 - 0.08 * dr})` }} />
                <DriverDetail k={seg(t, S.dr.open[0], S.dr.open[1], ease.out)} style={{ transform: `translateX(${(1 - dr) * 100}%)`, visibility: dr > 0 ? 'visible' : 'hidden' }} />
              </>
            ))}
            {layer(3, <LiGate n={filled(S.li.fields)} ready={seg(t, S.li.ready, S.li.ready + 0.3)} press={pressed(t, S.li.tap)} />)}
            {layer(4, <GodownEpod n={3 + filled(S.gd.fields)} ready={seg(t, S.gd.ready, S.gd.ready + 0.3)} press={pressed(t, S.gd.tap)} />)}
            {layer(5, <MapsNav k={seg(t, S.nav.drive[0], S.nav.drive[1], ease.linear)} />)}
            {layer(6, (
              <FpsEpod tap={pressed(t, S.fps.tap)}
                sheet={seg(t, S.fps.sheet[0], S.fps.sheet[1], ease.ios) * (1 - seg(t, S.fps.sheetOff[0], S.fps.sheetOff[1], ease.ios))}
                draw={seg(t, S.fps.draw[0], S.fps.draw[1], ease.linear)} save={pressed(t, S.fps.save)}
                done={seg(t, S.fps.done[0], S.fps.done[1], ease.out)} press={pressed(t, S.fps.complete)} />
            ))}
          </Android>
        </div>
      )}
      {wIn > 0 && (
        <div style={{ position: 'absolute', left: 0, top: wy, width: v.w, display: 'flex', justifyContent: 'center', opacity: wIn, transform: `translateY(calc(${(1 - wIn) * 12}px - 50%))` }}>
          <div style={{ position: 'relative', display: 'grid' }}>
            {cur > 0 && change < 1 && <Widget step={STEPS[cur - 1]} size={size} max={v.w * 0.88} style={{ gridArea: '1 / 1', justifySelf: 'center', opacity: 1 - change }} />}
            <Widget step={STEPS[cur]} size={size} max={v.w * 0.88} style={{ gridArea: '1 / 1', justifySelf: 'center', opacity: cur > 0 ? change : 1, transform: `translateY(${(1 - change) * 8}px)` }} />
          </div>
        </div>
      )}
    </Panel>
  );
};
