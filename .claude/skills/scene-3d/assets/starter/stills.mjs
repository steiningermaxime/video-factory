// Renders stills, fast: one bundle, one page, several times. Use it to tune a shot without waiting for a full render
// (stills do not need the render lock).
// Run from engine/:
//   node sandbox/<name>/stills.mjs <output folder> <seconds separated by commas, or a:b:step> [guides]
// Variables: COMP (id of the "stills" composition, default: starter-3d-stills),
//            Q (render settings as JSON, for example '{"scale":0.75,"blur":1,"blurWhip":4}' to go fast),
//            PROPS (other props of the composition, as JSON),
//            PUBLIC (public folder to bundle, default: an empty one).
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';

const here = path.dirname(fileURLToPath(import.meta.url));
const [output, list, guides] = process.argv.slice(2);
if (!output || !list) throw new Error('usage: node stills.mjs <output folder> <times> [guides]');
const times = list.split(',').flatMap((x) => {
  if (!x.includes(':')) return [Number(x)];
  const [a, b, step] = x.split(':').map(Number);
  const r = [];
  for (let t = a; t <= b + 1e-9; t += step) r.push(Math.round(t * 1000) / 1000);
  return r;
});
fs.mkdirSync(output, {recursive: true});
const t0 = Date.now();
// an empty public folder: the bundle does not copy the whole public folder of the engine (set PUBLIC if the scene reads files)
const publicDir = process.env.PUBLIC || fs.mkdtempSync(path.join(output, '.public-'));
const serveUrl = await bundle({entryPoint: path.join(here, 'index.ts'), publicDir});
const chromiumOptions = {gl: 'angle'};
const inputProps = {guides: guides === 'guides', times, q: process.env.Q ? JSON.parse(process.env.Q) : undefined, ...(process.env.PROPS ? JSON.parse(process.env.PROPS) : {})};
const composition = await selectComposition({serveUrl, id: process.env.COMP || 'starter-3d-stills', chromiumOptions, inputProps});
const tmp = fs.mkdtempSync(path.join(output, '.tmp-'));
const t1 = Date.now();
await renderFrames({
  composition, serveUrl, inputProps, outputDir: tmp, imageFormat: 'jpeg', jpegQuality: 92, concurrency: 1, chromiumOptions, timeoutInMilliseconds: 240000, logLevel: 'error', muted: true,
  onStart: () => void 0, onFrameUpdate: () => void 0,
  onBrowserLog: (l) => { if (l.type === 'error') console.log('   ', l.text.slice(0, 600)); },
});
const files = fs.readdirSync(tmp).filter((f) => /\.jpe?g$/.test(f)).sort();
files.forEach((f, i) => fs.renameSync(path.join(tmp, f), path.join(output, `t${times[i].toFixed(3).padStart(7, '0')}.jpg`)));
fs.rmSync(tmp, {recursive: true, force: true});
if (!process.env.PUBLIC) fs.rmSync(publicDir, {recursive: true, force: true});
console.log(files.length, 'stills: bundle', ((t1 - t0) / 1000).toFixed(1), 's, render', ((Date.now() - t1) / 1000).toFixed(1), 's ->', output);
