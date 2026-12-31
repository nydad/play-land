// 5.0.0 the one thing that changes on each v5 board (docs/V5-DIRECTION.md B and I): the fence, the rock, the mound, the leaning pine, the log pile.
//   makeSetPiece(kind, state?) -> { root, parts, update(p), kind }     kind: fence | rock | mound | pine | pile (also 'pines')
//   update({ state, age, t, dist, shake })
//     state  the sim's word for it (s.set.state). A state nobody knows holds the last pose.
//     age    seconds since that state began (left out: it has always been so, and the piece stands in the state's end pose)
//     t      the view's clock, for what breathes and shivers
//     dist   rolling only: metres rolled from its bed. The view leaves root where it is; the load runs along the piece's own +Z and spins by itself.
//     shake  0..1, an extra shiver on top (a leader tunnelling under the mound)
// Where they face. fence: spans X, the ram comes from -Z and the splinters fly to +Z. rock, pile: roll toward +Z. mound: its mouth opens to +Z.
// pine: root is the middle of the road it will bar; it stands PINE.back m behind it (-Z) and falls across it toward +Z.
// One skinned draw each, the towers' own enamel, no material of its own. The five landmarks are in v5-landmarks.js.
import * as THREE from 'three';
import { TAU, MAT, FORGE, group, joint, bake, sides } from './geo.js';
import { instance, pack } from './rig.js';
import { weather } from './evolved.js';
import { C, lift, block, beam, drum, spool, pole, plate, limb, band, shard, ringOf, spun, rivets } from './evolved-kit.js';
export { makeLandmark, LANDMARKS } from './v5-landmarks.js';

const S = FORGE.stone, I = FORGE.iron, W = FORGE.gloss;
export const SOIL = Object.freeze({ dirt: '#6d4c35', dark: '#3b2820', clod: '#84603f', pit: '#120d10', moss: '#5a6638', bark: '#54402f', barkDark: '#3a2c25', split: '#dcb47c', char: '#231c1d' });
export const PINE = Object.freeze({ back: 3, length: 7.2 });
export const ROCK = Object.freeze({ radius: 1.42 });
export const PILE = Object.freeze({ radius: .44, length: 3.1 });
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = u => u * u * (3 - 2 * u), out = u => 1 - (1 - u) ** 3, wave = n => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
const jitter = (n, k = 1) => (wave(n) - .5) * 2 * k;

export function makeRig(key, build) {
  const { root, parts } = instance('v5set:' + key, () => {
    const root = group(), parts = {}, add = (parent, name, x, y, z) => parts[name] = joint(parent, name, x, y, z);
    build(root, add);
    bake(root, true); weather(root); pack(root);
    return { root, parts };
  });
  const rest = {};
  for (const [name, o] of Object.entries(parts)) rest[name] = { p: o.position.clone(), r: o.rotation.clone() };
  return { root, parts, rest };
}
// Put a part at u (0..1) of a throw from where it was to `to`: [x, y, z] and [rx, ry, rz] off its rest, over an arc `high` m tall, with one small hop at the end.
export function fling(o, rest, u, to, turn, high = 1, from = null) {
  const k = clamp(u), hop = u > 1 && u < 1.35 ? Math.sin((u - 1) / .35 * Math.PI) * .12 * high : 0, f = from ?? ZERO, rk = Math.min(1, k * 1.08);
  o.position.set(rest.p.x + f[0] + (to[0] - f[0]) * k, rest.p.y + f[1] + (to[1] - f[1]) * k * k + 4 * high * k * (1 - k) + hop, rest.p.z + f[2] + (to[2] - f[2]) * k);
  o.rotation.set(rest.r.x + f[3] + (turn[0] - f[3]) * rk, rest.r.y + f[4] + (turn[1] - f[4]) * rk, rest.r.z + f[5] + (turn[2] - f[5]) * rk);
}
const ZERO = [0, 0, 0, 0, 0, 0];
// A log: bark with a few cut faces, pale sawn ends with rings. Lies along X, centred.
export function logOn(p, r, len, { seed = 0, sides: n = 8, bark = SOIL.bark } = {}) {
  const g = group(p); g.rotation.z = -Math.PI / 2;
  const m = drum(g, bark, 0, -len / 2, 0, [[r * .5, 0, SOIL.split], [r * .56, 0, C.oak], [r * .84, 0, SOIL.split], [r * .9, .0, bark], [r, .07, lift(bark, 1.2)], [r * 1.03, len * .36, bark], [r * .96, len * .7, lift(bark, .85)], [r, len - .07, bark], [r * .9, len, lift(bark, 1.2)], [r * .84, len, SOIL.split], [r * .56, len, SOIL.split], [r * .5, len, C.oak]], n, { turn: seed });
  drum(g, SOIL.split, 0, -len / 2, 0, [[r * .52, .002], [r * .52, .004]], n, { turn: seed, foot: true });
  for (let i = 0; i < 3; i++) { const t = seed * 3 + i * 2.2, y = (i - 1) * len * .28; pole(g, lift(bark, .85), [r * .8 * Math.sin(t), y, r * .8 * Math.cos(t)], [r * 1.22 * Math.sin(t), y + .1, r * 1.22 * Math.cos(t)], .1, .075, 5); }
  return m;
}

// --- 1 울타리 -------------------------------------------------------------------------------------------------------------------------------
const STAKES = 9, SPAN = 4.4;
const stakeX = i => (i / (STAKES - 1) - .5) * SPAN, mid = i => 1 - Math.abs(i - 4) / 4.6;
function buildFence(root, add) {
  // The two posts that never give: stone footed, iron shod.
  for (const s of sides) {
    const g = group(root, s * (SPAN / 2 + .42), 0, 0);
    drum(g, C.stoneDark, 0, 0, 0, [[.5, 0], [.44, .3, C.stone], [.34, .36, C.stoneLight]], 7, { mat: S, turn: s });
    block(g, C.oakDark, 0, 1.12, 0, .38, 2.1, .38, { bevel: .05, top: [.86, .86] });
    block(g, C.iron, 0, .72, 0, .46, .13, .46, { mat: I }); block(g, C.iron, 0, 1.62, 0, .44, .13, .44, { mat: I });
    drum(g, C.ironDark, 0, 2.15, 0, [[.27, 0], [.29, .08], [.0, .34]], 4, { mat: I, turn: TAU / 8 });
    beam(root, C.oak, [s * (SPAN / 2 + .42), .0, 1.25], [s * (SPAN / 2 + .42), 1.35, .1], .2, .2);
  }
  for (let i = 0; i < STAKES; i++) {
    const g = add(root, 'stake' + i, stakeX(i), 0, 0), h = 1.62 + .34 * wave(i + 2), w = .235 + .03 * wave(i * 3), c = [C.oak, C.raw, C.oakDark][i % 3];
    drum(g, c, 0, -.12, 0, [[w * .96, 0], [w, .5], [w * .94, h, lift(c, .92)], [w * .74, h + .1, C.rawPale], [0, h + .5, C.rawPale]], 6, { turn: i });
  }
  // Two rails, already sawn through by the years in the middle: each half goes with its own side.
  for (const s of sides) for (const [k, y] of [[0, .58], [1, 1.32]]) {
    const g = add(root, 'rail' + k + (s < 0 ? 'L' : 'R'), s * (SPAN / 2 + .25), y, .27);
    block(g, k ? C.rawDark : C.oakDark, -s * 1.18, 0, 0, 2.42, .2, .15, { bevel: .03 });
    plate(spun(g, -s * 2.38, 0, 0), C.rawPale, [[0, -.09], [0, .09], [-s * .1, .05], [-s * .03, 0], [-s * .16, -.05]], .13, { bevel: .01 });
    for (const x of [.5, 1.3]) { block(g, C.iron, -s * x, 0, .085, .12, .3, .05, { mat: I, bevel: .012 }); }
  }
  // The ropes that hold the middle, and the props that hold the ropes.
  const rope = add(root, 'rope', 0, .95, .3);
  for (const s of sides) { band(spun(rope, s * .28, .36, .0, 0, Math.PI / 2), C.rope, 0, 0, 0, .2, .04, 8); band(spun(rope, s * .28, -.36, .0, 0, Math.PI / 2), C.rope, 0, 0, 0, .2, .04, 8); }
  for (const s of sides) { const g = add(root, 'prop' + (s < 0 ? 'L' : 'R'), s * .85, 0, 1.5); beam(g, C.oak, [0, 0, 0], [0, 1.36, -1.2], .17, .17); block(g, C.oakDark, 0, .06, .02, .5, .16, .4, { bevel: .03 }); }
  // What each blow lays bare: raw wood, seen from above and from the barn's side.
  for (let k = 0; k < 3; k++) {
    const g = add(root, 'gash' + k, 0, 0, 0), at = [[4, 3], [2, 5], [6, 4]][k];
    for (const [n, i] of at.entries()) {
      const x = stakeX(i), y = .72 + .3 * wave(k * 5 + n);
      plate(spun(g, x, y + .12, .37, 0, -.1), SOIL.split, [[-.14, -.42], [-.02, -.2], [.06, -.48], [.13, -.08], [.24, .02], [.09, .16], [.15, .52], [-.02, .3], [-.12, .6], [-.11, .14], [-.25, .04], [-.1, -.1]], .05, { bevel: .012, worn: 1.1 });
      plate(spun(g, x, y + .12, .4, 0, -.1), SOIL.char, [[-.05, -.3], [.05, -.06], [.0, .14], [.05, .4], [-.04, .18], [-.07, .02]], .03, { bevel: 0 });
      for (let q = 0; q < 2; q++) shard(spun(g, x + jitter(k + q * 3 + n, .16), y + .1 * q, .22, jitter(q + n, .8), 1.15 + .3 * q), C.rawPale, .045, .34 + .12 * q, 4, { waist: .2 });
    }
  }
}
const LEAN = { whole: 0, crack: .17, hit1: .34, hit2: .54, held: .36, broken: .5 }, OPENED = { whole: 0, crack: 1, hit1: 2, hit2: 3, held: 3, broken: 3 };
function poseFence({ parts, rest }, { state, age, t, shake }) {
  const lean = LEAN[state], was = { crack: 0, hit1: .17, hit2: .34, held: .54, broken: .5 }[state] ?? 0;
  const u = clamp(age / .16), k = was + (lean - was) * out(u), jar = (state === 'whole' ? 0 : Math.exp(-age * 5.5) * Math.sin(age * 44) * .1) + shake * .03 * Math.sin(t * 46);
  const gone = state === 'broken';
  for (let i = 0; i < STAKES; i++) {
    const o = parts['stake' + i], r = rest['stake' + i], m = Math.max(0, mid(i)), a = k * m * (.8 + .35 * wave(i + 7)), z = jitter(i + 3, .16) * k * m;
    if (!gone || m < .3) { o.position.copy(r.p); o.rotation.set(a + jar * m, 0, z + (gone ? (i < 4 ? .1 : -.1) : 0)); continue; }
    const s = i < 4 ? -1 : i > 4 ? 1 : jitter(9, 1), T = .5 + .22 * wave(i), far = 1.3 + 1.7 * wave(i * 5 + 1);
    fling(o, r, age / T, [s * (.35 + .9 * wave(i + 30)), .2, far], [Math.PI / 2 + jitter(i, .12), jitter(i + 11, .9) + s * .4, 0], .7 + .6 * wave(i + 4), [0, 0, 0, a, 0, z]);
  }
  for (const s of sides) for (const q of [0, 1]) {
    const name = 'rail' + q + (s < 0 ? 'L' : 'R'), o = parts[name], r = rest[name];
    if (!gone) { o.position.set(r.p.x, r.p.y, r.p.z); o.rotation.set(0, s * k * .34, s * jar * .4 - s * .05 * k); }
    else fling(o, r, age / .46, [s * .1, q ? -1.18 : -.44, .5 + .3 * q], [Math.PI / 2 * .1, s * (.95 + .25 * q), -s * .04], .25, [0, 0, 0, 0, s * .17, 0]);
  }
  const rope = parts.rope; rope.position.copy(rest.rope.p); rope.position.z += k * .62; rope.position.y -= k * .2; rope.rotation.x = k * .9; rope.scale.setScalar(gone ? Math.max(.001, 1 - age * 7) : 1);
  for (const s of sides) {
    const n = s < 0 ? 'propL' : 'propR', o = parts[n], r = rest[n];
    if (gone) fling(o, r, age / .6, [s * .9, .08, 1.5], [1.15, s * .8, s * .3], .35);
    else { o.position.copy(r.p); o.position.z += k * .3; o.rotation.set(.1 * k, s * k * .2, s * k * .22); }
  }
  for (let i = 0; i < 3; i++) {
    const o = parts['gash' + i], open = OPENED[state] > i, fresh = OPENED[state] === i + 1;
    o.scale.setScalar(gone || !open ? .001 : fresh ? .3 + .7 * out(u) : 1);
    o.position.set(0, 0, k * .52); o.rotation.x = k * .62;
  }
}

// --- 2 바위 ---------------------------------------------------------------------------------------------------------------------------------
// A cut boulder: an icosahedron split once, its corners pulled about, moss on whatever looked up when it lay still.
export function boulder(p, r, { seed = 1, moss = .74, color = C.stoneDark, flat = .92 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, 1), pos = g.attributes.position, seen = new Map(), v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), tint = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(q => q.toFixed(3)).join();
    if (!seen.has(key)) seen.set(key, r * (.86 + .24 * wave(seen.size * 1.7 + seed * 9)));
    const k = seen.get(key); v.set(pos.getX(i) * k * 1.12, pos.getY(i) * k * flat * 1.08, pos.getZ(i) * k * 1.1);
    // Sheared along a few planes: wide flat faces beside small broken ones, not a ball of even triangles.
    for (let q = 0; q < 7; q++) { const h = 1 - 2 * wave(seed + q * 3.1), w = Math.sqrt(1 - h * h), t = q * 2.4 + seed; n.set(w * Math.cos(t), h, w * Math.sin(t)); const over = v.dot(n) - r * (.78 + .14 * wave(seed * 2 + q)); if (over > 0) v.addScaledVector(n, -over); }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  const nor = new Float32Array(pos.count * 3), col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) {
    v.fromBufferAttribute(pos, i); a.fromBufferAttribute(pos, i + 1).sub(v); b.fromBufferAttribute(pos, i + 2).sub(v); n.crossVectors(a, b).normalize();
    const green = n.y > moss, k = (.84 + .34 * wave(i + seed)) * (.8 + .2 * n.y);
    tint.set(green ? (wave(i) > .5 ? SOIL.moss : '#656d44') : wave(i + 5) > .86 ? C.stoneLight : color).multiplyScalar(green ? .9 + .1 * n.y : k);
    for (let q = i; q < i + 3; q++) { n.toArray(nor, q * 3); tint.toArray(col, q * 3); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos.array.slice(), 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.BufferAttribute(col, 3));
  o.setIndex(Array.from({ length: pos.count }, (_, i) => i));
  const m = new THREE.Mesh(o, S); p.add(m); return m;
}
function buildRock(root, add) {
  const R = ROCK.radius;
  // The bed it has lain in: a trodden socket with an earth lip.
  drum(root, SOIL.dirt, 0, 0, 0, [[R * 1.26, 0], [R * 1.12, .14, SOIL.clod], [R * .92, .16, SOIL.dirt], [R * .7, .03, SOIL.dark], [0, .02, SOIL.dark]], 11);
  ringOf(7, R * 1.16, (x, z, t, i) => { if (i % 7 !== 0) block(spun(root, x, .1, z, t + i), i % 2 ? C.stoneDark : C.stone, 0, 0, 0, .3 + .16 * wave(i), .24, .26, { mat: S, bevel: .05 }); });
  const ball = add(root, 'ball', 0, R * .93, 0);
  boulder(ball, R, { seed: 3 });
  // Old cracks run over its brow.
  for (const [x, y, z, a, l] of [[.1, .98, .46, .5, .52], [-.16, 1.06, .1, .9, .5], [.36, .76, .78, .2, .42]]) limb(ball, SOIL.dark, [[(x - .1) * R, (y - .1) * R, (z - l / 2) * R, .015, .03], [x * R, (y - .1) * R, z * R, .035, .05], [(x + a * .3) * R, (y - .2) * R, (z + l / 2) * R, .012, .04]], 4);
  add(ball, 'perch', 0, R * .98, 0);
  // Chocked: two wedges on the low side and a rope over the top to pegs.
  for (const s of sides) { const g = add(root, 'wedge' + (s < 0 ? 'L' : 'R'), s * .56, .0, R * .98); g.rotation.y = -s * .3; const m = plate(g, C.oak, [[-.42, 0], [.42, 0], [-.42, .46]], .34, { bevel: .03 }); m.rotation.y = Math.PI / 2; m.position.set(0, .06, 0); band(spun(g, 0, .2, -.12, 0, 0, Math.PI / 2), C.iron, 0, 0, 0, .22, .03, 4, { mat: I, turn: TAU / 8 }); }
  const rope = add(root, 'rope', 0, 0, 0);
  for (const z of [-.26, .3]) limb(rope, C.rope, [-1.32, -1.16, -.74, 0, .74, 1.16, 1.32].map((x, i) => [x * R, [.06, .62, 1.62, 2.0, 1.62, .62, .06][i] * R, z, .05, .05]), 4, [0, 0, 1]);
  for (const s of sides) for (const z of [-.26, .3]) pole(rope, C.oakDark, [s * 1.3 * R, -.06, z], [s * 1.42 * R, .5, z], .08, .06, 5);
  // Ready: the ropes are off and a lever stands under its back.
  const lever = add(root, 'lever', .34, .16, -R * 1.02); beam(lever, C.raw, [0, 0, .3], [.34, 1.7, -1.3], .13, .13, { end: .8 }); band(lever, C.iron, 0, .1, .1, .12, .04, 5, { mat: I }); boulder(group(lever, .06, .02, -.34), .24, { seed: 5, moss: 2 });
  for (let i = 0; i < 6; i++) { const g = add(root, 'chunk' + i, 0, .3, 0); boulder(g, .34 + .22 * wave(i), { seed: 10 + i, moss: .75 }); }
}
function poseRock({ parts, rest }, { state, age, t, dist, shake }) {
  const R = ROCK.radius, ball = parts.ball, loose = state !== 'locked', go = state === 'rolling', gone = state === 'gone';
  const nudge = state === 'ready' ? .02 * Math.sin(t * 1.7) + (age < .5 ? .07 * Math.sin(age * 26) * (1 - age * 2) : 0) : 0, d = go ? dist : gone ? parts.root.userData.dist ?? 0 : 0;
  if (go) parts.root.userData.dist = dist;
  ball.position.set(shake * .03 * Math.sin(t * 50), rest.ball.p.y + (go ? .1 * Math.abs(Math.sin(d * 1.3)) : 0), d);
  ball.rotation.set(d / (R * .96) + nudge, 0, go ? .1 * Math.sin(d * .9) : 0);
  ball.scale.setScalar(gone ? .001 : 1);
  parts.rope.scale.setScalar(loose ? Math.max(.001, state === 'ready' ? 1 - age * 4 : 0) : 1);
  for (const [n, s] of [['wedgeL', -1], ['wedgeR', 1]]) { const o = parts[n]; if (go || gone) fling(o, rest[n], (gone ? 9 : age) / .5, [s * 1.1, .05, 1.1], [.4, s * 1.7, s * 1.5], .8); else { o.position.copy(rest[n].p); o.rotation.copy(rest[n].r); } }
  const lever = parts.lever; lever.scale.setScalar(state === 'locked' || gone ? .001 : state === 'ready' ? Math.min(1, .001 + age * 4) : Math.max(.001, 1 - Math.max(0, age - .7) * 3));
  lever.position.copy(rest.lever.p); lever.rotation.set(go ? 1.1 * out(clamp(age / .3)) : 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const o = parts['chunk' + i], a = i * TAU / 6 + .4, sink = clamp((age - 1.1) / .7);
    if (!gone || age > 1.9) { o.scale.setScalar(.001); continue; }
    fling(o, rest['chunk' + i], age / (.5 + .12 * wave(i)), [1.7 * Math.sin(a), -.6 * sink - .06, d + 1.3 * Math.cos(a)], [2.4 * wave(i), 3 * wave(i + 5), 0], .8 + .7 * wave(i + 2), [0, .5, d, 0, 0, 0]); o.scale.setScalar(1 - .5 * sink);
  }
}

// --- 5 통나무 더미 --------------------------------------------------------------------------------------------------------------------------
const NEST = [[-.92, 0], [0, 0], [.92, 0], [-.46, 1], [.46, 1], [0, 2]];
function buildPile(root, add) {
  const r = PILE.radius, L = PILE.length;
  drum(root, SOIL.dirt, 0, 0, 0, [[1.75, 0], [1.62, .05], [0, .05]], 9).scale.set(1.15, 1, .95);
  for (const s of sides) block(root, C.oakDark, s * L * .33, .1, 0, .24, .2, 3.0, { bevel: .04 });
  NEST.forEach(([z, y], i) => { const g = add(root, 'log' + i, jitter(i, .09), .2 + r + y * r * 1.74, z * r * 2.12); logOn(g, r * (.93 + .1 * wave(i)), L * (.92 + .1 * wave(i + 4)), { seed: i * .7, bark: [SOIL.bark, '#5f4835', '#4a382c'][i % 3] }); });
  // Four posts hold it, two on the low side; three turns of rope go round the lot.
  for (const s of sides) for (const f of [-1, 1]) { const g = add(root, 'post' + (f < 0 ? 'B' : 'F') + (s < 0 ? 'L' : 'R'), s * L * .33, 0, f * (r * 3.2 + .1)); drum(g, C.oak, 0, -.1, 0, [[.13, 0], [.12, 1.3], [.09, 1.42, C.rawPale], [0, 1.6, C.rawPale]], 6); if (f > 0) block(g, C.iron, 0, .74, 0, .3, .12, .3, { mat: I }); }
  const rope = add(root, 'rope', 0, 0, 0);
  for (const s of [-1, 0, 1]) { const x = s * L * .2, h = [[1.62, .3], [1.6, .72], [1.2, 1.36], [.55, 2.06], [0, 2.24], [-.55, 2.06], [-1.2, 1.36], [-1.6, .72], [-1.62, .3]]; limb(rope, s ? C.rope : lift(C.rope, .85), h.map(([z, y]) => [x, y, z, .05, .055]), 4, [1, 0, 0]); }
  drum(spun(rope, 0, 1.1, 1.42, 0, Math.PI / 2 - .5), C.rope, 0, 0, 0, [[0, -.06], [.17, 0], [.17, .09], [0, .15]], 7);
  for (const s of sides) limb(rope, C.rope, [[s * .06, 1.05, 1.48, .04, .04], [s * .16, .72, 1.66, .035, .035], [s * .1, .5, 1.68, .02, .02]], 4);
  // The axe left in the top log once it may be cut.
  const axe = add(root, 'axe', .8, 2.26, .62); axe.rotation.set(-.5, .5, 0); beam(axe, C.raw, [0, 0, 0], [0, .16, 1.0], .07, .08); plate(spun(axe, 0, .02, .04, Math.PI / 2, 0, -.2), C.steel, [[-.12, -.1], [.12, -.1], [.2, -.34], [-.2, -.34]], .07, { mat: I, bevel: .02 }); block(axe, C.iron, 0, .04, .04, .12, .2, .24, { mat: I });
}
function posePile({ parts, rest }, { state, age, t, dist, shake }) {
  const r = PILE.radius, go = state === 'rolling', gone = state === 'gone', ready = state === 'ready', u = parts.root.userData;
  if (go) u.dist = dist;
  const d = go ? dist : u.dist ?? 0;
  for (let i = 0; i < 6; i++) {
    const o = parts['log' + i], h = rest['log' + i];
    if (!go && !gone) { o.position.copy(h.p); o.rotation.set((ready ? .05 : 0) * Math.sin(t * 1.3 + i) + shake * .05 * Math.sin(t * 40 + i), 0, 0); o.position.y += ready && age < .4 ? .05 * Math.sin(age * 30 + i) * (1 - age * 2.5) : 0; o.scale.setScalar(1); continue; }
    // Each comes off the heap in its turn: the front log leads, the top one leaps, and they yaw a little as they run.
    const lead = [0, .7, 1.7, .9, 2.0, 2.6][[2, 1, 0, 4, 3, 5].indexOf(i)], run = Math.max(0, d * (1 + .06 * lead) - (1.75 - lead * .62) * (1 - Math.exp(-d * .8))), fall = clamp(run / (.7 + h.p.y)), y = h.p.y + (r - h.p.y) * fall * fall + .2 * Math.abs(Math.sin(run * 1.5 + i)) * fall * (1 - Math.min(1, run / 14));
    o.position.set(h.p.x + jitter(i + 20, .5) * clamp(run / 5), y, h.p.z + run); o.rotation.set(run / r, jitter(i + 8, .3) * clamp(run / 5), 0, 'YXZ');
    const sink = gone ? clamp((age - .8) / .8) : 0; o.position.y -= sink * r * 2.2; o.scale.setScalar(gone && age > 1.7 ? .001 : 1);
  }
  parts.rope.scale.set(1, go || gone ? Math.max(.001, 1 - age * 9) : 1, 1); parts.rope.position.y = go ? 0 : 0;
  parts.axe.scale.setScalar(ready ? Math.min(1, .001 + age * 5) : .001);
  for (const n of ['postBL', 'postBR', 'postFL', 'postFR']) {
    const o = parts[n], h = rest[n], s = h.p.x < 0 ? -1 : 1;
    if ((go || gone) && n[4] === 'F') fling(o, h, (gone ? 9 : age) / .45, [s * .5, .12, 1.5], [Math.PI / 2 - .06, s * .8, 0], .4);
    else { o.position.copy(h.p); o.rotation.set((n[4] === 'F' ? .07 : -.04) + (ready && n[4] === 'F' ? .1 : 0), 0, 0); }
  }
}

// --- 3 흙더미 -------------------------------------------------------------------------------------------------------------------------------
const SLABS = 7;
function buildMound(root, add) {
  drum(root, SOIL.dirt, 0, 0, 0, [[2.05, 0], [1.86, .1, SOIL.clod], [1.5, .13, SOIL.dirt], [0, .13, SOIL.dirt]], 12);
  const hole = add(root, 'hole', 0, .15, 0);
  drum(hole, SOIL.dark, 0, 0, 0, [[1.34, 0], [1.28, .06, SOIL.dirt], [1.06, .08, SOIL.dark], [.9, -.0, '#1d1415'], [0, .0, SOIL.pit]], 11);
  // The skin of the ground, cut like a pie: every slab hinges at the rim and is laid back when it opens.
  for (let i = 0; i < SLABS; i++) {
    const a = i * TAU / SLABS + .22, g = add(root, 'slab' + i, 1.36 * Math.sin(a), .1, 1.36 * Math.cos(a)); g.rotation.y = a;
    const w = .62, c = i % 2 ? SOIL.dirt : SOIL.clod;
    limb(g, c, [[0, .0, .16, w * 1.02, .1], [0, .2, -.22, w * .84, .15, i % 3 ? c : SOIL.moss], [0, .44, -.76, w * .46, .15, i % 3 ? SOIL.moss : c], [0, .56, -1.3, .04, .1, SOIL.moss]], 5);
    for (let k = 0; k < 2; k++) block(spun(g, jitter(i * 3 + k, .36), .24 + .2 * k, -.1 - .5 * k, i + k), k ? SOIL.clod : C.stoneDark, 0, 0, 0, .2, .16, .22, { bevel: .04 });
    if (i % 2) limb(g, '#9a7a55', [[.2, .1, .1, .03, .03], [.3, .3, -.3, .035, .03], [.16, .3, -.7, .02, .02]], 4);
  }
  // Before it breaks: one low hump of turf over the lot.
  const lid = add(root, 'lid', 0, .1, 0);
  drum(lid, SOIL.dirt, 0, 0, 0, [[1.62, 0], [1.42, .24, SOIL.clod], [1.06, .5, SOIL.moss], [.56, .7, '#66713f'], [0, .74, SOIL.moss]], 10);
  for (let i = 0; i < 6; i++) { const t = i * 1.9, r = .5 + .7 * wave(i + 2); block(spun(lid, r * Math.sin(t), .56 - r * .24, r * Math.cos(t), t, .3), i % 2 ? C.stoneDark : SOIL.clod, 0, 0, 0, .26, .16, .22, { bevel: .05 }); }
  // The heap thrown up behind the mouth, and the roots that make its lintel.
  const heap = add(root, 'heap', 0, .1, -.62);
  drum(heap, SOIL.dark, 0, 0, -.42, [[1.5, 0], [1.3, .44, SOIL.dirt], [.92, .94, SOIL.clod], [.4, 1.24, SOIL.dirt], [0, 1.32, SOIL.moss]], 9).scale.set(1.1, 1, .72);
  drum(spun(heap, 0, .02, .5, 0, Math.PI / 2 - .34), SOIL.pit, 0, 0, 0, [[.86, .0], [.72, .07], [0, .07]], 8).scale.y = 1;
  for (const s of sides) limb(heap, SOIL.bark, [[s * .98, -.08, .5, .15, .15], [s * .92, .46, .52, .13, .13], [s * .52, .92, .46, .11, .11], [-s * .1, 1.08, .36, .07, .07]], 6);
  for (const [x, y, k] of [[-.4, .86, .36], [.12, 1.0, .5], [.5, .78, .28]]) limb(heap, '#8f704d', [[x, y, .5, .035, .035], [x + .05, y - k * .6, .56, .03, .03], [x - .03, y - k, .54, .008, .008]], 4);
  for (let i = 0; i < 7; i++) { const g = add(root, 'clod' + i, 1.5 * Math.sin(i * 2.4), .2, 1.5 * Math.cos(i * 2.4)); block(g, i % 3 ? SOIL.clod : C.stoneDark, 0, 0, 0, .22 + .14 * wave(i), .2, .24, { bevel: .05 }); }
  add(root, 'mouth', 0, .5, .4);
}
function poseMound({ parts, rest }, { state, age, t, shake }) {
  const rank = { still: 0, stir: 1, crack: 2, open: 3 }[state], u = out(clamp(age / (rank === 3 ? .55 : .8)));
  const lie = [0, .04, .34, 2.15], a = lie[Math.max(0, rank - 1)] + (lie[rank] - lie[Math.max(0, rank - 1)]) * u;
  const beat = Math.max(0, Math.sin(t * 1.9)) ** 6, live = (rank === 1 ? .5 + .5 * beat : rank === 2 ? .8 : 0) + shake, tick = Math.sin(t * 38);
  for (let i = 0; i < SLABS; i++) {
    const o = parts['slab' + i], h = rest['slab' + i], tilt = a * (rank === 3 ? .84 + .24 * wave(i + 3) : .7 + .6 * wave(i));
    o.position.copy(h.p); o.position.y += live * .035 * (1 + Math.sin(t * 31 + i * 2)) + (rank === 2 ? .05 : 0); o.rotation.set(tilt + live * .025 * Math.sin(t * 27 + i * 1.7), h.r.y, 0, 'YXZ');
    const flat = rank < 2 ? 1 : rank === 2 ? 1 - u : 0; o.scale.set(1 - .16 * (rank === 3 ? u : 0), 1 - .55 * flat, 1 - .3 * flat - .1 * (rank === 3 ? u : 0));
  }
  const lid = rank < 2 ? 1 : rank === 2 ? 1 - u : 0;
  parts.lid.scale.set(.6 + .4 * lid, Math.max(.001, lid * (1 + live * .1 * Math.sin(t * 23) + (rank === 1 ? .16 * u : 0))), .6 + .4 * lid); parts.lid.position.x = live * .02 * tick;
  parts.hole.scale.setScalar(rank === 3 ? .86 + .22 * u : .86); parts.hole.position.y = rest.hole.p.y;
  const heap = rank === 3 ? u : 0; parts.heap.scale.set(.001 + heap, .001 + heap * (1 + .12 * Math.sin(Math.min(1, age / .8) * Math.PI)), .001 + heap);
  parts.heap.position.x = shake * .04 * tick;
  for (let i = 0; i < 7; i++) {
    const o = parts['clod' + i], h = rest['clod' + i], k = (t * (1.4 + wave(i)) + wave(i + 9)) % 1;
    if (rank === 3) fling(o, h, age / (.5 + .2 * wave(i)), [h.p.x * .55, -.1, h.p.z * .55], [i, i * 2, 0], .9 + wave(i + 1), [-h.p.x * .6, 0, -h.p.z * .6, 0, 0, 0]);
    else { o.position.copy(h.p); if (rank === 1 || rank === 2) { o.position.multiplyScalar(.86 - .1 * rank); o.position.y = (rank === 1 ? .3 : .42) + live * .3 * Math.sin(k * Math.PI) * (i % 2); } o.rotation.set(i + live * k * 2 * (i % 2), i * 2, 0); }
  }
}

// --- 4 기운 소나무 --------------------------------------------------------------------------------------------------------------------------
const NEEDLE = ['#33503f', '#2b4638', '#3d5c44'];
// One skirt of boughs: a ragged star cone, paler at the tips, dark beneath.
function boughs(p, y, r, h, n, seed) {
  const c = NEEDLE[seed % 3], pos = [], g = spun(p, 0, y, 0, seed * .7);
  for (let i = 0; i < n; i++) {
    const t = i * TAU / n, k = r * (.86 + .24 * wave(seed * 7 + i)), q = spun(g, 0, 0, 0, t);
    limb(q, c, [[0, h * .62, .03, r * .1, .06], [0, h * .16, k * .5, r * .34, .1], [0, -h * .16, k * .86, r * .2, .06, lift(c, 1.25)], [0, -h * .3, k * 1.08, .02, .015, '#8ba06a']], 4, [1, 0, 0]);
  }
  drum(g, lift(c, .8), 0, 0, 0, [[r * .62, 0, lift(c, .5)], [r * .4, h * .4, c], [.05, h]], 7, { foot: true });
  return pos;
}
function buildPine(root, add) {
  const L = PINE.length, foot = group(root, 0, 0, -PINE.back);
  // The stump stays in the ground, roots half torn already, a pale notch on the falling side.
  drum(foot, SOIL.bark, 0, -.06, 0, [[.66, 0], [.46, .2, SOIL.barkDark], [.4, .56, SOIL.bark], [.36, .6, SOIL.split], [0, .56, SOIL.split]], 8);
  for (let i = 0; i < 5; i++) { const t = i * TAU / 5 + .3; limb(spun(foot, 0, 0, 0, t), SOIL.barkDark, [[0, .32, .3, .12, .14], [0, .14, .66, .1, .1], [0, .02, 1.1 + .3 * wave(i), .03, .04]], 5); }
  for (const s of sides) for (let i = 0; i < 3; i++) shard(spun(foot, s * (.1 + .09 * i), .5, -.1 + .1 * i, 0, jitter(i, .25), -s * .14), SOIL.split, .07, .3 + .12 * wave(i + s), 4, { waist: .2 });
  const tree = add(root, 'tree', 0, .52, -PINE.back);
  drum(tree, SOIL.bark, 0, 0, 0, [[.2, -.02, SOIL.split], [.36, .05, SOIL.split], [.4, .22, SOIL.bark], [.35, .5, SOIL.barkDark], [.31, 1.2, SOIL.bark], [.27, 1.9, SOIL.barkDark], [.24, 2.5, SOIL.bark], [.23, L * .42, SOIL.split]], 8);
  for (const [y, t, k] of [[1.0, .6, .5], [1.5, 2.6, .7], [1.96, 4.6, .62], [2.4, 1.5, .8]]) limb(spun(tree, 0, y, 0, t), SOIL.barkDark, [[0, 0, .2, .06, .06], [0, .1, .2 + k * .6, .04, .04], [0, .06, .2 + k, .012, .012]], 5);
  // The top rides on its own joint, so the trunk can snap when the road is cleared.
  const top = add(tree, 'top', 0, L * .42, 0);
  drum(top, SOIL.bark, 0, -.04, 0, [[.2, 0, SOIL.split], [.23, .02], [.16, L * .3], [.05, L * .56]], 7, { foot: true });
  boughs(top, .0, 1.36, 1.1, 8, 1); boughs(top, .82, 1.16, 1.05, 8, 2); boughs(top, 1.62, .92, 1.0, 7, 3); boughs(top, 2.36, .66, .95, 6, 4); boughs(top, 3.02, .4, 1.0, 5, 5);
  // The guy rope that keeps it from going early.
  const rope = add(root, 'rope', 0, 0, -PINE.back);
  pole(rope, C.rope, [0, 2.6, .62], [.0, .3, -2.1], .04, .04, 4); pole(rope, C.oakDark, [0, -.1, -2.05], [0, .55, -2.3], .1, .07, 6); band(rope, C.rope, 0, .3, -2.17, .12, .04, 6);
  band(spun(rope, 0, 2.6, .5, 0, .24), C.rope, 0, 0, 0, .3, .05, 8);
}
const TILT = .22, DOWN = Math.PI / 2 - .015;
function posePine({ parts, rest }, { state, age, t, shake }) {
  const tree = parts.tree, top = parts.top, up = state === 'standing' || state === 'choose', fall = .95;
  let a = TILT + .012 * Math.sin(t * .9), y = 0, roll = 0;
  if (state === 'choose') a += .02 * Math.sin(t * 7) * Math.max(0, Math.sin(t * 1.1));
  if (!up) {
    const u = state === 'felled' ? age / fall : 9;
    if (u < 1) a = TILT + (DOWN - TILT) * u ** 2.6;
    else { const v = age - fall; a = DOWN - (state === 'felled' ? .1 * Math.exp(-v * 4) * Math.abs(Math.sin(v * 9)) : 0); }
    y = -.16 * clamp(u);
  }
  if (state === 'creak') { roll = .05 * Math.sin(t * 33) * (.4 + .6 * Math.max(0, Math.sin(t * 5))); y += .03 * Math.abs(Math.sin(t * 21)); }
  const apart = state === 'cleared' ? ease(clamp(age / .9)) : 0;
  tree.position.copy(rest.tree.p); tree.position.y += y - .02 + .14 * Math.sin(apart * Math.PI); tree.position.x = -apart * 1.5; tree.position.z = rest.tree.p.z - apart * 1.2;
  tree.rotation.set(a, apart * -.7, roll + shake * .03 * Math.sin(t * 40), 'YXZ');
  // Snapped: the crown is dragged off to the far side.
  top.position.copy(rest.top.p); top.position.y += apart * 3.1; top.position.x += apart * 1.1; top.rotation.set(-.0, 0, -apart * .5);
  parts.rope.scale.setScalar(up ? 1 : Math.max(.001, 1 - (state === 'felled' ? age * 6 : 9)));
}

// --- a site that cannot be built on: what fell there ------------------------------------------------------------------------------------------------
// ruin: the ring of stones has caved in and the posts of an old tower lie in it (plot.shut 'night'). windfall: a tree the wind put across it ('vary').
function buildRuin(root) {
  drum(root, SOIL.dark, 0, 0, 0, [[1.5, 0], [1.34, .05], [.9, .03, SOIL.pit], [0, .02, SOIL.pit]], 11);
  ringOf(9, 1.32, (x, z, t, i) => { const g = spun(root, x * (.9 + .24 * wave(i)), .12, z * (.9 + .24 * wave(i + 3)), t + jitter(i, .7), jitter(i + 5, .4), jitter(i + 9, .5)); block(g, i % 3 ? C.stoneDark : C.stone, 0, 0, 0, .52 + .2 * wave(i), .3, .36, { mat: S, bevel: .06 }); });
  for (const [x, z, r, q] of [[-.5, -.42, .52, 3], [.46, -.62, .4, 5], [.12, .12, .34, 8], [-.86, .32, .3, 11], [.86, .3, .26, 14]]) { const g = group(root, x, r * .55, z); g.rotation.y = q; boulder(g, r, { seed: q, moss: 2, flat: .8 }); }
  beam(root, C.oakDark, [-1.25, .14, .72], [.7, .62, -.1], .22, .22); beam(root, C.oak, [1.2, .12, .8], [-.2, .74, -.36], .19, .19); beam(root, C.oakDark, [.3, .1, 1.1], [.62, 1.12, -.42], .18, .18);
  for (const [x, y, z, a] of [[.7, .62, -.1, .6], [-.2, .74, -.36, -.5], [.62, 1.12, -.42, .2]]) for (let i = 0; i < 3; i++) shard(spun(root, x, y, z, a + i * 1.9, -.5, jitter(i, .5)), C.rawPale, .06, .24 + .06 * i, 4, { waist: .15 });
}
function buildWindfall(root) {
  drum(root, SOIL.dirt, 0, 0, 0, [[1.42, 0], [1.3, .05], [0, .04, SOIL.dark]], 10);
  // It came from the back left and lies over the whole ring; the crown is torn open, the split end is the brightest thing on it.
  const g = spun(root, .06, .5, .02, .5, 0, .07); logOn(g, .36, 3.3, { seed: 2.1, sides: 9, bark: '#5b4633' });
  for (const [x, a, k] of [[-.9, .7, .9], [-.25, -2.2, .7], [.5, .95, .8], [1.05, -1.9, .62]]) { const b = spun(root, x * .88 + .06, .56, -x * .47, a, -.9); limb(b, '#4a382c', [[0, 0, 0, .1, .1], [.04, k * .55, .06, .07, .07], [.12, k, .02, .03, .03, SOIL.split]], 5); }
  for (let i = 0; i < 9; i++) { const u = i / 8, s = i % 2 ? 1 : -1, x = .1 + 1.35 * u, z = -.5 * x + s * (.42 + .24 * wave(i)); shard(spun(root, x, .26 + .16 * wave(i + 2), z, s * 1.2 + jitter(i, .5), -1.25), i % 3 ? '#4c5a34' : '#6a6b38', .26, .72 + .2 * wave(i + 4), 5, { waist: .3, flat: .4 }); }
  for (const [x, z, r, q] of [[-1.05, .62, .3, 4], [.3, 1.0, .24, 6], [-.5, -.95, .27, 9]]) boulder(group(root, x, r * .5, z), r, { seed: q, moss: .7, flat: .8 });
  for (let i = 0; i < 4; i++) shard(spun(root, -1.42, .52 + .08 * i, .8, i * 1.7, 0, 1.2 + jitter(i, .4)), C.rawPale, .06, .34, 4, { waist: .15 });
}
const KINDS = {
  fence: [buildFence, poseFence, ['whole', 'crack', 'hit1', 'hit2', 'broken', 'held']], rock: [buildRock, poseRock, ['locked', 'ready', 'rolling', 'gone']],
  mound: [buildMound, poseMound, ['still', 'stir', 'crack', 'open']], pine: [buildPine, posePine, ['standing', 'choose', 'felled', 'creak', 'cleared']],
  pile: [buildPile, posePile, ['locked', 'ready', 'rolling', 'gone']],
  ruin: [buildRuin, () => {}, ['still']], windfall: [buildWindfall, () => {}, ['still']],
};
export const SET_STATES = Object.freeze(Object.fromEntries(Object.entries(KINDS).map(([kind, row]) => [kind, Object.freeze(row[2])])));
const ALIAS = { tied: 'locked', loose: 'ready', hold: 'held' };
export function makeSetPiece(kind, state) {
  const name = kind === 'pines' ? 'pine' : kind;
  if (!Object.hasOwn(KINDS, name)) throw new RangeError('Unknown set piece ' + kind);
  const [build, pose, states] = KINDS[name], rig = makeRig(name, build);
  rig.parts.root = rig.root;
  let held = states[0];
  const p = { state: held, age: 9, t: 0, dist: 0, shake: 0 };
  const update = (q = {}) => {
    const want = ALIAS[q.state] ?? q.state;
    if (states.includes(want)) held = want;
    p.state = held; p.age = Number.isFinite(q.age) ? Math.max(0, q.age) : 9; p.t = q.t ?? p.t; p.dist = q.dist ?? 0; p.shake = q.shake ?? 0;
    pose(rig, p);
  };
  update({ state });
  return { root: rig.root, parts: rig.parts, update, kind: name };
}
