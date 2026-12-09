---
name: voice-pacing
description: Speed up and tighten the voice of a video (measure the speaking rate and the pauses, shorten the gaps between lines, set the speed at generation, speed up afterwards without changing the pitch, shorten the pauses inside a line, re-time the word-by-word subtitles). Use when a video feels slow, when the user asks for more pace or a faster voice, before animating a video (the timing depends on the voice), or when the subtitles lag behind the sound.
---

# Voice pacing

**Per-account override**: if `accounts/<id>/skills/voice-pacing.md` exists, read it after this skill. An account's usual speaking rate and voice settings are in its sheet `accounts/<id>/ACCOUNT.md`.

The whole video is timed on the voice: tightening it is the most direct way to make a video livelier, and it must be done **before** animating. In the trial behind this skill (a remake of a finance explainer), the same take went from 45.3 s to 39.3 s of video without one more generation: 2.4 s saved on the voice itself (a 6 % speed-up and one shortened pause), 3.7 s on the gaps between lines (from 6.3 s to 2.6 s in total).

Three rules do not change: **the original take is never modified** (a copy is written), **a tightened voice is listened to by the user before it is published** (no automatic check judges whether a voice sounds natural), and **a generation costs credits** (never regenerate in a loop to try settings).

## Measure first

```
python3 tools/voice_pace.py measure engine/public/voice/<episode>
```

For each line: duration, words per second, silence at the head and at the tail, pauses inside (and before which word), and the words whose start in `words.json` is away from the real sound. It shows where the time is lost: in the text (too many words), in the rate (low words per second everywhere), in the pauses (one or two lines with 0.3 or 0.4 s of inner silence), or between the lines (which the tool does not see: that is in the composition). With a Piper voice there is no `words.json`: the tool still gives the durations and the pauses.

Reference point: the take of the trial, in English, ran at 3.0 words per second on average, 3.2 after tightening. For an account, the right reference is the rate of its episodes that hold viewers best: measure them with the same command.

## The levers, from the safest to the riskiest

Try them in this order and stop as soon as the pace is right.

**1. Write shorter.** The only lever with no side effect. A sentence dropped is time saved without touching the sound (skills `writing-anecdote`, `writing-quiz`, `writing-scenario`).

**2. Shorten the gaps between lines.** They are not in the voice files but in the timing of the composition (the start time of each line). The factory rule is 0.5 s at most; for a lively video, aim for 0.06 to 0.12 s, and 0.15 to 0.2 s before the line of the climax, which needs a breath to land. Then check that the animation of each shot still fits inside its line.

- **In a scene of your own** (an account scene, a 3D scene) the gap is yours to set. `chain(keys, voice, {start: 0.1, gap: 0.08})`, from `engine/src/core/timing.ts`, puts the same gap after every line. When one line needs a longer breath, build the start times yourself from a table of lines and silences (the timing file described in the skill `scene-3d`).
- **In the generic anecdote** the gap is not a setting: `engine/src/formats/Anecdote.tsx` calls `chain` without a gap, so every line is followed by `GAP`, 0.28 s. Making it adjustable is a change to shared engine code (`AGENTS.md`, "Change shared engine code"): an optional prop whose default keeps 0.28 s, and the user's agreement first. Do not edit `GAP` itself: every account's episodes would move.
- **In the quiz**, the thinking time after each question is a rule of `FACTORY-SPEC.md`, not dead air: leave it.

**3. Set the speed at generation.** Do this when generating anyway, not to fix an existing take.
- ElevenLabs: a `speed` field in the `voice_settings` of the narration script, which `tools/voice.py` passes through unchanged. ElevenLabs' documentation gives a range of 0.7 to 1.2 (1.0 by default) and warns that the extremes degrade quality (read in December 2026; the bounds were not confirmed on the text-to-speech endpoint itself: re-read the API reference before using it). Never tried in the trial.
- Piper: `"length_scale"` in the `piper` block of the script (below 1, the voice is faster).
- A new generation also changes the intonation: the whole take must be listened to again.

**4. Speed up the take afterwards.** No generation, the pitch of the voice is kept:

```
python3 tools/voice_pace.py tighten engine/public/voice/<episode> engine/public/voice/<episode>-tight --tempo 1.06
```

- 1.06 is the only value that has been tried (in the trial), and it has not been validated by ear. Up to about 1.08 the speed-up should stay discreet; the tool warns above 1.10, where it is likely to be heard. These are reference points, not measurements: only listening settles it.
- `--algo rubberband` gives more exact durations and often a cleaner sound, if the machine's ffmpeg has it (`ffmpeg -filters | grep rubberband`).

**5. Shorten the pauses inside the lines.** This changes the delivery: keep it for the pauses that the measurement shows to be long (0.3 s and more).

```
python3 tools/voice_pace.py tighten <source folder> <output folder> --tempo 1.06 --max-pause 0.18
```

The tool cuts in the middle of the silence, with a 20 ms crossfade, and always keeps 70 ms on each side so as not to clip a soft consonant ("f", "s", "sh"). A breath is not a silence: it is not cut. Never go under 0.12 s of pause: two groups of words stuck together become one, and the meaning changes.

**6. Cutting inside words: never.** If the rest is not enough, go back to lever 1.

## Plugging in the tightened voice

The tool writes the `.wav` files and the recomputed `durations.json` and `words.json` to the output folder (the word times follow the speed-up and the cuts). Point the composition at that folder: in a generic format the voice folder is the `episode` prop, so set it to `<episode>-tight`; the composition id, the narration script and the render names keep the episode name. Timing and subtitles re-align by themselves, since every time is derived from those two files. Then run `measure` on the output folder to see what remains.

If the voice is generated again, the tightened copy is stale: tighten the new take again.

## Timing the subtitles

The start of a word as the voice engine reports it is not always the start of the sound: after a tone tag at the beginning of a line, or after a silence, the word can be reported 0.10 to 0.25 s too late, and the subtitle lights up late. `measure` lists these words.

In a scene of your own, correct them for the subtitles only, without touching the beats of the animation: a small table (line, word number, shift in seconds) applied to a copy of the voice data that only the subtitles receive.

```ts
import type {VoiceData} from '../../core';

// Subtitles only: words the alignment reports late (line key, word index, shift in seconds).
const SUBTITLE_SHIFT: [string, number, number][] = [['03-number', 4, -0.25]];
export const subtitleVoice = (voice: VoiceData): VoiceData => ({
  ...voice,
  words: Object.fromEntries(
    Object.entries(voice.words).map(([key, words]) => [
      key,
      words.map((w, i) => {
        const shift = SUBTITLE_SHIFT.find(([k, n]) => k === key && n === i)?.[2] ?? 0;
        return shift ? {...w, start: Math.max(0, w.start + shift)} : w;
      }),
    ]),
  ),
});
// <Subtitles theme={theme} cues={cues} voice={subtitleVoice(voice)} />
```

The generic formats have no such hook: their subtitles read `words.json` as it is. Either report the late words, or correct their `start` by hand in the tightened copy's `words.json` (never in the original take); that also moves any highlight or stamp timed on those words, and the correction is lost if the copy is written again.

A subtitle lights up slightly **before** its word: one frame early it feels right, one frame late it feels late. The engine's `Subtitles` already leads each word by 0.02 s; subtitles drawn by a scene should lead by 0.04 to 0.05 s.

## Sound level

Tightening does not change the level: each line comes out at the level `tools/voice.py` gave it (about −21 dB on average, peak at most −3 dB). That level is final, and templates add no make-up gain: do not renormalise the lines one by one after tightening. `tools/check_video.py` checks the peak of the rendered video (−14 to −1 dB).

## Checking

- `measure` on the output folder: no long pause left, the expected rate.
- On the rendered video, `tools/check_video.py`: the `sound_gaps` list must be empty.
- Subtitles: on a few stills taken at the instant of a word, the highlighted word is the one being said.
- **The user listening**, to the whole take, the first time a setting is used on an account: rate, naturalness, inaudible cuts. Say in the report which lines were cut, and where.

## Pitfalls

- Speeding up after animating: every beat written in seconds is wrong. Beats are written from the words.
- `atempo` lengthens each file by a few milliseconds: negligible, but the durations are not exactly the original duration divided by the tempo. Always read `durations.json`, never compute.
- Too short a gap between two lines of different tone: the change of tone sounds false. Keep at least 0.1 s when the intention changes.
- On-screen texts that have become too brief: the voice goes faster than the reading (in the trial, a one-word title stayed only 0.47 s). Run the reading-time check again (`measure.mjs` of the 3D starter, skill `scene-3d`).
- Regenerating "to see": every attempt costs credits and returns a different take.
