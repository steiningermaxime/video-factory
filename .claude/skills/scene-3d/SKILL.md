---
name: scene-3d
description: Build a three-dimensional scene for a vertical video with three.js inside Remotion (objects built in code, studio lighting, gold, ceramic or paper materials, reflective floor, depth of field, motion blur, animated camera, texts laid over the picture, rendering). Use as soon as a video or a shot must be in 3D, or when the talk is about three.js, materials, light, reflections, a "pro render" or "making it less flat". Comes with a tested starter scene to copy.
---

# 3D scene

**Per-account override**: if `accounts/<id>/skills/scene-3d.md` exists, read it after this skill. The 3D must fit the account's art direction (skill `art-direction`): for an account whose principle is a scale model, the 3D is a scale model, not a black studio with gold in it.

Read `motion-design` first (work plan, rhythm, text placement, camera and transitions): this skill only adds what is specific to 3D.

**Status**: 3D has served one private trial (a finance explainer remade twice as a 3D scene), never a published episode. It lives in a sandbox, outside the shared engine code. `three` and `@types/three` are **not** dependencies of the engine: ask the user before adding them (`npm install three @types/three` in `engine/`). The starter was tested with three 0.187 and Remotion 4.0.547.

## When to choose 3D

Yes when material, weight or depth carry the idea: a quantity that piles up, two volumes to compare, an object being handled, an object-character that reacts. No when a map, a text or a flat diagram says the same thing: 3D is expensive (hours of tuning: the second version of the trial took close to three; a render of 10 to 15 minutes for 40 seconds, several times longer than a flat video) and every object in it is stylised, not photorealistic.

## Getting started: the starter

`assets/starter/` is a complete, tested scene (4 seconds, looping: a gold coin drops, whip pan, a ceramic ball jumps). It holds everything that makes the render: lighting, materials, floor, backdrop, particles, keyed camera, depth-of-field and motion blur, bloom, texts on a grid, automatic text check.

Once the user has agreed to install `three`, copy the starter into a sandbox outside `engine/src`, so that the shared type-check (`npx tsc --noEmit`, which covers `src`) is untouched while you experiment:

```
mkdir -p engine/sandbox
cp -R .claude/skills/scene-3d/assets/starter engine/sandbox/<name>
cd engine
npx tsc --noEmit -p sandbox/<name>/tsconfig.json
node sandbox/<name>/stills.mjs render/<name>-stills 0,0.5,0.9,2,2.8,4 guides     # stills, about 1 minute
node sandbox/<name>/measure.mjs render/<name>-measure                             # text placement check
```

Then rename the compositions in `Root.tsx` (`starter-3d`, `starter-3d-stills`; the scripts read the ids from the `COMP` variable) and replace the two objects with the subject of the film. The two scripts need `@remotion/bundler` and `@remotion/renderer`, which come with `@remotion/cli`. Their output goes to `engine/render/`, which is not in git.

Look at the stills side by side before going further:

```
ffmpeg -y -loglevel error -pattern_type glob -i 'render/<name>-stills/t*.jpg' -vf "scale=360:640,tile=6x1:padding=6:color=white" -frames:v 1 render/<name>-stills/sheet.jpg
```

| File | Role | Edit it for |
|---|---|---|
| `motion.ts` | Pure motion functions | Rarely |
| `plan.ts` | Duration, text grid, beats, camera (keys, whip pans, shakes), projection | The beat sheet and the framing |
| `world.ts` | The three.js scene: built once, then `pose(t)` and `draw(t)` | The objects, the light, the materials |
| `Starter3D.tsx` | The Remotion composition: the 3D canvas and the HTML texts over it | The texts |
| `stills.mjs`, `measure.mjs` | Fast stills; the text check | Almost never |

## From the starter to a film

A real film adds two files next to the others.

**A timing file**: every time of the film, derived from the narration. The trial imported the voice files directly and kept one table of lines, each with the silence left after it; every beat is then "word i of line k":

```ts
// timing.ts
import durations from '../../public/voice/<episode>/durations.json';
import words from '../../public/voice/<episode>/words.json';
import type {Cue, VoiceData} from '../../src/core/timing';

/** Lines of the voice, in order, each with the silence left after it (seconds). */
const LINES: [string, number][] = [['01-hook', 0.06], ['02-setup', 0.1], ['03-number', 0.18], ['04-question', 0.4]];
export const START: Record<string, number> = {};
let cursor = 0.04;
for (const [key, silence] of LINES) {
  START[key] = cursor;
  cursor += (durations as Record<string, number>)[key] + silence;
}
export const TOTAL = cursor;
/** Time at which the voice starts word i of a line. */
export const word = (key: string, i: number) => START[key] + (words as VoiceData['words'])[key][i].start;
/** For the engine's VoiceTrack and Subtitles. */
export const CUES: Cue[] = LINES.map(([key]) => ({key, at: START[key]}));
export const VOICE: VoiceData = {durations, words, audio: Object.fromEntries(LINES.map(([key]) => [key, true])), estimated: false};
```

In `plan.ts`, `TOTAL` and every entry of `BEAT` then come from this file (`land: word('03-number', 1) - 0.03`), never from a number of seconds written by hand. The sound and the subtitles are the engine's own components, imported from `engine/src/core` and fed with `CUES` and `VOICE`:

```tsx
<VoiceTrack episode="<episode>" cues={CUES} voice={VOICE} />
<Subtitles theme={resolveTheme('<id>')} cues={CUES} voice={VOICE} />
```

Once the scene plays the voice, run the two scripts with `PUBLIC=public`, so that the bundle holds the voice files. If the voice is tightened later (skill `voice-pacing`), point the two imports and the `episode` at the tightened folder: everything follows.

**One calculation file** when numbers are displayed: a single module computes every number shown from the sourced inputs of the fact sheet, and the scene reads them from there. No number is written twice.

When the scene becomes an episode: with `three` installed, move the whole folder to `engine/src/accounts/<id>/scenes/<name>/` and fix its relative imports (the scripts keep working from there, with their own entry point; the folder's `tsconfig.json` is no longer needed, since `npx tsc --noEmit` covers `src`). Give the film composition the episode name as its id and register it in the ACCOUNTS section of `engine/src/Root.tsx` like any other composition. The render, the test and the delivery then follow `AGENTS.md`.

## The rule that holds everything

**Every frame is a pure function of the time `t`.** `pose(world, t)` places every object, the camera and the lights from `t` alone; nothing is read from the previous frame. Consequences:

- objects are created once (`create`), then only moved, shown or hidden;
- no step-by-step simulation: a fall is written `h × (1 − u²)`, a particle `start + speed × t`;
- no `Math.random()` and no clock: `rand(i, seed)`;
- motion blur is obtained by drawing the same frame at several very close times and averaging them, which is only possible because `pose` is pure.

## What makes a render look professional, in order of effect

1. **Environment lighting.** A studio (`RoomEnvironment`) with large softboxes added, prefiltered by `PMREMGenerator` and set as `scene.environment`. This is what gives metals and glazes believable reflections; without it, gold is mustard yellow.
2. **Physical materials.** A colour, metal or not, a roughness; the rest comes from the light. Proven values are in `references/three-recipes.md`.
3. **Softened edges.** A cylinder with sharp edges looks computer-made; a turned profile with a raised rim and a bevel catches a line of light.
4. **A floor that reflects, and a contact shadow.** A blurred reflection (not a mirror), stronger at grazing angles, plus a plane that only receives the shadows. Without a shadow, the object floats.
5. **A backdrop that is not black.** A gradient with a horizon glow behind the subject; one mood colour per act, which flips on a word.
6. **A coloured rim light** behind the subject, opposite the camera: it lifts the subject off the backdrop.
7. **Depth of field**: the subject sharp, the background blurred. Strong in close-up, weak in a wide shot.
8. **Motion blur**: 3 sub-frames per frame in normal time, 12 to 14 during a whip pan.
9. **The tone curve and a measured bloom**: `ACESFilmicToneMapping`, bloom at 0.2, stronger for a fraction of a second on an impact.
10. **Floating dust**: it gives the scale and shows the depth of field.

The trial also showed what a first version lacks most: it is too dark. A nearly black backdrop and a single light look like a tech demo. Raise the backdrop, the pool of light on the floor and the rim light before touching the objects.

## Objects and characters

- Build with simple shapes: cylinder, sphere, turned profile (`LatheGeometry`), extruded shapes, textures drawn on a canvas (the relief of a coin, the lines of a page). No file to download.
- One world unit per reference object (a coin: radius 0.5 in the trial, 0.9 in the starter), and sets standing side by side in the same world (9 or 40 units apart) so that the camera travels from one to the other.
- An object becomes a **character** with eyes, eyebrows and a squash (skill `motion-design`, `references/techniques.md`, point 9). Every expression answers a word of the voice.
- A sculpted model (glTF) only comes in with the user's agreement and a checked licence.

## Camera

It is described by what it looks at and where the subject lands in the frame (`View` in `plan.ts`); keys interpolated without overshoot; framing moved in height to place the subject in its band, on the axis of the frame (x = 540); breathing; shakes on impacts; whip pans between sets. Everything is in `motion-design`, `references/camera-and-transitions.md`.

## Texts

In HTML over the canvas, never inside the 3D scene: sharp at any size, measurable, on the grid. Titles and subtitles are centred on the middle of the frame (`GRID.axis`, x = 540), like the subject at rest; the safe zone limits their width (`GRID.width`), it does not move their axis. `GRID` in `plan.ts` mirrors `SAFE`, `SUBTITLE_TOP`, `CENTER_X` and `CENTERED_WIDTH` of `engine/src/core/layout.ts`; if `layout.ts` changes, change `GRID` and the `ZONE` and `AXIS` of `measure.mjs` too. A text pinned to an object takes its place from `project(t, point)` (without the shake), clamped to the grid. The placement rules are in `motion-design`; `measure.mjs` checks them on every frame without rendering the 3D (under a minute).

The starter draws its own demo subtitles so that the check can measure them. The engine's `Subtitles` component carries no `data-t` mark: when a scene uses it in place of the demo subtitles, add an empty stand-in box over the whole subtitle band (centred on the frame, like the component), so that the check still sees it:

```tsx
<div data-t="subtitles" data-block="subtitle" data-kind="subtitle" data-size={60}
  style={{position: 'absolute', left: CENTERED_LEFT, width: CENTERED_WIDTH, top: SUBTITLE_TOP, height: SAFE.bottom - SUBTITLE_TOP}} />
```

## Rendering

- **Stills first.** `stills.mjs` bundles once and renders every requested time (`0,0.5,2`, or `a:b:step` for a sequence). To go fast: `Q='{"scale":0.75,"blur":1,"blurWhip":4}'`. Stills do not need the render lock.
- **Full render**: one at a time, under the lock `engine/.render-lock`, exactly as in `AGENTS.md` ("Render (with the lock)"); never remove someone else's lock. For a sandbox scene the entry point is its own `index.ts`: `npx remotion render sandbox/<name>/index.ts <composition id> render/<episode>-raw.mp4 --concurrency=2 --timeout=600000`. The timeout is longer than the factory's usual 300000: building the world is slow on every render page, and the trial used 600000. The starter itself has only been rendered as stills.
- **Duration**: 10 to 15 minutes for 40 seconds in the trial (an Apple M1). Run it in the background.
- **Quality**: `QUALITY` in `world.ts` (`scale`, supersampling, 1.1; `blur` 3; `blurWhip` 12 to 14; `shutter` 0.55). Raising these values lengthens the render in proportion.
- Never kill `chrome-headless-shell`.

## Checking

The checks of `motion-design`, plus these, specific to 3D:

- first frame: the subject is whole in the frame and already moving;
- no nearly white or nearly black frame in the transitions (an object against the lens);
- no visible edge of the floor and no horizon line;
- no flicker between two neighbouring frames (the sign of a kept state or of an unseeded random);
- `measure.mjs` reports no anomaly (no text off-centre, outside the zone or over the subject), and on the stills with guides the texts and the subject at rest straddle the axis line and the subject sits in its band.

And say in the report what nobody has seen: 3D is judged in motion by the user only.

## Known limits

- Stylised objects: simple, clean shapes, not photorealistic.
- A long render, one video at a time.
- The simplest set of the trial (a page on a table) was the flattest: a set needs at least one moving object and a background.
- Floor reflections: one reflective plane only, horizontal.
- None of this has yet been validated by eye and by ear on a published video.

## Reference file

`references/three-recipes.md`: values for materials and lights, the render chain, the pitfalls of three.js inside Remotion, performance. Read it before changing `world.ts`.
