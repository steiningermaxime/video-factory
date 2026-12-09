# Catalogue of animation techniques

For each technique: what it is, when to choose it, what it costs, how to build it in Remotion, and its pitfalls. A video takes **one dominant technique**; a second one may support it (a counter in a 3D scene).

Contents: choosing · 1 animated text · 2 2D shapes and paths · 3 animated data · 4 parallax (2.5D) · 5 3D built in code · 6 3D with models · 7 particles · 8 shaders · 9 simple character · 10 cut-out and stop motion · 11 the account's own stage · 12 imported animations · 13 isometric · 14 hand-drawn line · 15 fluids and drops · 16 picture finishing · Remotion packages.

## Choosing

| The idea to show | Technique that fits | Why |
|---|---|---|
| A number, a comparison, a change over time | Animated data (3), on the account's stage | We count what we show |
| A quantity that piles up, an object being handled | 3D built in code (5) | Weight, material and depth speak for themselves |
| A place, a distance, a journey | The account's own stage (11): a map, a timeline | The audience already knows how to read it |
| A quote, a question, a list | Animated text (1) | Nothing else to look at |
| A photo, a document, an archive | Parallax (4) | Brings a still picture to life |
| A mechanism, an abstract path | Shapes and paths (2) | Simple and readable |
| An emotion, a character that reacts | Simple character (9) | Two eyes are enough to be understood |
| A product, a logo supplied by a third party | Imported animations (12) | No point in redoing what exists |

Order of cost (from the cheapest to the most expensive, in build time and render time): animated text < 2D shapes < animated data < parallax < the account's stage < cut-out < simple character < 3D built in code < 3D with models.

Before adding a technique to a video, two questions: does it serve the idea or only the effect? Does it fit the account's art direction (skill `art-direction`)? If not, give it up.

## 1. Animated text (kinetic typography)

The text is the picture. Fits hooks, questions, punchlines.

- **Recipes**: a title that slams (arrives at 130 % and squashes to 100 % in 4 frames, slight rebound); word by word, timed on the voice; a word counter (the words of a question numbered one by one as they are written); a highlight that draws itself; a key word that changes colour at the instant it is said.
- **Remotion**: absolutely positioned HTML, with `transform` (scale, translation) and `opacity` computed from the frame. One fixed-width box per line, so that nothing shifts. The engine's `Label`, `Stamp` and `Counter` (`engine/src/core/`) already cover the common cases.
- **Pitfalls**: never animate `font-size` or `letter-spacing` on a text that must stay in place (the layout jumps); break lines by hand; a text that says the same thing as the subtitle is one too many.

## 2. 2D shapes and paths (motion graphics)

Circles, arrows, lines that draw themselves, shapes that transform.

- **Recipes**: a stroke that draws itself (`stroke-dasharray` and `stroke-dashoffset` driven by the frame); an arrow that follows a curve; a shape that morphs; a circular mask that reveals the next shot.
- **Remotion**: inline SVG. The package `@remotion/paths` measures a path, reveals it progressively and interpolates between two paths; `@remotion/shapes` provides basic shapes.
- **Pitfalls**: constant stroke widths throughout the video; rounded ends; no more than two accent colours.

## 3. Animated data

Counters, bars, curves, counted tokens. The rule of `staging` applies: volumes standing on the scene, not a floating chart.

- **Recipes**: a counter that rolls and then locks (colour change and scale punch at the final value); a bar or a pile that grows with the real value; one token per unit (one coin = 1,000 of the currency); a difference shown by elements of another colour.
- **Rule**: everything displayed comes out of one calculation file (one module that computes every number shown, from the sourced inputs); no number is written twice.
- **Pitfalls**: a rounded counter can step back (2,200 then 2,100): round down, or smooth; fixed-width digits (`font-variant-numeric: tabular-nums`) and a fixed-width box, otherwise the number trembles; never a "0" shown one frame before the real value.

## 4. Parallax (2.5D)

Flat layers placed at different depths; the camera slides and the near layers move faster. Brings a photo, an engraving or an old map to life.

- **Recipes**: cut out the subject, fill the background behind it, spread the layers in depth, push the camera in slowly; add dust and a slight blur on the background.
- **Remotion**: in CSS, a container with `perspective` and layers in `translateZ`; or textured planes in three.js when a real depth-of-field blur is wanted.
- **Pitfalls**: the cut-out shows as soon as the camera moves too much (stay under 5 % of displacement); the licence of every picture goes in the fact sheet.

## 5. 3D built in code

Objects built from simple shapes (cylinders, spheres, turned profiles), lit as in a studio. This is the technique of the trial. See the skill `scene-3d`.

- **When**: accumulation, comparison of volumes, an object being handled, a need for material (gold, ceramic, paper).
- **Cost**: the highest; 10 to 15 minutes of render for 40 s in the trial; stylised objects, not photorealistic.

## 6. 3D with models

Sculpted models (glTF format) loaded into the scene: more detail than with simple shapes.

- **First of all**: a model is a file to download, so **ask the user** and **check the licence** (attribution noted in the fact sheet). Never a model representing a real person.
- **Remotion**: three.js's `GLTFLoader`, with the loading held by `delayRender`. Watch the weight of the files in `engine/public/accounts/<id>/`.
- **Pitfalls**: the materials and the scale of a model rarely match the rest: redo them; a very detailed model next to simple shapes clashes.

## 7. Particles

Dust, sparks, ashes, confetti, rain.

- **Rule**: the position of each particle is **computed** from the time (`position = start + speed × t`, with a seeded random for the start and the speed); it is never incremented from one frame to the next.
- **Uses**: slow dust in depth (scale and depth); sparks on an impact; an object that turns to dust (the climax of the trial).
- **Pitfalls**: too many particles blur the subject; keep them out of the text bands.

## 8. Shaders

A small program computes each pixel: living gradient backdrops, reflective floors, distortions, transitions.

- **Uses**: a sky backdrop with a horizon glow; a blurred reflection; a heat haze; a reveal through a pattern.
- **Remotion**: three.js's `ShaderMaterial`; any animation goes through a uniform that holds the time.
- **Pitfalls**: slow to tune; keep it for what no other technique can do.

## 9. Simple character

An object becomes a character with very little: two eyes, eyebrows, a squash.

- **Recipes** (a piggy bank, in the trial): eyes that blink at fixed times; eyebrows that rise (joy) or frown (worry); the body squashes when it receives something, jumps for joy, sags when something is taken from it; ears and tail lag behind the body.
- **Rule**: every expression answers a word of the voice. A character that fidgets for no reason distracts.
- **Forbidden**: representing or caricaturing a real person (skill `staging`).

## 10. Cut-out, collage, stop motion

Flat elements with cut edges and light drop shadows, animated "on twos" (one pose every two frames) for a hand-made look.

- **Remotion**: round the time to a multiple of two frames before computing the poses (`Math.floor(frame / 2) * 2`); keep the camera smooth.
- **Pitfalls**: the choppiness must be deliberate and constant; do not mix it with smooth objects.

## 11. The account's own stage

A map, a timeline, a table, a board: the stage the account's audience already knows (skill `staging`: tokens, measured arrows, radius circles) and its art direction.

- **What this skill adds**: transitions through motion between two places (a whip pan along the journey); a marked climax; a camera that breathes.

## 12. Imported animations

- **Lottie** (vector animations exported from After Effects): package `@remotion/lottie`. **Rive**: `@remotion/rive`. **GIF**: `@remotion/gif`. **Video**: Remotion's video components.
- **First of all**: ask the user before any downloaded file, and note its licence; an imported file keeps its own style, which must agree with the account's.
- **Screen recording, interface mock-up**: rebuild the interface in HTML rather than filming a screen (sharp at any size, no personal data visible).

## 13. Isometric

A perspective view with no vanishing point, at 30°. Readable, "scale model" look. In three.js: an orthographic camera. Fits diagrams of places and flows.

## 14. Hand-drawn line

A line that draws itself as if by hand, sometimes with a slight wobble ("boil") obtained by changing the path a little every two or three frames, with a seeded random. Fits an account whose principle is a blackboard or a notebook.

## 15. Fluids and drops

Shapes that merge like drops (an SVG blur filter followed by a contrast threshold); a container that fills up. Fits a flow, a mixture. Expensive to render: limit the filtered area.

## 16. Picture finishing

Vignette, grain, a dark gradient under the titles, a light bloom. These are finishing touches: they come last, at a barely visible dose, and stay the same from start to end.

## Useful Remotion packages

`engine/package.json` declares only `remotion`, `@remotion/cli` and `@remotion/google-fonts`. **Ask the user before adding a package**, and add it at the same version as `remotion`. Some of the packages below sit in `node_modules` as dependencies of others: that is not a declaration, do not import them until they are in `package.json`. Their existence was verified on the npm registry in December 2026; read a package's documentation before using it: what is said of each one here is written from memory.

| Package | Used for |
|---|---|
| `@remotion/paths` | Measuring an SVG path, revealing it, interpolating between two paths |
| `@remotion/shapes` | Basic SVG shapes (circle, star, polygon…) |
| `@remotion/transitions` | Ready-made transitions between sequences (fade, slide, wipe…) |
| `@remotion/motion-blur` | Motion blur for HTML or SVG elements (trails, frame averaging) |
| `@remotion/noise` | Smooth noise in 2, 3 or 4 dimensions |
| `@remotion/layout-utils` | Measuring a text, fitting it to a width |
| `@remotion/animation-utils` | Composing CSS transforms |
| `@remotion/media-utils` | Reading a sound: duration, waveform, spectrum (animating on the voice) |
| `@remotion/captions` | Subtitles: splitting into pages and words |
| `@remotion/lottie`, `@remotion/rive`, `@remotion/gif` | Imported animations |
| `@remotion/three` | A three.js scene written as React components (React Three Fiber); the trial and the starter use three.js directly |
| `@remotion/skia` | Accelerated 2D drawing (React Native Skia) |
