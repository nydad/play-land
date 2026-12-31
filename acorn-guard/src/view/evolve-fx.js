// 5.0.0 the evolution moment: the one place this game spends its screen (docs/V5.md §5). The tower itself is posed by its rig
// (art/evolved.js update({ evolveT })); this draws what happens round it on the same clock (art/evolved-motion.js):
//   0      the old tower is pressed flat and the world dims
//   0.18   staves, stones and iron leap out of the ground round it, hang, and turn to face it
//   0.46   everything locks at once: one brass ring, one flash on the ground, embers, a short kick
//   1.5    gone
// ctx: { scene, motion = 1, flash = 1, dim(k), kick(x, z, power) }. scene is all it needs. dim(k) is called every frame while a moment runs with
// how far the rest of the world should fall back (0..0.32), and once with 0 at the end: the view maps it onto saturation and exposure.
//   const moment = playEvolve(ctx, { x, y, z, family, level });  // moment.age feeds the rig's evolveT; Infinity once it is over
//   moment.swap                                                  // true from the frame the new model should stand in for the old one
//   tickEvolves(ctx, dt);                                        // once a frame, real seconds
//   clearEvolves(ctx) between stages, disposeEvolves(ctx) with the view.
// Cost: at most four draws a moment and about 1,100 triangles, nothing while idle, no allocation per frame. Three moments at once; a fourth takes
// the oldest one's place.
import * as THREE from 'three';
import { EVOLVE } from '../art/evolved-motion.js';

const LONGEST = 1 / 15, SLOTS = 3, PARTS = 16, EMBERS = 34, TAU = Math.PI * 2;
const TINT = { sling: 0x7cc4ff, cannon: 0xff7a32, trap: 0x6be39a, fountain: 0x8fe6f5, hive: 0xffb340, shroom: 0xc08cff, mirror: 0xffd766, dandelion: 0xfff0c8, scarecrow: 0xffc97a };
const STUFF = { 2: [0xbdb5a6, 0x918c85, 0x7a604c, 0x69717b], 3: [0x918c85, 0x6b6764, 0x69717b, 0xc79a4c] };
const pools = new WeakMap();
const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), size = new THREE.Vector3(), tone = new THREE.Color();
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, frac = v => v - Math.floor(v), hash = n => frac(Math.sin(n * 127.1 + 31.7) * 43758.5453);

// A six-sided brass hoop with a flat outer face: catches the low sun as it runs out.
function hoop() {
  const n = 40, section = [[.965, .5], [.965, -.5], [1, -.62], [1.018, 0], [1, .62]], pos = [];
  const p = (i, k) => { const t = i * TAU / n, [r, y] = section[k % section.length]; return [r * Math.sin(t), y, r * Math.cos(t)]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < section.length; k++) {
    const a = p(i, k), b = p(i + 1, k), c = p(i + 1, k + 1), d = p(i, k + 1);
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function pool(ctx) {
  let own = pools.get(ctx.scene);
  if (own) return own;
  const stave = new THREE.BoxGeometry(1, 1, 1), pos = stave.attributes.position;
  // Drawn in at the top, so a tumbling stave never reads as a plain box.
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) { pos.setX(i, pos.getX(i) * .72); pos.setZ(i, pos.getZ(i) * .6); }
  stave.computeVertexNormals();
  const shared = {
    stave, ember: new THREE.OctahedronGeometry(1), hoop: hoop(), disc: new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    solid: new THREE.MeshStandardMaterial({ roughness: .8, flatShading: true }),
    spark: new THREE.MeshBasicMaterial({ toneMapped: false }),
  };
  own = { shared, slots: [], dimmed: false };
  for (let i = 0; i < SLOTS; i++) own.slots.push(slot(ctx.scene, shared));
  pools.set(ctx.scene, own);
  return own;
}
function slot(scene, shared) {
  const root = new THREE.Group();
  const parts = new THREE.InstancedMesh(shared.stave, shared.solid, PARTS), embers = new THREE.InstancedMesh(shared.ember, shared.spark, EMBERS);
  for (const m of [parts, embers]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, tone.set(0xffffff)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; }
  parts.castShadow = true;
  // Its own two materials: each moment fades on its own clock.
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a66c, metalness: .6, roughness: .3, emissive: 0x8f6a34, emissiveIntensity: .8, transparent: true, side: THREE.DoubleSide, flatShading: true });
  const ring = new THREE.Mesh(shared.hoop, brass);
  const light = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tint: { value: new THREE.Color() }, k: { value: 0 }, r: { value: 1 } },
    vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // A pool of light with a hard bright lip, broken by eight short rays: a forge door opening, not a halo.
    fragmentShader: `uniform vec3 tint;uniform float k,r;varying vec2 p;void main(){
      float d=length(p),a=atan(p.y,p.x);float ray=.5+.5*cos(a*8.);
      float body=(1.-smoothstep(0.,r*(.72+.28*ray*ray*ray),d));
      gl_FragColor=vec4(tint*(body*body*1.8+.6*smoothstep(r*.8,r*.86,d)*(1.-smoothstep(r*.88,r*.98,d))),k*(1.-smoothstep(.9,1.,d)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const disc = new THREE.Mesh(shared.disc, light);
  ring.renderOrder = 4; disc.renderOrder = 3; ring.frustumCulled = disc.frustumCulled = false;
  root.add(parts, ring, disc, embers);
  root.visible = false;
  scene.add(root);
  return { root, parts, embers, ring, disc, moment: null, age: Infinity, level: 2, seed: 0, reach: 1, locked: true, order: 0 };
}
// The world's half of the moment: sun, sky light and saturation fall back by k and come back whole. mood.js writes the same three values whenever it
// likes, so call lift() before mood.update and hand fall as ctx.dim: what was taken is given back first, and nothing drifts.
export function worldDim({ lights, post }) {
  let held = 0, sat = 0, sun = 0, sky = 0;
  return {
    lift() {
      if (!held) return;
      lights.sun.intensity = sun; lights.hemi.intensity = sky;
      if (post?.grade) post.grade.saturation = sat;
      held = 0;
    },
    fall(k) {
      this.lift();
      if (!(k > 0)) return;
      sun = lights.sun.intensity; sky = lights.hemi.intensity; sat = post?.grade?.saturation ?? 0; held = k;
      lights.sun.intensity = sun * (1 - 1.25 * k); lights.hemi.intensity = sky * (1 - .8 * k);
      if (post?.grade) post.grade.saturation = Math.max(-1, sat - .9 * k);
    },
  };
}
let order = 0;
export function playEvolve(ctx, { x, y = 0, z, family = 'sling', level = 2 }) {
  const own = pool(ctx);
  let m = own.slots[0];
  for (const s of own.slots) {
    if (s.age === Infinity) { m = s; break; }
    if (s.order < m.order) m = s;
  }
  // The moment it takes over ends at once: its tower stands finished.
  end(m);
  m.moment = { age: 0, swap: false };
  Object.assign(m, { age: 0, level, seed: frac(x * .37 + z * .71) * 90 + level, reach: level >= 3 ? 1.32 : 1, locked: false, order: ++order, x, z });
  m.root.position.set(x, y, z);
  m.root.visible = true;
  const stuff = STUFF[level] ?? STUFF[2], hue = TINT[family] ?? TINT.sling;
  for (let i = 0; i < PARTS; i++) m.parts.setColorAt(i, tone.setHex(i % 8 === 3 ? hue : stuff[i % stuff.length]));
  m.parts.instanceColor.needsUpdate = true;
  m.disc.material.uniforms.tint.value.setHex(hue).lerp(tone.setHex(0xffc27a), .55);
  m.hue = hue;
  draw(m, ctx.motion ?? 1, ctx.flash ?? 1);
  return m.moment;
}
export function tickEvolves(ctx, dt) {
  const own = pools.get(ctx.scene);
  if (!own) return 0;
  // A long frame (a shader compiling, a slow phone) must not swallow what the player paid for.
  dt = Math.min(dt, LONGEST);
  const motion = ctx.motion ?? 1, flash = ctx.flash ?? 1;
  let dim = 0, live = 0;
  for (const m of own.slots) {
    if (m.age === Infinity) continue;
    m.age += dt;
    m.moment.age = m.age; m.moment.swap = m.age >= EVOLVE.squash;
    if (!m.locked && m.age >= EVOLVE.lock) { m.locked = true; if (motion > 0) ctx.kick?.(m.x, m.z, (m.level >= 3 ? .5 : .28) * motion); }
    if (m.age >= EVOLVE.end) { end(m); continue; }
    live++;
    // Down with the press, held through the lock, back over a quarter of a second.
    dim = Math.max(dim, (m.level >= 3 ? .32 : .18) * clamp(m.age / .1) * (1 - clamp((m.age - EVOLVE.lock - .06) / .3)));
    draw(m, motion, flash);
  }
  if (dim > 0 || own.dimmed) ctx.dim?.(dim * flash);
  own.dimmed = dim > 0;
  return live;
}
function end(m) {
  if (m.moment) { m.moment.age = Infinity; m.moment.swap = true; m.moment = null; }
  m.age = Infinity; m.root.visible = false;
}
export function clearEvolves(ctx) {
  const own = pools.get(ctx.scene);
  if (!own) return;
  for (const m of own.slots) end(m);
  if (own.dimmed) ctx.dim?.(0);
  own.dimmed = false;
}
export function disposeEvolves(ctx) {
  const own = pools.get(ctx.scene);
  if (!own) return;
  clearEvolves(ctx);
  for (const m of own.slots) { m.root.removeFromParent(); m.parts.dispose(); m.embers.dispose(); m.ring.material.dispose(); m.disc.material.dispose(); }
  for (const r of Object.values(own.shared)) r.dispose();
  pools.delete(ctx.scene);
}
function draw(m, motion, flash) {
  const t = m.age, big = m.reach, start = EVOLVE.squash + EVOLVE.hold * .4;
  // The parts: up in a ragged crown, then in and down into the footing. In calm mode they only settle inward.
  const count = m.level >= 3 ? PARTS : 11, out = clamp((t - start) / .15), home = clamp((t - .31) / (EVOLVE.lock - .31));
  m.parts.count = t > start && t < EVOLVE.lock + .05 ? count : 0;
  for (let i = 0; i < m.parts.count; i++) {
    const h = hash(m.seed + i), q = hash(m.seed + i * 3.7), a = i * TAU / count + h * .4 + (1 - home) * (1 - out) * .5, pull = home * home * home;
    const up = 1 - (1 - out) ** 3, r = (.55 + 1.05 * up * (.75 + .5 * h) * big) * (1 - pull) + .52 * big * pull;
    const y = (.1 + (1.0 + 1.1 * q) * big * up * motion) * (1 - pull) + (.22 + .5 * (i % 3)) * pull;
    const long = (i % 3 === 0 ? .62 : .34) * big, thick = (i % 3 === 0 ? .13 : .22) * big, k = Math.min(1, out * 3) * (1 - .7 * pull);
    euler.set((1 - pull) * (1.5 * q + t * 7 * motion), a, (1 - pull) * (h * 2.6 - 1.3));
    mat4.compose(at.set(r * Math.sin(a), y, r * Math.cos(a)), quat.setFromEuler(euler), size.set(thick * k, long * k, thick * .8 * k));
    m.parts.setMatrixAt(i, mat4);
  }
  m.parts.instanceMatrix.needsUpdate = true;
  // The ring leaves on the locking frame, low and fast, and thins as it goes.
  const u = clamp((t - EVOLVE.lock + .02) / .5), run = 1 - (1 - u) ** 3;
  m.ring.visible = u > 0 && u < 1;
  if (m.ring.visible) {
    const r = (.7 + 1.75 * run) * big;
    m.ring.scale.set(r, .26 * (1 - run * .82) * big, r);
    m.ring.position.y = .16 + .22 * Math.sin(u * Math.PI) * motion;
    m.ring.rotation.y = run * .5;
    m.ring.material.opacity = 1 - clamp((u - .45) / .55) ** 2;
    m.ring.material.emissiveIntensity = .5 + 2.4 * flash * (1 - u) ** 3;
  }
  // The light on the ground: a faint glow while the parts hang, the flash on the lock.
  const lock = t < EVOLVE.lock ? .22 * clamp((t - EVOLVE.squash) / .2) : .95 * Math.exp(-(t - EVOLVE.lock) * 6.5) * flash;
  m.disc.visible = lock > .01;
  m.disc.scale.setScalar(3.1 * big);
  m.disc.position.y = .06;
  m.disc.material.uniforms.k.value = lock;
  m.disc.material.uniforms.r.value = t < EVOLVE.lock ? .34 : .4 + .5 * run;
  // Embers: thrown out by the lock, then carried up; white-hot, the family's colour, then coal.
  const s = t - EVOLVE.lock, n = Math.round((m.level >= 3 ? EMBERS : 20) * (.4 + .6 * motion));
  m.embers.count = s > 0 ? n : 0;
  for (let i = 0; i < m.embers.count; i++) {
    const h = hash(m.seed + i * 1.9), q = hash(m.seed + i * 5.3), life = .5 + .54 * q, v = s / life;
    if (v >= 1) { mat4.makeScale(0, 0, 0); m.embers.setMatrixAt(i, mat4); continue; }
    const a = i * 2.39996 + h, far = (.6 + (.5 + 1.2 * h) * (1 - Math.exp(-s * 5))) * big, swirl = a + s * (.5 + h) * motion;
    const y = .25 + (1.2 + 1.7 * q) * s * motion - .9 * s * s * (1 - q) + .5 * h;
    const k = (.02 + .034 * h * h) * big * (1 - v * v);
    euler.set(s * 9 + i, swirl, 0);
    mat4.compose(at.set(far * Math.sin(swirl), Math.max(.05, y), far * Math.cos(swirl)), quat.setFromEuler(euler), size.set(k, k * (1.5 + 2 * (1 - v)), k));
    m.embers.setMatrixAt(i, mat4);
    tone.setHex(v < .16 ? 0xfff3d6 : i % 3 ? 0xffa84a : m.hue);
    if (v > .5) tone.lerp(EMBER_DARK, (v - .5) * 1.7);
    m.embers.setColorAt(i, tone);
  }
  m.embers.instanceMatrix.needsUpdate = m.embers.instanceColor.needsUpdate = true;
}
const EMBER_DARK = new THREE.Color(0x5a2413);
