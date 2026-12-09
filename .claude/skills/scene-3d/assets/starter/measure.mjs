// Automatic check of the placement of a composition's texts.
// Renders the whole composition WITHOUT the 3D (fast), records frame by frame the real rectangle of every text marked
// data-t (see Starter3D.tsx) and the projected box of the subject, then checks the grid:
//   safe zone, centring on the axis of the frame, minimum size, text over text, text over subject, number of
//   simultaneous blocks, reading time.
// Run from engine/: node sandbox/<name>/measure.mjs <output folder>
// Variables: COMP (id of the composition, default: starter-3d), PUBLIC (public folder, default: an empty one).
// Output: <folder>/measure.json (raw record) and <folder>/report.txt; exit code 1 if an anomaly remains.
// Limit: it only sees the texts marked data-t and the subjects declared in subjects(); it does not judge legibility in motion.
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';

const here = path.dirname(fileURLToPath(import.meta.url));
const output = process.argv[2];
if (!output) throw new Error('usage: node measure.mjs <output folder>');
fs.mkdirSync(output, {recursive: true});

// ------------------------------------------------------------------ the rules
const FPS = 30;
// the same numbers as GRID in plan.ts, which mirror SAFE in engine/src/core/layout.ts (left 64, right 940, top 190, bottom 1600)
const ZONE = {x0: 64, x1: 940, y0: 190, y1: 1600};
const AXIS = 540; // the middle of the frame: axis of the titles and the subtitles
const CENTRE = 6; // tolerated gap between the middle of a text and the axis, in pixels
const FREE = ['label']; // kinds that follow an object: not held to the axis
const MIN = {title: 46, label: 32, subtitle: 58}; // minimum sizes, in pixels, per kind
const MAX_BLOCKS = 2; // simultaneous text blocks, subtitle not counted
const VISIBLE = 0.5; // a text counts as soon as it is half opaque
const MARGIN = 4; // tolerance, in pixels

// ------------------------------------------------------------------ the record
const publicDir = process.env.PUBLIC || fs.mkdtempSync(path.join(output, '.public-'));
const serveUrl = await bundle({entryPoint: path.join(here, 'index.ts'), publicDir});
const chromiumOptions = {gl: 'angle'};
const inputProps = {guides: false, no3d: true, measure: true};
const composition = await selectComposition({serveUrl, id: process.env.COMP || 'starter-3d', chromiumOptions, inputProps});
const tmp = fs.mkdtempSync(path.join(output, '.tmp-'));
let frames = [];
await renderFrames({
  composition, serveUrl, inputProps, outputDir: tmp, imageFormat: 'jpeg', jpegQuality: 20, scale: 0.2, concurrency: 4, chromiumOptions, timeoutInMilliseconds: 120000, logLevel: 'error', muted: true,
  onStart: () => void 0, onFrameUpdate: () => void 0,
  onBrowserLog: (l) => {
    const i = l.text.indexOf('[measure] ');
    if (i >= 0) frames.push(JSON.parse(l.text.slice(i + 10)));
  },
});
fs.rmSync(tmp, {recursive: true, force: true});
if (!process.env.PUBLIC) fs.rmSync(publicDir, {recursive: true, force: true});
// a frame can be recorded twice (React renders twice): keep the last record of each frame
const byFrame = new Map();
frames.forEach((fr) => byFrame.set(fr.f, fr));
frames = [...byFrame.values()].sort((a, b) => a.f - b.f);
fs.writeFileSync(path.join(output, 'measure.json'), JSON.stringify(frames));

// ------------------------------------------------------------------ the analysis
const anomalies = new Map(); // rule -> [{f, detail}]
const note = (rule, f, detail) => {
  if (!anomalies.has(rule)) anomalies.set(rule, []);
  anomalies.get(rule).push({f, detail});
};
const overlap = (a, b, m = 0) => a.x0 < b.x1 - m && b.x0 < a.x1 - m && a.y0 < b.y1 - m && b.y0 < a.y1 - m;
const lives = new Map(); // text -> {from, to, kind, words}
let maxBlocks = 0, worstGap = 0;
for (const fr of frames) {
  const seen = fr.texts.filter((x) => x.o >= VISIBLE && x.x1 > x.x0);
  for (const x of seen) {
    if (x.x0 < ZONE.x0 - MARGIN || x.x1 > ZONE.x1 + MARGIN || x.y0 < ZONE.y0 - MARGIN || x.y1 > ZONE.y1 + MARGIN) note('outside the zone', fr.f, `${x.id} [${x.x0},${x.y0} - ${x.x1},${x.y1}]`);
    const gap = (x.x0 + x.x1) / 2 - AXIS;
    if (!FREE.includes(x.kind)) {
      worstGap = Math.max(worstGap, Math.abs(gap));
      if (Math.abs(gap) > CENTRE) note('off-centre', fr.f, `${x.id}: middle ${Math.abs(gap).toFixed(0)} px ${gap > 0 ? 'right' : 'left'} of the axis [${x.x0},${x.y0} - ${x.x1},${x.y1}]`);
    }
    if (x.size < (MIN[x.kind] ?? 46)) note('too small', fr.f, `${x.id}: ${x.size} px (${x.kind})`);
    const v = lives.get(x.id) ?? {from: fr.f, to: fr.f, kind: x.kind, words: (x.text ?? '').split(/\s+/).filter(Boolean).length || 1};
    v.to = fr.f;
    lives.set(x.id, v);
  }
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) if (overlap(seen[i], seen[j], MARGIN)) note('text over text', fr.f, `${seen[i].id} x ${seen[j].id}`);
  // during a whip pan everything is blurred and the subject crosses the frame on purpose: not judged
  if (!fr.whip) for (const x of seen) for (const s of fr.subjects) if (overlap(x, s, MARGIN + 4)) note('text over subject', fr.f, `${x.id} x ${s.name}`);
  const blocks = new Set(seen.filter((x) => x.kind !== 'subtitle').map((x) => x.block));
  maxBlocks = Math.max(maxBlocks, blocks.size);
  if (blocks.size > MAX_BLOCKS) note(`more than ${MAX_BLOCKS} blocks`, fr.f, [...blocks].join(', '));
}
const durations = [];
for (const [id, v] of lives) {
  const d = (v.to - v.from + 1) / FPS;
  durations.push([id, d, v.words]);
  // at least 0.8 s, or 0.25 s per word; a subtitle follows the voice: only reported under 0.4 s
  const min = v.kind === 'subtitle' ? 0.4 : Math.min(0.8, 0.25 * v.words);
  if (d < min - 1e-6) note('too brief', v.from, `${id}: ${d.toFixed(2)} s for ${v.words} word(s)`);
}

// ------------------------------------------------------------------ the report
const ranges = (list) => {
  // groups consecutive frames that carry the same detail (numbers aside)
  const key = (d) => d.replace(/\[[^\]]*\]/g, '');
  const r = [];
  for (const {f, detail} of list) {
    const last = r[r.length - 1];
    if (last && key(last.detail) === key(detail) && f <= last.to + 2) last.to = f;
    else r.push({from: f, to: f, detail});
  }
  return r;
};
const lines = [`Frames recorded: ${frames.length}; different texts: ${lives.size}; simultaneous text blocks (subtitle aside): ${maxBlocks} at most; gap between titles or subtitles and the axis x = ${AXIS}: ${worstGap.toFixed(1)} px at most`];
let total = 0;
for (const rule of ['outside the zone', 'off-centre', 'too small', 'text over text', 'text over subject', `more than ${MAX_BLOCKS} blocks`, 'too brief']) {
  const l = anomalies.get(rule) ?? [];
  const p = ranges(l);
  total += p.length;
  lines.push(`\n${rule}: ${l.length ? `${l.length} frame(s), ${p.length} case(s)` : 'none'}`);
  p.slice(0, 40).forEach((x) => lines.push(`  frames ${x.from}-${x.to} (${(x.from / FPS).toFixed(2)}-${(x.to / FPS).toFixed(2)} s): ${x.detail}`));
}
lines.push('\nTime on screen of each text (s):');
durations.sort((a, b) => a[1] - b[1]).forEach(([id, d, words]) => lines.push(`  ${d.toFixed(2).padStart(6)}  ${id}  (${words} word(s))`));
fs.writeFileSync(path.join(output, 'report.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
process.exit(total ? 1 : 0);
