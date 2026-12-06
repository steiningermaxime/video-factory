// Narration timing: every template is timed from the narration, line by line.
//
// tools/voice.py writes, for an episode, into public/voice/<episode>/:
//   <line key>.wav     one file per narration line (silence trimmed, about -21 dB)
//   durations.json     {"<line key>": seconds, ...}
//   words.json         {"<line key>": [{"word": "Hello", "start": 0.0, "end": 0.31}, ...], ...}  (ElevenLabs only)
// Word times are relative to the start of the line.
//
// When there is no audio yet (a new template, a demo), every line is estimated at about 0.38 s per word
// and rendered silently, so a composition always renders. Regenerate the voice and the shots re-time themselves.
import {Easing, interpolate, staticFile} from 'remotion';
import {FPS} from './layout';

export type Word = {word: string; start: number; end: number};

export type VoiceData = {
  /** Duration of each line, in seconds. */
  durations: Record<string, number>;
  /** Words of each line, with times relative to the start of the line. */
  words: Record<string, Word[]>;
  /** Lines that have a WAV file in public/voice/<episode>/. The others are estimated and silent. */
  audio: Record<string, boolean>;
  /** True when at least one line was estimated. */
  estimated: boolean;
};

/** A narration line placed in the video: line key and start time (seconds). Drives audio and subtitles. */
export type Cue = {key: string; at: number};

export const SECONDS_PER_WORD = 0.38;
/** Breath between two narration lines. */
export const GAP = 0.28;
/** Never more than this between two lines: a silence longer than 0.5 s feels like a mistake in a short video. */
export const MAX_GAP = 0.5;

// ------------------------------------------------------------------ text
/** Removes ElevenLabs v3-style performance tags such as [excited] and collapses spaces. */
export const stripTags = (text: string) => text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

/** Words as subtitles show them: tags removed, lone punctuation ("?", "!", "—") glued to the previous word. */
export const splitWords = (text: string): string[] => {
  const out: string[] = [];
  for (const w of stripTags(text).split(' ').filter(Boolean)) {
    if (out.length && !/[\p{L}\p{N}]/u.test(w)) out[out.length - 1] += ' ' + w;
    else out.push(w);
  }
  return out;
};

export const estimateDuration = (text: string) => Math.max(0.6, splitWords(text).length * SECONDS_PER_WORD);

/** Spreads the words of a line over its duration, longer words taking a little longer. */
export const estimateWords = (text: string, duration = estimateDuration(text)): Word[] => {
  const words = splitWords(text);
  const weights = words.map((w) => 1 + 0.08 * w.length);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let t = 0;
  return words.map((word, i) => {
    const d = (weights[i] / total) * duration;
    const w = {word, start: round(t), end: round(t + d * 0.92)};
    t += d;
    return w;
  });
};

const round = (x: number) => Math.round(x * 1000) / 1000;

// ------------------------------------------------------------------ loading
const fetchJson = async (path: string, signal?: AbortSignal): Promise<any | null> => {
  try {
    const res = await fetch(staticFile(path), {signal});
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null; // missing file, or an HTML fallback page that is not JSON
  }
};

/**
 * Loads the narration of an episode from public/voice/<episode>/, and estimates whatever is missing.
 * `lines` is the "lines" object of scripts/<episode>.voice.json (used for estimates and for subtitles without word times).
 */
export const loadVoice = async (episode: string, lines: Record<string, string>, signal?: AbortSignal): Promise<VoiceData> => {
  // Before the voice is generated, the log shows one "404 (Not Found)" for durations.json: expected, timing is estimated.
  const durations = await fetchJson(`voice/${episode}/durations.json`, signal);
  const words = durations ? await fetchJson(`voice/${episode}/words.json`, signal) : null; // Piper writes no words.json
  return buildVoice(lines, durations ?? {}, words ?? {});
};

/** Synchronous version for when nothing has been generated yet (also used as the starting value in the Studio). */
export const estimateVoice = (lines: Record<string, string>): VoiceData => buildVoice(lines, {}, {});

const buildVoice = (lines: Record<string, string>, durations: Record<string, number>, words: Record<string, Word[]>): VoiceData => {
  const out: VoiceData = {durations: {}, words: {}, audio: {}, estimated: false};
  for (const [key, text] of Object.entries(lines)) {
    const d = durations[key];
    if (typeof d === 'number' && d > 0) {
      out.durations[key] = d;
      out.audio[key] = true;
      // the alignment can run into the trailing silence that voice.py trimmed: clamp to the real duration
      out.words[key] = words[key]?.length ? words[key].map((w) => ({...w, end: Math.min(w.end, d)})) : estimateWords(text, d);
    } else {
      out.durations[key] = round(estimateDuration(text));
      out.words[key] = estimateWords(text, out.durations[key]);
      out.audio[key] = false;
      out.estimated = true;
    }
  }
  return out;
};

// ------------------------------------------------------------------ timeline helpers
/** Duration of a line (0 if the key is unknown). */
export const dur = (voice: VoiceData, key: string) => voice.durations[key] ?? 0;

/**
 * Chains narration lines one after another: each starts when the previous one ends, plus `gap` (capped at MAX_GAP).
 * Returns the start time of each line and the end of the last one.
 */
export const chain = (keys: string[], voice: VoiceData, {start = 0.1, gap = GAP}: {start?: number; gap?: number} = {}) => {
  const g = Math.min(gap, MAX_GAP);
  const starts: Record<string, number> = {};
  let t = start;
  keys.forEach((key, i) => {
    starts[key] = t;
    t += dur(voice, key) + (i < keys.length - 1 ? g : 0);
  });
  return {starts, end: t};
};

/**
 * Start time (seconds from the start of the line) of the first word that matches `needle`, ignoring case and punctuation.
 * Useful to time a highlight or a stamp on the spoken word.
 */
export const findWord = (voice: VoiceData, key: string, needle: string): number | undefined => {
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '');
  const target = norm(needle.split(/\s+/)[0] ?? '');
  if (!target) return undefined;
  return voice.words[key]?.find((w) => norm(w.word) === target)?.start;
};

/** Start time (relative to the line) of word `index`; negative indexes count from the end. */
export const wordAt = (voice: VoiceData, key: string, index: number): number | undefined => {
  const words = voice.words[key] ?? [];
  return words[index < 0 ? words.length + index : index]?.start;
};

export const toFrames = (seconds: number) => Math.round(seconds * FPS);

/** Eased ramp from `a` to `b` between times t0 and t1 (clamped). */
export const ramp = (t: number, t0: number, t1: number, a = 0, b = 1, easing: (n: number) => number = Easing.out(Easing.cubic)) =>
  t1 <= t0 ? (t >= t1 ? b : a) : interpolate(t, [t0, t1], [a, b], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});
