// The 3D world of the starter: a gold coin drops on a polished floor, then a glazed ceramic ball jumps.
// Everything is built here, with no external image or model. Copy it, then replace the two objects with your subject.
//
// The rule everything else rests on: every frame is a PURE FUNCTION of the time t. No state travels from one frame to
// the next (no counter, no accumulated speed, no Math.random, no clock). This is what lets Remotion render frames out
// of order and in parallel, re-render any still, and get motion blur by averaging several sub-frames of one frame.
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {FullScreenQuad, Pass} from 'three/examples/jsm/postprocessing/Pass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {bump, clamp, rand, shock, smooth} from './motion';
import {BALL, BEAT, COIN, FPS, H, isWhip, JUMP_HEIGHT, JUMP_TIME, setCamera, TOTAL, viewAt, W} from './plan';

export const BACKGROUND = '#0a1322';

/** Render settings. scale: supersampling of the canvas; blur: sub-frames per frame (motion blur); blurWhip: sub-frames
 *  during whip pans; shutter: share of a frame's duration during which "the shutter is open"; dof: depth of field on/off. */
export type Quality = {scale: number; blur: number; blurWhip: number; shutter: number; dof?: boolean};
export const QUALITY: Quality = {scale: 1.1, blur: 3, blurWhip: 12, shutter: 0.55};
/** Fast settings, for layout stills (pass them as the q prop of the composition). */
export const DRAFT: Partial<Quality> = {scale: 0.75, blur: 1, blurWhip: 4};

// ------------------------------------------------------------------ drawn textures (no files)
const radialGradient = (size: number, stops: [number, string][]) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([p, colour]) => g.addColorStop(p, colour));
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
};
const dotTexture = () => radialGradient(64, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
const ringTexture = () => radialGradient(256, [[0, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,0)'], [0.86, 'rgba(255,255,255,0.85)'], [0.93, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]);

// ------------------------------------------------------------------ the backdrop: a sky gradient with a horizon glow
// Computed from the view direction (not from the screen position): it turns with the camera and reflects correctly in the floor.
const SKY_VERT = `
varying vec3 vDir;
void main(){
  vec2 n = position.xy;
  vec3 dv = vec3((n.x + projectionMatrix[2][0]) / projectionMatrix[0][0], (n.y + projectionMatrix[2][1]) / projectionMatrix[1][1], -1.0);
  vDir = transpose(mat3(viewMatrix)) * dv;
  gl_Position = vec4(n, 1.0, 1.0);
}`;
const SKY_FRAG = `
uniform vec3 uTop; uniform vec3 uBottom; uniform vec3 uGlow;
varying vec3 vDir;
void main(){
  float el = asin(clamp(normalize(vDir).y, -1.0, 1.0));
  vec3 col = mix(uBottom, uTop, smoothstep(-0.03, 0.5, el));
  col += uGlow * exp(-pow((el - 0.04) / 0.2, 2.0));
  gl_FragColor = vec4(col, 1.0);
}`;

// ------------------------------------------------------------------ the floor: polished, it reflects the subject and the backdrop
const FLOOR_VERT = `
uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
void main(){
  vUv = textureMatrix * vec4(position, 1.0);
  vec4 m = modelMatrix * vec4(position, 1.0);
  vWorld = m.xyz;
  gl_Position = projectionMatrix * viewMatrix * m;
}`;
const FLOOR_FRAG = `
uniform sampler2D tDiffuse; uniform vec3 color; uniform vec3 uFloor; uniform vec3 uPool; uniform vec2 uCenter; uniform float uRadius; uniform float uMirror;
varying vec4 vUv; varying vec3 vWorld;
void main(){
  vec2 uv = vUv.xy / vUv.w;
  // blurred reflection: two levels of the mipmap pyramid (a polished floor is not a mirror)
  vec3 r = mix(textureLod(tDiffuse, uv, 2.2).rgb, textureLod(tDiffuse, uv, 3.8).rgb, 0.55);
  vec3 V = cameraPosition - vWorld;
  float far = length(V);
  V /= far;
  float fresnel = 0.07 + 0.93 * pow(1.0 - max(V.y, 0.0), 4.0); // the more grazing the view, the more the floor reflects
  float dist = length(vWorld.xz - uCenter);
  float pool = exp(-dist * dist / (uRadius * uRadius)); // pool of light under the subject
  float k = mix(uMirror * (0.3 + 0.7 * fresnel), 1.0, smoothstep(30.0, 110.0, far));
  vec3 col = (uFloor + uPool * pool) * (1.0 - k) + r * k;
  gl_FragColor = vec4(col, 1.0 - smoothstep(70.0, 190.0, far)); // far away, the floor melts into the backdrop: no horizon line
}`;

// ------------------------------------------------------------------ the render pass: sub-frames, depth of field, average
// For each sub-frame: pose the world at its time, render the scene (colour + depth), apply the depth of field, and add
// the result (weighted 1/n) to the target. The average of the sub-frames is the motion blur.
const DOF_FRAG = `
uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uStep; uniform float uNear; uniform float uFar;
uniform float uFocus; uniform float uAperture; uniform float uMax; uniform float uWeight;
varying vec2 vUv;
float distanceAt(vec2 uv){
  float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
  return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear));
}
float circle(float d){ return clamp(uAperture * abs(d - uFocus) / d, 0.0, 1.0) * uMax; } // radius of the circle of confusion, in pixels
void main(){
  vec3 col = texture2D(tColor, vUv).rgb;
  if (uAperture > 0.001) {
    float d0 = distanceAt(vUv);
    float c0 = circle(d0);
    float total = 1.0;
    float radius = 0.9;
    for (float ang = 0.0; radius < uMax; ang += 2.39996323) { // golden-angle spiral: evenly spread samples
      vec2 tc = vUv + vec2(cos(ang), sin(ang)) * uStep * radius;
      vec3 s = texture2D(tColor, tc).rgb;
      float ds = distanceAt(tc);
      float cs = circle(ds);
      if (ds > d0) cs = clamp(cs, 0.0, c0 * 2.0); // the blurred background does not bleed over the sharp subject
      float m = smoothstep(radius - 0.5, radius + 0.5, cs);
      col += mix(col / total, s, m);
      total += 1.0;
      radius += 0.9 / radius;
    }
    col /= total;
  }
  gl_FragColor = vec4(col * uWeight, 1.0);
}`;
class WorldPass extends Pass {
  target: THREE.WebGLRenderTarget;
  material: THREE.ShaderMaterial;
  quad: FullScreenQuad;
  /** Times of the sub-frames of the current frame. */
  times: number[] = [0];
  /** Called before each sub-frame: poses the world at the given time. */
  pose: (t: number) => void = () => void 0;
  constructor(public scene: THREE.Scene, public camera: THREE.PerspectiveCamera, w: number, h: number) {
    super();
    this.needsSwap = false;
    this.target = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h)});
    this.material = new THREE.ShaderMaterial({
      uniforms: {tColor: {value: null}, tDepth: {value: null}, uStep: {value: new THREE.Vector2(1 / w, 1 / h)}, uNear: {value: 0.3}, uFar: {value: 300}, uFocus: {value: 10}, uAperture: {value: 0}, uMax: {value: 24}, uWeight: {value: 1}},
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: DOF_FRAG, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
    });
    this.quad = new FullScreenQuad(this.material);
  }
  render(renderer: THREE.WebGLRenderer, _writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    const autoClear = renderer.autoClear;
    const n = this.times.length;
    this.times.forEach((t, k) => {
      this.pose(t);
      renderer.autoClear = true;
      renderer.setRenderTarget(this.target);
      renderer.render(this.scene, this.camera);
      const u = this.material.uniforms;
      u.tColor.value = this.target.texture;
      u.tDepth.value = this.target.depthTexture;
      u.uNear.value = this.camera.near;
      u.uFar.value = this.camera.far;
      u.uWeight.value = 1 / n;
      renderer.setRenderTarget(readBuffer);
      renderer.autoClear = false;
      if (k === 0) {
        renderer.setClearColor(0x000000, 1);
        renderer.clear();
      }
      this.quad.render(renderer);
    });
    renderer.autoClear = autoClear;
  }
}

// ------------------------------------------------------------------ the world
export type World = {
  canvas: HTMLCanvasElement; renderer: THREE.WebGLRenderer; composer: EffectComposer; pass: WorldPass; scene: THREE.Scene; camera: THREE.PerspectiveCamera; bloom: UnrealBloomPass;
  coin: THREE.Mesh; ball: THREE.Mesh; ring: THREE.Mesh; floor: Reflector; shadows: THREE.Mesh; sky: THREE.Mesh; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; dust: THREE.Points;
  quality: Quality;
};

let cache: World | null = null;
/** Builds the world once per render page (it is slow: lighting prefilter, material compilation). */
export const create = (quality: Quality = QUALITY): World => {
  if (cache) return cache;
  const canvas = document.createElement('canvas');
  // preserveDrawingBuffer: Remotion's screenshot reads the canvas after the draw
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance'});
  const w = Math.round(W * quality.scale), h = Math.round(H * quality.scale);
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // "film" tone curve: highlights roll off instead of clipping
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  scene.add(camera);

  // ---- environment lighting: a studio (RoomEnvironment) with large softboxes added; prefiltered (PMREM), it gives
  // metal and glaze believable reflections. This, far more than the lamps, is what makes the picture look professional.
  const studio = new RoomEnvironment();
  const softbox = (width: number, height: number, pos: number[], rgb: number[], strength: number) => {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({color: new THREE.Color().setRGB(rgb[0] * strength, rgb[1] * strength, rgb[2] * strength, THREE.LinearSRGBColorSpace), side: THREE.DoubleSide}));
    b.position.set(pos[0], pos[1] + 3.5, pos[2]);
    b.lookAt(0, 3.5, 0);
    studio.add(b);
  };
  softbox(9, 12, [-11, 6, 9], [1, 0.95, 0.86], 3.2); // large box, front left: the main light of the reflections
  softbox(5, 10, [12, 4, 7], [1, 0.82, 0.62], 1.8); // warm fill, front right
  softbox(22, 2.5, [0, 11, -11], [0.86, 0.94, 1], 4); // high strip at the back: the bright edge line
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.03).texture;
  scene.environmentIntensity = 0.5;

  // ---- materials (physical: colour, metal or not, roughness; the rest comes from the lighting)
  const gold = new THREE.MeshStandardMaterial({color: 0xffc247, metalness: 1, roughness: 0.27, envMapIntensity: 1.5});
  const ceramic = new THREE.MeshPhysicalMaterial({color: 0xff7da6, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.4, sheenColor: new THREE.Color(0xffd0dc)});

  // ---- the subject: two simple objects. Every animated object is created here once, then posed on each frame by pose().
  // the coin: a profile turned around the axis (LatheGeometry); a raised rim and softened edges catch the light,
  // where a cylinder with sharp edges looks computer-made
  const r = COIN.r, e = COIN.thick / 2;
  const profile = [[0, -e], [r - 0.03, -e], [r, -e + 0.03], [r, e - 0.03], [r - 0.03, e], [r - 0.13, e], [r - 0.16, e - 0.035], [0, e - 0.035]].map(([x, y]) => new THREE.Vector2(x, y));
  const coin = new THREE.Mesh(new THREE.LatheGeometry(profile, 128), gold);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL.r, 96, 64), ceramic);
  for (const o of [coin, ball]) {
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  }
  // shockwave on impact: a glowing ring lying on the floor
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({map: ringTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe2a8}));
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = -3;
  scene.add(ring);

  // ---- the backdrop
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {uTop: {value: new THREE.Color()}, uBottom: {value: new THREE.Color()}, uGlow: {value: new THREE.Color()}}, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG})
  );
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  scene.add(sky);

  // ---- the floor: reflection + pool of light, and above it a plane that only receives the shadows
  const floor = new Reflector(new THREE.PlaneGeometry(700, 700), {
    textureWidth: Math.round(w * 0.6), textureHeight: Math.round(h * 0.6), multisample: 4, clipBias: 0.002,
    shader: {
      name: 'Floor',
      uniforms: {color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}, uFloor: {value: new THREE.Color()}, uPool: {value: new THREE.Color()}, uCenter: {value: new THREE.Vector2()}, uRadius: {value: 7}, uMirror: {value: 0.34}},
      vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG,
    },
  });
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = -5;
  {
    const tx = (floor as any).getRenderTarget().texture as THREE.Texture;
    tx.generateMipmaps = true; // the mipmap pyramid feeds the blurred reflection (textureLod in FLOOR_FRAG)
    tx.minFilter = THREE.LinearMipmapLinearFilter;
    (floor.material as THREE.ShaderMaterial).transparent = true;
  }
  scene.add(floor);
  const shadows = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({opacity: 0.55}));
  shadows.rotation.x = -Math.PI / 2;
  shadows.position.y = 0.004;
  shadows.receiveShadow = true;
  shadows.renderOrder = -4;
  (shadows.material as THREE.ShadowMaterial).depthWrite = false;
  scene.add(shadows);

  // ---- lights: a warm key light (the only one that casts shadows), a coloured rim light that lifts the subject off the backdrop
  const key = new THREE.DirectionalLight(0xfff0dc, 1.7);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 44;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 10;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x66ffcc, 1.5);
  scene.add(rim, rim.target);

  // ---- floating dust: it gives the scale and the depth (sharp at the focus distance, blurred elsewhere)
  const N = 170;
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({map: dotTexture(), size: 0.09, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe9c4, sizeAttenuation: true}));
  dust.frustumCulled = false;
  scene.add(dust);

  // ---- render chain: the scene (sub-frames + depth of field), the bloom of the highlights, the tone curve and sRGB output
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType}));
  const pass = new WorldPass(scene, camera, w, h);
  pass.material.uniforms.uMax.value = 24 * quality.scale;
  composer.addPass(pass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.2, 0.6, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  cache = {canvas, renderer, composer, pass, scene, camera, bloom, coin, ball, ring, floor, shadows, sky, key, rim, dust, quality};
  return cache;
};

// ------------------------------------------------------------------ moods: one colour per act
type Mood = {top: number; bottom: number; glow: number; floor: number; pool: number; rim: number};
const MOODS: Mood[] = [
  {top: 0x0b3a44, bottom: 0x06121c, glow: 0x1b8f8a, floor: 0x04090f, pool: 0x0c3a40, rim: 0x66ffcc}, // calm: blue-green
  {top: 0x4a0f24, bottom: 0x14050b, glow: 0xb02a4a, floor: 0x0b0407, pool: 0x4a1020, rim: 0xff6a8a}, // alert: red
];
const cA = new THREE.Color(), cB = new THREE.Color();
const tint = (field: keyof Mood, k: number, out: THREE.Color) => out.copy(cA.setHex(MOODS[0][field])).lerp(cB.setHex(MOODS[1][field]), k);

/** Poses the whole world at time t. A pure function of t: it never reads what the previous frame left behind. */
const pose = (m: World, t: number) => {
  const view = viewAt(t);
  setCamera(m.camera, view);
  const centre = [view.target[0], 0, view.target[2]];
  const act = smooth((view.target[0] - COIN.x) / (BALL.x - COIN.x)); // 0 near the coin, 1 near the ball

  // ---- the coin: fall (accelerating, like gravity), squash on impact, small bounce
  const tc = t >= BEAT.back + 0.1 ? 0 : t; // during the whip pan back it is already up again: the loop matches
  const u = clamp(tc / BEAT.land);
  const since = tc - BEAT.land;
  const squash = shock(since, 30, 9); // oscillates around 0 after the impact
  m.coin.position.set(COIN.x, COIN.thick / 2 + COIN.drop * (1 - u * u) + 0.25 * Math.max(0, shock(since, 14, 6)), 0);
  m.coin.rotation.set((1 - u) * 0.9, tc * 1.4, (1 - u) * -0.5); // it falls askew and straightens up
  m.coin.scale.set(1 + 0.1 * squash, 1 - 0.3 * squash, 1 + 0.1 * squash); // volume kept: what it loses in height it gains in width
  // shockwave: born at the impact, it widens and fades
  const k = clamp(since / 0.6);
  m.ring.visible = since > 0 && k < 1;
  m.ring.position.set(COIN.x, 0.012, 0);
  m.ring.scale.setScalar(1 + 2.4 * (1 - Math.pow(1 - k, 3)));
  (m.ring.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k) * (1 - k);

  // ---- the ball: anticipation (it crouches), jump (stretched along the motion), squash on landing
  const uj = (t - BEAT.jump) / JUMP_TIME;
  const crouch = bump((t - (BEAT.jump - 0.16)) / 0.16); // crouches just before leaving
  const inAir = uj > 0 && uj < 1;
  const height = inAir ? JUMP_HEIGHT * 4 * uj * (1 - uj) : 0; // parabola
  const speed = inAir ? Math.abs(1 - 2 * uj) : 0; // highest at take-off and landing, zero at the top
  const landing = shock(t - BEAT.jump - JUMP_TIME, 28, 8);
  const sy = 1 - 0.18 * crouch + 0.22 * speed - 0.25 * landing;
  const sxz = 1 / Math.sqrt(Math.max(0.3, sy)); // volume kept
  m.ball.position.set(BALL.x, BALL.r * sy + height, 0);
  m.ball.scale.set(sxz, sy, sxz);

  // ---- lights, floor, backdrop: everything follows the camera target and the mood of the act
  const az = (view.az * Math.PI) / 180;
  m.key.position.set(centre[0] - 5.2, 13, centre[2] + 6.4);
  m.key.target.position.set(centre[0], 1.2, centre[2]);
  m.key.target.updateMatrixWorld();
  const sc = m.key.shadow.camera; // the shadow box follows the subject: crisp shadows without a giant map
  sc.left = sc.bottom = -7;
  sc.right = sc.top = 7;
  sc.updateProjectionMatrix();
  // rim light: behind the subject, opposite the camera, a little to the side
  m.rim.position.set(centre[0] - Math.sin(az - 0.7) * 10, 7.5, centre[2] - Math.cos(az - 0.7) * 10);
  m.rim.target.position.set(centre[0], 1.3, centre[2]);
  m.rim.target.updateMatrixWorld();
  tint('rim', act, m.rim.color);
  const uf = (m.floor.material as THREE.ShaderMaterial).uniforms;
  uf.uCenter.value.set(centre[0], centre[2] + 1.5);
  tint('floor', act, uf.uFloor.value);
  tint('pool', act, uf.uPool.value);
  m.shadows.position.set(centre[0], 0.004, centre[2]);
  const us = (m.sky.material as THREE.ShaderMaterial).uniforms;
  tint('top', act, us.uTop.value);
  tint('bottom', act, us.uBottom.value);
  tint('glow', act, us.uGlow.value);

  // ---- dust: the position of each grain is recomputed from t (slow rise, looping), never incremented
  const pos = m.dust.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = ((rand(i, 2) * 8 + t * (0.06 + 0.1 * rand(i, 4))) % 8) + 0.05;
    pos.setXYZ(i, centre[0] + (rand(i, 1) - 0.5) * 13 + 0.25 * Math.sin(t * 0.4 + i), y, centre[2] + (rand(i, 3) - 0.5) * 10 + 0.2 * Math.cos(t * 0.3 + i * 1.7));
  }
  pos.needsUpdate = true;

  // ---- bloom: a brief flash on impact
  m.bloom.strength = 0.2 + 0.5 * Math.exp(-Math.max(0, since) * 9) * (since > 0 ? 1 : 0);
  // ---- depth of field: focus on the camera target
  const pu = m.pass.material.uniforms;
  pu.uFocus.value = view.dist + view.focus;
  pu.uAperture.value = m.quality.dof === false ? 0 : view.aperture * 1.15;
};

/** Draws the frame of time t: one or several sub-frames spread over the shutter opening, then bloom and tone curve. */
export const draw = (m: World, t: number) => {
  const q = m.quality;
  const whip = isWhip(t);
  const n = Math.max(1, whip ? q.blurWhip : q.blur);
  const shutter = (whip ? 0.85 : q.shutter) / FPS; // during a whip pan the shutter stays almost fully open: long trails
  m.pass.times = Array.from({length: n}, (_, i) => t + (n === 1 ? 0 : ((i + 0.5) / n - 0.5) * shutter));
  m.pass.pose = (ts) => pose(m, Math.min(TOTAL, Math.max(0, ts)));
  m.composer.render();
};

/** For the check: world boxes (min and max corners) that contain the useful part of the subject at time t. */
export const subjects = (t: number): {name: string; a: number[]; b: number[]}[] => {
  const x = viewAt(t, false).target[0];
  return x < (COIN.x + BALL.x) / 2
    ? [{name: 'coin', a: [COIN.x - COIN.r, 0, -COIN.r], b: [COIN.x + COIN.r, COIN.thick, COIN.r]}]
    : [{name: 'ball', a: [BALL.x - BALL.r, 0, -BALL.r], b: [BALL.x + BALL.r, 2 * BALL.r, BALL.r]}];
};
