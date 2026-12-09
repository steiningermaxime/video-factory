import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Inter';
import {clamp, easeIn, easeOut, overshoot, punch} from './motion';
import {BEAT, COIN, FPS, GRID, H, isWhip, project, projectBox, W} from './plan';
import {BACKGROUND, create, draw, Quality, QUALITY, subjects, World} from './world';

// The texts, laid in HTML over the 3D: sharp at any size, easy to measure, and placed on the grid of plan.ts.
// Every text carries data-t (its name), data-block (the group it belongs to) and data-kind (title, label, subtitle):
// measure.mjs records their rectangles frame by frame and checks the grid.

const {fontFamily: INTER} = loadFont('normal', {weights: ['800', '900'], subsets: ['latin']});
const FONT = `${INTER}, "Helvetica Neue", Helvetica, Arial, sans-serif`;
const WHITE = '#f6f8fb';
const GOLD = '#ffd24a';
const AX = GRID.axis;

// ------------------------------------------------------------------ the 3D canvas
/** Builds the world once, holding the render until it is ready (delayRender / continueRender). */
const useWorld = (active: boolean, q?: Partial<Quality>) => {
  const [world, setWorld] = useState<World | null>(null);
  const [handle] = useState(() => delayRender('3D world', {timeoutInMilliseconds: 180000}));
  useEffect(() => {
    if (active) setWorld(create({...QUALITY, ...(q ?? {})}));
    else continueRender(handle);
  }, [active, handle]);
  useEffect(() => {
    if (world) continueRender(handle);
  }, [world, handle]);
  return world;
};
/** Attaches the canvas to the document and draws the frame of time t, synchronously, before the screenshot. */
const Canvas: React.FC<{world: World | null; t: number}> = ({world, t}) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!world || !ref.current) return;
    if (world.canvas.parentElement !== ref.current) {
      world.canvas.style.width = `${W}px`;
      world.canvas.style.height = `${H}px`;
      world.canvas.style.display = 'block';
      ref.current.appendChild(world.canvas);
    }
    draw(world, t);
  });
  return <div ref={ref} style={{position: 'absolute', inset: 0}} />;
};

// ------------------------------------------------------------------ text bricks
const SHADOW = '0 3px 14px rgba(3,6,12,0.9), 0 0 46px rgba(3,6,12,0.6)';
const OUTLINE = '0 0 6px rgba(3,6,12,0.95), 0 0 6px rgba(3,6,12,0.95), 0 4px 18px rgba(3,6,12,0.9), 0 0 50px rgba(3,6,12,0.6)';
/** Life of a text: a quick entrance (2 frames of opacity, 7 of scale with overshoot), a short exit upwards (4 frames). */
const life = (t: number, from: number, to = Infinity) => {
  const out = easeIn((t - to) / 0.13);
  return {o: clamp((t - from) / 0.07) * (1 - out), s: 0.72 + 0.28 * overshoot((t - from) / 0.24, 2.4), dy: -34 * out};
};
type LineProps = {id: string; block: string; y: number; size: number; x?: number; width?: number; colour?: string; o?: number; s?: number; dy?: number; kind?: string; children: React.ReactNode};
/** One line of text centred on x (by default the axis of the frame), in a reserved box: nothing around it moves when it
 *  appears or changes. A text that is too wide gets smaller or is split in two lines; it is never pushed sideways. */
const Line: React.FC<LineProps> = ({id, block, y, size, x = AX, width = GRID.width, colour = WHITE, o = 1, s = 1, dy = 0, kind = 'title', children}) =>
  o <= 0 ? null : (
    <div style={{position: 'absolute', left: x - width / 2, width, top: y, height: Math.round(size * 1.06), textAlign: 'center', pointerEvents: 'none'}}>
      <span data-t={id} data-block={block} data-kind={kind} data-size={size} style={{display: 'inline-block', fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.06, letterSpacing: '-0.03em', color: colour, whiteSpace: 'nowrap', opacity: o, transform: `translateY(${dy}px) scale(${s})`, textShadow: SHADOW}}>
        {children}
      </span>
    </div>
  );

// ------------------------------------------------------------------ word-by-word subtitles (written by hand here; in a film: words.json)
type SubWord = {text: string; from: number; to: number};
const SUBTITLES: {from: number; to: number; words: SubWord[]}[] = [
  {from: 0.15, to: 1.7, words: [{text: 'A', from: 0.2, to: 0.4}, {text: 'coin', from: 0.4, to: 0.8}, {text: 'drops.', from: 0.8, to: 1.5}]},
  {from: 2.3, to: 3.5, words: [{text: 'The', from: 2.35, to: 2.5}, {text: 'ball', from: 2.5, to: 2.85}, {text: 'jumps.', from: 2.85, to: 3.4}]},
];
const Subtitles: React.FC<{t: number}> = ({t}) => {
  const group = SUBTITLES.find((x) => t >= x.from && t < x.to);
  if (!group) return null;
  const k = easeOut((t - group.from) / 0.1);
  const size = GRID.subtitles.size;
  return (
    <div style={{position: 'absolute', left: AX - GRID.width / 2, width: GRID.width, top: GRID.subtitles.y - 52, height: 104, display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <span data-t={`subtitle-${Math.round(group.from * 100)}`} data-block="subtitle" data-kind="subtitle" data-size={size} style={{display: 'inline-block', whiteSpace: 'nowrap', fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.1, letterSpacing: '-0.02em', opacity: 0.3 + 0.7 * k, transform: `translateY(${(1 - k) * 14}px)`, textShadow: OUTLINE}}>
        {group.words.map((w, i) => {
          const said = t >= w.from, current = said && t < w.to;
          // the word being spoken is coloured and enlarged; the words to come are dimmed
          return (
            <span key={i} style={{display: 'inline-block', margin: '0 9px', color: current ? GOLD : WHITE, opacity: said ? 1 : 0.5, transform: `scale(${current ? 1.1 + 0.08 * Math.exp(-(t - w.from) * 14) : 1})`}}>{w.text}</span>
          );
        })}
      </span>
    </div>
  );
};

// ------------------------------------------------------------------ zone guides (for tuning only, never in the final render)
const Guides: React.FC = () => (
  <>
    {/* platform interface (TikTok: 108 px at the top, 320 at the bottom, 120 on the right) */}
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: 108, background: 'rgba(255,0,0,0.25)'}} />
    <div style={{position: 'absolute', left: 0, top: H - 320, width: W, height: 320, background: 'rgba(255,0,0,0.25)'}} />
    <div style={{position: 'absolute', left: W - 120, top: 1000, width: 120, height: H - 1320, background: 'rgba(255,0,0,0.25)'}} />
    <div style={{position: 'absolute', left: GRID.x0, top: GRID.y0, width: GRID.x1 - GRID.x0, height: GRID.y1 - GRID.y0, border: '2px dashed rgba(255,255,0,0.9)', boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', left: GRID.x0, top: GRID.titles.y0, width: GRID.x1 - GRID.x0, height: GRID.titles.y1 - GRID.titles.y0, border: '1px dashed rgba(0,255,255,0.8)', boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', left: GRID.x0, top: GRID.subject.y0, width: GRID.x1 - GRID.x0, height: GRID.subject.y1 - GRID.subject.y0, border: '1px dashed rgba(255,0,255,0.7)', boxSizing: 'border-box'}} />
    <div style={{position: 'absolute', left: GRID.x0, top: GRID.subtitles.y, width: GRID.x1 - GRID.x0, height: 0, borderTop: '1px dashed rgba(0,255,0,0.8)'}} />
    {/* the axis of the frame: every centred text and the subject at rest straddle it */}
    <div style={{position: 'absolute', left: GRID.axis - 1, top: 0, width: 2, height: H, background: 'rgba(255,255,255,0.85)'}} />
  </>
);

// ------------------------------------------------------------------ the composition
/** guides: draws the zones; times: one frame per requested time (stills.mjs); no3d and measure: text check
 *  (measure.mjs); q: render settings to try (see DRAFT in world.ts). */
export type Props = {guides?: boolean; times?: number[]; no3d?: boolean; measure?: boolean; q?: Partial<Quality>};
export const Starter3D: React.FC<Props> = ({guides, times, no3d, measure, q}) => {
  const frame = useCurrentFrame();
  // the time depends only on the frame number: never a clock, never a state kept from one frame to the next
  const t = times ? times[Math.min(frame, times.length - 1)] : frame / FPS;
  const world = useWorld(!no3d, q);
  const root = useRef<HTMLDivElement>(null);
  // check: the real rectangle of every text and of the subject, frame by frame, written to the browser log
  useLayoutEffect(() => {
    if (!measure || !root.current) return;
    const frameBox = root.current.getBoundingClientRect();
    const texts = Array.from(root.current.querySelectorAll('[data-t]')).map((el) => {
      const r = el.getBoundingClientRect();
      let o = 1;
      for (let n: Element | null = el; n && n !== root.current; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
      const d = (el as HTMLElement).dataset;
      const px = (v: number) => Math.round(v);
      return {id: d.t, block: d.block, kind: d.kind, size: Number(d.size), text: (el.children.length ? Array.from(el.children).map((c) => c.textContent).join(' ') : el.textContent ?? '').trim(), o: Math.round(o * 100) / 100, x0: px(r.left - frameBox.left), y0: px(r.top - frameBox.top), x1: px(r.right - frameBox.left), y1: px(r.bottom - frameBox.top)};
    });
    const boxes = subjects(t).map((s) => ({name: s.name, ...projectBox(t, s.a, s.b)}));
    console.log('[measure] ' + JSON.stringify({f: frame, t: Math.round(t * 1000) / 1000, whip: isWhip(t), texts, subjects: boxes}));
  });

  // a title in the title band: it snaps in on the impact and leaves before the whip pan
  const title = life(t, BEAT.land, BEAT.whip - 0.05);
  // a label pinned to the subject: its place is the projection of a world point, clamped to the grid
  const p = project(t, [COIN.x, 1.5, 0]);
  const label = life(t, BEAT.land + 0.25, BEAT.whip - 0.05);
  // a second title for the second subject
  const title2 = life(t, BEAT.jump, BEAT.back - 0.05);
  return (
    <AbsoluteFill ref={root} style={{background: BACKGROUND}}>
      {no3d ? null : <Canvas world={world} t={t} />}
      {/* the top of the frame darkens a little under the titles; the corners close slightly (vignette) */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(4,8,16,0.5) 0px, rgba(4,8,16,0.26) 380px, rgba(4,8,16,0) 640px)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.34) 100%)'}} />
      <Line id="title" block="title" y={270} size={150} colour={GOLD} o={title.o} dy={title.dy} s={title.s * punch(t - BEAT.land, 0.2, 0.4)}>IMPACT</Line>
      <Line id="label" block="label" kind="label" y={Math.max(GRID.titles.y1 + 10, p.y - 40)} x={Math.min(GRID.x1 - 160, Math.max(GRID.x0 + 160, p.x))} width={320} size={64} o={label.o} dy={label.dy} s={label.s}>+1</Line>
      <Line id="title2" block="title2" y={270} size={150} o={title2.o} dy={title2.dy} s={title2.s}>JUMP</Line>
      <Subtitles t={t} />
      {guides ? <Guides /> : null}
    </AbsoluteFill>
  );
};
