/**
 * FCI's phone clips (scripts locked 2026-11-23): one per role for the design section (Transporter, Lifting
 * Inspector, Driver, Godown Manager) and two short ones for decision 03 (the GPS check inside the form).
 * Frames from her Prototypes page (Figma 320:9535), exported 2x to public/fci/<role>/.
 * Her calls: no success screens exist, so after Complete the app goes back home with a "Task completed"
 * snackbar (hers for the Transporter; the same for the Lifting Inspector and Godown Manager); the Driver's
 * Start opens a maps navigation screen and the clip ends there (hers, 2026-12-06: no map frame before it).
 * The Godown Manager signs in a bottom sheet (hers, 2026-12-06). No "monica" in references.
 * Light presses only (her rule). Times in seconds in each T.
 */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { VARIANTS, ease, pressed, seg } from '../phone/engine';
import type { ClipProps } from '../phone/schema';
import {
  Crop, Expand, FormFill, PHONE, Patch, PhoneStage, Press, Retext, Screen, SignSheet, Signature, Snackbar, back, phone, slide, useSampled,
  type Frame,
} from './kit';

const useT = () => useCurrentFrame() / useVideoConfig().fps;
export const Tall: React.FC<{ p: ClipProps; children: React.ReactNode }> = ({ p, children }) => {
  const v = VARIANTS[p.variant];
  return <PhoneStage w={v.w} h={v.h} fill={v.fill} background={p.background}>{children}</PhoneStage>;
};
const FOOT = 829; // the bottom button band (829..917) on every form
const TOAST_Y = 772; // the snackbar, 16 above the bottom nav
const filled = (t: number, times: number[]) => times.reduce((n, a) => n + seg(t, a, a + 0.25, ease.out), 0);

/* ---------------- frames and the fields they fill ---------------- */

const TR = {
  home: phone('transporter/home'), detail: phone('transporter/detail'), open: phone('transporter/detail-open'),
  all: phone('transporter/detail-all', 949), // Figma 157:1319, all three open (its header sits 13 higher: only its panels are used)
  form: phone('transporter/form', 1032), filled: phone('transporter/form-filled', 1032),
};
// vehicle, GPS status (a row of its own, so it can follow the number), driver (with the name), date, time, capacity, target
const TR_FIELDS = [241, 311, 385, 529, 593, 709, 825];

const LI = {
  home: phone('li/home'), detail: phone('li/detail'), open: phone('li/detail-open'),
  gate: phone('li/gate'), gateF: phone('li/gate-filled'), tp: phone('li/tp'), tpF: phone('li/tp-filled'),
};
const LI_GATE = [224, 296, 368, 436]; // vehicle, GPS status, date, time
const LI_TP = { e: [212, 280, 348, 416, 484, 552, 620, 688], f: [212, 284, 356, 428, 500, 572, 644, 716] };

const DR = { home: phone('driver/home'), detail: phone('driver/detail'), open: phone('driver/detail-open'), map: phone('driver/map') };

const GD = {
  home: phone('godown/home'), list: phone('godown/list'), detail: phone('godown/detail'), open: phone('godown/detail-open'),
  epod: phone('godown/epod'), epodF: phone('godown/epod-filled'),
};
const GD_EPOD = { e: [212, 280, 348, 416, 484, 552], f: [212, 284, 356, 428, 500, 572] };

/* ---------------- shared screens ---------------- */

/** the Transporter's long form (1032 tall) in the 917 screen: the header stays, the fields scroll, the Complete band is pinned */
const TransporterForm: React.FC<{ n: number; scroll: number; ready: number; press?: number; style?: React.CSSProperties }> = ({ n, scroll, ready, press = 0, style }) => (
  <AbsoluteFill style={{ background: '#fff', overflow: 'hidden', ...style }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: PHONE.w, height: FOOT, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, transform: `translateY(${-scroll}px)` }}>
        <FormFill E={TR.form} F={TR.filled} e={TR_FIELDS} f={TR_FIELDS} n={n} />
      </div>
    </div>
    <Crop img={TR.form} x={0} y={0} w={PHONE.w} h={117} />
    {/* the empty frame's Complete is already blue in Figma: it shows disabled until the form is filled, as the
        Lifting Inspector's does (hers, 2026-12-07), using that frame's grey band (same place, same page colour) */}
    <Crop img={LI.gate} x={0} y={FOOT} w={PHONE.w} h={PHONE.h - FOOT} at={[0, FOOT]} />
    <Crop img={TR.filled} x={0} y={944} w={PHONE.w} h={88} at={[0, FOOT]} style={{ opacity: ready }} />
    <Press x={20} y={FOOT + 20} w={372} h={48} r={4} k={press} />
  </AbsoluteFill>
);

/** a form that fits the screen, with its Complete band pinned (grey until `ready`) */
const ShortForm: React.FC<{ E: Frame; F: Frame; e: number[]; f: number[]; n: number; ready: number; press?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ E, F, e, f, n, ready, press = 0, style, children }) => (
  <AbsoluteFill style={{ background: '#fff', overflow: 'hidden', ...style }}>
    <FormFill E={E} F={F} e={e} f={f} n={n} />
    <Crop img={E} x={0} y={FOOT} w={PHONE.w} h={PHONE.h - FOOT} />
    <Crop img={F} x={0} y={FOOT} w={PHONE.w} h={PHONE.h - FOOT} style={{ opacity: ready }} />
    <Press x={20} y={849} w={372} h={48} r={4} k={press} />
    {children}
  </AbsoluteFill>
);

/** the Transporter's home; `done` takes the RO out of New ROs once its vehicle is assigned; `arrive` slides it in (solution clip) */
export const TransporterHome: React.FC<{ done?: number; arrive?: number; press?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ done = 0, arrive = 1, press = 0, style, children }) => {
  const c = useSampled({ bg: [TR.home, 10, 600] });
  const gone = done > 0 || arrive < 1;
  return (
    <Screen img={TR.home} style={style}>
      {c && gone && (
        <>
          <Patch x={0} y={447} w={PHONE.w} h={190} color={c.bg} />
          {/* the other RO card moves up into the first place; a new one pushes it back down */}
          <Crop img={TR.home} x={20} y={547} w={372} h={80} at={[20, done > 0 ? 455 : 455 + 92 * arrive]} />
          {done === 0 && (
            <Crop img={TR.home} x={20} y={455} w={372} h={80}
              style={{ opacity: arrive, transform: `translateY(${(1 - arrive) * -12}px)` }} />
          )}
        </>
      )}
      <Press x={20} y={455} w={372} h={80} r={12} k={press} />
      {children}
    </Screen>
  );
};

/**
 * The Transporter's RO detail with its three accordions (RO, Commodity, Vehicle), each opening on its own
 * (hers, 2026-12-06: "open 1, close it, then open another"). Headers are the closed frame's (so the labels stay
 * "Commodity" and "Vehicle"); the arrow turns to the open one's; the panel below wipes open and pushes the
 * rows under it down. `k`: how open each is (0..1); `tap`: a press on each header; `assign`: on the button.
 */
const ACC = [
  { y: 235, src: TR.open, sy: 235, body: 78 },  // RO: detail-open's panel
  { y: 295, src: TR.all, sy: 446, body: 78 },   // Commodity: commodity, lifting target
  { y: 355, src: TR.all, sy: 592, body: 117 },  // Vehicle: vehicles allotted, capacity, tonnes placed
];
const ACC_GAP = 4, ACC_ROW = 56, LINE = '#cac4d0';
export const TrDetail: React.FC<{ k?: number[]; tap?: number[]; assign?: number; style?: React.CSSProperties }> = ({ k = [0, 0, 0], tap = [0, 0, 0], assign = 0, style }) => {
  let y = ACC[0].y;
  return (
    <AbsoluteFill style={{ background: '#fcfcfc', overflow: 'hidden', ...style }}> {/* the frames' page colour */}
      <Crop img={TR.detail} x={0} y={0} w={PHONE.w} h={ACC[0].y} />
      <Crop img={TR.detail} x={0} y={FOOT} w={PHONE.w} h={PHONE.h - FOOT} />
      {ACC.map((a, i) => {
        const top = y, open = k[i], h = ACC_ROW + a.body * open;
        y += h + ACC_GAP;
        return (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', left: 0, top, width: PHONE.w, height: h, overflow: 'hidden' }}>
              {open > 0 && <Crop img={a.src} x={0} y={a.sy} w={PHONE.w} h={ACC_ROW + a.body} at={[0, 0]} />}
              {/* the closed header (its words), the arrow turning over as it opens */}
              <Crop img={TR.detail} x={0} y={a.y} w={340} h={ACC_ROW - 1} at={[0, 0]} />
              <Crop img={TR.detail} x={340} y={a.y} w={PHONE.w - 340} h={ACC_ROW - 1} at={[340, 0]} style={{ opacity: 1 - open }} />
              {open < 1 && <Patch x={20} y={h - 1} w={372} h={1} color={LINE} />}
            </div>
            <Press x={20} y={top} w={372} h={ACC_ROW} r={0} k={tap[i]} />
          </React.Fragment>
        );
      })}
      <Press x={20} y={849} w={372} h={48} r={4} k={assign} />
    </AbsoluteFill>
  );
};

/** the Transporter's RO detail as it first opens (the solution clip) */
export const TR_DETAIL: React.FC<{ style?: React.CSSProperties }> = ({ style }) => <TrDetail style={style} />;

/** the Lifting Inspector's home, with PDS commodities in place of the frame's placeholders */
const LiHome: React.FC<{ press?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ press = 0, style, children }) => {
  const c = useSampled({ card: [LI.home, 385, 450] });
  const t = (y: number, text: string) => c && (
    <Retext box={[92, y, 284, 24]} text={text} bg={c.card} color="#1d1b20" font="Inter" weight={500} size={16} lh={24} ls={0.15} />
  );
  return (
    <Screen img={LI.home} style={style}>
      {t(440, 'DR-1-3-045/Sugar')}
      {t(716, 'DR-1-6-089/Fortified Rice')}
      {t(808, 'DR-1-7-090/Tur Dal')}
      <Press x={20} y={240} w={372} h={80} r={12} k={press} />
      {children}
    </Screen>
  );
};

/** the Lifting Inspector's gate-in form */
export const LiGate: React.FC<{ n: number; ready: number; press?: number; style?: React.CSSProperties }> = (p) => (
  <ShortForm E={LI.gate} F={LI.gateF} e={LI_GATE} f={LI_GATE} {...p} />
);

/** the Godown Manager's reference, without "monica" (hers: a girl's name) */
const REF = '010122/DBH/GJ18MM090';
const RefCard: React.FC<{ img: Frame; y: number }> = ({ img, y }) => {
  const c = useSampled({ card: [img, 385, y + 4] });
  return c && <Retext box={[92, y, 284, 24]} text={REF} bg={c.card} color="#1d1b20" font="Inter" weight={500} size={16} lh={24} ls={0.15} />;
};
const RefTitle: React.FC<{ img: Frame }> = ({ img }) => {
  const c = useSampled({ bg: [img, 380, 84] });
  return c && <Retext box={[56, 72, 300, 24]} text={REF} bg={c.bg} color="#1d1b20" size={22} lh={24} />;
};

/* ---------------- Transporter ---------------- */

// each accordion: [tap, opening from, open by]; RO and Commodity close again ([tap, from, by]) before the next opens
const TT = {
  tapRO: 1.0, toDetail: [1.2, 1.75],
  acc: [[2.8, 3.0, 3.4], [5.3, 5.5, 5.9], [7.8, 8.0, 8.4]], shut: [[4.3, 4.5, 4.85], [6.8, 7.0, 7.35]],
  tapAssign: 9.4, toForm: [9.6, 10.15],
  fields: [11.1, 11.6, 12.5, 13.4, 13.8, 14.9, 15.3], scroll: [14.1, 14.7], ready: 15.6,
  tapComplete: 16.5, home: [16.7, 17.25], toast: 17.4,
};
export const Transporter: React.FC<ClipProps> = (p) => {
  const t = useT();
  const a = slide(seg(t, TT.toDetail[0], TT.toDetail[1], ease.ios));
  const b = slide(seg(t, TT.toForm[0], TT.toForm[1], ease.ios));
  const h = back(seg(t, TT.home[0], TT.home[1], ease.ios));
  const home = t >= TT.home[0];
  return (
    <Tall p={p}>
      <TransporterHome press={pressed(t, TT.tapRO)} done={home ? 1 : 0}
        style={home ? h.to : a.from} />
      <TrDetail style={t < TT.toForm[0] ? a.to : { ...b.from, visibility: home ? 'hidden' : b.from.visibility }}
        k={TT.acc.map(([, o0, o1], i) => seg(t, o0, o1, ease.out) * (1 - (TT.shut[i] ? seg(t, TT.shut[i][1], TT.shut[i][2], ease.out) : 0)))}
        tap={TT.acc.map(([tap], i) => Math.max(pressed(t, tap), TT.shut[i] ? pressed(t, TT.shut[i][0]) : 0))}
        assign={pressed(t, TT.tapAssign)} />
      <TransporterForm style={home ? h.from : b.to} n={filled(t, TT.fields)}
        scroll={115 * seg(t, TT.scroll[0], TT.scroll[1])} ready={seg(t, TT.ready, TT.ready + 0.3)} press={pressed(t, TT.tapComplete)} />
      <Snackbar t={t} at={TT.toast} y={TOAST_Y} text="Task completed" />
    </Tall>
  );
};

/* ---------------- Lifting Inspector ---------------- */

const LT = {
  tapTrip: 1.0, toDetail: [1.2, 1.75], tapRow: 2.8, open: [3.0, 3.4], tapGate: 4.5, toGate: [4.7, 5.25],
  gate: [6.2, 6.7, 7.5, 7.9], gateReady: 8.2, tapGateDone: 9.1, toTp: [9.3, 9.85],
  tp: [10.6, 10.95, 11.3, 11.65, 12.0, 12.35, 12.7, 13.05], tpReady: 13.35,
  tapComplete: 14.2, home: [14.4, 14.95], toast: 15.1,
};
export const Li: React.FC<ClipProps> = (p) => {
  const t = useT();
  const a = slide(seg(t, LT.toDetail[0], LT.toDetail[1], ease.ios));
  const b = slide(seg(t, LT.toGate[0], LT.toGate[1], ease.ios));
  const c = slide(seg(t, LT.toTp[0], LT.toTp[1], ease.ios));
  const h = back(seg(t, LT.home[0], LT.home[1], ease.ios));
  const home = t >= LT.home[0];
  const hide = (s: React.CSSProperties, on: boolean) => (on ? { ...s, visibility: 'hidden' as const } : s);
  return (
    <Tall p={p}>
      <LiHome press={pressed(t, LT.tapTrip)} style={home ? h.to : a.from} />
      <AbsoluteFill style={hide(t < LT.toGate[0] ? a.to : b.from, home)}>
        {/* the open frame sits 12 lower than the closed one: lined up on the row, the buttons kept */}
        <Expand closed={LI.detail} open={LI.open} from={223} dy={12} until={FOOT} k={seg(t, LT.open[0], LT.open[1], ease.out)}>
          <Press x={20} y={223} w={372} h={56} r={12} k={pressed(t, LT.tapRow)} />
          <Press x={211} y={849} w={181} h={48} r={4} k={pressed(t, LT.tapGate)} />
        </Expand>
      </AbsoluteFill>
      <LiGate style={hide(t < LT.toTp[0] ? b.to : c.from, home)} n={filled(t, LT.gate)}
        ready={seg(t, LT.gateReady, LT.gateReady + 0.3)} press={pressed(t, LT.tapGateDone)} />
      <ShortForm style={home ? h.from : c.to} E={LI.tp} F={LI.tpF} e={LI_TP.e} f={LI_TP.f} n={filled(t, LT.tp)}
        ready={seg(t, LT.tpReady, LT.tpReady + 0.3)} press={pressed(t, LT.tapComplete)} />
      <Snackbar t={t} at={LT.toast} y={TOAST_Y} text="Task completed" />
    </Tall>
  );
};

/* ---------------- Driver ---------------- */

// hers (2026-12-06): Start goes straight to the navigation screen (the map frame with Get directions is cut)
const DT = {
  tapTrip: 1.0, toDetail: [1.2, 1.75], tapRow: 2.8, open: [3.0, 3.4], tapStart: 4.5, toNav: [4.7, 5.25], drive: [5.3, 7.5],
};
export const Driver: React.FC<ClipProps> = (p) => {
  const t = useT();
  const a = slide(seg(t, DT.toDetail[0], DT.toDetail[1], ease.ios));
  const b = slide(seg(t, DT.toNav[0], DT.toNav[1], ease.ios));
  return (
    <Tall p={p}>
      <Screen img={DR.home} style={a.from}>
        <Press x={20} y={152} w={372} h={80} r={12} k={pressed(t, DT.tapTrip)} />
      </Screen>
      <AbsoluteFill style={t < DT.toNav[0] ? a.to : b.from}>
        <Expand closed={DR.detail} open={DR.open} from={235} until={FOOT} k={seg(t, DT.open[0], DT.open[1], ease.out)}>
          <Press x={20} y={235} w={372} h={56} r={12} k={pressed(t, DT.tapRow)} />
          <Press x={20} y={849} w={372} h={48} r={4} k={pressed(t, DT.tapStart)} />
        </Expand>
      </AbsoluteFill>
      <MapsNav style={b.to} k={seg(t, DT.drive[0], DT.drive[1], ease.linear)} />
    </Tall>
  );
};

/**
 * A maps navigation screen after Get directions (hers: "show the screen of the map and end the clip there").
 * Drawn here, plain and unbranded: the street grid in maps greys, the route in blue from the vehicle's arrow
 * to the godown pin, a green turn banner, and the trip's time and distance below. `k` moves the arrow a
 * little way along the route so the screen isn't still.
 */
export const MapsNav: React.FC<{ k: number; style?: React.CSSProperties }> = ({ k, style }) => {
  const route = 'M150 760 L150 560 L262 470 L262 300 L330 236';
  const at = 0.16 * k; // how far along (the first leg, the arrow heading up)
  const ay = 760 - (760 - 560) * Math.min(1, at / 0.2);
  return (
    <AbsoluteFill style={{ background: '#eef0f2', overflow: 'hidden', ...style }}>
      <svg width={PHONE.w} height={PHONE.h} style={{ position: 'absolute', inset: 0 }}>
        {/* parks and water */}
        <rect x="-10" y="150" width="120" height="170" rx="6" fill="#cfe8c9" />
        <rect x="290" y="560" width="140" height="150" rx="6" fill="#cfe8c9" />
        <path d="M300 100 Q360 180 440 160 L440 60 L300 60Z" fill="#b9dcf2" />
        {/* streets */}
        <g stroke="#ffffff" strokeLinecap="round" fill="none">
          <path d="M-10 420 H430 M-10 640 H430 M-10 300 H430 M60 0 V940 M262 0 V940 M370 0 V940 M150 380 V940" strokeWidth="14" />
          <path d="M-10 520 H430 M-10 210 H430 M-10 760 H430 M-10 860 H430 M210 0 V940" strokeWidth="8" />
          <path d="M150 560 L262 470 M262 300 L430 150" strokeWidth="14" />
        </g>
        {/* the route */}
        <path d={route} fill="none" stroke="#1565c0" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
        <path d={route} fill="none" stroke="#4a8df0" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
        {/* destination pin */}
        <g transform="translate(330 236)">
          <path d="M0 0 C-12 -16 -16 -22 -16 -30 A16 16 0 1 1 16 -30 C16 -22 12 -16 0 0Z" fill="#d93025" />
          <circle cx="0" cy="-30" r="6" fill="#fff" />
        </g>
        {/* the vehicle */}
        <g transform={`translate(150 ${ay})`}>
          <circle r="20" fill="#4a8df0" opacity="0.18" />
          <path d="M0 -13 L10 11 L0 5 L-10 11Z" fill="#1565c0" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      </svg>
      {/* status bar from the frames, on the banner's green */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: PHONE.w, height: 52, background: '#0f6b3f' }} />
      <Crop img={DR.map} x={0} y={0} w={PHONE.w} h={52} style={{ filter: 'invert(1)', mixBlendMode: 'screen' }} />
      {/* turn banner */}
      <div style={{ position: 'absolute', left: 12, top: 60, width: PHONE.w - 24, height: 92, borderRadius: 16, background: '#137a49', display: 'flex', alignItems: 'center', gap: 16, padding: '0 20px', boxSizing: 'border-box', boxShadow: '0 4px 12px #00000026' }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 20V11a3 3 0 0 1 3-3h9" /><path d="M14 4l4 4-4 4" />
        </svg>
        <div style={{ color: '#fff', font: '500 22px/28px Roboto, sans-serif' }}>
          <div>Station Road</div>
          <div style={{ font: '400 15px/20px Roboto, sans-serif', opacity: 0.85 }}>Turn right in 400 m</div>
        </div>
      </div>
      {/* trip sheet */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: PHONE.w, height: 112, background: '#fff', borderRadius: '20px 20px 0 0', boxShadow: '0 -2px 12px #0000001f', padding: '22px 24px 0', boxSizing: 'border-box' }}>
        <div style={{ width: 32, height: 4, borderRadius: 2, background: '#d0d3d6', position: 'absolute', left: PHONE.w / 2 - 16, top: 8 }} />
        <div style={{ font: '500 24px/30px Roboto, sans-serif', color: '#137a49' }}>18 min</div>
        <div style={{ font: '400 15px/22px Roboto, sans-serif', color: '#5f6368' }}>6.2 km · CWC Chhani Dabhoi</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- Godown Manager ---------------- */

// the signature (hers, 2026-12-06): tap its row, a sheet rises, the pen signs "Rakesh", Save, the sheet goes and
// the row reads "signature recorded" (fields[4], as the sheet leaves); then the photos
const GT = {
  tapEpod: 1.0, toList: [1.2, 1.75], tapRow: 2.8, toDetail: [3.0, 3.55], tapVehicle: 4.5, open: [4.7, 5.1],
  tapDelivered: 6.1, toEpod: [6.3, 6.85],
  tapSign: 9.3, sheet: [9.5, 9.9], draw: [10.2, 12.0], tapSave: 12.6, sheetOff: [12.8, 13.15],
  fields: [7.6, 8.0, 8.4, 8.8, 13.1, 13.7], ready: 14.0,
  tapComplete: 14.8, home: [15.0, 15.55], toast: 15.7,
};
export const Godown: React.FC<ClipProps> = (p) => {
  const t = useT();
  const a = slide(seg(t, GT.toList[0], GT.toList[1], ease.ios));
  const b = slide(seg(t, GT.toDetail[0], GT.toDetail[1], ease.ios));
  const c = slide(seg(t, GT.toEpod[0], GT.toEpod[1], ease.ios));
  const h = back(seg(t, GT.home[0], GT.home[1], ease.ios));
  const home = t >= GT.home[0];
  const hide = (s: React.CSSProperties) => (home ? { ...s, visibility: 'hidden' as const } : s);
  return (
    <Tall p={p}>
      <Screen img={GD.home} style={home ? h.to : a.from}>
        <Press x={20} y={173} w={372} h={56} r={8} k={pressed(t, GT.tapEpod)} />
      </Screen>
      <Screen img={GD.list} style={hide(t < GT.toDetail[0] ? a.to : b.from)}>
        <RefCard img={GD.list} y={262} />
        <RefCardAlt />
        <Press x={20} y={246} w={372} h={80} r={12} k={pressed(t, GT.tapRow)} />
      </Screen>
      <AbsoluteFill style={hide(t < GT.toEpod[0] ? b.to : c.from)}>
        <Expand closed={GD.detail} open={GD.open} from={351} dy={12} until={770} k={seg(t, GT.open[0], GT.open[1], ease.out)}>
          <RefTitle img={GD.detail} />
          <Press x={20} y={351} w={372} h={56} r={12} k={pressed(t, GT.tapVehicle)} />
          <Press x={20} y={781} w={372} h={52} r={4} k={pressed(t, GT.tapDelivered)} />
        </Expand>
      </AbsoluteFill>
      <ShortForm style={home ? h.from : c.to} E={GD.epod} F={GD.epodF} e={GD_EPOD.e} f={GD_EPOD.f} n={filled(t, GT.fields)}
        ready={seg(t, GT.ready, GT.ready + 0.3)} press={pressed(t, GT.tapComplete)}>
        <RefCard img={GD.epod} y={132} />
        {/* the signature row, 16 lower once the four fields above it have floated their labels */}
        <Press x={20} y={500} w={372} h={56} r={4} k={pressed(t, GT.tapSign)} />
        <SignSheet k={seg(t, GT.sheet[0], GT.sheet[1], ease.ios) * (1 - seg(t, GT.sheetOff[0], GT.sheetOff[1], ease.ios))}
          draw={seg(t, GT.draw[0], GT.draw[1], ease.linear)} save={pressed(t, GT.tapSave)} />
      </ShortForm>
      <Snackbar t={t} at={GT.toast} y={TOAST_Y} text="Task completed" />
    </Tall>
  );
};
/** the list's second delivery (the frame had "GJ18MMM0909", a typo) */
const RefCardAlt: React.FC = () => {
  const c = useSampled({ card: [GD.list, 385, 358] });
  return c && <Retext box={[92, 354, 284, 24]} text="010122/DBH/GJ18MM0909" bg={c.card} color="#1d1b20" font="Inter" weight={500} size={16} lh={24} ls={0.15} />;
};

/* ---------------- screens the solution clip borrows ---------------- */

/** the Driver's home, a press on the assignment */
export const DriverHome: React.FC<{ press?: number; style?: React.CSSProperties }> = ({ press = 0, style }) => (
  <Screen img={DR.home} style={style}><Press x={20} y={152} w={372} h={80} r={12} k={press} /></Screen>
);
/** the Driver's assignment, its first section opening */
export const DriverDetail: React.FC<{ k: number; style?: React.CSSProperties }> = ({ k, style }) => (
  <AbsoluteFill style={style}><Expand closed={DR.detail} open={DR.open} from={235} until={FOOT} k={k} /></AbsoluteFill>
);
/** the Godown Manager's EPOD, n fields filled */
export const GodownEpod: React.FC<{ n: number; ready: number; press?: number; style?: React.CSSProperties }> = ({ n, ready, press = 0, style }) => (
  <ShortForm style={style} E={GD.epod} F={GD.epodF} e={GD_EPOD.e} f={GD_EPOD.f} n={n} ready={ready} press={press}>
    <RefCard img={GD.epod} y={132} />
  </ShortForm>
);

/**
 * The last mile's delivery at the Fair Price Shop (Driver page, "EPOD" 784:49588 / 784:49699): the OTP is in and
 * the photo taken; the signature row is still empty. Tap it, the sheet signs, Save, and the row ticks with the
 * signature's preview opening under it ("Rakesh", in place of the frame's scribble). `done` 0..1 opens that.
 */
const FPS = { e: phone('driver/epod'), f: phone('driver/epod-filled') };
export const FpsEpod: React.FC<{ tap?: number; sheet: number; draw: number; save?: number; done: number; press?: number; style?: React.CSSProperties }> = ({ tap = 0, sheet, draw, save = 0, done, press = 0, style }) => {
  const c = useSampled({ grey: [FPS.f, 30, 650] });
  return (
    <AbsoluteFill style={{ background: '#fcfcfc', overflow: 'hidden', ...style }}>
      <Crop img={FPS.f} x={0} y={0} w={PHONE.w} h={577} />
      {/* the signature row, empty (the empty frame's, 345..401), until it's signed */}
      <Crop img={FPS.e} x={0} y={345} w={PHONE.w} h={57} at={[0, 577]} />
      {done > 0 && (
        <Crop img={FPS.f} x={0} y={577} w={PHONE.w} h={56 + 108 * done} style={{ opacity: Math.min(1, done * 3) }} />
      )}
      {done > 0 && c && (
        <div style={{ position: 'absolute', left: 20, top: 645, width: 372, height: Math.max(0, Math.min(52, 108 * done - 12)), overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, height: 52, background: c.grey }} />
          <Signature k={1} width={116} style={{ left: 64, top: 0 }} />
        </div>
      )}
      <Crop img={FPS.e} x={0} y={FOOT} w={PHONE.w} h={PHONE.h - FOOT} />
      <Crop img={FPS.f} x={0} y={FOOT} w={PHONE.w} h={PHONE.h - FOOT} style={{ opacity: done }} />
      <Press x={20} y={577} w={372} h={56} r={4} k={tap} />
      <Press x={20} y={849} w={372} h={48} r={4} k={press} />
      <SignSheet k={sheet} draw={draw} save={save} />
    </AbsoluteFill>
  );
};

/* ---------------- decision 03: the GPS check inside the form, short ---------------- */

const DTR = { fields: [1.0, 2.2, 3.4, 4.4, 4.7, 5.5, 5.8], scroll: [4.9, 5.4], ready: 6.1, tapComplete: 6.9 };
export const DecTransporter: React.FC<ClipProps> = (p) => {
  const t = useT();
  return (
    <Tall p={p}>
      <TransporterForm n={filled(t, DTR.fields)} scroll={115 * seg(t, DTR.scroll[0], DTR.scroll[1])}
        ready={seg(t, DTR.ready, DTR.ready + 0.3)} press={pressed(t, DTR.tapComplete)} />
    </Tall>
  );
};

const DLI = { fields: [1.0, 2.2, 3.4, 3.8], ready: 4.1, tapComplete: 5.0, toTp: [5.2, 5.75] };
export const DecLi: React.FC<ClipProps> = (p) => {
  const t = useT();
  const c = slide(seg(t, DLI.toTp[0], DLI.toTp[1], ease.ios));
  return (
    <Tall p={p}>
      <LiGate style={c.from} n={filled(t, DLI.fields)} ready={seg(t, DLI.ready, DLI.ready + 0.3)} press={pressed(t, DLI.tapComplete)} />
      <ShortForm style={c.to} E={LI.tp} F={LI.tpF} e={LI_TP.e} f={LI_TP.f} n={0} ready={0} />
    </Tall>
  );
};

