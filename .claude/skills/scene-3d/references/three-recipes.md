# three.js recipes for Remotion

Contents: mounting the canvas in Remotion · lighting · materials · floor, shadows, backdrop · render chain · motion blur · depth of field · particles · performance · pitfalls.

Everything below is in place and commented in `assets/starter/world.ts` (three 0.187, Remotion 4.0.547). The values come from the second version of the trial; they are starting points, to be tuned on stills.

## Mounting the canvas in Remotion

- The world is created **once per render page** and kept in a module variable (`cache`): Remotion opens several pages in parallel, and each one builds its own. Creation is slow (lighting prefilter, material compilation): it is held by `delayRender('3D world', {timeoutInMilliseconds: 180000})`, then `continueRender`.
- The canvas is a `<canvas>` created by hand and attached to the document in a `useLayoutEffect`, which also calls `draw(world, t)`: the draw is synchronous and finished before the frame is captured.
- `new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, alpha: false})`. `preserveDrawingBuffer` is mandatory: without it, the capture reads an empty canvas. Anti-aliasing is done by the render targets (`samples: 4`) and by supersampling, not by the canvas.
- Size: `renderer.setPixelRatio(1)` and `setSize(1080 × scale, 1920 × scale, false)`, the canvas being displayed in CSS at 1080 × 1920. `scale = 1.1` is enough.
- WebGL needs the ANGLE renderer: `engine/remotion.config.ts` already sets it for the command line (`Config.setChromiumOpenGlRenderer('angle')`); the starter's scripts pass `chromiumOptions: {gl: 'angle'}` themselves, because the Node API does not read that file.
- No animation loop (`setAnimationLoop`, `requestAnimationFrame`): Remotion asks for each frame.

## Lighting

In order of importance: the environment, then the key light, then the rim light.

**Environment.** `const studio = new RoomEnvironment()`; luminous planes are added to it (`MeshBasicMaterial` whose colour goes above 1: these are sources); `scene.environment = new PMREMGenerator(renderer).fromScene(studio, 0.03).texture`; `scene.environmentIntensity = 0.5`.

| Softbox | Size | Position | Colour × strength | Role |
|---|---|---|---|---|
| Large, front left | 9 × 12 | (−11, 9.5, 9) | warm white × 3.2 | The big soft reflection |
| Fill, front right | 5 × 10 | (12, 7.5, 7) | amber × 1.8 | Opens up the other side |
| High strip at the back | 22 × 2.5 | (0, 14.5, −11) | cool white × 4 | The bright line on the edges |
| Low warm backdrop (for gold) | 26 × 5 | (0, 6, −13) | orange × 1.3 | What the top of the coins reflects |

The starter has the first three; the fourth comes from the trial, where the top of the coins had to reflect a warm light.

**Key light**: `DirectionalLight(0xfff0dc, 1.7)`, high, front left (−5, 13, 6 relative to the subject). It is the only one that casts shadows: a 4096 map, `bias −0.0004`, `normalBias 0.012`, `radius 10`, and a shadow box of ±7 units **that follows the subject** (otherwise the shadow loses its crispness).

**Rim light**: a `DirectionalLight` in the colour of the act, intensity 1.5 to 2, placed behind the subject, opposite the camera and a little to the side (it turns with the camera).

**Coloured accents**: a green or red `PointLight`, intensity 0 at rest, 14 when the act calls for it (a green glow while "it grows").

## Materials

| Material | Class | Settings |
|---|---|---|
| Gold | `MeshStandardMaterial` | colour `0xffc247`, `metalness 1`, `roughness 0.24` to `0.31` (vary from one coin to the next), `envMapIntensity 1.5`, relief through a drawn `bumpMap` |
| Glazed ceramic | `MeshPhysicalMaterial` | a frank colour, `roughness 0.28`, `clearcoat 1`, `clearcoatRoughness 0.06`, `sheen 0.4` |
| Marble, matte plastic | `MeshStandardMaterial` | `metalness 0`, `roughness 0.5` to `0.7` |
| Glossy black (an eye) | `MeshStandardMaterial` | `0x080305`, `roughness 0.09`, `envMapIntensity 0.3` |
| Paper | `MeshStandardMaterial` | `roughness 0.9`, a texture drawn on a canvas (titles, lines, figures) |
| Light source, sparkle | `MeshBasicMaterial` | a colour above 1 (`setRGB(1.25, 1.25, 1.25, LinearSRGBColorSpace)`): it triggers the bloom |
| "Ghost" object | `MeshStandardMaterial` | `transparent`, `opacity 0.8`, `emissive` in the alert colour, `emissiveIntensity 0.5` |

- A metal is not tuned by its colour but by what it reflects: if the gold is dull, enrich the environment.
- To draw attention to an object: raise its `emissiveIntensity` for a fraction of a second, do not change its colour.
- Textures are drawn in a 2D canvas (`CanvasTexture`): no file, no licence.

## Floor, shadows, backdrop

- **Floor**: a `Reflector` (three/examples) with a shader of its own: the reflection is read from the mipmap pyramid (`textureLod`, levels 2.2 and 3.8) so that it is blurred, weighted by a Fresnel term (stronger at grazing angles), plus a pool of light under the subject; very far away it becomes transparent and melts into the backdrop (no horizon line). `uMirror` 0.34 for a polished floor, 0.1 for a matte table.
- **Shadows**: a second plane in `ShadowMaterial({opacity: 0.55})`, 4 millimetres above the floor, which only receives the shadows.
- **Backdrop**: a full-screen rectangle in `ShaderMaterial`, drawn first (`renderOrder −100`, no depth test). Its colour depends on the **view direction**, not on the screen position: it turns with the camera and reflects correctly in the floor. A gradient from bottom to top, plus a horizon glow.
- **Mood**: one table of colours per act (top, bottom, glow, floor, pool, rim light) and a blend driven by the time. In the trial: blue-green (calm), red (alert), green (growth), night blue (paper).

## Render chain

`EffectComposer` on a half-float target (`HalfFloatType`), three passes:

1. `WorldPass` (hand-made): renders the scene in colour and depth, applies the depth-of-field blur, adds up the sub-frames;
2. `UnrealBloomPass(size, 0.2, 0.6, 1.0)`: strength 0.2, radius 0.6, threshold 1.0 (only what goes above white bleeds);
3. `OutputPass`: the ACES tone curve and the conversion to sRGB. Always last.

`renderer.toneMapping = THREE.ACESFilmicToneMapping`, exposure 1.

## Motion blur

For each frame, `n` sub-frames spread over the shutter opening: `t + ((i + 0.5) / n − 0.5) × shutter / 30`. Each sub-frame poses the world again (`pose`), is rendered, then added with a weight of `1/n` (additive blending in a half-float target).

| Situation | Sub-frames | Shutter |
|---|---|---|
| Normal | 3 | 0.55 |
| Whip pan | 12 to 14 | 0.85 |
| Tuning still | 1 | 0 |

The whip-pan intervals are declared in `plan.ts` (`WHIPS`). The cost of the render is proportional to the number of sub-frames: do not raise the general setting.

## Depth of field

In the same pass: for each pixel, the real distance is read back from the depth texture, the radius of the circle of confusion is `aperture × |distance − focus| / distance` (capped at 24 px), and samples taken along a spiral are averaged. A sample farther away than the pixel is limited, so that the blurred background does not bleed over the sharp subject.

- Focus: the distance from the camera to the target (`view.dist + view.focus`).
- Aperture: 0.3 in a wide shot, 0.5 to 0.6 in a medium shot, 0.8 to 1 in close-up.

## Particles

`THREE.Points` with a small radial-gradient texture, additive blending, no depth write. Positions are recomputed on every frame from `t` and `rand(i, seed)`. Two layers in the trial: 170 fine grains and 46 large, very transparent blurred discs. Sparks and shockwaves are `Sprite`s and planes created in advance and shown when needed.

## Performance

- Measured in the trial (an Apple M1): one full-quality still, 2 to 3 seconds; fourteen stills, one minute including the bundle; 39 seconds of film, 10 to 15 minutes.
- What costs: the sub-frames (each one renders the scene, the mirror and the shadows), the 4096 shadow map, the supersampling.
- To tune fast: `Q='{"scale":0.75,"blur":1,"blurWhip":4}'`; the text check runs without the 3D (`no3d`).
- Pools of objects created in advance (150 coins and 140 sparks in the trial) and made visible as needed: never create or destroy an object during the render.
- A small public folder (the `PUBLIC` variable of the scripts, `--public-dir` on the command line) avoids copying all of `engine/public` at each bundle.

## Pitfalls

- **Black canvas at capture**: `preserveDrawingBuffer` forgotten, or the draw launched outside the `useLayoutEffect`.
- **A picture that flickers or differs from one render to the next**: a state kept between two frames, a `Math.random()`, a clock.
- **Washed-out or burnt colours**: `OutputPass` missing or not last; the colour of a source written without stating the linear colour space.
- **Jagged or missing shadows**: a shadow box too large, or one that does not follow the subject.
- **Nearly white frames**: an object very close to the camera receives all the light; lower the bloom and the exposure during those frames.
- **A one-frame jump**: a pose that changes through a test (`if t > x`) instead of a continuous function.
- **Blurred or misplaced text**: text drawn inside the scene instead of in HTML.
- **Inconsistent floor reflection**: a backdrop computed from the screen position instead of the view direction.
- **Timeout on the first render**: creating the world is slow; keep 180 seconds on the `delayRender`.
