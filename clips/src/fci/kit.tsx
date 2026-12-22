/**
 * FCI's clip kit (2026-11-23). FCI is an Android app plus a DSM web app, so next to Bolt's iOS kit
 * (src/phone) this adds: an Android phone (412 x 917 screen, punch-hole camera), the Work tile's laptop for
 * the web screens, her own Windows cursor for the web clips (hot pink #FF00BF, "it'll look like I recorded the
 * clip"), her snackbar for "Task completed", and frame layers that take the frame's own width (412 phone,
 * 1440 web) instead of iOS's 393. Timing helpers (seg, keys, pressed) and push / pop come from src/phone.
 * Positions are Figma design px of the frame in question.
 */
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Img, cancelRender, continueRender, delayRender, staticFile } from 'remotion';

export const PHONE = { w: 412, h: 917, r: 34 };
const BEZEL = 10;
export const WEB = { w: 1440, h: 1024 };

/** an exported frame (2x PNG): path under public/, design width and height */
export type Frame = { src: string; w: number; h: number };
export const phone = (path: string, h = 917): Frame => ({ src: staticFile(`fci/${path}.png`), w: PHONE.w, h });
export const web = (path: string, h = 1024): Frame => ({ src: staticFile(`fci/${path}.png`), w: WEB.w, h });

/** the panel: one background, everything else placed on it in panel px */
export const Panel: React.FC<{ background: string; children: React.ReactNode }> = ({ background, children }) => {
  useFonts();
  return <AbsoluteFill style={{ background, overflow: 'hidden' }}>{children}</AbsoluteFill>;
};

/** the whole Android phone's size in design px (screen plus bezel) */
export const DEVICE = { w: PHONE.w + 2 * BEZEL, h: PHONE.h + 2 * BEZEL };

/**
 * An Android phone (Pixel-like: thin even bezel, punch-hole camera over the status bar's empty middle), its
 * top left at (x, y) in panel px, `scale` panel px per design px. `style` for the solution clip's entrance.
 */
export const Android: React.FC<{ x: number; y: number; scale: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, scale, style, children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${scale})`, ...style }}>
    <div style={{
      position: 'absolute', left: 0, top: 0, width: DEVICE.w, height: DEVICE.h, borderRadius: PHONE.r + BEZEL,
      background: '#121212', boxShadow: '0 0 0 1.5px #3b3b3b inset, 0 1px 2px #4545452e, 0 18px 44px #45454530',
    }}>
      <div style={{
        position: 'absolute', left: BEZEL, top: BEZEL, width: PHONE.w, height: PHONE.h, borderRadius: PHONE.r,
        overflow: 'hidden', background: '#fff', isolation: 'isolate',
      }}>
        {children}
      </div>
      {/* punch-hole camera, centred over the status bar (the frames' 9:30 and icons sit either side) */}
      <div style={{ position: 'absolute', left: BEZEL + PHONE.w / 2 - 11, top: BEZEL + 15, width: 22, height: 22, borderRadius: 11, background: '#0b0b0b', zIndex: 10 }} />
    </div>
  </div>
);

/** one phone, whole and still, centred in its panel at the variant's fill (as Bolt's Stage) */
export const PhoneStage: React.FC<{ w: number; h: number; fill: number; background: string; children: React.ReactNode }> = ({ w, h, fill, background, children }) => {
  const s = (h * fill) / DEVICE.h;
  return (
    <Panel background={background}>
      <Android x={(w - DEVICE.w * s) / 2} y={(h - DEVICE.h * s) / 2} scale={s}>{children}</Android>
    </Panel>
  );
};

/**
 * The Work tile's laptop (art/work-mockups/fci-1.webp, 2000 x 1318) with a 1440-wide web screen in it.
 * Its screen in mockup px: x 58..1941, y 27..1243, so 1440 design px wide shows 930 high (the frames are
 * 1024: the bottom of a page is below the fold, as in a browser). The notch is drawn back over the screen.
 * (x, y) top left and `width` in panel px.
 */
export const LAPTOP = { w: 2000, h: 1318, sx: 58, sy: 27, sw: 1883, sh: 1216, notch: [889, 27, 223, 36] as const };
// room under the notch, so it never sits on the drawer's title. Not a grey browser bar (hers, 2026-12-06: "that grey
// strip on the top shouldnt be there"): the page's own top edge runs up into it (`edge`, the screen stretched from
// its first row: the sidebar's blue, the page's white, the scrim and drawer as they move)
export const BAR = 28;
export const VIEW_H = Math.round((LAPTOP.sh * WEB.w) / LAPTOP.sw) - BAR; // 902 design px of page in view
export const Laptop: React.FC<{ x: number; y: number; width: number; edge?: React.ReactNode; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, width, edge, style, children }) => {
  const k = width / LAPTOP.w;          // panel px per mockup px
  const d = (LAPTOP.sw * k) / WEB.w;   // panel px per design px
  const [nx, ny, nw, nh] = LAPTOP.notch;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width, height: LAPTOP.h * k, ...style }}>
      <Img src={staticFile('fci/laptop.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', left: LAPTOP.sx * k, top: LAPTOP.sy * k, width: LAPTOP.sw * k, height: LAPTOP.sh * k, overflow: 'hidden', background: '#fff' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: LAPTOP.sw * k, height: BAR * d + 0.5, overflow: 'hidden' }}>
          {edge && (
            <div style={{ position: 'absolute', left: 0, top: 0, width: WEB.w, height: VIEW_H, overflow: 'hidden', transformOrigin: '0 0', transform: `scale(${d}, ${BAR * d})` }}>
              {/* only the page's first px row shows, stretched BAR tall */}
              <div style={{ position: 'absolute', left: 0, top: 0, width: WEB.w, height: VIEW_H }}>{edge}</div>
            </div>
          )}
        </div>
        <div style={{ position: 'absolute', left: 0, top: BAR * d, width: WEB.w, height: VIEW_H, transformOrigin: '0 0', transform: `scale(${d})`, overflow: 'hidden' }}>
          {children}
        </div>
      </div>
      <div style={{ position: 'absolute', left: nx * k, top: ny * k - 1, width: nw * k, height: nh * k + 1, background: '#0d0d0d', borderRadius: `0 0 ${8 * k}px ${8 * k}px` }} />
    </div>
  );
};

/** her Windows cursor (arrow_eoa.cur: 192 px image, tip at 4, 1), its tip at (x, y), about 28 design px tall */
export const Cursor: React.FC<{ x: number; y: number; size?: number; k?: number }> = ({ x, y, size = 46, k = 0 }) => {
  const s = size / 192;
  return (
    <Img src={staticFile('fci/cursor.png')} style={{
      position: 'absolute', left: x - 4 * s, top: y - 1 * s, width: size, height: size, zIndex: 50, maxWidth: 'none',
      transformOrigin: `${4 * s}px ${1 * s}px`, transform: `scale(${1 - 0.1 * k})`, // a click dips it slightly
    }} />
  );
};

/** a positioned crop of a frame: rect (x, y, w, h) of the frame, placed at `at` */
export const Crop: React.FC<{ img: Frame; x: number; y: number; w: number; h: number; at?: [number, number]; style?: React.CSSProperties }> = ({ img, x, y, w, h, at = [x, y], style }) => (
  <div style={{ position: 'absolute', left: at[0], top: at[1], width: w, height: h, overflow: 'hidden', ...style }}>
    <Img src={img.src} style={{ position: 'absolute', left: -x, top: -y, width: img.w, height: img.h, maxWidth: 'none' }} />
  </div>
);

/** a whole frame filling the screen; children sit in its coordinates */
export const Screen: React.FC<{ img: Frame; style?: React.CSSProperties; children?: React.ReactNode }> = ({ img, style, children }) => (
  <AbsoluteFill style={{ overflow: 'hidden', background: '#fff', ...style }}>
    <Img src={img.src} style={{ position: 'absolute', left: 0, top: 0, width: img.w, height: img.h, maxWidth: 'none' }} />
    {children}
  </AbsoluteFill>
);

/** a solid patch */
export const Patch: React.FC<{ x: number; y: number; w: number; h: number; color: string; r?: number; style?: React.CSSProperties }> = ({ x, y, w, h, color, r = 0, style }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, background: color, borderRadius: r, ...style }} />
);

/** the light press: a soft dark wash, 12% at most (her rule: no rings or dots) */
export const Press: React.FC<{ x: number; y: number; w: number; h: number; r?: number; k: number }> = ({ x, y, w, h, r = 8, k }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, background: '#000', opacity: 0.12 * k, zIndex: 5 }} />
);

/**
 * New words over a frame's text node: `box` is the old node's [x, y, w, h] (from Figma), covered with `bg`;
 * the new text is set in the same box with the node's font, size, line height and spacing, so it sits where
 * the old one did.
 */
export const Retext: React.FC<{
  box: [number, number, number, number]; text: string; bg: string; color: string;
  font?: 'Roboto' | 'Inter'; size: number; lh: number; weight?: number; ls?: number; coverW?: number; align?: 'left' | 'right';
}> = ({ box: [x, y, w, h], text, bg, color, font = 'Roboto', size, lh, weight = 400, ls = 0, coverW, align = 'left' }) => (
  <>
    <div style={{ position: 'absolute', left: align === 'right' ? x + w - (coverW ?? w) - 1 : x - 1, top: y, width: (coverW ?? w) + 2, height: h, background: bg }} />
    <div style={{
      position: 'absolute', left: align === 'right' ? undefined : x, right: align === 'right' ? `calc(100% - ${x + w}px)` : undefined,
      top: y, height: h, font: `${weight} ${size}px/${lh}px ${font}, sans-serif`, letterSpacing: ls, color, whiteSpace: 'nowrap',
    }}>{text}</div>
  </>
);

/**
 * A form filling in, field by field, from its empty frame E to its filled frame F. `e` and `f` are the
 * fields' tops in each (a filled field can be taller: its label floats). n fields are done; a fraction
 * crossfades the next. Above the first field both frames agree; below the last done field the empty frame
 * carries on, shifted to line up. Positioned in the frame's coordinates (put it in a Screen or a scroller).
 */
export const FormFill: React.FC<{ E: Frame; F: Frame; e: number[]; f: number[]; n: number; gap?: number }> = ({ E, F, e, f, n, gap = 10 }) => {
  const at = (k: number) => {
    // k fields filled: F above the boundary before field k, E from its own field k below it
    const bf = k >= f.length ? f[f.length - 1] + 56 + gap : f[k] - gap;
    const be = k >= e.length ? e[e.length - 1] + 56 + gap : e[k] - gap;
    return (
      <>
        <Crop img={F} x={0} y={0} w={F.w} h={bf} />
        <Crop img={E} x={0} y={be} w={E.w} h={E.h - be} at={[0, bf]} />
      </>
    );
  };
  const k = Math.floor(n), u = n - k;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: F.w, height: Math.max(E.h, F.h) }}>
      <div style={{ position: 'absolute', inset: 0, background: '#fff' }}>{at(k)}</div>
      {u > 0 && <div style={{ position: 'absolute', inset: 0, opacity: u }}>{at(k + 1)}</div>}
    </div>
  );
};

/**
 * Her snackbar (the login flow's "Login successful", Figma 445:22623): light green #eaf9de, radius 4, Roboto
 * 14/20 in #067306, padded 16 x 14, a soft shadow; centred `y` from the top. It rises 12 and fades in over
 * 0.3s from `at`, and leaves the same way at `out`.
 */
export const Snackbar: React.FC<{ t: number; at: number; out?: number; y: number; text: string; width?: number }> = ({ t, at, out = 99, y, text, width = PHONE.w }) => {
  const k = Math.min(1, Math.max(0, (t - at) / 0.3)) * (1 - Math.min(1, Math.max(0, (t - out) / 0.3)));
  if (k <= 0) return null;
  const e = 1 - (1 - k) ** 3;
  return (
    <div style={{ position: 'absolute', left: 0, top: y, width, display: 'flex', justifyContent: 'center', zIndex: 20, opacity: e, transform: `translateY(${(1 - e) * 12}px)` }}>
      <div style={{
        background: '#eaf9de', borderRadius: 4, padding: '14px 16px', boxShadow: '0 4px 12px #0000001f, 0 1px 3px #00000014',
        font: '400 14px/20px Roboto, sans-serif', letterSpacing: 0.25, color: '#067306', whiteSpace: 'nowrap',
      }}>{text}</div>
    </div>
  );
};

/**
 * "Rakesh" in a black sketch pen, printed in a shaky, broken hand (hers, 2026-12-06: "very broken handwriting,
 * no cursive"): every letter its own strokes, sizes and baseline uneven, the lines wobbling. Points in the pad's
 * px; each stroke is subdivided and nudged by a fixed (seeded) wobble so it reads hand-drawn, the same every render.
 */
// a hand that isn't used to writing: letters leaning different ways, the baseline sliding, the R's bowl and the
// e left open, strokes overshooting, the a much smaller than the k, and the h's hump coming off the stem
const SIGN: [number, number][][] = [
  [[34, 30], [26, 104]],                                            // R: stem, leaning back
  [[30, 34], [56, 24], [66, 40], [52, 58], [36, 60]],               //    bowl, not closing on the stem
  [[44, 58], [58, 84], [72, 108]],                                  //    leg, overshooting
  [[102, 82], [90, 76], [84, 90], [90, 104], [102, 98]],            // a: small, low
  [[106, 78], [103, 92], [108, 107]],                               //    stem, bent
  [[132, 18], [128, 64], [133, 108]],                               // k: tall stem, kinked
  [[160, 50], [140, 76]], [[144, 70], [166, 112]],                  //    arms, off the stem
  [[180, 94], [204, 88], [198, 74], [184, 76], [178, 92], [184, 108], [206, 104]], // e: open, dropping
  [[240, 70], [222, 66], [216, 80], [234, 88], [240, 102], [226, 112], [212, 104]], // s: tilted, low
  [[256, 26], [262, 66], [258, 110]],                               // h: stem, wavering
  [[262, 84], [276, 68], [286, 78], [282, 96], [290, 112]],         //    hump, not quite joined
];
function wobble(pts: [number, number][], seed: number): [number, number][] {
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
  const out: [number, number][] = [];
  let dx = 0, dy = 0; // a slow drift on top of the shake
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 4.5));
    for (let j = 0; j < n; j++) {
      const u = j / n;
      dx = dx * 0.7 + rnd() * 2.4; dy = dy * 0.7 + rnd() * 2.4;
      out.push([ax + (bx - ax) * u + dx + rnd() * 2.2, ay + (by - ay) * u + dy + rnd() * 2.2]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const STROKES = SIGN.map((p, i) => wobble(p, i + 3));
const LENS = STROKES.map((p) => p.slice(1).reduce((l, q, i) => l + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0));
const TOTAL = LENS.reduce((a, b) => a + b, 0);

/** the signature drawn up to `k` (0..1) of its length, stroke after stroke; `scale` for a small preview */
export const Signature: React.FC<{ k: number; width?: number; color?: string; style?: React.CSSProperties }> = ({ k, width = 300, color = '#141414', style }) => {
  let left = k * TOTAL;
  return (
    <svg width={width} height={(width * 130) / 300} viewBox="0 0 300 130" style={{ position: 'absolute', overflow: 'visible', ...style }}>
      {STROKES.map((p, i) => {
        const show = Math.max(0, Math.min(LENS[i], left));
        left -= LENS[i];
        if (show <= 0) return null;
        return <polyline key={i} points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={3.2}
          strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${show} ${LENS[i] + 1}`} />;
      })}
    </svg>
  );
};

/**
 * A Material bottom sheet for a signature (hers, 2026-12-06): the screen dims, the sheet rises with its handle,
 * a title, a white pad where the pen signs, and Clear / Save. `k` 0..1 raises it; `draw` 0..1 signs; `save`
 * presses Save. `title` as the row tapped; `blue` the app's button colour.
 */
export const SignSheet: React.FC<{ k: number; draw: number; save: number; title?: string; blue?: string }> = ({ k, draw, save, title = 'Feedback signature', blue = '#003690' }) => {
  if (k <= 0) return null;
  const H = 440;
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: 0.32 * k, zIndex: 30 }} />
      <div style={{
        position: 'absolute', left: 0, top: PHONE.h - H, width: PHONE.w, height: H, zIndex: 31, transform: `translateY(${(1 - k) * H}px)`,
        background: '#fcfcfc', borderRadius: '28px 28px 0 0', boxShadow: '0 -2px 12px #0000001f',
      }}>
        <div style={{ position: 'absolute', left: PHONE.w / 2 - 16, top: 16, width: 32, height: 4, borderRadius: 2, background: '#79747e66' }} />
        <div style={{ position: 'absolute', left: 24, top: 40, font: '400 22px/28px Roboto, sans-serif', color: '#1d1b20' }}>{title}</div>
        <div style={{ position: 'absolute', left: 24, top: 72, font: '400 14px/20px Roboto, sans-serif', letterSpacing: 0.25, color: '#49454f' }}>Sign inside the box</div>
        <div style={{ position: 'absolute', left: 24, top: 108, width: 364, height: 220, background: '#fff', border: '1px solid #cac4d0', borderRadius: 8, boxSizing: 'border-box', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 24, right: 24, top: 168, borderTop: '1px dashed #cac4d0' }} />
          <Signature k={draw} width={300} style={{ left: 30, top: 44 }} />
        </div>
        <div style={{ position: 'absolute', left: 24, top: 352, width: 176, height: 48, borderRadius: 4, border: `1px solid ${blue}`, boxSizing: 'border-box',
          display: 'flex', alignItems: 'center', justifyContent: 'center', font: '500 14px/20px Roboto, sans-serif', letterSpacing: 0.1, color: blue }}>Clear</div>
        <div style={{ position: 'absolute', left: 212, top: 352, width: 176, height: 48, borderRadius: 4, background: blue,
          display: 'flex', alignItems: 'center', justifyContent: 'center', font: '500 14px/20px Roboto, sans-serif', letterSpacing: 0.1, color: '#fff', opacity: draw >= 1 ? 1 : 0.38 }}>Save</div>
        <Press x={212} y={352} w={176} h={48} r={4} k={save} />
      </div>
    </>
  );
};

/** a slide between screens (Android: the new one in from the right, the old drifting left and dimming); k 0..1 */
export function slide(k: number): { from: React.CSSProperties; to: React.CSSProperties } {
  return {
    to: { transform: `translateX(${(1 - k) * 100}%)`, boxShadow: k > 0 && k < 1 ? '-8px 0 24px #0000001f' : 'none', visibility: k > 0 ? 'visible' : 'hidden', zIndex: 2 },
    from: { transform: `translateX(${-25 * k}%)`, filter: `brightness(${1 - 0.08 * k})`, visibility: k < 1 ? 'visible' : 'hidden' },
  };
}
/** back to a screen: the top one slides out to the right, the one under comes back */
export function back(k: number): { from: React.CSSProperties; to: React.CSSProperties } {
  return {
    from: { transform: `translateX(${k * 100}%)`, boxShadow: k > 0 && k < 1 ? '-8px 0 24px #0000001f' : 'none', visibility: k < 1 ? 'visible' : 'hidden', zIndex: 3 },
    to: { transform: `translateX(${-25 * (1 - k)}%)`, filter: `brightness(${0.92 + 0.08 * k})`, visibility: k > 0 ? 'visible' : 'hidden' },
  };
}

/**
 * An accordion opening: the open frame wipes down from the row's top over the closed one; k 0..1. `dy`: how
 * much lower the open frame's row sits (lined up on the closed one's); `until`: the bottom band (buttons)
 * stays the closed frame's.
 */
export const Expand: React.FC<{ closed: Frame; open: Frame; from: number; dy?: number; until?: number; k: number; children?: React.ReactNode }> = ({ closed, open, from, dy = 0, until = PHONE.h, k, children }) => (
  <AbsoluteFill>
    <Screen img={closed} />
    {k > 0 && <Crop img={open} x={0} y={from + dy} w={open.w} h={(until - from) * k} at={[0, from]} />}
    {children}
  </AbsoluteFill>
);

/* ---------- before the first frame: fonts, colours ---------- */

export function useAsync<T>(make: () => Promise<T>, label: string): T | null {
  const [value, setValue] = useState<T | null>(null);
  const [handle] = useState(() => delayRender(label));
  useEffect(() => {
    make().then((v) => { setValue(v); continueRender(handle); }).catch((e) => cancelRender(e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
}

function useFonts() {
  useAsync(async () => {
    await Promise.all([
      ...['400', '500', '600'].map((w) => document.fonts.load(`${w} 16px Inter`)),
      ...['400', '500'].map((w) => document.fonts.load(`${w} 16px Roboto`)),
    ]);
    return true;
  }, 'loading fonts');
}

/** colours read from frames, for covers that must match: { name: [frame, x, y] } */
export function useSampled(points: Record<string, [Frame, number, number]>) {
  return useAsync(async () => {
    const out: Record<string, string> = {};
    const cache = new Map<string, CanvasRenderingContext2D>();
    for (const [name, [img, x, y]] of Object.entries(points)) {
      let g = cache.get(img.src);
      if (!g) {
        const i = new Image();
        i.src = img.src;
        await i.decode();
        const c = document.createElement('canvas');
        c.width = i.width; c.height = i.height;
        g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(i, 0, 0);
        cache.set(img.src, g);
      }
      const s = g.canvas.width / img.w;
      const [r, gg, b] = g.getImageData(Math.round(x * s), Math.round(y * s), 1, 1).data;
      out[name] = `rgb(${r} ${gg} ${b})`;
    }
    return out;
  }, 'sampling colours');
}
