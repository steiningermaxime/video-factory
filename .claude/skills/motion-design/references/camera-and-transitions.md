# Camera and transitions

Contents: what the camera tells · describing a view · moves within a shot · transitions between sets · the loop · common defects.

The reference code is `plan.ts` of the 3D starter (`.claude/skills/scene-3d/assets/starter/`). The principles also hold for a 2D camera (a frame that slides and zooms over a map or a page).

An account's regular episodes keep the image rhythm of its art direction (factory default: hard cuts, a slow drift, at most one zoom per video). What follows is for a scene designed around motion.

## What the camera tells

| Intention | Camera choice |
|---|---|
| Present, set the scene | Wide shot, camera slightly high, slow drift |
| Make the viewer care | Move closer, slight roll, shallow depth of field |
| Alarm, break | Sharp pull-back in 0.25 s, opposite roll, colour flip |
| Show growth | The camera rises and pulls back with what grows |
| Compare | Wide frontal shot, both objects at the same scale, symmetrical |
| Insist on a detail | Close-up, everything else blurred |
| Conclude | Back to the framing of the first shot |

Each shot has **one** intention and **one** move. A shot that zooms, turns and rises at once says nothing.

## Describing a view

A view is described by quantities that mean something on screen, not by the position of the camera (type `View` in `plan.ts`):

- `target`, the point looked at; `dist`, the distance; `az`, the azimuth, and `el`, the elevation, in degrees;
- `x`, `y`: **the place in the frame where the target lands**, in pixels. This is off-centre framing (`setViewOffset` in three.js). The subject is thus placed in the band the grid reserves for it (y between 480 and 1410): it is moved in height, out of the centre of the frame, which titles and subtitles crowd. In width it stays on the axis of the frame (x = 540), the same as the texts; a subject moved to one side is a choice of composition (making room for a second object), never a default setting;
- `fov`, the field of view (28° in the trial: tight enough for objects not to distort); `roll`;
- `aperture` (0 = everything sharp, 1 = very blurred background) and `focus`, an offset of the focus distance.

A shot is a list of **keys** `[time, view]`. Between keys, a monotone cubic interpolation: the speed is continuous and there is never any overshoot (a camera that passes its target and comes back makes viewers seasick). Two keys 0.3 s apart give a sharp move; two keys far apart, a drift.

The times of the keys are beats derived from the voice (`BEAT.alert = word('04-number', 1) - 0.03`: just before word 1 of that line), never hard-coded numbers.

## Moves within a shot

- **Drift**: between two distant keys, a few degrees of azimuth and a few per cent of distance. It is the default move: no shot is still.
- **Push-in**: the distance shrinks by 5 to 15 % during the sentence. It reinforces what is being said.
- **Sharp pull-back**: the distance grows by 40 % in 0.25 s. For a break ("but there is a catch").
- **Orbit**: the azimuth turns by 20 to 40° during an enumeration. It shows the volume.
- **Follow**: the target rises with the object that grows (a share of the height of the pile is added to the target).
- **Roll**: 1 to 3 degrees, no more. Beyond that, the picture looks crooked.
- **Breathing**: a few tenths of a degree, continuously, periodic over the length of the video.
- **Shake**: on impacts only (see `motion.md`). Texts pinned to an object do not tremble: their position is computed without the shake.

The depth of field follows the shot: a wide aperture in close-up (0.8 to 1), a small one in a wide shot (0.3). The focus is on the target.

## Transitions between sets

Rule: **the set changes inside a movement, never inside a fade.** Three transitions were used in the trial.

**The whip pan.** The camera leaves fast towards the next set; the picture becomes a streak; we arrive.
- Duration 0.3 to 0.4 s: two camera keys 0.3 s apart, one on the old subject, the other on the new one.
- Motion blur does all the work: during the whip pan, 12 to 14 sub-frames per frame instead of 3, and a shutter almost fully open (0.85). Without blur, a whip pan is a jump.
- The sets stand side by side in the same world (9 or 40 units apart): the camera really travels from one to the other.
- The titles of the old shot leave just before (4 frames); those of the new one come in on arrival.

**The object that fills the frame** (object wipe, match cut). An object of the story comes towards the camera, covers the whole frame for one or two frames, and the set has changed behind it. Better still: the object becomes the first object of the next set (the last coin taken becomes the first coin poured).
- Pitfall: an object very close to the camera is very bright, hence one to three nearly white frames. Lower the exposure or the bloom during those frames.

**The page that sweeps across** (wipe). A large plane (a sheet, a map) comes from a corner, sweeps the picture and settles: it is already the next set.
- Pitfall: the landing must be damped; a page that flips at once as it settles gives a one-frame jump (spotted by the difference between consecutive frames).

Other useful transitions: **a hard cut on an impact** (the simplest; prefer it when the sound marks the hit); **match on action** (a gesture started in one shot ends in the next); **zoom transition** (entering a detail that becomes the next shot); **mask reveal** (a circle opens from the subject).

Not to be used in short videos: cross dissolve, fade to black, dark veil, decorative wipes (star, curtain).

## The loop

The last frame matches the first one: the same view (the last key is the starting view), the same objects in the same pose (during the last whip pan, the objects return to their position of frame 0), a periodic camera breathing. The texts, however, differ between the last frame and the first: this is accepted, but say so.

## Common defects

- A camera still for more than 2 seconds.
- The subject in the centre of the frame, under the title or on the subtitle.
- Several camera moves at once.
- Keys interpolated with overshoot: the camera oscillates as it arrives.
- A whip pan without motion blur, or too long (more than 0.4 s: the void between the sets shows).
- A text pinned to an object that trembles with the shake.
- The edge of the set visible at the end of a move (end of the floor, empty sky): enlarge the floor or melt it into the backdrop.
