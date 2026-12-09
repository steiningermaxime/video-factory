import React from 'react';
import {Easing, useCurrentFrame} from 'remotion';
import {CENTERED_LEFT, CENTERED_WIDTH, FPS} from './layout';
import {headlineStyle, Theme} from './themes';
import {ramp} from './timing';
import {fitSize, snap} from './Label';

/**
 * A rubber-stamp word slammed over the picture ("Wrong!", "Myth", "True"): it lands from 1.7x scale in 0.2 s,
 * slightly rotated, centred on the frame. Dim the picture behind it in the template for more impact.
 */
export const Stamp: React.FC<{theme: Theme; from: number; to: number; text: string; size?: number; top?: number; rotate?: number}> = ({
  theme: th, from, to, text, size = 260, top = 760, rotate = -6,
}) => {
  const frame = useCurrentFrame();
  const s = snap(frame, from, to);
  if (!s) return null;
  const t = frame / FPS;
  const scale = ramp(t, from, from + 0.2, 1.7, 1, Easing.out(Easing.exp));
  const fontSize = fitSize(text, size, CENTERED_WIDTH - 120, 1, th.uppercaseHeadlines);
  return (
    <div style={{position: 'absolute', left: CENTERED_LEFT, width: CENTERED_WIDTH, top, display: 'flex', justifyContent: 'center', opacity: s.out}}>
      <div
        style={{
          ...headlineStyle(th, fontSize), whiteSpace: 'nowrap', color: th.textOnAccent, background: th.accent,
          padding: `${fontSize * 0.04}px ${fontSize * 0.16}px ${fontSize * 0.1}px`, borderRadius: 10,
          outline: `${Math.round(fontSize / 40)}px solid ${th.textOnAccent}`, outlineOffset: -Math.round(fontSize / 12),
          boxShadow: `0 30px 90px ${th.shadow}`, transform: `scale(${scale}) rotate(${rotate}deg)`,
        }}
      >
        {text}
      </div>
    </div>
  );
};
