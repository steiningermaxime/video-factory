// Anecdote: one surprising fact, told in a single thread of shots, one narration line per shot.
//
//   opening signature -> shot 1 -> shot 2 -> ... -> closing signature -> end question (+ comment and subscribe lines)
//
// Every shot lasts exactly as long as its narration line plus a short breath (never more than 0.5 s of silence).
// The closing screen sits on the opening background, at the same drift as the first frame, so the video loops.
// Register an episode with <Composition component={Anecdote} calculateMetadata={anecdoteMetadata} ... /> (see Root.tsx).
import React from 'react';
import {AbsoluteFill, CalculateMetadataFunction, useCurrentFrame} from 'remotion';
import {VoiceTrack} from '../core/audio';
import {Backdrop} from '../core/Backdrop';
import {Counter} from '../core/Counter';
import {Label, Signature} from '../core/Label';
import {FPS, SAFE, SAFE_WIDTH} from '../core/layout';
import {Stamp} from '../core/Stamp';
import {Subtitles} from '../core/Subtitles';
import {resolveTheme, Theme} from '../core/themes';
import {chain, Cue, dur, estimateVoice, findWord, loadVoice, ramp, toFrames, VoiceData, wordAt} from '../core/timing';

export type AnecdoteShot = {
  /** Key of the narration line in scripts/<episode>.voice.json. One line per shot. */
  voiceKey: string;
  headline: string;
  /** Word or phrase of the headline on the accent marker (it wipes in when the voice says it). */
  highlight?: string;
  /** Picture from public/ (e.g. "accounts/my-account/moon.jpg") or a URL. */
  image?: string;
  /** CSS colour or gradient when there is no image. Default: the theme's gradient. */
  background?: string;
  /** Rubber-stamp word ("Wrong!") slammed over a dimmed picture. */
  stamp?: string;
  /** Word of the line on which the stamp lands (index; negative counts from the end). Default: the last word. */
  stampWord?: number;
  /** Big animated number under the headline. */
  counter?: {value: number; from?: number; decimals?: number; prefix?: string; suffix?: string; locale?: string};
};

export type AnecdoteProps = {
  /** Theme id ("demo-light", "demo-dark", or one registered by an account) or a full Theme object. */
  theme: string | Theme;
  /** Voice folder: public/voice/<episode>/. By convention the composition id. */
  episode: string;
  /** The "lines" of scripts/<episode>.voice.json: used to estimate timing and subtitles before the voice exists. */
  lines: Record<string, string>;
  opening: {voiceKey: string; labels: string[]; image?: string; background?: string};
  shots: AnecdoteShot[];
  closing: {voiceKey: string; labels: string[]};
  question: {voiceKey: string; text: string; highlight?: string};
  /** Line under the question, e.g. "Tell me in the comments." */
  comment?: string;
  /** e.g. {text: "Follow for a new fact every day.", highlight: "Follow"} */
  subscribe?: {text: string; highlight?: string};
  /** Sources, shown small on the end screen. */
  credits?: string;
  subtitles?: boolean;
  /** Filled in by anecdoteMetadata from public/voice/<episode>/; estimated when missing. */
  voice?: VoiceData;
};

const LEAD = 0.05; // a shot cuts in just before its line starts

/** All times of an episode, in seconds, from the narration. */
export const anecdoteTimeline = (p: AnecdoteProps, voice: VoiceData) => {
  const keys = [p.opening.voiceKey, ...p.shots.map((s) => s.voiceKey), p.closing.voiceKey, p.question.voiceKey];
  const {starts, end} = chain(keys, voice, {start: 0.1});
  const total = end + 0.5; // the video stops on the last word
  const shots = p.shots.map((s, i) => {
    const at = starts[s.voiceKey];
    const from = Math.max(0, at - LEAD);
    const to = (i + 1 < p.shots.length ? starts[p.shots[i + 1].voiceKey] : starts[p.closing.voiceKey]) - LEAD;
    const word = (w?: string) => (w ? findWord(voice, s.voiceKey, w) : undefined);
    const highlightAt = Math.max(from + 0.1, at + (word(s.highlight) ?? 0.1));
    const stampAt = s.stamp ? Math.max(from, at + (wordAt(voice, s.voiceKey, s.stampWord ?? -1) ?? 0)) : undefined;
    return {...s, at, from, to, highlightAt, stampAt, line: dur(voice, s.voiceKey)};
  });
  const openingEnd = shots.length ? shots[0].from : starts[p.closing.voiceKey] - LEAD;
  const closing = starts[p.closing.voiceKey] - LEAD;
  const question = starts[p.question.voiceKey];
  const cues: Cue[] = keys.map((key) => ({key, at: starts[key]}));
  return {starts, total, shots, openingEnd, closing, question, cues};
};

const check = (p: AnecdoteProps) => {
  const keys = [p.opening.voiceKey, ...p.shots.map((s) => s.voiceKey), p.closing.voiceKey, p.question.voiceKey];
  const missing = keys.filter((k) => !(k in p.lines));
  if (missing.length) throw new Error(`Anecdote "${p.episode}": no narration line for ${missing.join(', ')} (check "lines" and the voice keys).`);
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  if (dup.length) throw new Error(`Anecdote "${p.episode}": each shot needs its own narration line; repeated: ${dup.join(', ')}.`);
};

/** Loads the voice of the episode (or estimates it) and sets the duration of the composition. */
export const anecdoteMetadata: CalculateMetadataFunction<AnecdoteProps> = async ({props, abortSignal}) => {
  check(props);
  const voice = await loadVoice(props.episode, props.lines, abortSignal);
  return {durationInFrames: toFrames(anecdoteTimeline(props, voice).total), props: {...props, voice}};
};

export const Anecdote: React.FC<AnecdoteProps> = (props) => {
  const {opening, closing, question, comment, subscribe, credits, subtitles = true} = props;
  const th = resolveTheme(props.theme);
  const voice = React.useMemo(() => props.voice ?? estimateVoice(props.lines), [props.voice, props.lines]);
  const tl = React.useMemo(() => anecdoteTimeline(props, voice), [props, voice]);
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const shot = tl.shots.find((s) => t >= s.from && t < s.to);
  const end = t >= tl.closing;
  const q = tl.question;
  const qd = dur(voice, question.voiceKey);
  const punch = shot ? 1 - ramp(t, shot.from, shot.from + 0.14) : end ? 1 - ramp(t, tl.closing, tl.closing + 0.14) : 0;

  return (
    <AbsoluteFill style={{background: th.background}}>
      {/* background: opening picture, then one per shot, then back to the opening picture at its first-frame drift */}
      {shot ? (
        <Backdrop theme={th} image={shot.image} background={shot.background} drift={ramp(t, shot.from, shot.to, 0, 1, (x) => x)} punch={punch} dim={shot.stampAt !== undefined && t >= shot.stampAt ? 1 : 0} />
      ) : (
        <Backdrop theme={th} image={opening.image} background={opening.background} drift={end ? ramp(t, tl.closing, tl.total - 1 / FPS, 1, 0) : ramp(t, 0, tl.openingEnd, 0, 1, (x) => x)} punch={punch} />
      )}

      {/* opening signature */}
      <Signature theme={th} from={0} to={tl.openingEnd} lines={opening.labels} />

      {/* shots */}
      {tl.shots.map((s, i) => (
        <React.Fragment key={i}>
          <Label theme={th} from={s.from} to={s.to} text={s.headline} highlight={s.highlight} highlightAt={s.highlightAt} top={SAFE.top + 60} size={96} maxLines={4} />
          {s.counter ? (
            <Counter
              theme={th} from={s.from} to={s.to} value={s.counter.value} startValue={s.counter.from} decimals={s.counter.decimals}
              prefix={s.counter.prefix} suffix={s.counter.suffix} locale={s.counter.locale}
              countFrom={s.from + 0.2} countTo={Math.max(s.from + 0.8, s.at + s.line * 0.7)} top={760}
            />
          ) : null}
          {s.stamp && s.stampAt !== undefined ? <Stamp theme={th} from={s.stampAt} to={s.to} text={s.stamp} top={780} /> : null}
        </React.Fragment>
      ))}

      {/* end screen: closing signature on the opening picture, then the question */}
      {end ? (
        <>
          <Signature theme={th} from={tl.closing} to={tl.total + 1} lines={closing.labels} />
          <div style={{position: 'absolute', left: SAFE.left, top: 660, width: SAFE_WIDTH}}>
            <Label theme={th} from={q - 0.1} to={tl.total + 1} text={question.text} highlight={question.highlight} highlightAt={q + (findWord(voice, question.voiceKey, question.highlight ?? '') ?? 0.15)} size={76} maxLines={3} />
            {comment ? <Label theme={th} kind="body" from={q + qd * 0.42} to={tl.total + 1} text={comment} size={48} maxLines={2} style={{marginTop: 22}} /> : null}
            {subscribe ? <Label theme={th} kind="body" from={q + qd * 0.62} to={tl.total + 1} text={subscribe.text} highlight={subscribe.highlight} size={48} maxLines={2} style={{marginTop: 18}} /> : null}
          </div>
          {credits ? <Label theme={th} kind="body" from={q - 0.1} to={tl.total + 1} text={credits} size={28} maxLines={2} top={1330} /> : null}
        </>
      ) : null}

      <VoiceTrack episode={props.episode} cues={tl.cues} voice={voice} />
      {subtitles ? <Subtitles theme={th} cues={tl.cues} voice={voice} /> : null}
    </AbsoluteFill>
  );
};
