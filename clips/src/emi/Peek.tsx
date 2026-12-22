/**
 * Contact sheets for checking clips frame by frame (tools/peek-all.mjs): page n shows its shots, [clip, second,
 * shape], side by side, each held at that second. One browser start covers every clip: starting one takes
 * 13 seconds or more on this machine, drawing a frame milliseconds (2026-12-22).
 */
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { z } from 'zod';
import { VARIANTS, type Variant } from '../phone/engine';
import type { ClipProps } from '../phone/schema';
import { AtSecond } from './kit';

export const peekSchema = z.object({
  pages: z.array(z.array(z.tuple([z.string(), z.number(), z.string()]))),
  scale: z.number(), cols: z.number(), height: z.number(),
});
export type PeekProps = z.infer<typeof peekSchema>;
export const peek = (clips: Record<string, React.FC<ClipProps>>): React.FC<PeekProps> => function Peek({ pages, scale, cols }) {
  const shots = pages[useCurrentFrame()] ?? [];
  return (
    <AbsoluteFill style={{ background: '#fff', display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start' }}>
      {shots.map(([id, at, shape], i) => {
        const Clip = clips[id], v = VARIANTS[shape as Variant];
        return (
          <div key={`${id}${at}${i}`} style={{ position: 'relative', width: `${100 / cols}%`, height: v.h * scale, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', width: v.w, height: v.h, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
              <AtSecond.Provider value={at}><Clip variant={shape as Variant} background="#faf7ff" duration={1} /></AtSecond.Provider>
            </div>
            {cols > 1 && <span style={{ position: 'absolute', left: 4, top: 2, font: '12px monospace', color: 'red' }}>{at}</span>}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
