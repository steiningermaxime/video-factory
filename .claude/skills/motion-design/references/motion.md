# Motion: durations, functions, recipes

Contents: reference durations · the motion functions · the principles that matter · recipes · common defects.

Every movement is a function of the time `t` (in seconds, `frame / 30`). The functions below are in `motion.ts` of the 3D starter (`.claude/skills/scene-3d/assets/starter/`); they work for HTML as well as for 3D.

## Reference durations (at 30 frames per second)

| Movement | Duration | Frames |
|---|---|---|
| Entrance of a text or an object | 0.2 to 0.27 s | 6 to 8 |
| Opacity on entrance | 0.07 s | 2 |
| Exit | 0.13 s | 4 |
| Slam of a title | 0.13 s of squash, then 0.17 s of rebound | 4 + 5 |
| Scale punch on a word | 0.3 to 0.45 s | 9 to 14 |
| Fall of an object | 0.3 s | 9 |
| Jump | 0.4 to 0.5 s, after 0.16 s of anticipation | 12 to 15 |
| Camera shake | 0.3 to 0.6 s, damped | 9 to 18 |
| Whip pan between two sets | 0.3 to 0.4 s | 9 to 12 |
| Camera push-in within a shot | the whole length of the shot | |
| Text to read | at least 0.8 s, or 0.25 s per word | 24 |
| Silence before the climax | 0.15 to 0.2 s | 5 or 6 |

An entrance longer than 8 frames feels soft; an exit longer than the entrance holds the eye on what is leaving.

## The motion functions

An `x` "from 0 to 1" is a progress: `(t - start) / duration`. An `x` "in seconds" is the time elapsed since the event: `t - start`.

| Function | Input | Gives | Used for |
|---|---|---|---|
| `clamp(x)` | number | x brought between 0 and 1 | Everything |
| `ramp(t, a, b)` | time | 0 before a, 1 after b | Cutting time into stretches |
| `smooth(x)` | 0 to 1 | soft start and soft stop | Camera move, colour fade |
| `easeOut(x)` | 0 to 1 | fast then slow (cubic ease-out) | Everything that comes in |
| `easeIn(x)` | 0 to 1 | slow then fast (cubic ease-in) | Everything that leaves or falls |
| `overshoot(x, strength)` | 0 to 1 | arrival with overshoot | Entrance of a text, of a label (strength 1.6 to 2.4) |
| `spring(x, stiffness, damping)` | seconds | 0 to 1 with bounces | An object that settles, a needle |
| `shock(x, stiffness, damping)` | seconds | 0, one peak, back to 0 while oscillating | Squash on impact, a start of surprise |
| `bump(x)` | 0 to 1 | 0, 1, 0 | Jump, anticipation, brief flash |
| `punch(x, strength, duration)` | seconds | 1 + strength, back to 1 | A text or an object that snaps on a word |
| `rand(i, seed)` | integer | stable number between 0 and 1 | Replaces `Math.random()` |
| `noise(x, seed)` | number | smooth variation between −1 and 1 | Drift, floating |
| `mix(a, b, k)` | | a towards b | Interpolation |

Compose rather than stack: the scale of a title can be `life.s * punch(t - wordTime, 0.2, 0.4)`, that is, its entrance multiplied by a scale punch when the voice says the word.

The engine has its own `ramp(t, t0, t1, a, b, easing)` in `engine/src/core/timing.ts`: it is eased and returns a value between `a` and `b`, where the starter's `ramp(t, a, b)` is linear and returns 0 to 1. Do not import both under the same name.

## The principles that matter

Among the twelve classic principles of animation, the ones that change everything in a 40-second video:

1. **Easing**: nothing moves at constant speed, except a camera drift.
2. **Anticipation**: a small opposite movement before the action (the ball crouches 0.16 s before it jumps).
3. **Squash and stretch at constant volume**: what the object loses in height, it gains in width (`width = 1 / sqrt(height)` for a round object). Dose: 10 to 30 %.
4. **Overshoot and settle**: every arrival goes a little too far and comes back.
5. **Overlap**: the elements of a group come in 2 or 3 frames apart; the appendages of a character arrive after the body.
6. **Secondary action**: an impact comes with a shockwave, a flash, a shake, but with one voice: these effects start from the same instant.
7. **Staging**: only one thing moves strongly at a time; the rest calms down.
8. **Weight**: a heavy object falls fast, bounces little, shakes the floor; a light object floats, bounces, spins.

## Recipes

**Entrance and exit of a text** (`life` in `Starter3D.tsx`): opacity from 0 to 1 in 2 frames; scale from 0.72 to 1 through `overshoot` in 7 frames; exit in 4 frames, upwards (−34 px) and fading.

**A title that slams**: scale `1 + 0.3 × (1 − x)²` for 0.13 s (it arrives too big and squashes down), then a small dip of 5 % for 0.17 s. With a camera shake of 6 px.

**A word underlined by the voice**: `punch(t - wordTime, 0.2, 0.4)` on the scale, and a colour change for as long as the word is being said.

**Counter**: the value follows the real calculation at every instant; at the final value it locks (accent colour, a `punch` of 24 %, a ring on the floor).

**Fall and impact**: height `h × (1 − u²)` (the acceleration of gravity); on impact, `shock` on the vertical scale (−30 %) and the horizontal one (+10 %), a shockwave that widens in 0.6 s, a shake, a flash of bloom.

**Jump**: anticipation through `bump` over 0.16 s (a crouch of 18 %), a parabola `4u(1 − u)`, a stretch proportional to the speed, `shock` on landing.

**An object that fills the frame** (for a transition): it comes towards the camera with `easeIn` (it accelerates), covers the whole screen for one or two frames, and the set changes behind it.

**Camera breathing**: slow sine waves added to the azimuth, the elevation and the distance, with a period that divides the length of the video (so the loop matches).

**Shake**: a sum of impacts `[time, strength in pixels]`, each one damped (`exp(−9 × d)`) and oscillating (`sin(58 × d)`). Strength 3 for a detail, 6 to 9 for a strong beat, 14 for the climax.

**Stagger**: `life(t, start + i × 0.07)` for element i.

## Common defects

- Linear motion: everything looks mechanical.
- Everything moves at the same time: nothing stands out.
- Slow fade-in entrances: the video feels slow whatever the voice does.
- Bounces too strong or too long on texts: they cannot be read during the bounce.
- Squash without keeping the volume: the object seems to shrink.
- An effect placed "roughly" on the voice: 3 frames late, it is noticed.
- State kept between two frames (accumulated speed, incremented counter): the picture flickers, or differs from one render to the next.
