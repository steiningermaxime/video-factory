---
name: staging
description: Make a video come alive with objects placed on the scene (tokens, pinned markers, measured arrows, circles, counters, stamps), rhythm of appearance, word-by-word subtitles of the voice, "never a gap". Use to split a script into shots, when a video feels static, or before adding a new visual element to the engine.
---

# Staging

**Per-account override**: if `accounts/<id>/skills/staging.md` exists, read it after this skill; what it says replaces the matching general rule. The account's signature phrases, tone and examples are in its sheet `accounts/<id>/ACCOUNT.md`.

These rules come from studying accounts that work (each account keeps its own survey in `accounts/<id>/research.md`). Keep their **method**, never their look: each account keeps its own visual principle (skill `art-direction`).

## The principle: one sentence, one event on screen

With every sentence spoken or displayed, something **happens on the scene**: a token lands, an arrow draws itself, a number counts up, a circle opens. Never more than 3 seconds without a visual event. A shot where only the text changes is a failed shot.

The "scene" is the account's stage: a map, a timeline, a periodic table, a cutting board, a pitch, a page of text. The objects below are placed **on** it, not floating above it.

## The object vocabulary

Every object is made of the account's material (defined in its art direction: wooden game pieces, paper cut-outs, chalk lines, enamel pins…): simple volumes, in the subject colour or the accent, casting a shadow on the scene when the style has shadows. No cartoon drawings, no emoji, no flat icons stuck on the image.

| Object | Used for | Default form |
|---|---|---|
| **Token** | A country, a team, a population, an actor, an ingredient | A board-game piece placed on the scene; it slides, tips over, multiplies |
| **Pinned marker** | Saying which item we talk about without writing it (a flag, a logo-free symbol, a date tag) | A small marker on a pin stuck into the scene. A flag is the **only exception to the palette rule**, and always small |
| **Measured arrow** | A distance, a journey, a time span | An accent line that draws itself from one point to another, with its measure label ("750 km", "312 years") |
| **Radius circle** | A range, an area, a zone of influence | A translucent accent disc that opens from a point, at the exact radius |
| **Counted tokens** | A proportion ("4 out of 10") | A row of tokens, some of which switch to the accent |
| **Counter** | A quantity that strikes | A giant number that rolls up to its value (`engine/src/core/Counter.tsx`) |
| **Stamp** | The word that settles it ("Wrong.", "×3") | A solid, tilted label, like the signatures (`engine/src/core/Stamp.tsx`) |
| **Bars** | Comparing two values | Two volumes standing on the scene, not a floating chart |

Real people (heads of state, celebrities, athletes) are **never** caricatured or represented by a figurine: a token carries the flag or the team colours, not the leader's or the player's face.

## Rhythm

- Opening: the subject is visible and named within the first second.
- An object enters over 6 to 8 frames, with a slight bounce; it never stays perfectly still for more than 2 seconds (breathing, pulse, camera drift).
- A hard cut when the place or the topic changes; otherwise the camera drifts towards the next object.
- One shot: one idea, one number. Two numbers on screen at the same time only to compare them.

## Sound

Factory default: the soundtrack is **the voice, and almost nothing else**. Only the quiz countdown tick remains, one per digit. An account may override this in its `ACCOUNT.md`.

If an account uses sound effects, each one matches what is seen (a continuous sound for a continuous movement, a one-off sound for a one-off event), stays discreet and never covers the voice. None is adopted before the user has heard it.

Expressiveness comes from the narration text: an intention tag at the start of the sentence, ellipses for a pause, CAPITALS to insist, an exclamation mark on the words that must snap. Tags in square brackets (`[excited]`, `[curious]`) only work with voice engines that support them (some ElevenLabs models do); with other engines, such as Piper, leave them out, or they will be read aloud.

## Never a gap

In a Reel or a TikTok, **a silence is noticed and makes viewers drop off**. Between two sentences of the voice: no more than 0.5 second.

- A shot lasts as long as its sentence, not as long as its animation. If an animation is longer than the sentence (an arc drawing itself, a zoom), speed up the animation or start the next sentence while it finishes.
- A text that must stay on screen to be read stays **while the voice says it**, never in the silence afterwards.
- The video ends on the last word: no silent second before the loop.
- Only exception: the quiz's thinking time, paced by the countdown ticks.
- `tools/check_video.py` lists every gap in the sound (`sound_gaps` in its `report.json`; stretches over 0.6 s, a small tolerance above the 0.5 s rule): the list must be empty for an anecdote.

## A voice that acts

A narration that is correct but calm from start to finish sounds monotonous. Every sentence has an intention, written into the narration text:

- an intention tag at the start of the sentence, and a second one in the middle when the tone shifts (`[excited]`, `[curious]`, `[dramatic]`, `[playful]`, `[amazed]`, `[impressed]`, `[warm]`), if the voice engine supports tags;
- the key number or word in CAPITALS, breaks marked with ellipses, an exclamation mark on what must snap;
- alternating intentions: question, suspense, punchline, enthusiasm. Two sentences in a row on the same tone is a defect;
- the voice is judged by ear: the first episode of each format is always heard by the user before publication.

## Bring the subject home

Every distant quantity is compared with something the account's audience knows: a distance as a well-known trip in their country, an area in football pitches or in a familiar region, a duration in school years, a price in an everyday item, a weight in bags of flour. The audience's country and language are in `ACCOUNT.md`. The video ends on a personal question ("Have you ever tried it?", "How many did you get?").

## Word-by-word subtitles

**Everything the narrator says is subtitled, in every video, word by word.** Many viewers watch without sound, and the word lighting up guides the eye.

- **Word by word**: the subtitle shows a short group (3 words or 18 characters at most, split after strong punctuation). The word being spoken is highlighted (accent badge, slight enlargement); words already said stay solid, words to come are dimmed.
- **Timed on the real voice**: the instant of each word comes from the voice engine (`tools/voice.py` writes `words.json` next to the audio files), never from an estimate. If the voice is regenerated, the subtitles re-align by themselves. If the engine gives no word timings (Piper), the subtitles fall back to the timing logic of `engine/src/core/timing.ts`; say so in the tester's report.
- **Nothing when the voice is silent**: the subtitle disappears at the end of the sentence.
- **Position**: centred on the middle of the frame (not on the middle of the safe zone), on a background of the brand colour, **as low as possible**: it is the last element above the bottom 320 px, below everything else (in a quiz, below the answers, never above them). It never sits on the subject of the scene: if space runs out, move the other elements and the framing of the subject up, not the subtitle. It never covers the key number or the correct answer.
- **Titles and subtitles**: big titles stay, shorter than the narration; the subtitle repeats the voice's exact sentence. Intention tags in square brackets are never displayed.
- Component: `engine/src/core/Subtitles.tsx`. An account override may change the size, the position or the effect, but never remove the subtitles.

## Before adding an object to the engine

1. Does it already exist in `engine/src/core/` (label, stamp, counter, subtitles, timing helpers) or in the account's folder `engine/src/accounts/<id>/`?
2. Can it be made in the account's material? If not, give it up.
3. Will it serve in at least three episodes? If not, no new component.
4. If it belongs in `engine/src/core/` (useful to several accounts), add it without changing the behaviour of existing components: new options are optional, with defaults that keep today's output (see `AGENTS.md`, "Shared engine files").
