import React from 'react';
import {Easing, useCurrentFrame} from 'remotion';
import {FPS, SAFE, SAFE_WIDTH} from './layout';
import {headlineStyle, textShadow, Theme} from './themes';
import {ramp} from './timing';
import {fitSize, snap} from './Label';

export type CounterProps = {
  theme: Theme;
  /** Visible from `from` to `to` (seconds). */
  from: number;
  to: number;
  /** Final value, and the value it counts from (default 0). */
  value: number;
  startValue?: number;
  /** The count runs from `countFrom` to `countTo` (seconds). Default: from + 0.15 to from + 1.4. */
  countFrom?: number;
  countTo?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Number formatting (thousands separator, decimal mark), e.g. "en-US", "fr-FR". */
  locale?: string;
  size?: number;
  top?: number;
  align?: 'left' | 'center';
  /** Colour of the number (default: accent). */
  color?: string;
};

/** A big animated number that counts up (or down) to its value; prefix and suffix are drawn smaller. */
export const Counter: React.FC<CounterProps> = ({
  theme: th, from, to, value, startValue = 0, countFrom, countTo, decimals = 0, prefix = '', suffix = '', locale = 'en-US',
  size = 230, top = 700, align = 'center', color,
}) => {
  const frame = useCurrentFrame();
  const s = snap(frame, from, to);
  if (!s) return null;
  const t = frame / FPS;
  const c0 = countFrom ?? from + 0.15;
  const c1 = countTo ?? c0 + 1.25;
  const v = ramp(t, c0, c1, startValue, value, Easing.inOut(Easing.cubic));
  const fmt = new Intl.NumberFormat(locale, {minimumFractionDigits: decimals, maximumFractionDigits: decimals});
  const final = `${prefix}${fmt.format(value)}${suffix}`;
  const fontSize = fitSize(final, size, SAFE_WIDTH, 1, false);
  const small = {fontSize: fontSize * 0.5, letterSpacing: -1};
  return (
    <div
      style={{
        position: 'absolute', left: SAFE.left, width: SAFE_WIDTH, top, textAlign: align, opacity: s.opacity,
        transform: `scale(${1.1 - 0.1 * s.k})`, transformOrigin: align === 'center' ? 'center center' : 'left center',
      }}
    >
      <span style={{...headlineStyle(th, fontSize), color: color ?? th.accent, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', textShadow: textShadow(th), lineHeight: 1}}>
        {prefix ? <span style={small}>{prefix}</span> : null}
        {fmt.format(v)}
        {suffix ? <span style={small}>{suffix}</span> : null}
      </span>
    </div>
  );
};
