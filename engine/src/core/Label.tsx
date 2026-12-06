import React from 'react';
import {Easing, useCurrentFrame} from 'remotion';
import {FPS, SAFE, SAFE_WIDTH} from './layout';
import {bodyStyle, headlineStyle, textShadow, Theme} from './themes';
import {ramp, toFrames} from './timing';

/** Text blocks snap in over 5 frames and out over 3: fast enough to feel like a cut, slow enough to be seen. */
export const SNAP_IN_FRAMES = 5;
export const SNAP_OUT_FRAMES = 3;

/**
 * Animation state of a block visible from `from` to `to` (seconds): null when hidden, else
 * `k` (0 to 1, eased with a slight overshoot) for the entrance and `opacity` for the whole block.
 */
export const snap = (frame: number, from: number, to: number) => {
  const f0 = toFrames(from);
  const f1 = toFrames(to);
  if (frame < f0 || frame >= f1) return null;
  const kIn = Math.min(1, (frame - f0 + 1) / SNAP_IN_FRAMES);
  const kOut = Math.min(1, (f1 - frame) / SNAP_OUT_FRAMES);
  return {k: Easing.out(Easing.back(1.8))(kIn), opacity: Math.min(1, kIn * 2) * kOut, out: kOut};
};

// ------------------------------------------------------------------ text fitting
const lineCount = (text: string, size: number, width: number, upper: boolean) => {
  const charWidth = size * (upper ? 0.62 : 0.54);
  const space = size * 0.28;
  let lines = 1;
  let x = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const w = word.length * charWidth;
    if (w > width) return Infinity; // a single word wider than the block: must shrink
    if (x && x + space + w > width) {
      lines++;
      x = w;
    } else x += (x ? space : 0) + w;
  }
  return lines;
};

/** Largest font size (at most `size`) at which `text` fits in `maxLines` lines of `width` px (estimate). */
export const fitSize = (text: string, size: number, width: number, maxLines: number, upper: boolean, min = Math.round(size * 0.55)) => {
  for (let s = size; s > min; s -= 2) if (lineCount(text, s, width * 0.94, upper) <= maxLines) return s;
  return min;
};

/** Splits `text` around the first case-insensitive occurrence of `highlight`. */
const splitHighlight = (text: string, highlight?: string): [string, string, string] => {
  const i = highlight ? text.toLowerCase().indexOf(highlight.toLowerCase()) : -1;
  if (!highlight || i < 0) return [text, '', ''];
  return [text.slice(0, i), text.slice(i, i + highlight.length), text.slice(i + highlight.length)];
};

// ------------------------------------------------------------------ Label
export type LabelProps = {
  theme: Theme;
  /** Visible from `from` to `to` (seconds). */
  from: number;
  to: number;
  text: string;
  /** A word or phrase of `text` shown on the accent marker. */
  highlight?: string;
  /** When the marker wipes in (seconds). Default: just after the block appears. */
  highlightAt?: number;
  /** Largest font size; the text shrinks to fit `maxLines`. */
  size?: number;
  maxLines?: number;
  /** Absolute position. Without `top` the label is laid out in the normal flow (stack labels in a container). */
  top?: number;
  left?: number;
  width?: number;
  align?: 'left' | 'center';
  kind?: 'headline' | 'body';
  /** Text shadow, for text over images. Default true. */
  shadow?: boolean;
  style?: React.CSSProperties;
};

/** Headline or label block: snaps in and out, with one highlighted keyword on the accent marker. */
export const Label: React.FC<LabelProps> = ({
  theme: th, from, to, text, highlight, highlightAt, size = 88, maxLines = 3, top, left = SAFE.left, width = SAFE_WIDTH,
  align = 'left', kind = 'headline', shadow = true, style,
}) => {
  const frame = useCurrentFrame();
  const s = snap(frame, from, to);
  if (!s) return null;
  const t = frame / FPS;
  const upper = kind === 'headline' && th.uppercaseHeadlines;
  const fontSize = fitSize(text, size, width, maxLines, upper);
  const base = kind === 'headline' ? headlineStyle(th, fontSize) : bodyStyle(th, fontSize);
  const [pre, hl, post] = splitHighlight(text, highlight);
  const wipe = ramp(t, highlightAt ?? from + 0.12, (highlightAt ?? from + 0.12) + 0.25, 0, 100, Easing.out(Easing.exp));
  return (
    <div
      style={{
        ...(top !== undefined ? {position: 'absolute', top, left} : {position: 'relative'}),
        width, textAlign: align, opacity: s.opacity,
        transform: `translateY(${(1 - s.k) * 28}px) scale(${(1.1 - 0.1 * s.k) * (0.97 + 0.03 * s.out)})`,
        transformOrigin: align === 'center' ? 'center bottom' : 'left bottom',
        ...style,
      }}
    >
      <span style={{...base, textShadow: shadow ? textShadow(th) : 'none', display: 'inline'}}>
        {pre}
        {hl ? (
          <span
            style={{
              color: wipe > 50 ? th.textOnAccent : th.text, textShadow: wipe > 50 ? 'none' : undefined,
              backgroundImage: `linear-gradient(${th.accent}, ${th.accent})`, backgroundRepeat: 'no-repeat',
              // padding lets the marker overhang the letters; the negative margin keeps the text where it would be without it
              backgroundSize: `${wipe}% 92%`, backgroundPosition: '0 70%', padding: '0 0.14em', margin: '0 -0.14em',
              boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone',
            }}
          >
            {hl}
          </span>
        ) : null}
        {post}
      </span>
    </div>
  );
};

// ------------------------------------------------------------------ Tag and Signature
/** A brand label: text on a solid block (accent or surface colour). */
export const Tag: React.FC<{theme: Theme; text: string; accent?: boolean; size?: number; style?: React.CSSProperties}> = ({theme: th, text, accent = true, size = 100, style}) => (
  <div
    style={{
      ...headlineStyle(th, size), display: 'inline-block', whiteSpace: 'nowrap', padding: `${size * 0.08}px ${size * 0.26}px ${size * 0.14}px`,
      background: accent ? th.accent : th.surface, color: accent ? th.textOnAccent : th.textOnSurface,
      boxShadow: `0 18px 60px ${th.shadow}`, ...style,
    }}
  >
    {text}
  </div>
);

/** The account's signature: two brand labels, the same words in every episode (opening and closing). */
export const Signature: React.FC<{theme: Theme; from: number; to: number; lines: string[]; top?: number; size?: number}> = ({theme: th, from, to, lines, top = 300, size = 104}) => {
  const frame = useCurrentFrame();
  if (!snap(frame, from, to)) return null;
  const upper = th.uppercaseHeadlines;
  const fontSize = Math.min(...lines.map((l) => fitSize(l, size, SAFE_WIDTH - 44 - size * 0.6, 1, upper)));
  return (
    <div style={{position: 'absolute', left: SAFE.left, top, width: SAFE_WIDTH, transform: `rotate(${th.tilt}deg)`, transformOrigin: 'left center'}}>
      {lines.map((line, i) => {
        const s = snap(frame, from + (i * 3) / FPS, to);
        if (!s) return null;
        return (
          <div key={i} style={{marginTop: i ? 14 : 0, marginLeft: i % 2 ? 44 : 0, opacity: s.opacity, transform: `scale(${1.3 - 0.3 * s.k})`, transformOrigin: 'left center'}}>
            <Tag theme={th} text={line} accent={i % 2 === 0} size={fontSize} />
          </div>
        );
      })}
    </div>
  );
};
