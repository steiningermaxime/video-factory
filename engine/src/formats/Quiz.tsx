// Quiz: N questions with three choices each, a countdown, the reveal, and a score prompt at the end.
//
//   opening signature -> challenge ("5 questions. Zero mistakes?") -> for each question: the voice reads it,
//   the viewer gets at least 2.7 s more (3 ticks), the answer is revealed and said -> closing signature -> score
//
// Timing comes from the narration (see core/timing.ts); the only allowed silence is the thinking time, filled by the ticks.
// Register an episode with <Composition component={Quiz} calculateMetadata={quizMetadata} ... /> (see Root.tsx).
import React from 'react';
import {AbsoluteFill, CalculateMetadataFunction, Easing, Img, useCurrentFrame} from 'remotion';
import {Sfx, VoiceTrack} from '../core/audio';
import {asset, Backdrop} from '../core/Backdrop';
import {fitSize, Label, Signature, snap} from '../core/Label';
import {FPS, SAFE, SAFE_WIDTH} from '../core/layout';
import {Subtitles} from '../core/Subtitles';
import {alpha, bodyStyle, headlineStyle, resolveTheme, Theme} from '../core/themes';
import {Cue, dur, estimateVoice, findWord, loadVoice, ramp, toFrames, VoiceData} from '../core/timing';

export type QuizLevel = 'Easy' | 'Medium' | 'Hard' | 'Expert';

export type QuizQuestion = {
  question: string;
  /** Word or phrase of the question on the accent marker. */
  highlight?: string;
  /** Picture shown between the question and the choices: a file in public/ or a URL. */
  image?: string;
  choices: [string, string, string];
  answerIndex: 0 | 1 | 2;
  level: QuizLevel;
  /** Text shown big at the reveal. Default: the correct choice. */
  answerText?: string;
  /** Narration keys. Default: q1, q2... (question read) and a1, a2... (answer said). */
  questionKey?: string;
  answerKey?: string;
};

export type QuizProps = {
  /** Theme id ("demo-light", "demo-dark", or one registered by an account) or a full Theme object. */
  theme: string | Theme;
  /** Voice folder: public/voice/<episode>/. By convention the composition id. */
  episode: string;
  /** The "lines" of scripts/<episode>.voice.json. */
  lines: Record<string, string>;
  opening: {voiceKey: string; labels: string[]; image?: string; background?: string};
  /** e.g. {text: "5 questions. Zero mistakes?", highlight: "Zero mistakes?", sub: "Count your points."} */
  challenge: {voiceKey: string; text: string; highlight?: string; sub?: string};
  questions: QuizQuestion[];
  closing: {voiceKey: string; labels: string[]};
  /** Score prompt. Default text "Your score out of N?"; tiers name the three score bands (low, middle, top). */
  score: {voiceKey: string; text?: string; highlight?: string; tiers?: [string, string, string]};
  comment?: string;
  subscribe?: {text: string; highlight?: string};
  credits?: string;
  /** Interface words, for accounts in other languages. */
  ui?: {question?: string; levels?: Partial<Record<QuizLevel, string>>};
  subtitles?: boolean;
  /** Countdown ticks (public/sfx/tick.wav and tick-high.wav). */
  sound?: boolean;
  /** Filled in by quizMetadata from public/voice/<episode>/; estimated when missing. */
  voice?: VoiceData;
};

/** Thinking time after the question is read, until the reveal. Must stay at least 2.7 s. */
export const THINK = 3.05;

const keysOf = (q: QuizQuestion, i: number) => ({qk: q.questionKey ?? `q${i + 1}`, ak: q.answerKey ?? `a${i + 1}`});

/** All times of an episode, in seconds, from the narration. */
export const quizTimeline = (p: QuizProps, voice: VoiceData) => {
  const d = (k: string) => dur(voice, k);
  const challenge = Math.max(1.0, 0.1 + d(p.opening.voiceKey) + 0.15); // end of the signature
  const intro = challenge + 0.05 + d(p.challenge.voiceKey) + 0.35; // first question
  const rounds: {start: number; reveal: number; end: number; qk: string; ak: string}[] = [];
  let t = intro;
  p.questions.forEach((q, i) => {
    const {qk, ak} = keysOf(q, i);
    const search = Math.max(3.6, 0.1 + d(qk) + THINK); // the three ticks fall after the question is read
    const answer = Math.max(1.0, 0.05 + d(ak) + 0.35); // about 0.45 s between the answer and the next question
    rounds.push({start: t, reveal: t + search, end: t + search + answer, qk, ak});
    t += search + answer;
  });
  const finish = t;
  const score = finish + 0.1 + d(p.closing.voiceKey) + 0.3;
  const total = score + d(p.score.voiceKey) + 0.4; // the video stops on the last word
  const cues: Cue[] = [
    {key: p.opening.voiceKey, at: 0.1},
    {key: p.challenge.voiceKey, at: challenge + 0.05},
    ...rounds.flatMap((r): Cue[] => [{key: r.qk, at: r.start + 0.1}, {key: r.ak, at: r.reveal + 0.05}]),
    {key: p.closing.voiceKey, at: finish + 0.1},
    {key: p.score.voiceKey, at: score},
  ];
  return {challenge, intro, rounds, finish, score, total, cues};
};

const check = (p: QuizProps) => {
  const errors: string[] = [];
  if (!p.questions.length) errors.push('no questions');
  p.questions.forEach((q, i) => {
    if (q.choices.length !== 3) errors.push(`question ${i + 1} needs exactly 3 choices`);
    if (![0, 1, 2].includes(q.answerIndex)) errors.push(`question ${i + 1}: answerIndex must be 0, 1 or 2`);
  });
  const keys = [p.opening.voiceKey, p.challenge.voiceKey, ...p.questions.flatMap((q, i) => Object.values(keysOf(q, i))), p.closing.voiceKey, p.score.voiceKey];
  const missing = keys.filter((k) => !(k in p.lines));
  if (missing.length) errors.push(`no narration line for ${missing.join(', ')}`);
  if (errors.length) throw new Error(`Quiz "${p.episode}": ${errors.join('; ')}.`);
};

/** Loads the voice of the episode (or estimates it) and sets the duration of the composition. */
export const quizMetadata: CalculateMetadataFunction<QuizProps> = async ({props, abortSignal}) => {
  check(props);
  const voice = await loadVoice(props.episode, props.lines, abortSignal);
  return {durationInFrames: toFrames(quizTimeline(props, voice).total), props: {...props, voice}};
};

// ------------------------------------------------------------------ pieces
const CHOICES_TOP = 1150;
const CHOICE_STEP = 96;
const MIDDLE = {top: 640, height: 470}; // between the question and the choices

/** Countdown ring: drains from the question start to the reveal; the last three seconds show 3, 2, 1 with a beat. */
const Countdown: React.FC<{th: Theme; t: number; start: number; reveal: number; answer: string; size: number; cx: number; cy: number}> = ({th, t, start, reveal, answer, size, cx, cy}) => {
  const left = Math.max(0, reveal - t);
  const revealed = t >= reveal;
  const r = size / 2 - size * 0.07;
  const circ = 2 * Math.PI * r;
  const frac = revealed ? 0 : left / (reveal - start);
  const ticking = !revealed && left <= 3;
  // 1 right after each tick (whole seconds before the reveal), back to 0 within 0.25 s
  const beat = ticking ? ramp(left - Math.floor(left), 0.75, 1, 0, 1, (x) => x) : 0;
  const pop = revealed ? ramp(t, reveal, reveal + 0.2, 0, 1, Easing.out(Easing.back(2.5))) : 0;
  const scale = revealed ? 0.6 + 0.4 * pop : 1 + 0.16 * beat;
  return (
    <div style={{position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size, transform: `scale(${scale})`}}>
      <svg width={size} height={size} style={{position: 'absolute', inset: 0}}>
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={revealed ? th.accent : alpha(th.background, 0.88)} />
        {!revealed ? (
          <>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={alpha(th.text, 0.18)} strokeWidth={size * 0.07} />
            <circle
              cx={size / 2} cy={size / 2} r={r} fill="none" stroke={th.accent} strokeWidth={size * 0.07} strokeLinecap="round"
              strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          </>
        ) : null}
      </svg>
      <div
        style={{
          ...headlineStyle(th, size * 0.5), position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: revealed ? th.textOnAccent : ticking ? th.accent : th.text, fontVariantNumeric: 'tabular-nums', lineHeight: 1,
          opacity: revealed || ticking ? 1 : 0.6,
        }}
      >
        {revealed ? answer : ticking ? Math.min(3, Math.ceil(left)) : '?'}
      </div>
    </div>
  );
};

export const Quiz: React.FC<QuizProps> = (props) => {
  const {opening, challenge, questions, closing, score, comment, subscribe, credits, ui, subtitles = true, sound = true} = props;
  const th = resolveTheme(props.theme);
  const voice = React.useMemo(() => props.voice ?? estimateVoice(props.lines), [props.voice, props.lines]);
  const tl = React.useMemo(() => quizTimeline(props, voice), [props, voice]);
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const N = questions.length;
  const playing = t >= tl.intro && t < tl.finish;
  const i = playing ? tl.rounds.reduce((k, r, j) => (t >= r.start ? j : k), 0) : 0;
  const q = questions[i];
  const r = tl.rounds[i];
  const revealed = playing && t >= r.reveal;
  const end = t >= tl.finish;
  const punch = playing ? Math.max(1 - ramp(t, r.start, r.start + 0.14), revealed ? 1 - ramp(t, r.reveal, r.reveal + 0.18) : 0) : end ? 1 - ramp(t, tl.finish, tl.finish + 0.14) : 0;
  const P1 = Math.round(N * 0.35);
  const P2 = Math.round(N * 0.7);
  const tiers = score.tiers ?? ['Rookie', 'Sharp', 'Genius'];
  const band = (a: number, b: number) => (a >= b ? `${b}` : `${a}–${b}`);
  const sd = dur(voice, score.voiceKey);
  const answer = q.answerText ?? q.choices[q.answerIndex];
  const scoreText = score.text ?? `Your score out of ${N}?`;
  const scoreHighlight = score.highlight ?? (score.text ? undefined : `out of ${N}`);

  return (
    <AbsoluteFill style={{background: th.background}}>
      <Backdrop
        theme={th} image={opening.image} background={opening.background} punch={punch}
        drift={end ? ramp(t, tl.finish, tl.total - 1 / FPS, 1, 0) : playing ? ramp(t, r.start, r.end, 0, 1, (x) => x) : ramp(t, 0, tl.intro, 0, 1, (x) => x)}
      />
      {revealed && t < r.reveal + 0.12 ? <AbsoluteFill style={{background: th.surface, opacity: 0.45 * (1 - (t - r.reveal) / 0.12)}} /> : null}

      {/* opening: signature, then the challenge */}
      <Signature theme={th} from={0} to={tl.challenge} lines={opening.labels} />
      <div style={{position: 'absolute', left: SAFE.left, top: 300, width: SAFE_WIDTH}}>
        <Label theme={th} from={tl.challenge} to={tl.intro} text={challenge.text} highlight={challenge.highlight} highlightAt={tl.challenge + 0.05 + (findWord(voice, challenge.voiceKey, challenge.highlight ?? '') ?? 0.3)} size={124} maxLines={4} />
        {challenge.sub ? <Label theme={th} kind="body" from={tl.challenge + 0.3} to={tl.intro} text={challenge.sub} size={56} maxLines={2} style={{marginTop: 18}} /> : null}
      </div>

      {playing ? (
        <>
          {/* progress */}
          <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top + 6, display: 'flex', gap: 10}}>
            {questions.map((_, j) => (
              <div key={j} style={{width: (SAFE_WIDTH - 10 * (N - 1)) / N, height: 12, borderRadius: 6, background: j < i ? th.text : j === i ? th.accent : alpha(th.text, 0.2)}} />
            ))}
          </div>
          <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top + 40, ...bodyStyle(th, 40), textTransform: 'uppercase', letterSpacing: 4, whiteSpace: 'nowrap'}}>
            {ui?.question ?? 'Question'} {i + 1}/{N} ·{' '}
            <span style={{background: th.accent, color: th.textOnAccent, padding: '0 10px 2px 14px', borderRadius: 6}}>{ui?.levels?.[q.level] ?? q.level}</span>
          </div>

          {/* question, then the answer in its place */}
          <Label theme={th} from={r.start} to={r.reveal} text={q.question} highlight={q.highlight} highlightAt={r.start + 0.1 + (findWord(voice, r.qk, q.highlight ?? '') ?? 0.2)} top={300} size={92} maxLines={3} />
          <Label theme={th} from={r.reveal} to={r.end} text={answer} highlight={answer} highlightAt={r.reveal + 0.03} top={300} size={150} maxLines={2} />

          {/* picture and countdown */}
          {q.image ? (
            <div
              style={{
                position: 'absolute', left: SAFE.left, top: MIDDLE.top, width: SAFE_WIDTH, height: MIDDLE.height, borderRadius: 28, overflow: 'hidden',
                boxShadow: `0 18px 50px ${th.shadow}`, opacity: snap(frame, r.start, r.end)?.opacity ?? 0,
              }}
            >
              <Img src={asset(q.image)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
          ) : null}
          {q.image ? (
            <Countdown th={th} t={t} start={r.start} reveal={r.reveal} answer={'ABC'[q.answerIndex]} size={170} cx={SAFE.right - 101} cy={MIDDLE.top + MIDDLE.height - 101} />
          ) : (
            <Countdown th={th} t={t} start={r.start} reveal={r.reveal} answer={'ABC'[q.answerIndex]} size={330} cx={SAFE.left + SAFE_WIDTH / 2} cy={MIDDLE.top + MIDDLE.height / 2} />
          )}

          {/* choices A / B / C */}
          {q.choices.map((c, j) => {
            const s = snap(frame, r.start + 0.1 + j * 0.07, r.end);
            if (!s) return null;
            const correct = revealed && j === q.answerIndex;
            const k = correct ? ramp(t, r.reveal, r.reveal + 0.2, 0, 1, Easing.out(Easing.back(2.5))) : 0;
            return (
              <div
                key={j}
                style={{
                  position: 'absolute', left: SAFE.left, top: CHOICES_TOP + j * CHOICE_STEP, width: 812, height: 84, borderRadius: 20, boxSizing: 'border-box',
                  display: 'flex', alignItems: 'center', gap: 22, padding: '0 22px', background: correct ? th.accent : th.surface,
                  boxShadow: `0 10px 30px ${th.shadow}`, opacity: s.opacity * (revealed && !correct ? 0.45 : 1),
                  transform: `translateX(${(1 - s.k) * -50}px) scale(${1 + 0.05 * k})`, transformOrigin: 'left center',
                }}
              >
                <div
                  style={{
                    ...headlineStyle(th, 36), textTransform: 'none', width: 54, height: 54, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: correct ? th.textOnAccent : th.textOnSurface, color: correct ? th.accent : th.surface,
                  }}
                >
                  {'ABC'[j]}
                </div>
                <div style={{...headlineStyle(th, fitSize(c, 46, 690, 1, false)), textTransform: 'none', letterSpacing: -0.5, whiteSpace: 'nowrap', color: correct ? th.textOnAccent : th.textOnSurface}}>{c}</div>
              </div>
            );
          })}

          {sound
            ? tl.rounds.map((x, j) => (
                <React.Fragment key={j}>
                  <Sfx name="tick" at={x.reveal - 3} volume={0.55} />
                  <Sfx name="tick" at={x.reveal - 2} volume={0.55} />
                  <Sfx name="tick-high" at={x.reveal - 1} volume={0.55} />
                </React.Fragment>
              ))
            : null}
        </>
      ) : null}

      {/* end screen: closing signature, score prompt and tiers */}
      {end ? (
        <>
          <Signature theme={th} from={tl.finish + 0.05} to={tl.total + 1} lines={closing.labels} />
          <div style={{position: 'absolute', left: SAFE.left, top: 650, width: SAFE_WIDTH}}>
            <Label theme={th} from={tl.score - 0.1} to={tl.total + 1} text={scoreText} highlight={scoreHighlight} highlightAt={tl.score + 0.1} size={88} maxLines={2} />
            <Label theme={th} kind="body" from={tl.score + 0.3} to={tl.total + 1} text={`${band(0, P1)}: ${tiers[0]}`} size={50} maxLines={1} style={{marginTop: 18}} />
            <Label theme={th} kind="body" from={tl.score + 0.4} to={tl.total + 1} text={`${band(P1 + 1, P2)}: ${tiers[1]}`} size={50} maxLines={1} />
            <Label theme={th} kind="body" from={tl.score + 0.5} to={tl.total + 1} text={`${band(P2 + 1, N)}: ${tiers[2]}`} size={50} maxLines={1} />
            {comment ? <Label theme={th} kind="body" from={tl.score + sd * 0.3} to={tl.total + 1} text={comment} size={46} maxLines={2} style={{marginTop: 20}} /> : null}
            {subscribe ? <Label theme={th} kind="body" from={tl.score + sd * 0.55} to={tl.total + 1} text={subscribe.text} highlight={subscribe.highlight} size={46} maxLines={2} style={{marginTop: 16}} /> : null}
          </div>
          {credits ? <Label theme={th} kind="body" from={tl.score + 0.3} to={tl.total + 1} text={credits} size={28} maxLines={2} top={1330} /> : null}
        </>
      ) : null}

      <VoiceTrack episode={props.episode} cues={tl.cues} voice={voice} />
      {subtitles ? <Subtitles theme={th} cues={tl.cues} voice={voice} size={playing ? 54 : 60} /> : null}
    </AbsoluteFill>
  );
};
