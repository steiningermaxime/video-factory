---
name: writing-anecdote
description: Write or revise the script of a short video in the "anecdote" format (hook, signature phrases, structure, rhythm, ending); also used for the longer "deep dive". Use whenever you write, split into shots or critique the text and timing of an episode, or when a video "lacks punch".
---

# Writing an anecdote that hooks

**Per-account override**: if `accounts/<id>/skills/writing-anecdote.md` exists, read it after this skill; what it says replaces the matching general rule. The account's signature phrases, tone, language and target duration are in its sheet `accounts/<id>/ACCOUNT.md`.

The script starts from the validated fact sheet and adds nothing to it. It is written in two columns: the **on-screen text** (short, readable without sound) and the **narration** spoken by the voice (`engine/scripts/<episode>.voice.json`, one line per shot). Both say the same thing, down to the number.

## Duration

The target duration is a per-account setting in `ACCOUNT.md`. Default: **about 45 s** (40 to 50 s). About **60 s** is possible when the topic has a real thread.

At 45 s, the thread has 2 or 3 steps; at 60 s, 3 to 5. A minute is never obtained by stretching a 40-second anecdote: it takes **a thread**, one single question that carries the whole video, and steps that raise the stakes, each with a new fact and a new shot. If the topic cannot hold the target duration without filler, change topic.

## Required structure

| Time | Block | Rule |
|---|---|---|
| first second | **Opening signature** | The same phrase in every episode of the account, on the strongest image. No logo, no greeting, no context. |
| then | **Promise** | A surprising and true statement that opens a question without giving the answer. |
| then | **False lead** | The answer everyone would give, with its number, then refuted in one word. |
| then | **Revelation** | One single idea. The key number rises on screen while the image shows it. |
| then | **The thread** (2 or 3 steps at 45 s, 3 to 5 at 60 s) | Each step answers the question with a new fact, on a new shot, and goes further than the previous one: further away, bigger, more surprising. A step that only restates the previous one is filler: cut it. |
| then | **Proof** | A new shot, never the previous image frozen. The comparison starts from real things transformed in front of the viewer (two borders unfolded at the same scale, two timelines aligned, two portions on the same plate, two race times on the same track), ideally with a reversal: what seemed bigger is not. |
| end | **Closing signature + question** | The account's closing phrase, then an open question tied to the topic and the subscribe mention, all spoken by the voice: the video stops on the last word. |

The last frame must chain into the first (same place or same framing) so the loop is clean. The revelation must be complete before the loop: a replay caused by confusion is worth nothing.

For a **deep dive** (65 to 90 s), keep the same blocks but tell the thread in three acts (situation, turn, consequence), each with its own revelation.

## The account's signatures

They never change from one episode to the next. Both phrases of each account are in its sheet `accounts/<id>/ACCOUNT.md`.

For a new account, propose three pairs to choose from: an opening in the imperative, under five words, that points at the image; and a closing that answers it.

## Writing the promise

- It announces a concrete, quantified gap rather than a mere negation. Good: "Oxford was already teaching students more than two centuries before the Aztecs founded their capital." Weak: "Oxford is very old." Good: "Venus takes longer to turn once on itself than to go once around the Sun." Weak: "Venus is a strange planet." It never gives the answer away.
- Twelve words at most, three lines on screen at most, the surprising word highlighted.
- Forbidden: "Did you know that", "In this video", a closed question with an obvious answer, a superlative without a number.
- It must be true word for word: it goes in the fact sheet like any other fact. (The Venus example is true as worded, but "a day on Venus is longer than its year" is only true for one definition of "day": the precise wording matters.)

## Rhythm

- A visual change every 2 to 4 seconds: a new shot, a new text or a new line being drawn.
- Text snaps: in over 5 frames, out over 3. No slow fades.
- **Hard cuts by default.** One zoom at most per video, under one second, reserved for a change of scale (from the whole to the detail). Within a shot, the camera only drifts slightly.
- **Each shot lasts as long as its sentence**: timing is computed from the narration, and no silence longer than 0.5 s separates two sentences (skill `staging`, "Never a gap").
- A displayed text stays while the voice says it: count 0.3 s per word, 1.2 s minimum.
- **Every sentence of the narration has an intention** (suspense, question, punchline, enthusiasm), and it changes from one sentence to the next.

## Ending

- Subscribe mention: a single line at the end of the video, after the question, as defined in `FACTORY-SPEC.md` section 7; the account's phrase is in its sheet. Never a "part 2" or a promised answer without an episode ready.
- The final question is about a fact the video does not state: it must have a real, verifiable answer that could become an episode.

## Check before handing over the script

1. Does the first frame alone, without sound, make you want to stay?
2. Can a sentence be removed without losing the idea? If so, remove it, and find a real fact to replace it if the video falls under the target duration. Two sentences that repeat each other count as one.
3. Is every number, shown or spoken, in the fact sheet, with the same wording of uncertainty?
4. Is there more than one zoom? If so, replace with cuts.

## What these rules rest on

Research done in late 2026; redo it every six months. Guides agree on the structure (hook in 0 to 3 s, promise, content, short ending), on the uselessness of introductions, and on the looping ending. The percentages they quote come from tool vendors' blogs and are not verified: never reuse them as facts. No source found proves that a signature phrase grows an account: it is an identity choice, to be judged on the account's own statistics (3-second retention, full-view rate, comments).

- [Hook Engineering, DEV, 2026](https://dev.to/bulkdl/hook-engineering-the-science-of-the-first-3-seconds-in-short-form-video-2026-2jp9)
- [CapCut: first-three-second hook patterns](https://www.capcut.com/create/short-form-video-hooks-first-3-second-patterns)
- [CapCut: loops and replays](https://www.capcut.com/create/short-form-video-loop-count)
- [Crescitaly: TikTok retention 2026](https://blog.crescitaly.com/tiktok-retention-strategy-short-form-creators/)
- [Opus: 50 video editing tips](https://www.opus.pro/blog/video-editing-tips)
- [FluxNote: faceless geography channel guide](https://fluxnote.io/guides/faceless-geography-youtube-channel-guide) (written for one theme, but its warning is general: contested or sensitive topics risk mass reporting)

## Subtitles

All narration is subtitled word by word (skill `staging`). While writing, keep sentences short: they are split into groups of three words.
