/**
 * EMI Card's ten clips (scripts locked 2026-12-22). Times in seconds in each T; `press`es are light, a screen
 * slides 0.15s after its tap. No camera, no cursor (her rules).
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { ease, keys, pressed, seg } from '../phone/engine';
import type { ClipProps } from '../phone/schema';
import { Crop, Patch, slide } from '../fci/kit';
import { Bounce, Confetti, EmiPhone, H, INK, PAGE, Page, Pop, Sheet, Sparks, Tap, Text, Typed, TypedText, W, f, rupees, spring, useT } from './kit';

type Style = { style?: React.CSSProperties };
const F = {
  landing: f('landing'), approved: f('approved'), ten3: f('ten3'), ten4: f('ten4'), ten5: f('ten5'), ten6: f('ten6'), tenOff: f('ten3-off'),
  onWay: f('on-its-way'), activated: f('activated'), aadhaar: f('aadhaar', 479), aadhaarOk: f('aadhaar-ok'),
  job: f('job'), jobF: f('job-f'), parents: f('parents'), email: f('email'), emailF: f('email-f'),
  address: f('address'), addressF: f('address-f'), vkyc: f('vkyc'), name: f('name'), nameF: f('name-f'), tick: f('tick'),
  date: f('date'), dateF: f('date-f'), otp: f('otp'), otpF: f('otp-f'),
  payBill: f('pay-bill'), payAll: f('pay-all'), payOwn: f('pay-custom'), payOwnF: f('pay-custom-f'),
  emis: f('emis'), inst: f('instalment'), summary: f('summary'), sure: f('sure'),
  c999: f('calc-999', 520), c6: f('calc-6000', 520), c60: f('calc-60000', 520),
  homeNew: f('home-new', 1422), home: f('home', 1799), homeBill: f('home-bill', 1708), april: f('april', 1021), done: f('done', 984),
};

const GO = 0.15, SLIDE = 0.65; // tap to slide, and the slide
/** the slide that follows a tap at `at` */
const go = (t: number, at: number) => seg(t, at + GO, at + GO + SLIDE);

/** screens in a row: each slides in over the last after its tap (`at`); only the ones on show are drawn */
const Flow: React.FC<{ t: number; at: number[]; screens: ((s: Style) => React.ReactNode)[] }> = ({ t, at, screens }) => (
  <>
    {screens.map((draw, i) => {
      const inK = i === 0 ? 1 : go(t, at[i - 1]), outK = i < at.length ? go(t, at[i]) : 0;
      if (inK <= 0 || outK >= 1) return null;
      return <React.Fragment key={i}>{draw({ style: { ...(outK > 0 ? slide(outK).from : i ? slide(inK).to : {}), zIndex: i + 1 } })}</React.Fragment>;
    })}
  </>
);

/** the wide button at the bottom of most screens */
const Cta: React.FC<{ t: number; at: number; y?: number }> = ({ t, at, y = 736 }) => <Tap x={16} y={y} w={328} h={48} k={pressed(t, at)} dark />;

/* ---------------- shared screens ---------------- */

/** Auto EMI tenure, stepped up by `plus` taps; `agree`: undefined = ticked from the start, else the tick's time */
const Tenure: React.FC<Style & { t: number; plus?: number[]; agree?: number; next?: number; calc?: number; children?: React.ReactNode }> = ({ t, plus = [], agree, next = 99, calc = 99, style, children }) => {
  const frames = [F.ten3, F.ten4, F.ten5, F.ten6];
  const steps = plus.reduce((n, a) => n + seg(t, a + 0.08, a + 0.45, ease.out), 0);
  const on = agree === undefined ? 1 : seg(t, agree + 0.05, agree + 0.2, ease.out);
  return (
    <Page img={F.ten3} style={style}>
      {plus.map((a, i) => t > a + 0.08 && (
        <Crop key={i} img={frames[i + 1]} x={48} y={312} w={264} h={46} style={{ opacity: seg(t, a + 0.08, a + 0.22, ease.out) }} />
      ))}
      {/* the bar, filling smoothly between the frames' lengths (7 at 3 EMIs, 83.7 at 6) */}
      <Patch x={55} y={373} w={Math.max(7, (steps / 9) * 251)} h={4} r={2} color="#0e9f6e" />
      {on < 1 && <Crop img={F.tenOff} x={0} y={664} w={W} h={136} style={{ opacity: 1 }} />}
      {on > 0 && on < 1 && <Crop img={F.ten3} x={0} y={664} w={W} h={136} style={{ opacity: on }} />}
      {plus.map((a, i) => <Tap key={i} x={276} y={319} w={30} h={30} k={pressed(t, a)} />)}
      <Tap x={108} y={398} w={138} h={28} k={pressed(t, calc)} />
      {agree !== undefined && <Tap x={30} y={674} w={16} h={16} r={4} k={pressed(t, agree)} />}
      <Cta t={t} at={next} />
      {children}
    </Page>
  );
};

/** the activated virtual card, its sparks popping out from behind it at `pop` */
const Activated: React.FC<Style & { t: number; pop: number; later: number }> = ({ t, pop, later, style }) => (
  <Page img={F.activated} style={style}>
    <Pop img={F.activated} box={[0, 142, 112, 90]} o={[56, 74]} bg={PAGE} t={t} at={pop} from={0.4}
      clip="polygon(0px 0px, 112px 0px, 112px 42px, 26px 54px, 25px 90px, 0px 90px)" />
    <Pop img={F.activated} box={[270, 272, 90, 94]} o={[54, 40]} bg={PAGE} t={t} at={pop + 0.12} from={0.4}
      clip="polygon(62px 0px, 90px 0px, 90px 94px, 0px 94px, 0px 60px, 50px 53px, 64px 44px)" />
    <Tap x={16} y={736} w={328} h={48} k={pressed(t, later)} />
  </Page>
);

/** Congratulations: the trophy springs up at `pop` and a small party popper goes off out of the cup */
const Approved: React.FC<Style & { t: number; pop: number; next: number }> = ({ t, pop, next, style }) => (
  <Page img={F.approved} style={style}>
    <Bounce img={F.approved} box={[112, 206, 136, 172]} bg={PAGE} u={t - pop} o={[66, 166]} rock={7} />
    <Confetti x={180} y={226} u={t - pop - 0.2} />
    <Cta t={t} at={next} />
  </Page>
);

/** Card is on its way: the badge springs in turning, then its tick draws itself */
const OnWay: React.FC<Style & { t: number; pop: number; tap: number }> = ({ t, pop, tap, style }) => {
  const u = t - pop, draw = seg(u, 0.3, 0.65, ease.out);
  return (
    <Page img={F.onWay} style={style}>
      {u < 1.5 && (
        <>
          <Patch x={126} y={112} w={108} h={108} color="#ff6000" />
          <div style={{ position: 'absolute', left: 126, top: 112, width: 108, height: 108, transformOrigin: '53.5px 54.5px', transform: `rotate(${-70 * Math.exp(-5 * Math.max(0, u))}deg) scale(${spring(u)})` }}>
            <Crop img={F.onWay} x={126} y={112} w={108} h={108} at={[0, 0]} />
            <Patch x={36} y={38} w={38} h={30} color="#ff6000" />
          </div>
          {draw > 0 && (
            <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
              <path d="M166.2 166.4L175.3 175.4L194.9 155.4" pathLength={1} fill="none" stroke="#f8f9fa" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - draw} />
            </svg>
          )}
        </>
      )}
      <Tap x={26} y={726} w={308} h={48} k={pressed(t, tap)} dark />
    </Page>
  );
};

/** Aadhaar verified: the card springs up, the shield stamps on to its corner with a few sparks */
const SHIELD = 'path("M31.5 7L54 11V27C54 43 45 56 31.5 61C18 56 9 43 9 27V11Z")';
const Verified: React.FC<Style & { t: number; pop: number }> = ({ t, pop, style }) => {
  const u = t - pop, s = u - 0.28;
  return (
    <Page img={F.aadhaarOk} style={style}>
      {u < 1.9 && (
        <>
          <Patch x={92} y={278} w={176} h={128} color={PAGE} />
          {u > 0 && (
            <div style={{ position: 'absolute', left: 92, top: 278, width: 176, height: 128, transformOrigin: '88px 100px', transform: `translateY(${18 * Math.exp(-7 * u)}px) scale(${0.5 + 0.5 * spring(u)})`, opacity: Math.min(1, u / 0.08) }}>
              <Crop img={F.aadhaarOk} x={92} y={278} w={176} h={128} at={[0, 0]} />
              {/* the card's corner, drawn where the shield covers it in the frame */}
              <Patch x={122} y={6} w={50} h={29} color={PAGE} />
              <Patch x={122} y={35} w={45} h={29} color="#f4f4f4" style={{ borderRadius: '0 6px 0 0', boxShadow: '1.5px 0 1px #b8c2e6' }} />
            </div>
          )}
          {s > 0 && (
            <div style={{ position: 'absolute', left: 206, top: 279, width: 63, height: 68, clipPath: SHIELD, transformOrigin: '31.5px 33px', transform: `rotate(${-24 * Math.exp(-6 * s)}deg) scale(${spring(s)})` }}>
              <Crop img={F.aadhaarOk} x={206} y={279} w={63} h={68} at={[0, 0]} />
            </div>
          )}
          <Sparks x={237.5} y={312} r={34} u={s - 0.12} angles={[-165, -125, -85, -45, -5, 35]} />
        </>
      )}
    </Page>
  );
};

/* ---------------- 1. the solution ---------------- */
// ends on card home as it lands, before any scroll (hers, 2026-12-22)
const T1 = { apply: 1.3, next: 4.1, plus: [5.5, 6.1, 6.7], tenure: 7.7, activate: 10.1, later: 12.4 };
export const Solution: React.FC<ClipProps> = (p) => {
  const t = useT(), T = T1;
  return (
    <EmiPhone p={p}>
      <Flow t={t} at={[T.apply, T.next, T.tenure, T.activate, T.later]} screens={[
        (s) => <Page img={F.landing} {...s}><Cta t={t} at={T.apply} /></Page>,
        (s) => <Approved t={t} pop={T.apply + 0.55} next={T.next} {...s} />,
        (s) => <Tenure t={t} plus={T.plus} next={T.tenure} {...s} />,
        (s) => <OnWay t={t} pop={T.tenure + 0.6} tap={T.activate} {...s} />,
        (s) => <Activated t={t} pop={T.activate + 0.8} later={T.later} {...s} />,
        (s) => <Page img={F.homeNew} {...s} />,
      ]} />
    </EmiPhone>
  );
};

/* ---------------- 2. onboarding ---------------- */
const T2 = {
  aadhaar: 1.1, ok: 3.2, job: 4.7, jobNext: 6.4, parents: [7.4, 7.8, 8.2], parentsNext: 9.1, email: [10.1, 10.9], emailNext: 11.4,
  address: 12.7, addressNext: 13.5, kyc: 15.4, name: 16.6, nameNext: 17.6, tenure: 19.4,
};
export const Onboarding: React.FC<ClipProps> = (p) => {
  const t = useT(), T = T2;
  const fill = (at: number, d = 0.15) => seg(t, at, at + d, ease.out);
  return (
    <EmiPhone p={p}>
      <Flow t={t} at={[T.aadhaar, T.ok, T.jobNext, T.parentsNext, T.emailNext, T.addressNext, T.kyc, T.nameNext, T.tenure]} screens={[
        (s) => (
          <Page img={F.landing} {...s}>
            <Sheet img={F.aadhaar} h={479} k={1}><Tap x={16} y={415} w={328} h={48} k={pressed(t, T.aadhaar)} dark /></Sheet>
          </Page>
        ),
        (s) => <Verified t={t} pop={T.aadhaar + 0.6} {...s} />,
        (s) => (
          <Page img={F.job} {...s}>
            <Crop img={F.jobF} x={18} y={274} w={93} h={48} style={{ opacity: fill(T.job + 0.08) }} />
            <Typed img={F.jobF} x={32} y={380} w={76} letters={10} k={seg(t, T.job + 0.4, T.job + 0.8, ease.linear)} />
            <Typed img={F.jobF} x={32} y={472} w={64} letters={8} k={seg(t, T.job + 0.9, T.job + 1.25, ease.linear)} />
            <Tap x={20} y={276} w={89} h={44} k={pressed(t, T.job)} />
            <Cta t={t} at={T.jobNext} />
          </Page>
        ),
        (s) => (
          <Page img={F.parents} {...s}>
            {/* her names (2026-12-22), not the frame's */}
            {([['Sanjay', 284], ['Kumar', 344], ['Anita Kumar', 436]] as const).map(([name, y], i) => <TypedText key={y} x={32} y={y} text={name} k={seg(t, T.parents[i], T.parents[i] + 0.35, ease.linear)} />)}
            <Cta t={t} at={T.parentsNext} />
          </Page>
        ),
        (s) => (
          <Page img={F.email} {...s}>
            <Typed img={F.emailF} x={32} y={284} w={140} letters={17} k={seg(t, T.email[0], T.email[1], ease.linear)} />
            <Cta t={t} at={T.emailNext} />
          </Page>
        ),
        (s) => (
          <Page img={F.address} {...s}>
            <Crop img={F.addressF} x={18} y={295} w={324} h={98} style={{ opacity: fill(T.address + 0.08) }} />
            <Tap x={20} y={297} w={320} h={94} k={pressed(t, T.address)} />
            <Cta t={t} at={T.addressNext} />
          </Page>
        ),
        (s) => <Page img={F.vkyc} {...s}><Cta t={t} at={T.kyc} y={688} /></Page>,
        (s) => (
          <Page img={F.name} {...s}>
            <Crop img={F.nameF} x={116} y={515} w={121} h={44} style={{ opacity: fill(T.name + 0.08) }} />
            <Crop img={F.nameF} x={120} y={300} w={120} h={34} style={{ opacity: seg(t, T.name + 0.2, T.name + 0.55, ease.out) }} />
            <Tap x={118} y={517} w={117} h={40} k={pressed(t, T.name)} />
            <Cta t={t} at={T.nameNext} />
          </Page>
        ),
        (s) => <Tenure t={t} next={T.tenure} {...s} />,
        (s) => <Page img={F.tick} {...s}><Pop img={F.tick} box={[95, 301, 171, 171]} bg="#f0f3f5" t={t} at={T.tenure + 0.75} /></Page>,
      ]} />
    </EmiPhone>
  );
};

/* ---------------- 3. card home ---------------- */
const T3 = { scroll: [[1.3, 2.7, 262], [3.9, 5.3, 626], [6.5, 7.8, 999]] };
export const CardHome: React.FC<ClipProps> = (p) => {
  const t = useT();
  const y = keys(t, [[0, 0], ...T3.scroll.flatMap(([a, b, to], i): [number, number][] => [[a, i ? T3.scroll[i - 1][2] : 0], [b, to]])]);
  return <EmiPhone p={p}><Page img={F.home} y={y} /></EmiPhone>;
};

/* ---------------- 4. bills ---------------- */
// it scrolls to Bills and pays from there (hers, 2026-12-22); 598 stops between two sections
const T4 = { scroll: [0.8, 2.1], pay: 2.9, all: 5.4, own: 7.8, type: [8.7, 8.95, 9.2, 9.45, 9.7], coins: 10.2, bill: 12.3, done: 14.4 };
const DIGITS = [2, 20, 200, 2000, 20000];
/** Repayment, built from the three frames' cards so the green coin line and the cards under it move with the choice */
const Repay: React.FC<Style & { t: number }> = ({ t, style }) => {
  const T = T4, sw = (at: number) => seg(t, at + 0.08, at + 0.43);
  const a = sw(T.all), o = sw(T.own), b = sw(T.bill);
  const k0 = 1 - a + b, k1 = a - o, k2 = o - b;                          // how chosen each option is
  const coins = seg(t, T.coins, T.coins + 0.35) * (1 - b);               // the custom amount's line
  const y1 = 241 + 32 * k0, y2 = y1 + 76 + 35 * k1, y3 = y2 + 64 + 54 * k2 + 54 * coins;
  const typed = T.type.filter((x) => t >= x).length;
  const line = (img: typeof F.payBill, from: number, h: number, y: number, k: number) => k > 0 && (
    <div style={{ position: 'absolute', left: 20, top: y, width: 320, height: h * k, overflow: 'hidden' }}>
      <Crop img={img} x={20} y={from} w={320} h={h} at={[0, 0]} />
    </div>
  );
  return (
    <AbsoluteFill style={{ background: PAGE, overflow: 'hidden', ...style }}>
      <Crop img={F.payBill} x={0} y={0} w={W} h={142} />
      <Crop img={F.payAll} x={20} y={158} w={320} h={67} />
      <Crop img={F.payBill} x={20} y={158} w={320} h={64} style={{ opacity: k0 }} />
      {line(F.payBill, 222, 35, 222, k0)}

      <Crop img={F.payBill} x={20} y={273} w={320} h={60} at={[20, y1]} />
      <Crop img={F.payAll} x={20} y={241} w={320} h={57} at={[20, y1]} style={{ opacity: k1 }} />
      {line(F.payAll, 298, 38, y1 + 57, k1)}

      <Crop img={F.payBill} x={20} y={349} w={320} h={44} at={[20, y2]} style={{ opacity: k2 > 0.5 ? 0 : 1 }} />
      {k2 > 0 && (
        <>
          <div style={{ position: 'absolute', left: 20, top: y2, width: 320, height: 44 + 12 * k2, overflow: 'hidden', opacity: Math.min(1, k2 * 2) }}>
            <Crop img={F.payOwn} x={20} y={317} w={320} h={56} at={[0, 0]} />
            <Patch x={225} y={15} w={76} h={26} color="#f8f9fa" />
            <Text x={232} y={18} w={70} size={14}>
              {typed ? rupees(DIGITS[typed - 1]) : '₹'}
              <span style={{ display: 'inline-block', width: 1.5, height: 14, marginLeft: 4, verticalAlign: -2, background: '#ff9800' }} />
            </Text>
          </div>
          <Crop img={F.payOwn} x={20} y={381} w={320} h={36} at={[20, y2 + 64]} style={{ opacity: Math.max(0, k2 * 2 - 1) }} />
          {line(F.payOwnF, 431, 38, y2 + 114, coins)}
        </>
      )}

      <Crop img={F.payBill} x={0} y={411} w={W} h={110} at={[0, y3 - 2]} />

      <Crop img={F.payBill} x={0} y={720} w={W} h={80} />
      <Crop img={F.payAll} x={0} y={720} w={W} h={80} style={{ opacity: t > T.bill ? 0 : a }} />
      <div style={{ position: 'absolute', inset: 0, opacity: k2 }}>
        {typed === 0 ? <Crop img={F.payOwn} x={0} y={720} w={W} h={80} /> : (
          <>
            <Patch x={0} y={720} w={W} h={80} color="#fff" />
            <Patch x={16} y={736} w={329} h={48} color={INK} />
            <Text x={36} y={750} w={289} size={14} weight={700} color="#f1f5f9" align="center">Pay {rupees(DIGITS[typed - 1])}</Text>
          </>
        )}
      </div>
      <Tap x={20} y={y1} w={320} h={60} k={pressed(t, T.all)} />
      <Tap x={20} y={y2} w={320} h={44} k={pressed(t, T.own)} />
      <Tap x={20} y={158} w={320} h={67} k={pressed(t, T.bill)} />
      <Cta t={t} at={T.done} />
    </AbsoluteFill>
  );
};
export const Bills: React.FC<ClipProps> = (p) => {
  const t = useT();
  return (
    <EmiPhone p={p}>
      <Flow t={t} at={[T4.pay]} screens={[
        (s) => <Page img={F.homeBill} y={598 * seg(t, T4.scroll[0], T4.scroll[1])} {...s}><Tap x={242} y={1058} w={86} h={32} k={pressed(t, T4.pay)} dark /></Page>,
        (s) => <Repay t={t} {...s} />,
      ]} />
    </EmiPhone>
  );
};

/* ---------------- 5. EMIs ---------------- */
const T5 = { april: 1.2, scroll: [2.8, 3.8], fourth: 5.1, sheet: [5.25, 5.95] };
export const Emis: React.FC<ClipProps> = (p) => {
  const t = useT(), T = T5;
  return (
    <EmiPhone p={p}>
      <Flow t={t} at={[T.april]} screens={[
        (s) => <Page img={F.emis} {...s}><Tap x={20} y={446} w={320} h={104} k={pressed(t, T.april)} /></Page>,
        (s) => (
          <AbsoluteFill {...s}>
            <Page img={F.april} y={96 * seg(t, T.scroll[0], T.scroll[1])} pin={142}>
              <Tap x={20} y={659} w={320} h={44} k={pressed(t, T.fourth)} />
            </Page>
            <Sheet img={F.inst} from={424} h={376} k={seg(t, T.sheet[0], T.sheet[1], ease.out)} />
          </AbsoluteFill>
        ),
      ]} />
    </EmiPhone>
  );
};

/* ---------------- 6. decision 02: the stepper ---------------- */
const T6 = { plus: [1.5, 2.8, 4.1], agree: 5.8, next: 7.2 };
export const Stepper: React.FC<ClipProps> = (p) => {
  const t = useT();
  return <EmiPhone p={p}><Tenure t={t} {...T6} /></EmiPhone>;
};

/* ---------------- 7. decision 02: the calculator ---------------- */
const T7 = { open: 1.0, sheet: [1.15, 1.85], drag1: [3.2, 4.5], drag2: [6.2, 8.1] };
const emiOf = (n: number) => (n < 1000 ? n : (n * 0.02) / (1 - 1.02 ** -3)); // 3 EMIs at 2% a month
export const Calculator: React.FC<ClipProps> = (p) => {
  const t = useT(), T = T7;
  const raw = keys(t, [[0, 999], [T.drag1[0], 999], [T.drag1[1], 6000], [T.drag2[0], 6000], [T.drag2[1], 60000]]);
  const spend = raw === 999 || raw === 6000 || raw === 60000 ? raw : Math.max(999, Math.round(raw / 100) * 100);
  const x = ((raw - 999) / (100000 - 999)) * 268; // the handle's travel: ₹999 to ₹1,00,000 over the track
  // the rules change as it passes ₹1,000 and ₹10,000
  // (words switch at once: fading one into the other put them on top of each other)
  const k = raw >= 1000 ? 1 : 0, m = raw >= 10000 ? 1 : 0;
  return (
    <EmiPhone p={p}>
      <Tenure t={t} calc={T.open}>
        <Sheet img={F.c999} h={520} k={seg(t, T.sheet[0], T.sheet[1], ease.out)}>
          <Crop img={F.c6} x={0} y={72} w={200} h={30} style={{ opacity: k }} />
          <Patch x={240} y={86} w={104} h={40} color={PAGE} />
          <Text x={240} y={89} w={100} size={24} weight={700} ls={-1} align="right">{rupees(emiOf(spend))}</Text>
          <Patch x={230} y={176} w={98} h={30} color="#fff" />
          <Text x={228} y={179} w={96} size={18} weight={600} align="right">{rupees(spend)}</Text>
          {/* the slider, redrawn so it can move */}
          <Patch x={32} y={254} w={296} h={28} color="#fff" />
          <Patch x={36} y={264} w={288} h={6} r={3} color="#e1e7ea" />
          <Patch x={36} y={264} w={x + 10} h={6} r={3} color="#3f83f8" />
          <div style={{ position: 'absolute', left: 36 + x, top: 257, width: 20, height: 20, borderRadius: 10, background: '#fff', border: '2px solid #3f83f8', boxSizing: 'border-box', boxShadow: '0 1px 3px #0000002e' }}>
            <div style={{ position: 'absolute', left: 5, top: 5, width: 6, height: 6, borderRadius: 3, background: '#3f83f8' }} />
          </div>
          {/* the 3 EMIs note on one line (hers, 2026-12-22), so the card stays the height it has at ₹999 */}
          {k > 0 && (
            <>
              <Crop img={F.c6} x={0} y={314} w={W} h={80} />
              <Patch x={32} y={398} w={296} h={32} color="#fff" />
              <Crop img={F.c6} x={34} y={401} w={23} h={24} />
              <Text x={60} y={404} w={270} size={12} weight={500} color="#1976d2">Max 3 EMIs allowed on spends below ₹10,000</Text>
            </>
          )}
          <Crop img={F.c60} x={0} y={300} w={W} h={220} style={{ opacity: m }} />
        </Sheet>
      </Tenure>
    </EmiPhone>
  );
};

/* ---------------- 8. decision 03: the card is on its way ---------------- */
const T8 = { activate: 1.2, roll: [3.0, 4.1], agree: 5.4, confirm: 6.7 };
/** the bill date's wheel, one step from 15th to 20th; the words after the day show only on the picked one */
const DateWheel: React.FC<{ k: number }> = ({ k }) => (
  <>
    <Patch x={40} y={290} w={222} h={49} color={PAGE} /><Patch x={262} y={290} w={60} h={49} color={PAGE} />
    <Patch x={61} y={342} w={206} h={69} color={PAGE} /><Patch x={40} y={414} w={280} h={60} color={PAGE} />
    {['10th', '15th', '20th', '25th'].map((d, i) => {
      const at = i - 1 - k, on = Math.max(0, 1 - Math.abs(at)); // slots from the picked one
      const y = keys(at, [[-2, 262], [-1, 312], [0, 368], [1, 440], [2, 490]], ease.linear);
      const mix = (a: number, b: number) => Math.round(a + (b - a) * on);
      return (
        <div key={d} style={{
          position: 'absolute', left: 64 + 16 * (1 - on), top: y - 17, width: 200, height: 34, display: 'flex', justifyContent: 'center', alignItems: 'center',
          font: '700 24px/34px "Noto Sans", sans-serif', letterSpacing: -on, whiteSpace: 'nowrap', transform: `scale(${(16 + 8 * on) / 24})`,
          color: `rgb(${mix(173, 9)} ${mix(181, 14)} ${mix(189, 29)})`, opacity: 1 - Math.max(0, Math.abs(at) - 1),
        }}>
          <span style={{ background: PAGE }}>{d}</span>
          <span style={{ display: 'inline-block', overflow: 'hidden', maxWidth: 160 * on, opacity: Math.max(0, on * 4 - 3), whiteSpace: 'pre' }}> of the month</span>
        </div>
      );
    })}
    <Crop img={F.date} x={84} y={385} w={161} h={18} style={{ opacity: Math.max(0, 1 - k * 3) }} />
    <Crop img={F.dateF} x={84} y={385} w={161} h={18} style={{ opacity: Math.max(0, k * 3 - 2) }} />
  </>
);
export const OnItsWay: React.FC<ClipProps> = (p) => {
  const t = useT(), T = T8;
  const on = seg(t, T.agree + 0.05, T.agree + 0.2, ease.out);
  return (
    <EmiPhone p={p}>
      <Flow t={t} at={[T.activate]} screens={[
        (s) => <Page img={F.onWay} {...s}><Tap x={26} y={726} w={308} h={48} k={pressed(t, T.activate)} dark /></Page>,
        (s) => (
          <Page img={F.date} {...s}>
            <DateWheel k={seg(t, T.roll[0], T.roll[1])} />
            <Crop img={F.dateF} x={0} y={625} w={W} h={175} style={{ opacity: on }} />
            <Tap x={20} y={641} w={24} h={24} k={pressed(t, T.agree)} />
            <Cta t={t} at={T.confirm} />
          </Page>
        ),
      ]} />
    </EmiPhone>
  );
};

/* ---------------- 9. decision 03: activated ---------------- */
const T9 = { digits: [0.8, 1.1, 1.4, 1.75, 2.05, 2.35], submit: 3.1, later: 6.2 };
const KEYS = [[65, 598], [65, 662], [180, 534], [295, 662], [65, 534], [295, 598]]; // 4 7 2 9 1 6
export const CardActivated: React.FC<ClipProps> = (p) => {
  const t = useT(), T = T9;
  return (
    <EmiPhone p={p}>
      <Flow t={t} at={[T.submit, T.later]} screens={[
        (s) => (
          <Page img={F.otp} {...s}>
            {T.digits.map((a, i) => t >= a + 0.05 && <Crop key={i} img={F.otpF} x={29 + 51 * i} y={220} w={47} h={58} />)}
            {t >= T.digits[5] + 0.05 && <Crop img={F.otpF} x={0} y={414} w={W} h={80} style={{ opacity: seg(t, T.digits[5] + 0.05, T.digits[5] + 0.25, ease.out) }} />}
            {T.digits.map((a, i) => <Tap key={i} x={KEYS[i][0] - 28} y={KEYS[i][1] - 28} w={56} h={56} r={28} k={pressed(t, a)} />)}
            <Cta t={t} at={T.submit} y={430} />
          </Page>
        ),
        (s) => <Activated t={t} pop={T.submit + 0.8} later={T.later} {...s} />,
        (s) => <Page img={F.homeNew} {...s} />,
      ]} />
    </EmiPhone>
  );
};

/* ---------------- 10. decision 04: closing early ---------------- */
const T10 = { scroll: [0.7, 2.0], close: 2.6, strike: [4.3, 4.7], coins: [5.4, 5.8], again: 7.2, sheet: [7.35, 7.95], sure: 9.4 };
export const Foreclose: React.FC<ClipProps> = (p) => {
  const t = useT(), T = T10;
  const strike = seg(t, T.strike[0], T.strike[1]), zero = seg(t, T.strike[1], T.strike[1] + 0.25, ease.out);
  const coins = seg(t, T.coins[0], T.coins[1]);
  const aside = 26 * (1 - seg(t, T.strike[0] - 0.4, T.strike[0])); // it starts in the amounts' column, then makes room for the ₹0
  return (
    <EmiPhone p={p}>
      <Flow t={t} at={[T.close, T.sure]} screens={[
        (s) => (
          <Page img={F.april} y={221 * seg(t, T.scroll[0], T.scroll[1])} pin={142} {...s}>
            <Tap x={16} y={957} w={328} h={48} k={pressed(t, T.close)} dark />
          </Page>
        ),
        (s) => (
          <AbsoluteFill {...s}>
            <Page img={F.summary}>
              {/* the interest starts as an amount like the others, then is crossed out and becomes ₹0 */}
              {zero < 1 && (
                <>
                  <Patch x={264} y={530} w={66} h={24} color="#fff" />
                  <div style={{ position: 'absolute', left: 0, top: 0, opacity: 1 }}>
                    <Text x={228 + aside} y={532} w={74.6} size={14} color={`rgb(${173 - 164 * (1 - strike)} ${181 - 167 * (1 - strike)} ${189 - 160 * (1 - strike)})`} align="right">₹622</Text>
                    <Patch x={270 + aside} y={542} w={33 * strike} h={1} color="#adb5bd" />
                  </div>
                  <Crop img={F.summary} x={308} y={530} w={22} h={24} style={{ opacity: zero }} />
                </>
              )}
              {coins < 1 && (
                <>
                  <Patch x={0} y={682} w={W} h={38} color={PAGE} />
                  <div style={{ position: 'absolute', left: 0, top: 682, width: W, height: 38, overflow: 'hidden' }}>
                    <Crop img={F.summary} x={0} y={682} w={W} h={38} at={[0, 38 * (1 - coins)]} />
                  </div>
                </>
              )}
              <Cta t={t} at={T.again} />
            </Page>
            <Sheet img={F.sure} from={542} h={258} k={seg(t, T.sheet[0], T.sheet[1], ease.out)}>
              <Tap x={15} y={194} w={160} h={48} k={pressed(t, T.sure)} />
            </Sheet>
          </AbsoluteFill>
        ),
        (s) => <Page img={F.done} {...s}><Pop img={F.done} box={[272, 134, 48, 48]} bg="#fff" t={t} at={T.sure + 0.8} /></Page>,
      ]} />
    </EmiPhone>
  );
};

/* ---------------- the five edge screens ---------------- */
export const STILLS = ['vkyc-failed', 'aadhaar-expired', 'left', 'bill-pending', 'too-close'] as const;
export const EdgeStill: React.FC<ClipProps & { screen: (typeof STILLS)[number] }> = ({ screen, ...p }) => (
  <EmiPhone p={p}>
    {screen === 'vkyc-failed' && <Page img={F.vkyc}><Sheet img={f('vkyc-failed', 343)} h={343} k={1} /></Page>}
    {screen === 'aadhaar-expired' && <Page img={F.landing}><Sheet img={f('aadhaar-expired', 349)} h={349} k={1} /></Page>}
    {screen === 'left' && <Page img={F.vkyc}><Sheet img={f('left')} from={382} h={H - 382} k={1} /></Page>}
    {screen === 'bill-pending' && <Page img={f('bill-pending')} />}
    {screen === 'too-close' && <Page img={f('too-close')} />}
  </EmiPhone>
);
