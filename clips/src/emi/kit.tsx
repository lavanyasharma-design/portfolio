/**
 * EMI Card's clip kit (2026-12-22): an Android phone at her frames' size (360 x 800, no status bar in them),
 * bottom sheets over a dimmed screen, long pages that scroll, a pop for ticks and sparks, and live Noto Sans
 * text for the numbers that change. Crops, patches and slides come from FCI's kit (src/fci/kit.tsx).
 * Frames: exported 2x from the copies in the EMI Figma file (page 40000056:107) to public/emi/; the states her
 * frames don't have (empty fields, nothing picked, 4 / 5 / 6 EMIs, unticked boxes) were made on clones there.
 */
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { PHONE_SHADOW, VARIANTS } from '../phone/engine';
import { Crop, Patch, useAsync, type Frame } from '../fci/kit';
import type { ClipProps } from '../phone/schema';

export const W = 360, H = 800;
const R = 30, BEZEL = 9;
const DEVICE = { w: W + 2 * BEZEL, h: H + 2 * BEZEL };
export const INK = '#090e1d', PAGE = '#f2f5f9';
export const DIM = 0.8; // her sheets' scrim: INK at 80%

export const f = (name: string, h = H): Frame => ({ src: staticFile(`emi/${name}.png`), w: W, h });
/** the second a contact sheet wants (Peek.tsx); null in a clip, which runs on its own clock */
export const AtSecond = React.createContext<number | null>(null);
export const useT = () => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return React.useContext(AtSecond) ?? t;
};

/** a clip opened `skip` seconds in, so its first tap comes about 0.6s after it starts: sitting still for longer
 * read as not having begun (hers, 2026-12-22). The times in the T tables and contact sheets don't change */
export const opened = (Clip: React.FC<ClipProps>, skip: number): React.FC<ClipProps> => function Opened(p) {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return <AtSecond.Provider value={t + skip}><Clip {...p} /></AtSecond.Provider>;
};

/** the phone, whole and still, centred in its panel */
export const EmiPhone: React.FC<{ p: ClipProps; children: React.ReactNode }> = ({ p, children }) => {
  useAsync(async () => {
    // the rupee sign lives in another part of the font: ask for both
    await Promise.all(['400', '500', '600', '700'].map((w) => document.fonts.load(`${w} 16px "Noto Sans"`, '₹0a')));
    return true;
  }, 'loading Noto Sans');
  const v = VARIANTS[p.variant];
  const s = (v.h * v.fill) / DEVICE.h;
  return (
    <AbsoluteFill style={{ background: p.background, overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', left: 0, top: 0, width: DEVICE.w, height: DEVICE.h, transformOrigin: '0 0',
        transform: `translate(${(v.w - DEVICE.w * s) / 2}px, ${(v.h - DEVICE.h * s) / 2}px) scale(${s})`,
        borderRadius: R + BEZEL, background: '#121212', boxShadow: PHONE_SHADOW,
      }}>
        <div style={{ position: 'absolute', left: BEZEL, top: BEZEL, width: W, height: H, borderRadius: R, overflow: 'hidden', background: '#121212', isolation: 'isolate' }}>
          {children}
        </div>
        <div style={{ position: 'absolute', left: BEZEL + W / 2 - 9, top: BEZEL + 11, width: 18, height: 18, borderRadius: 9, background: '#0b0b0b', zIndex: 10 }} />
      </div>
    </AbsoluteFill>
  );
};

/** a page, longer than the screen or not, scrolled by `y`; the first `pin` px stay put */
export const Page: React.FC<{ img: Frame; y?: number; pin?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ img, y = 0, pin = 0, style, children }) => (
  <AbsoluteFill style={{ overflow: 'hidden', background: PAGE, ...style }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: img.h, transform: `translateY(${-y}px)` }}>
      <Img src={img.src} style={{ position: 'absolute', left: 0, top: 0, width: img.w, height: img.h, maxWidth: 'none' }} />
      {children}
    </div>
    {pin > 0 && y > 0 && <Crop img={img} x={0} y={0} w={W} h={pin} />}
  </AbsoluteFill>
);

/** a tap: her light press; on the dark buttons a dark wash can't show, so those lighten instead */
export const Tap: React.FC<{ x: number; y: number; w: number; h: number; r?: number; k: number; dark?: boolean }> = ({ x, y, w, h, r = 0, k, dark }) => (
  <Patch x={x} y={y} w={w} h={h} r={r} color={dark ? '#fff' : '#000'} style={{ opacity: (dark ? 0.2 : 0.12) * k, zIndex: 5 }} />
);

/** a bottom sheet: the screen under it dims, the sheet (the frame from `from` down) rises; k 0..1 */
export const Sheet: React.FC<{ img: Frame; from?: number; h: number; k: number; children?: React.ReactNode }> = ({ img, from = 0, h, k, children }) => (k <= 0 ? null : (
  <>
    <Patch x={0} y={0} w={W} h={H} color={INK} style={{ opacity: DIM * k, zIndex: 6 }} />
    <div style={{ position: 'absolute', left: 0, top: H - h, width: W, height: h, transform: `translateY(${(1 - k) * h}px)`, zIndex: 7, overflow: 'hidden' }}>
      <Crop img={img} x={0} y={from} w={W} h={h} at={[0, 0]} />
      {children}
    </div>
  </>
));

/** a flat-ground part of the frame popping in: covered, then grown from `o` (its centre by default); `clip` for odd shapes */
export const Pop: React.FC<{ img: Frame; box: [number, number, number, number]; bg: string; t: number; at: number; o?: [number, number]; clip?: string; from?: number }> = ({ img, box: [x, y, w, h], bg, t, at, o = [w / 2, h / 2], clip, from = 0 }) => {
  const u = (t - at) / 0.45;
  if (u >= 1) return null;
  const s = u <= 0 ? 0 : u < 0.65 ? 1.1 * (1 - (1 - u / 0.65) ** 3) : 1.1 - 0.1 * ((u - 0.65) / 0.35);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h }}>
      <Patch x={0} y={0} w={w} h={h} color={bg} style={{ clipPath: clip }} />
      {u > 0 && (
        <div style={{ position: 'absolute', inset: 0, transformOrigin: `${o[0]}px ${o[1]}px`, transform: `scale(${from + (1 - from) * s})`, opacity: Math.min(1, u * 5), clipPath: clip }}>
          <Crop img={img} x={x} y={y} w={w} h={h} at={[0, 0]} />
        </div>
      )}
    </div>
  );
};

/** live text in her type (Noto Sans, line height 1.4), in a Figma text box */
export const Text: React.FC<{
  x: number; y: number; w: number; size: number; weight?: number; color?: string; ls?: number;
  align?: 'left' | 'center' | 'right'; style?: React.CSSProperties; children: React.ReactNode;
}> = ({ x, y, w, size, weight = 400, color = INK, ls = 0, align = 'left', style, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, font: `${weight} ${size}px/1.4 "Noto Sans", sans-serif`, letterSpacing: ls, color, textAlign: align, whiteSpace: 'nowrap', ...style }}>{children}</div>
);

/** 20805 → ₹20,805; 150000 → ₹1,50,000 */
export const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** a word typed into an empty field: the filled frame's text wiped in, letter by letter */
export const Typed: React.FC<{ img: Frame; x: number; y: number; w: number; h?: number; letters: number; k: number }> = ({ img, x, y, w, h = 20, letters, k }) => {
  const n = Math.floor(k * letters + 0.001) / letters;
  return n <= 0 ? null : <Crop img={img} x={x} y={y} w={w * n} h={h} />;
};
/** live text typed into an empty field (names her frames don't have) */
export const TypedText: React.FC<{ x: number; y: number; text: string; k: number }> = ({ x, y, text, k }) => (
  <Text x={x} y={y} w={280} size={14} weight={600} color="#212529">{text.slice(0, Math.floor(k * text.length + 0.001))}</Text>
);

/* ---------- small celebrations (hers, 2026-12-22: the trophy, the tick and the Aadhaar card move, with delight) ---------- */

/** 0 to 1 with a springy overshoot, settled after about a second */
export const spring = (u: number) => (u <= 0 ? 0 : 1 - Math.exp(-6.5 * u) * Math.cos(11 * u));

/** a part of a flat-ground frame springing up from `o`, rocking by `rock` degrees as it settles */
export const Bounce: React.FC<{ img: Frame; box: [number, number, number, number]; bg: string; u: number; o: [number, number]; rock?: number; clip?: string }> = ({ img, box: [x, y, w, h], bg, u, o, rock = 0, clip }) => (u > 1.5 ? null : (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h }}>
    <Patch x={0} y={0} w={w} h={h} color={bg} style={{ clipPath: clip }} />
    {u > 0 && (
      <div style={{ position: 'absolute', inset: 0, clipPath: clip, transformOrigin: `${o[0]}px ${o[1]}px`, transform: `rotate(${rock * Math.exp(-4 * u) * Math.sin(11 * u)}deg) scale(${spring(u)})` }}>
        <Crop img={img} x={x} y={y} w={w} h={h} at={[0, 0]} />
      </div>
    )}
  </div>
));

const PAPER = ['#ff6000', '#7c3aed', '#facc15', '#0f766e', '#ef4444', '#3b82f6'];
const rnd = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
/** a small party popper: paper bits thrown up out of (x, y), slowing, turning over and falling as they fade */
export const Confetti: React.FC<{ x: number; y: number; u: number; n?: number }> = ({ x, y, u, n = 34 }) => (u <= 0 || u > 1.9 ? null : (
  <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
    {Array.from({ length: n }, (_, i) => {
      const a = ((-90 + (rnd(i + 1) - 0.5) * 130) * Math.PI) / 180, v = 230 + 260 * rnd(i + 51);
      const far = (v * (1 - Math.exp(-2.6 * u))) / 2.6;
      const px = x + Math.cos(a) * far, py = y + Math.sin(a) * far + 95 * u * u;
      const turn = 360 * rnd(i + 91) + u * (rnd(i + 131) - 0.5) * 700, flip = Math.cos(u * (5 + 6 * rnd(i + 171)));
      const c = PAPER[i % PAPER.length], size = 5 + 3.5 * rnd(i + 211);
      return (
        <g key={i} transform={`translate(${px} ${py}) rotate(${turn}) scale(1 ${flip})`} opacity={Math.min(1, u / 0.06) * Math.min(1, (1.9 - u) / 0.6)}>
          {i % 3 === 0 ? <circle r={size / 2} fill={c} />
            : i % 3 === 1 ? <rect x={-size / 2} y={-size * 0.8} width={size} height={size * 1.6} rx={1} fill={c} />
              : <path d={`M${-size} 0q${size / 2} ${-size} ${size} 0t${size} 0`} fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" />}
        </g>
      );
    })}
  </svg>
));

/** short strokes flicking out round (x, y), from radius `r` */
export const Sparks: React.FC<{ x: number; y: number; r: number; u: number; angles: number[] }> = ({ x, y, r, u, angles }) => {
  if (u <= 0 || u >= 0.6) return null;
  const out = 1 - (1 - u / 0.6) ** 3, tail = Math.max(0, u / 0.6 * 1.2 - 0.2) ** 1.5;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      {angles.map((d, i) => {
        const a = (d * Math.PI) / 180, p = (q: number) => `${x + Math.cos(a) * (r + 18 * q)} ${y + Math.sin(a) * (r + 18 * q)}`;
        return <path key={d} d={`M${p(tail)}L${p(out)}`} stroke={PAPER[i % PAPER.length]} strokeWidth={2.5} strokeLinecap="round" />;
      })}
    </svg>
  );
};
