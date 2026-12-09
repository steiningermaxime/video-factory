import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {CENTERED_LEFT, CENTERED_WIDTH, FPS, SUBTITLE_TOP} from './layout';
import {alpha, fontFamily, Theme} from './themes';
import {Cue, VoiceData, Word} from './timing';

/** Splits a line into short groups: 3 words or 18 characters at most, and a break after strong punctuation. */
const group = (words: Word[]): Word[][] => {
  const groups: Word[][] = [];
  let g: Word[] = [];
  for (const w of words) {
    const length = g.reduce((n, x) => n + x.word.length + 1, 0) + w.word.length;
    if (g.length && (g.length >= 3 || length > 18)) {
      groups.push(g);
      g = [];
    }
    g.push(w);
    if (/[.!?…:]$/.test(w.word)) {
      groups.push(g);
      g = [];
    }
  }
  if (g.length) groups.push(g);
  return groups;
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/**
 * Word-by-word subtitles of the narration. The current group of words is shown; the word being spoken sits on an
 * accent pill and grows slightly; words still to come are dimmed. Nothing is shown while the voice is silent.
 * The box is centred on the frame (x = 540), at most 800 px wide so that it stays left of the platform icons with the
 * same margin on both sides, and ends above the bottom 320 px.
 */
export const Subtitles: React.FC<{theme: Theme; cues: Cue[]; voice: VoiceData; top?: number; size?: number}> = ({theme: th, cues, voice, top = SUBTITLE_TOP, size = 60}) => {
  const t = useCurrentFrame() / FPS;
  const line = cues
    .map((c) => ({words: voice.words[c.key] ?? [], start: c.at}))
    .find((p) => p.words.length && t >= p.start + p.words[0].start - 0.05 && t < p.start + p.words[p.words.length - 1].end + 0.2);
  if (!line) return null;
  const tl = t - line.start;
  const groups = group(line.words);
  const current = groups.find((_, i) => tl < (groups[i + 1]?.[0].start ?? Infinity)) ?? groups[groups.length - 1];
  const enter = interpolate(tl, [current[0].start - 0.05, current[0].start + 0.08], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <div style={{position: 'absolute', left: CENTERED_LEFT, width: CENTERED_WIDTH, top, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
      <div
        style={{
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, maxWidth: CENTERED_WIDTH,
          padding: '12px 18px 14px', borderRadius: 22, background: alpha(th.background, 0.86), boxShadow: `0 10px 34px ${th.shadow}`,
          opacity: enter, transform: `translateY(${(1 - enter) * 14}px)`,
        }}
      >
        {current.map((w, i) => {
          const said = tl >= w.start - 0.02;
          const speaking = said && tl < (current[i + 1]?.start ?? w.end + 0.25);
          const pop = speaking ? interpolate(tl, [w.start - 0.02, w.start + 0.1], [0, 1], {...clamp, easing: Easing.out(Easing.back(2.5))}) : 0;
          return (
            <span
              key={i}
              style={{
                fontFamily: fontFamily(th.fonts.headline), fontWeight: th.weights.headline, fontSize: size, lineHeight: 1.1, letterSpacing: -1,
                textTransform: th.uppercaseHeadlines ? 'uppercase' : 'none', whiteSpace: 'nowrap',
                color: speaking ? th.textOnAccent : th.text, opacity: said ? 1 : 0.5,
                padding: '2px 12px 6px', borderRadius: 12, background: speaking ? th.accent : 'transparent', transform: `scale(${1 + 0.08 * pop})`,
              }}
            >
              {w.word.replace(/'/g, '’')}
            </span>
          );
        })}
      </div>
    </div>
  );
};
