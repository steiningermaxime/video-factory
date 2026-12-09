// The plan of the film: duration, text grid, beats, camera. Nothing here draws anything: these are only numbers,
// shared by the 3D (world.ts), the texts (Starter3D.tsx) and the check (measure.mjs).
// In a real film, the duration and every beat are derived from the narration (durations.json, words.json):
// never write a time "by hand" when it corresponds to a spoken word.
import * as THREE from 'three';

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const TOTAL = 4; // seconds; the last frame matches the first one (loop)
export const FRAMES = Math.round(TOTAL * FPS);
const RAD = Math.PI / 180;

// ------------------------------------------------------------------ text grid (pixels, 1080 x 1920 frame)
// These numbers mirror engine/src/core/layout.ts (SAFE and SUBTITLE_TOP): if layout.ts changes, change them here too.
// Platforms draw their interface over the video: TikTok about 108 px at the top, 320 at the bottom, 120 on the right;
// Reels 210 / 310 / 84; Shorts 120 / 300 / 96. The grid fits in what stays free everywhere.
// CENTRED MEANS CENTRED ON THE FRAME: the axis is x = 540 (CENTER_X in layout.ts). The free zone limits how wide a text
// may be (equal margins on both sides); it never moves the axis. A text centred on the middle of the free zone (502)
// looks crooked.
export const GRID = {
  x0: 64, x1: 940, // every text fits between these two x positions (SAFE.left, SAFE.right)...
  y0: 190, y1: 1600, // ...and between these two y positions (SAFE.top, SAFE.bottom)
  axis: W / 2, // vertical axis of centred texts and of the subject at rest: the middle of the frame (CENTER_X, 540)
  width: 800, // widest a centred text may be: 2 x (x1 - axis) (CENTERED_WIDTH)
  titles: {y0: 250, y1: 560}, // title band
  subject: {y0: 480, y1: 1410}, // the 3D subject is framed here (it ends above SUBTITLE_TOP - 20)
  subtitles: {y: 1525, size: 64}, // subtitles: centred on this line, inside the band SUBTITLE_TOP (1450) to SAFE.bottom (1600)
};

// ------------------------------------------------------------------ the world, in units (the coin: radius 0.9)
export const COIN = {x: 0, r: 0.9, thick: 0.2, drop: 1.7}; // drop: height the fall starts from (the coin is whole in frame 0)
export const BALL = {x: 9, r: 1};

// ------------------------------------------------------------------ beats (seconds)
export const BEAT = {
  land: 0.5, // the coin hits the floor
  whip: 1.9, // whip pan to the ball
  jump: 2.55, // the ball jumps (anticipation just before)
  back: TOTAL - 0.4, // whip pan back to the coin: it is already up again, so the loop matches
};
export const JUMP_TIME = 0.46;
export const JUMP_HEIGHT = 0.45; // the ball does not rise into the title band

// ------------------------------------------------------------------ camera shakes (impacts): [time, strength in pixels]
const IMPACTS: [number, number][] = [[BEAT.land, 9], [BEAT.jump + JUMP_TIME, 6]];
/** Offset of the picture in pixels at time t (sum of the impacts, damped). */
export const shake = (t: number) => {
  let x = 0, y = 0;
  for (const [t0, a] of IMPACTS) {
    const d = t - t0;
    if (d <= 0 || d > 0.6) continue;
    const e = a * Math.exp(-d * 9);
    x += e * Math.sin(d * 58 + t0 * 7);
    y += e * Math.cos(d * 47 + t0 * 3);
  }
  return {x, y};
};

// ------------------------------------------------------------------ camera
/** A view: target, the point looked at; dist, the distance; az, el, the angles (degrees); x, y, the place in the frame
 *  where the target lands; fov; roll; aperture (0 = everything sharp); focus, an offset of the focus distance from the target. */
export type View = {target: number[]; dist: number; az: number; el: number; x?: number; y?: number; fov?: number; roll?: number; aperture?: number; focus?: number};
const AX = GRID.axis;
const A: View = {target: [COIN.x, 0.5, 0], dist: 10.5, az: -30, el: 14, x: AX, y: 1000, aperture: 0.8};
const B: View = {target: [BALL.x, 1.0, 0], dist: 12.5, az: 12, el: 8, x: AX, y: 1030, aperture: 0.6};
/** The keys of the shot, in time order. Two keys 0.3 s apart: a whip pan. */
const KEYS: [number, View][] = [
  [0, A],
  [BEAT.land, {...A, dist: 9.8, az: -25}], // push in during the fall
  [BEAT.whip, {...A, dist: 9.0, az: -10, el: 12}], // slow drift around the coin
  [BEAT.whip + 0.32, B], // whip pan
  [BEAT.back, {...B, dist: 11.6, az: 3}],
  [TOTAL, A], // whip pan back: same view as frame 0
];
/** Whip-pan intervals: there, many more sub-frames are rendered (long motion blur). */
const WHIPS: [number, number][] = [[BEAT.whip - 0.02, BEAT.whip + 0.36], [BEAT.back - 0.02, TOTAL]];
export const isWhip = (t: number) => WHIPS.some(([a, b]) => t >= a && t <= b);

const FIELDS = ['dist', 'az', 'el', 'x', 'y', 'fov', 'roll', 'aperture', 'focus'] as const;
const DEFAULTS: Record<string, number> = {x: W / 2, y: H / 2, fov: 28, roll: 0, aperture: 0, focus: 0};
const flatten = (v: View) => [v.target[0], v.target[1], v.target[2], ...FIELDS.map((k) => (v as any)[k] ?? DEFAULTS[k])];
/** Goes through every key with a continuous speed and no overshoot (monotone cubic); soft stop at both ends. */
const interpolateKeys = (keys: [number, View][], t: number): number[] => {
  const n = keys.length;
  if (t <= keys[0][0]) return flatten(keys[0][1]);
  if (t >= keys[n - 1][0]) return flatten(keys[n - 1][1]);
  let i = 0;
  while (t >= keys[i + 1][0]) i++;
  const P = keys.map((c) => flatten(c[1])), X = keys.map((c) => c[0]);
  const h = X[i + 1] - X[i], u = (t - X[i]) / h, u2 = u * u, u3 = u2 * u;
  const slope = (k: number, a: number) => (P[a + 1][k] - P[a][k]) / (X[a + 1] - X[a]);
  // tangent at a key: zero at both ends and at peaks, otherwise the harmonic mean of the two neighbouring slopes
  const tangent = (k: number, a: number) => {
    if (a === 0 || a === n - 1) return 0;
    const g = slope(k, a - 1), d = slope(k, a);
    return g * d <= 0 ? 0 : (2 * g * d) / (g + d);
  };
  return P[i].map((a, k) => (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * tangent(k, i) + (-2 * u3 + 3 * u2) * P[i + 1][k] + (u3 - u2) * h * tangent(k, i + 1));
};
export type FullView = Required<View>;
/** The view at time t. The camera is never still: it breathes (a slow drift, periodic over the length of the film,
 *  so that the loop matches). */
export const viewAt = (t: number, withShake = true): FullView => {
  const r = interpolateKeys(KEYS, t);
  const w = (2 * Math.PI) / TOTAL;
  const s = withShake ? shake(t) : {x: 0, y: 0};
  return {
    target: [r[0], r[1], r[2]], dist: r[3] * (1 + 0.006 * Math.sin(w * 3 * t + 2)),
    az: r[4] + 0.6 * Math.sin(w * 2 * t + 1), el: r[5] + 0.25 * Math.sin(w * 3 * t),
    x: r[6] + s.x, y: r[7] + s.y, fov: r[8], roll: r[9] + 0.2 * Math.sin(w * 2 * t + 0.5), aperture: r[10], focus: r[11],
  };
};
export const setCamera = (cam: THREE.PerspectiveCamera, v: FullView) => {
  const az = v.az * RAD, el = v.el * RAD;
  cam.fov = v.fov;
  cam.aspect = W / H;
  cam.near = 0.3;
  cam.far = 300;
  cam.position.set(v.target[0] + v.dist * Math.sin(az) * Math.cos(el), v.target[1] + v.dist * Math.sin(el), v.target[2] + v.dist * Math.cos(az) * Math.cos(el));
  cam.up.set(0, 1, 0);
  cam.lookAt(v.target[0], v.target[1], v.target[2]);
  cam.rotateZ(v.roll * RAD);
  // off-centre framing: the target lands on pixel (x, y) instead of the centre of the frame; this is what places the subject in the grid
  cam.setViewOffset(W, H, -(v.x - W / 2), -(v.y - H / 2), W, H);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
};
const labelCamera = new THREE.PerspectiveCamera();
const tmp = new THREE.Vector3();
/** Screen position (pixels) of a world point at time t, without the shakes: a text pinned to an object does not tremble. */
export const project = (t: number, p: number[]) => {
  setCamera(labelCamera, viewAt(t, false));
  tmp.set(p[0], p[1], p[2]).project(labelCamera);
  return {x: ((tmp.x + 1) / 2) * W, y: ((1 - tmp.y) / 2) * H};
};
/** Screen rectangle of a world box (corners a and b), to check that no text sits on the subject. */
export const projectBox = (t: number, a: number[], b: number[]) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) {
    const p = project(t, [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]);
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
  }
  return {x0, y0, x1, y1};
};
