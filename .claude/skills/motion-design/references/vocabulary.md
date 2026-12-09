# Animation vocabulary

The exact term saves a round trip: "a 0.3 s whip pan" is built right the first time, "a dynamic transition" is not. Each entry gives the term used by software, tutorials and documentation, and what it means. Use these terms in briefs, beat sheets and reports.

Contents: motion · camera · transitions · light and rendering · animated text · rhythm and editing · sound and voice.

## Motion

| Term | What it is |
|---|---|
| Easing | The way a value goes from A to B: never at constant speed (linear looks mechanical) |
| Ease-out | Fast then slow. For everything that **comes in** |
| Ease-in | Slow then fast. For everything that **leaves** or falls |
| Overshoot | The object goes a little too far, then comes back to its place: gives an entrance some snap |
| Settle | The small oscillations that follow the overshoot |
| Spring | Motion set by a stiffness and a damping rather than by a duration |
| Anticipation | The small opposite movement before the action (crouching before a jump): it prepares the eye |
| Squash and stretch | The object flattens on impact and stretches with speed, **at constant volume**: gives weight |
| Follow-through | What keeps moving after the body has stopped (ears, a tail, a cord) |
| Overlapping action | The parts of an object neither start nor arrive at the same time |
| Secondary action | A supporting movement that underlines the main one (a blink, sparks) |
| Arcs | Natural trajectories are curved, not straight |
| Timing and spacing | How many frames a movement lasts, and how they are spread |
| Hold | Leaving a pose still for as long as it takes to read it (never fully frozen: see moving hold) |
| Moving hold | A held pose that barely moves: breathing, drift |
| Stagger | Several elements come in one after the other, 2 or 3 frames apart |
| Impact frame | One or two high-contrast frames (flash, white) at the instant of a hit |
| Smear frame | The object stretched into a streak over one frame to suggest speed |
| Camera shake | A short, damped tremor of the picture on an impact |
| Shockwave | A ring that widens from an impact |
| Punch, pop, scale bump | A text or an object grows at once, then returns to its size |
| Slam | A title arrives too big and squashes down to its size in 3 or 4 frames |
| On ones / on twos | One pose per frame (smooth) or one pose every two frames (choppy, hand-made look) |
| Procedural animation | Motion computed by a formula rather than set key by key |
| Keyframe | A pose fixed at a time; the software computes the in-between (interpolation) |
| Noise | Random but smooth variation, for a natural drift or float |

## Camera

| Term | What it is |
|---|---|
| Wide, medium, close-up, extreme close-up | The scale of the shot |
| Establishing shot | Shows the place and what is there |
| High angle / low angle | Camera above (the subject looks small) or below (it looks strong) |
| Top-down, overhead | Camera straight above |
| Push-in, dolly in / pull-out, dolly out | The camera really moves forward or back (the perspective changes) |
| Zoom | The focal length changes, the camera does not move (the perspective does not change) |
| Dolly zoom | Moving forward while zooming out: the background warps, the subject keeps its size |
| Truck, tracking shot | The camera slides sideways |
| Pan (horizontal), tilt (vertical) | The camera turns on the spot |
| Orbit, arc shot | The camera turns around the subject |
| Crane, boom, pedestal | The camera rises or descends |
| Roll, Dutch angle | The horizon tilts: tension, imbalance |
| Drift | A very slow, continuous movement: the camera "breathes" |
| Handheld | A slight continuous tremor |
| Focal length, field of view (FOV) | Short focal length = wide and distorted; long = tight and flattened (28° of field in the trial) |
| Depth of field (DOF) | The zone in focus; shallow depth = blurred background, the subject stands out |
| Aperture | The wider it is, the stronger the background blur |
| Bokeh | The look of the out-of-focus areas |
| Rack focus | The focus moves from one object to another within the same shot |
| Off-centre framing, view offset | The subject is not in the centre of the frame but where the layout wants it |
| Rule of thirds, lead room | Place the subject on a third; leave space in front of what moves or looks |
| Parallax | Near layers move faster than far ones: this is what gives depth |

## Transitions (going from one shot to the next)

| Term | What it is |
|---|---|
| Hard cut | An instant change. The default, when the place or the idea changes |
| Match on action, cut on action | Cutting in the middle of a gesture, which continues in the next shot |
| Match cut | An object becomes another one of the same shape or in the same place (the last coin taken becomes the first coin poured) |
| Whip pan, swish pan | A pan so fast that the picture becomes a streak; the set changes inside the blur |
| Object wipe | An object crosses or fills the frame and uncovers the next shot |
| Wipe | A line sweeps the picture |
| Cross dissolve | The two shots blend. Slow: avoid it in short videos |
| Fade to black, dip to black | Banned between two sets: it stops the video |
| Smash cut | A brutal cut between two opposite moods (calm / shock) |
| Jump cut | A jump in time without changing the frame |
| Zoom transition | Zooming into a detail that becomes the next shot |
| Morph | One shape turns into another |
| Mask reveal | The next shot appears through a growing shape |
| J-cut / L-cut | The sound of the next shot starts before its picture, or the sound of the previous one runs over |
| Seamless loop | The last frame flows into the first one |

## Light and rendering

| Term | What it is |
|---|---|
| Three-point lighting | Key light, fill light, rim light (back light) |
| Key light | Gives the direction and the shadows |
| Rim light | Behind the subject: draws its outline and lifts it off the background |
| Softbox | A large soft source; it is what shows as a reflection on a shiny object |
| Image-based lighting (IBL), environment map, HDRI | The whole surroundings light the object and reflect in it: what makes a metal believable |
| Physically based rendering (PBR) | Materials described by physical quantities rather than by tricks |
| Albedo, base color | The material's own colour |
| Roughness | 0 = mirror, 1 = matte |
| Metalness | 1 for a metal (coloured reflections), 0 for everything else |
| Clearcoat | A glossy layer on top (glazed ceramic, car paint) |
| Fresnel | A surface reflects more when looked at from a grazing angle |
| Soft shadows | Blurred shadow edges: a wide source |
| Ambient occlusion (AO) | Darkening of hollows and contacts |
| Contact shadow | The small crisp shadow under the object: without it, the object floats |
| Bloom, glow | Highlights bleed a little: dose it carefully, it turns gaudy fast |
| Tone mapping (ACES, filmic) | Brings strong lights back into what the screen can show, without clipping them |
| Color grading | The overall colour mood; one colour per act |
| Vignette | Slightly darker corners: brings the eye back to the centre |
| Film grain | Fine noise that breaks the "too clean" look |
| Chromatic aberration | Coloured fringes at the edges: a lens effect, in very small doses |
| Motion blur | What moves fast leaves a trail; without it, a fast movement stutters |
| Shutter (angle, speed) | The share of a frame's duration during which "the camera sees": sets the length of the trails |
| Anti-aliasing, supersampling | Smooth edges; rendering larger, then scaling down |
| Bevel, fillet | An edge that is never perfectly sharp: it is what catches the light |
| Post-processing | The effects applied to the picture after the scene is rendered |
| Shader | A small program that computes the colour of each pixel |
| Particles | Many small elements (dust, sparks, ashes) driven by one rule |
| Mesh, model | The 3D shape; "low-poly" = few facets, visible |
| Rig | The skeleton that lets a character move |

## Animated text

| Term | What it is |
|---|---|
| Kinetic typography | The text itself is the animation |
| Word-by-word captions, karaoke captions | The word being spoken is highlighted at its real time |
| Typewriter | The letters appear one by one |
| Count-up, odometer, ticker | A number that rolls up to its value |
| Highlight | A band of colour draws itself behind a word |
| Tracking animation | The space between letters opens or tightens |
| Hook title | The text of the first second |
| Lower third | An information strip in the lower part of the frame (move it up here: the bottom is covered by the platform interface) |
| Badge, pill, tag, callout | A small text in a solid shape, often pinned to an object |
| End card | The last screen (logo, question) |
| Safe zone, safe area | The part of the frame the platform interface does not cover |

## Rhythm and editing

| Term | What it is |
|---|---|
| Hook | The first second, the one that stops the thumb |
| Beat | An event of the story; listed in a "beat sheet" |
| Shot list, storyboard | The list of shots, then their drawings |
| Animatic | The storyboard edited on the voice, before animating |
| Pattern interrupt | A sudden change (colour, scale, silence) that revives attention |
| Climax, payoff | The moment the promise of the hook is kept |
| Pacing | The overall rate of events |
| Speed ramp | Speeding up then slowing down within the same shot |
| Freeze frame | The picture stops for an instant |
| B-roll | Pictures that illustrate what the voice says |
| Retention | The share of viewers still there at each second |

## Sound and voice

| Term | What it is |
|---|---|
| Time-stretching (`atempo`) | Speeding up or slowing down without changing the pitch of the voice |
| Pitch | Low or high; it must not move when the voice is sped up |
| Speaking rate | Words per second |
| Gap, dead air | Silence between two lines |
| Crossfade | A 20 ms join between two pieces of sound, to avoid a click |
| Mean level, peak level (dB) | What the factory's tools measure: `tools/voice.py` sets each line, `tools/check_video.py` checks the rendered video |
| Integrated loudness (LUFS) | The average perceived volume of a whole soundtrack, as platforms and mastering tools measure it |
| True peak (dBTP) | The real peak of the signal, between samples |
| Limiter | Keeps peaks from going over a ceiling |
| Ducking | The music drops when the voice speaks |
| Sound effect (SFX), foley | The sound of an event on screen |
| Text-to-speech (TTS) | The generated voice |
| Forced alignment, word timestamps | The start and end time of each word |
