---
name: motion-design
description: Make a video dynamic and professional through animation (rhythm timed on the voice, easing, overshoot, squash and stretch, camera moves, whip pans and match cuts, animated text, text placement, choosing between 2D, 2.5D, 3D, particles, cut-out or imported animations). Use whenever a video is animated or re-animated, when a render feels soft, slow, static or amateur, when texts are badly placed or off-centre, when writing the brief of an animation with the right terms, or when deciding how to put an idea in motion, even if nobody says the word "animation".
---

# Motion design

**Per-account override**: if `accounts/<id>/skills/motion-design.md` exists, read it after this skill; what it says replaces the matching general rule.

This skill says **how to put an idea in motion**, whatever the technique. It completes, without repeating them:

- `staging`: which objects go on screen, the word-by-word subtitles, "never a gap";
- `art-direction`: the visual principle, the palette, the safe zones;
- `scene-3d`: building a scene in three dimensions (three.js);
- `voice-pacing`: measuring and tightening the voice, on which all the timing depends.

It comes from one trial, redone twice: a remake of a finance explainer as a 3D scene. The first version was "not bad"; the feedback on it was: more dynamic, faster, texts better placed, more polished animation. Everything below is meant to get that result the first time. None of it has been validated on a published video yet.

The art direction of the account still rules. The factory default (skill `art-direction`) is a sober image rhythm: hard cuts, a slow drift within a shot, at most one zoom per video. The camera moves and transitions described here are for a scene designed around motion; an account that wants them in its regular episodes writes them into its art-direction override.

## The work plan

In this order. Each step saves redoing the next one.

1. **Start from the voice.** The timing is derived from the voice files (`durations.json`, `words.json`), never from an estimate. Measure the voice first (`python3 tools/voice_pace.py measure engine/public/voice/<episode>`) and tighten it if needed (skill `voice-pacing`): speeding up the voice after animating means re-timing everything.
2. **Write the beat sheet.** A table with three columns: the time, what the voice says, what happens on screen. One row per event, not per sentence. Each time is written as "word n of line k", not as a number of seconds: if the voice changes, everything follows.

   | Time | Voice | Screen |
   |---|---|---|
   | line `02-hook`, word 0 | "The Moon is leaving us." | The subject is already moving in; the hook title snaps in |
   | line `04-number`, word 1 ("four"), 1 frame early | "Almost four centimetres a year." | The counter locks, the mood colour flips, camera shake |
   | end of line `04-number` + 0.1 s | (silence) | Whip pan to the next set |

3. **Choose one technique per video** in `references/techniques.md` (2D, 2.5D, 3D, particles, cut-out…). One dominant technique, two at most: mixing styles is what looks amateur.
4. **Lay the text grid before animating** (see "Text placement"). The texts have their reserved place, centred on the middle of the frame; the subject is framed on the same axis, in what remains.
5. **Tune on stills.** Six to twelve key times, rendered and assembled into one contact sheet, with the zone guides drawn. A full render is launched only when the sheet is right (`AGENTS.md`, "Test stills"; the 3D starter has its own fast script, `stills.mjs`).
6. **Animate** with the rules of `references/motion.md`, then **frame and connect the shots** with `references/camera-and-transitions.md`.
7. **Check**, then say what was checked and how (see "Checking").

## What makes a video dynamic

Rhythm does not come from the speed of the objects, but from the number of changes the eye perceives and from how well they land on the voice.

- **A visible change every 2 to 3 seconds at most**: an object comes in, the camera changes axis, the mood colour flips, a number snaps. A shot where only the subtitle changes is a dead shot.
- **The first frame is already moving**, with the subject and the hook title visible from frame 0. No fade-in, no empty screen: viewers decide in the first second.
- **The event lands on the word.** An impact, a title or a colour flip is timed on the start of the word that carries it, one to three frames early rather than late: a picture that leads the sound feels right, a picture that trails it feels soft.
- **Come in fast, leave faster.** An entrance lasts 6 to 8 frames with a slight overshoot; an exit, 4 frames. Whatever lingers on screen slows everything down.
- **No dead air.** Between two lines: 0.06 to 0.12 s in the trial (the factory rule tolerates 0.5 s: a ceiling, not a target; the generic anecdote leaves 0.28 s). Sets follow one another **through motion** (a whip pan, an object that fills the frame), never through a fade to black: a dark veil of a few frames is enough to break the momentum.
- **Nothing is ever still**: the camera breathes (a slow drift), an object at rest keeps a tiny life (a sliding highlight, dust, a pulse).
- **One climax per video.** The strongest moment (the number, the punchline) gets the biggest effect: shake, flash, colour change, and 0.15 to 0.2 s of silence just before. If everything snaps, nothing snaps.
- **Contrast of rhythm**: a fast passage (years flying by) reads because a calm one comes before it. Alternate; do not speed everything up.
- **The loop**: the last frame matches the first one (same framing, same pose), and the video ends on the last word.

What the trial showed not to do: titles that repeat the voice word for word (the subtitle already does), objects passing behind the texts, a camera still for more than two seconds, a fade between two sets.

## Text placement

It is the most frequent complaint, and the only one that measurement can eliminate. **A badly placed text is seen before anything else**: a title that sits 25 px to one side is enough to look amateur, whatever the quality of the animation behind it. Placement is decided before animating, looked at on every contact sheet and measured before every delivery; a video with a text that is off-centre, outside the zone or over the subject is not delivered.

- **Centred means centred on the frame.** The axis of titles and subtitles is the middle of the frame, x = 540 (`CENTER_X` in `layout.ts`), and the subject at rest is framed on that same axis. The safe zone limits the **width** of a text; it **never** moves its axis: the left and right margins are equal. A centred text is therefore 800 px wide at most (`CENTERED_WIDTH`, from 140 to 940). If it does not fit, make it smaller or split it in two lines; do not push it sideways. The trial centred everything on the middle of the free zone instead: the whole video sat a few dozen pixels to the left, and it was the first thing noticed.
- **One axis and one alignment per video.** All titles and all subtitles share the same axis, and a given kind of text always comes back at the same height: titles do not wander from one shot to the next. A left-aligned text is a layout choice held through the whole video (the same margin everywhere, `SAFE.left`), never an accident. Only a label pinned to an object follows its object.

- **One fixed grid, written in the code.** The limits are the ones of `engine/src/core/layout.ts`, which stay the reference: `SAFE` (x from 64 to 940, y from 190 to 1600) and `SUBTITLE_TOP` (1450). `GRID` in the 3D starter's `plan.ts` mirrors them. Why these numbers: the platforms do not cover the same areas. Figures gathered for the trial (December 2026), on a 1080 × 1920 frame: TikTok about 108 px at the top, 320 at the bottom, 120 on the right; Reels 210 / 310 / 84; Shorts 120 / 300 / 96. Interfaces change: when in doubt, `layout.ts` wins.
- **Reserved bands**: titles at the top (y 250 to 560), the subject in the middle (480 to 1410), the subtitles in their band (1450 to 1600).
- **Two text blocks at most at the same time**, subtitle not counted. A block is a title and what goes with it.
- **A text does not move once it is placed**, and its place is reserved: nothing shifts around it when it appears. Only the entrance and the exit are animated.
- **Never a text over the subject**, never the subject behind a text: move the framing of the subject up, not the subtitle down.
- **Reading time**: at least 0.8 s, or 0.25 s per word. A word that stays 0.4 s is not read.
- **Sizes**: no useful text under 46 px (skill `art-direction`); the hook titles of the trial were 110 to 170 px; subtitles 58 to 64 px in a heavy weight.
- **Legibility**: every text over a picture has a shadow or a dark outline; the top of the frame is darkened by a discreet gradient under the titles.

The check is automatic: every text carries a `data-t` attribute, and `measure.mjs` (in the starter of the skill `scene-3d`; it works for any composition that logs the same record as `Starter3D.tsx`, with or without 3D) records its rectangle frame by frame and reports: texts outside the zone, **off-centre** texts (the middle of a title or a subtitle more than 6 px away from the axis), overlaps, texts over the subject, too many blocks, texts shown too briefly. It also prints the largest gap to the axis it found. On the contact sheets, the guides draw the axis of the frame: a text or a subject at rest that does not straddle the line is fixed before any render.

The measurement only sees the texts marked `data-t`. For a video that has none, check the centring by eye on stills with the axis drawn (`ffmpeg ... -vf "drawbox=x=539:y=0:w=2:h=1920:color=red:t=fill"`). The engine's own centred components (`Subtitles`, `Stamp`, `Counter`, the quiz countdown) sit on `CENTER_X`.

## Technical rules of Remotion

- **Every frame is a pure function of the frame number.** Everything is computed from `useCurrentFrame()`: no state kept from one frame to the next, no `Math.random()` (use a seeded one: `rand(i)` in the starter, or Remotion's `random(seed)`), no `Date.now()`, no `requestAnimationFrame`, no CSS transition or animation (they follow the clock, not the frame). Frames are rendered out of order and in parallel: whatever depends on the order flickers.
- **Whatever loads holds the render**: `delayRender()` then `continueRender()` for a font, a picture, a 3D scene.
- **One motion function per need** (`references/motion.md`) rather than stacked `interpolate` calls: `easeOut`, `overshoot`, `shock`, `punch`, `spring`.
- The `@remotion/*` packages named in `references/techniques.md` are not declared in `engine/package.json`; ask the user before adding a package.

## Writing the brief of an animation

When an animation is handed to an agent (or described to oneself), the result is worth what the brief is worth. Use the exact terms (`references/vocabulary.md`) and give, in this order:

1. **The goal and the tone**: what the viewer should feel in each act (calm, alarm, relief).
2. **The voice**: the voice folder, and the rule "every time is derived from `words.json`".
3. **The beat sheet**: the table time / voice / screen.
4. **The technique and the materials**: "stylised 3D, metallic gold and glazed ceramic, polished floor", not "nice".
5. **The camera, shot by shot**, in the words of the trade: "slow push-in", "20° orbit", "whip pan to the right in 0.3 s", "close-up, shallow depth of field".
6. **The transitions**: which one between each set, and the ban on fades to black.
7. **The texts**: the grid, the axis (x = 540, the middle of the frame) and the maximum width, the exact list of texts, which ones are subtitles and which ones are titles, the height of each kind of text.
8. **The numbers**: where they come from (one calculation file), no figure written twice.
9. **The checks expected**, and what the report must tell apart: verified on the rendered file, verified on stills, not verified.
10. **What is forbidden without the user's agreement**: any download, any added package, any voice generation, anything published.

## Checking

On the rendered file: the `video-tester` agent and `tools/check_video.py` (format, sound, gaps, black or frozen frames, contact sheets at 2 frames per second). In addition, for an animated video:

- **contact sheets** with and without the zone guides, looked at in full (guides are for stills only, never in the final render);
- **frame-by-frame sequences** on every transition, every impact and the loop;
- **the difference between consecutive frames** over the whole duration: an isolated spike is a one-frame jump (an object that flips at once), a zero is a frozen frame;
- **very bright or very dark frames** in the transitions (an object that fills the lens gives one or two nearly white frames);
- **`measure.mjs`** for the texts (zone, centring, overlaps, reading time): no anomaly at delivery, and the gap to the axis is quoted in the report;
- every displayed number compared with its source.

**What none of these checks sees**: motion at real speed, the smoothness of a whip pan, the effect of an impact, the voice by ear. The report says so in plain words, and the user watches the whole video before any new kind of video is published.

## Reference files

| File | Read it when |
|---|---|
| `references/vocabulary.md` | Writing a brief, describing a shot, looking for the exact term |
| `references/techniques.md` | Choosing how to animate an idea: the catalogue of techniques, their cost, how to build them |
| `references/motion.md` | Animating an object or a text: durations, motion functions, recipes |
| `references/camera-and-transitions.md` | Splitting into shots, tuning a camera, going from one set to the next |
