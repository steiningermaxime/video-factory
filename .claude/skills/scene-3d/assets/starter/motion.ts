// Small motion functions. All of them are pure: same input, same output, no state.
// Convention: an x "from 0 to 1" is a clamped progress; an x "in seconds" is the time elapsed since the event.

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before a, 1 after b, linear in between. */
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** Soft start and soft stop (ease-in-out). */
export const smooth = (x: number) => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
/** Ease-out (cubic): fast then slow. For everything that comes in. */
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** Ease-in (cubic): slow then fast. For everything that leaves or falls. */
export const easeIn = (x: number) => Math.pow(clamp(x), 3);
/** Arrival with overshoot ("back"): goes a little too far, then comes back. */
export const overshoot = (x: number, strength = 1.6) => {
  const u = clamp(x) - 1;
  return 1 + (strength + 1) * u * u * u + strength * u * u;
};
/** Damped spring: 0 -> 1 with bounces (x in seconds, not clamped). */
export const spring = (x: number, stiffness = 18, damping = 7) => (x <= 0 ? 0 : 1 - Math.exp(-damping * x) * Math.cos(stiffness * x));
/** Shock: 0 at time 0, one peak, then back to 0 while oscillating (x in seconds). For the squash on impact. */
export const shock = (x: number, stiffness = 26, damping = 8) => (x <= 0 ? 0 : Math.exp(-damping * x) * Math.sin(stiffness * x));
/** Bump: 0 -> 1 -> 0 (x from 0 to 1). For a jump, a flash, an anticipation. */
export const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
/** Scale punch: 1 + strength at time 0, back to 1 with a small oscillation (x in seconds). For a text that snaps on a word. */
export const punch = (x: number, strength = 0.16, duration = 0.4) => (x <= 0 ? 1 : 1 + strength * Math.exp(-(x / duration) * 4.2) * Math.cos((x / duration) * 7));
/** Stable pseudo-random number between 0 and 1: replaces Math.random(), which is forbidden in a frame-by-frame render. */
export const rand = (i: number, seed = 0) => {
  const x = Math.sin(i * 127.1 + seed * 311.7 + 1.3) * 43758.5453;
  return x - Math.floor(x);
};
/** Smooth one-dimensional noise between -1 and 1: camera drift, floating. */
export const noise = (x: number, seed = 0) => {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return (rand(i, seed) * (1 - u) + rand(i + 1, seed) * u) * 2 - 1;
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
