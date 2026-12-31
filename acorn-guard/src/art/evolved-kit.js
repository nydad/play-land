// 5.0.0 the masonry and smithy behind the evolved towers (art/evolved.js). Everything is cut flat, with a paler worn edge painted into the
// bevel, so a form reads as hewn stone, split wood and forged iron under the low sun instead of as moulded clay. Nothing here makes a
// material: a piece picks one of the shared surfaces (geo.js MAT, FORGE, GLOW).
import * as THREE from 'three';
import { MAT, FORGE, group, sweep, TAU } from './geo.js';

export const C = Object.freeze({
  stone: '#918c85', stoneDark: '#77726c', stoneLight: '#bdb5a6', stoneDeep: '#5a5655',
  raw: '#b08a62', rawDark: '#7d6250', rawPale: '#cda87b', oak: '#9a785c', oakDark: '#78614f',
  iron: '#8a949e', ironDark: '#69727e', steel: '#c2cbd3', brass: '#c79a4c', bronze: '#a67f56', copper: '#a9775a',
  rope: '#c4ab7c', bone: '#e2d6bb', straw: '#c9a660', hollow: '#1e1a22',
});
// The one cloth of a family, and the tone of its trim.
export const HUE = Object.freeze({
  sling: '#3a6f9e', cannon: '#a3423a', trap: '#3b7869', fountain: '#5597ad', hive: '#c98a35', shroom: '#75589c',
  mirror: '#cfa548', dandelion: '#e6d6a0', scarecrow: '#b98d45',
});
const S = FORGE.stone, I = FORGE.iron;
const tint = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
const WORN = 1.28;
export const lift = (c, k) => '#' + tint.set(c).multiplyScalar(k).getHexString();

// A soup of flat triangles: every corner carries its own normal and colour. Faces turned up catch a little more paint, faces turned down less.
class Soup {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  tri(p, q, r, color, out = null) {
    a.subVectors(q, p); b.subVectors(r, p); n.crossVectors(a, b);
    if (n.lengthSq() < 1e-14) return;
    n.normalize();
    if (out && n.dot(out) < 0) { [q, r] = [r, q]; n.negate(); }
    const shade = .86 + .14 * n.y;
    tint.set(color);
    for (const v of [p, q, r]) {
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z);
      this.col.push(Math.min(1, tint.r * shade), Math.min(1, tint.g * shade), Math.min(1, tint.b * shade));
    }
  }
  quad(p, q, r, s, color, out) { this.tri(p, q, r, color, out); this.tri(p, r, s, color, out); }
  into(parent, mat, x = 0, y = 0, z = 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(Array.from({ length: this.pos.length / 3 }, (_, i) => i));
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A chamfered block (44 triangles). top: how much its upper face is drawn in, [x, z].
export function block(p, c, x, y, z, w, h, d, { bevel = .035, top = [1, 1], mat = MAT.clay, worn = WORN, shear = [0, 0] } = {}) {
  const s = new Soup(), hw = w / 2, hh = h / 2, hd = d / 2, k = Math.min(bevel, hw * .8, hh * .8, hd * .8), edge = lift(c, worn);
  const at = (sx, sy, sz, face) => {
    const u = sy > 0 ? top : [1, 1], lean = sy > 0 ? shear : [0, 0];
    return V(sx * (hw * u[0] - (face === 0 ? 0 : k)) + lean[0], sy * (hh - (face === 1 ? 0 : k)), sz * (hd * u[1] - (face === 2 ? 0 : k)) + lean[1]);
  };
  const o = V(0, 0, 0);
  for (const f of [-1, 1]) {
    s.quad(at(f, -1, -1, 0), at(f, 1, -1, 0), at(f, 1, 1, 0), at(f, -1, 1, 0), c, o.set(f, 0, 0));
    s.quad(at(-1, f, -1, 1), at(1, f, -1, 1), at(1, f, 1, 1), at(-1, f, 1, 1), c, o.set(0, f, 0));
    s.quad(at(-1, -1, f, 2), at(1, -1, f, 2), at(1, 1, f, 2), at(-1, 1, f, 2), c, o.set(0, 0, f));
    for (const g of [-1, 1]) {
      s.quad(at(f, g, -1, 0), at(f, g, 1, 0), at(f, g, 1, 1), at(f, g, -1, 1), edge, o.set(f, g, 0));
      s.quad(at(f, -1, g, 0), at(f, 1, g, 0), at(f, 1, g, 2), at(f, -1, g, 2), edge, o.set(f, 0, g));
      s.quad(at(-1, f, g, 1), at(1, f, g, 1), at(1, f, g, 2), at(-1, f, g, 2), edge, o.set(0, f, g));
      for (const e of [-1, 1]) s.tri(at(f, g, e, 0), at(f, g, e, 1), at(f, g, e, 2), edge, o.set(f, g, e));
    }
  }
  return s.into(p, mat, x, y, z);
}
// A beam from one point to another: a block whose length runs between them.
const Y = new THREE.Vector3(0, 1, 0);
export function beam(p, c, from, to, w, d = w, { end = 1, roll = 0, bevel = .025, mat, worn } = {}) {
  const u = V(to[0] - from[0], to[1] - from[1], to[2] - from[2]), len = u.length();
  const m = block(p, c, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2, w, len, d, { bevel, top: [end, end], mat, worn });
  m.quaternion.setFromUnitVectors(Y, u.normalize());
  if (roll) m.rotateY(roll);
  return m;
}
// A turned or hewn drum of `sides` flat faces. rings: [radius, height, colour?], from the foot up (going back down cuts a bore). A ring's
// colour paints the band below it.
export function drum(p, c, x, y, z, rings, sides = 8, { mat = MAT.clay, turn = 0, cap = true, foot = false } = {}) {
  const s = new Soup(), at = (r, h, i) => { const t = turn + i * TAU / sides; return V(r * Math.sin(t), h, r * Math.cos(t)); };
  for (let k = 1; k < rings.length; k++) {
    const [r0, h0] = rings[k - 1], [r1, h1, paint] = rings[k];
    for (let i = 0; i < sides; i++) {
      const A = at(r0, h0, i), B = at(r0, h0, i + 1), D = at(r1, h1, i), E = at(r1, h1, i + 1);
      s.tri(A, B, E, paint ?? c); s.tri(A, E, D, paint ?? c);
    }
  }
  const [r, h, paint] = rings.at(-1);
  if (cap && r > 0) for (let i = 1; i < sides - 1; i++) s.tri(at(r, h, 0), at(r, h, i), at(r, h, i + 1), paint ?? c);
  const [q, l] = rings[0];
  if (foot && q > 0) for (let i = 1; i < sides - 1; i++) s.tri(at(q, l, 0), at(q, l, i + 1), at(q, l, i), c);
  return s.into(p, mat, x, y, z);
}
// The same drum laid along a line (a barrel, a log, an arrow).
export function spool(p, c, from, to, rings, sides = 8, opts = {}) {
  const m = drum(p, c, 0, 0, 0, rings, sides, opts), u = V(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  m.position.set(...from);
  m.quaternion.setFromUnitVectors(Y, u.normalize());
  return m;
}
export function pole(p, c, from, to, r, end = r, sides = 6, mat) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return spool(p, c, from, to, [[r, 0], [end, len]], sides, { mat, foot: true });
}
// A plate cut from an outline in the XY plane, its worn bevel paler than its faces.
export function plate(p, c, outline, thick = .08, { bevel = .022, mat = MAT.clay, worn = WORN, holes = [] } = {}) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const hole of holes) shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.001, thick - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -thick / 2 + bevel);
  const src = g.index ? g.toNonIndexed() : g, at = src.attributes.position, s = new Soup(), P = V(0, 0, 0), Q = V(0, 0, 0), R = V(0, 0, 0), edge = lift(c, worn);
  for (let i = 0; i < at.count; i += 3) {
    P.fromBufferAttribute(at, i); Q.fromBufferAttribute(at, i + 1); R.fromBufferAttribute(at, i + 2);
    a.subVectors(Q, P); b.subVectors(R, P); n.crossVectors(a, b).normalize();
    s.tri(P, Q, R, Math.abs(n.z) > .97 ? c : edge);
  }
  return s.into(p, mat);
}
// A bent limb: a loft through [x, y, z, halfWidth, halfDepth, colour?], flat-cut.
export function limb(p, c, rings, sides = 5, ref = [1, 0, 0], mat) {
  const m = sweep(p, c, rings, sides, ref, mat), g = m.geometry.toNonIndexed();
  const pos = g.attributes.position, col = g.attributes.color, s = new Soup(), P = V(0, 0, 0), Q = V(0, 0, 0), R = V(0, 0, 0);
  for (let i = 0; i < pos.count; i += 3) {
    P.fromBufferAttribute(pos, i); Q.fromBufferAttribute(pos, i + 1); R.fromBufferAttribute(pos, i + 2);
    s.tri(P, Q, R, '#' + tint.fromBufferAttribute(col, i).getHexString());
  }
  m.removeFromParent();
  return s.into(p, m.material);
}
// A ring of rope or iron lying flat: cheap (sides x 3 faces).
export function band(p, c, x, y, z, r, tube, sides = 10, { mat = MAT.clay, turn = 0, tall = 1 } = {}) {
  return drum(p, c, x, y, z, [[r - tube, tube * tall], [r - tube * .3, -tube * tall], [r + tube, -tube * .35 * tall], [r + tube, tube * .35 * tall], [r - tube, tube * tall]], sides, { mat, turn, cap: false });
}
export function hoopUp(p, c, r, tube, sides = 14, mat = MAT.clay, depth = tube) {
  const s = new Soup(), at = (i, k) => {
    const t = i * TAU / sides, u = k * TAU / 4, q = r + tube * Math.cos(u);
    return V(q * Math.sin(t), q * Math.cos(t), depth * Math.sin(u));
  };
  for (let i = 0; i < sides; i++) for (let k = 0; k < 4; k++) s.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), c);
  return s.into(p, mat);
}
// A pointed shard: ice, spine, spearhead.
export function shard(p, c, r, h, sides = 5, { waist = .28, mat = MAT.clay, turn = 0, flat = 1, tip = .0, light = 1.16 } = {}) {
  const m = drum(p, c, 0, 0, 0, [[r * .55, 0], [r, h * waist], [r * .72, h * .72, lift(c, light)], [tip, h, lift(c, light * light)]], sides, { mat, turn, foot: true });
  m.scale.z = flat;
  return m;
}
export const ringOf = (count, r, fn, turn = 0) => {
  for (let i = 0; i < count; i++) { const t = turn + i * TAU / count; fn(r * Math.sin(t), r * Math.cos(t), t, i); }
};
export function spun(p, x, y, z, yaw = 0, pitch = 0, roll = 0) {
  const g = group(p, x, y, z);
  g.rotation.set(pitch, yaw, roll, 'YXZ');
  return g;
}
export function rivets(p, c, count, r, y, size = .035, turn = 0) {
  ringOf(count, r, (x, z, t) => { const g = spun(p, x, y, z, t); drum(g, c, 0, 0, 0, [[size, 0], [size * .55, size * .8]], 5, { mat: I }).rotation.x = Math.PI / 2; }, turn);
}
// The family's one cloth: a weighted drape over the collar, folded, with a dark hem. Never a pennant.
export function drape(p, c, x, y, z, yaw, w, h, { split = true, out = .1 } = {}) {
  const g = spun(p, x, y, z, yaw), dark = lift(c, .62), s = new Soup(), cols = 4;
  const low = i => -h * (split ? 1 - .24 * (i % 2) : 1 - .1 * Math.abs(i - cols / 2));
  const at = (i, row) => {
    const u = i / cols - .5, fold = (i % 2 ? .045 : 0) * (row ? 1.4 : .5);
    return V(u * w * (row === 0 ? .86 : row === 1 ? .96 : 1.04), row === 0 ? 0 : row === 1 ? -h * .55 : row === 2 ? low(i) + .09 : low(i), (row === 0 ? 0 : row === 1 ? out : out * 1.15) + fold);
  };
  for (let row = 0; row < 3; row++) for (let i = 0; i < cols; i++) {
    const paint = row === 2 ? dark : i % 2 ? lift(c, .84) : c;
    s.quad(at(i, row + 1), at(i + 1, row + 1), at(i + 1, row), at(i, row), paint);
    s.quad(at(i, row), at(i + 1, row), at(i + 1, row + 1), at(i, row + 1), dark);
  }
  s.into(g, MAT.clay);
  return g;
}

// --- footings -------------------------------------------------------------------------------------------------------------------------------
// Stage 1: split logs lashed with rope, no stone, no metal. The deck sits low.
export function logFoot(p, { r = .68, h = .2, posts = 5 } = {}) {
  r *= .9;
  drum(p, C.rawDark, 0, 0, 0, [[r * .8, 0], [r * .86, h - .07]], 9);
  for (let i = -2; i <= 2; i++) {
    const x = i * r * .37, half = Math.sqrt(Math.max(.05, r * r - x * x)) * (1.02 + .05 * (i & 1));
    block(p, i & 1 ? C.raw : C.rawPale, x, h - .035, .02 * (i & 1), r * .355, .1, half * 2, { bevel: .03, worn: 1.15 });
  }
  ringOf(posts, r * .98, (x, z, t, i) => {
    const m = drum(spun(p, x, 0, z, t, .1), i % 2 ? C.raw : C.oak, 0, 0, 0, [[.085, 0], [.075, h + .1], [.05, h + .15, C.rawPale]], 6);
    m.rotation.y = i;
  }, .42);
  band(p, C.rope, 0, h * .52, 0, r * 1.04, .035, 11);
  return h;
}
// Stage 2: one course of dressed stone, one iron strap, the family's cloth over its lip.
export function collar(p, hue, { r = .84, h = .46, sides = 8, cloth = true, turn = TAU / 16 } = {}) {
  r *= .78;
  drum(p, C.stoneDark, 0, 0, 0, [[r * 1.1, 0], [r * 1.12, .09, C.stone], [r * 1.04, .13, C.stoneLight], [r * .95, h * .72, C.stone], [r * 1.03, h * .8, C.stoneLight], [r * 1.03, h - .03, C.stone], [r * .98, h, C.stoneLight], [r * .84, h, C.stoneDark]], sides, { mat: S, turn });
  band(p, C.iron, 0, h * .5, 0, r * 1.005, .032, sides, { mat: I, turn, tall: 1.2 });
  rivets(p, C.steel, sides, r * .99, h * .5, .035, turn);
  if (cloth) drape(p, hue, 0, h + .012, r * .97, 0, r * .86, h * .86);
  return h;
}
// Stage 3: a battered keep. `buttress` ribs carry the outline down to the ground; `course` cuts the joints of the masonry.
export function keep(p, hue, { r = 1, h = .75, sides = 8, neck = .8, buttress = 4, turn = null, rib = 1, trim = C.brass, cloth = false, crenel = 0 } = {}) {
  r *= .84;
  const T = turn ?? TAU / sides / 2, w = r * neck;
  drum(p, C.stoneDeep, 0, 0, 0, [[r * 1.08, 0], [r * 1.1, .1, C.stoneDark], [r * 1.0, .16, C.stone], [r * .92, h * .34, C.stoneDark], [r * .9, h * .37, C.stoneDeep], [w * 1.02, h * .74, C.stoneDark], [w * 1.12, h * .8, C.stone], [w * 1.16, h - .06, C.stoneLight], [w * 1.1, h, C.stoneLight], [w * .9, h, C.stoneDark]], sides, { mat: S, turn: T });
  band(p, trim, 0, h * .8, 0, w * 1.12, .034, sides, { mat: I, turn: T, tall: 1.1 });
  if (buttress) ringOf(buttress, 1, (x, z, t) => {
    const g = spun(p, 0, 0, 0, t);
    block(g, C.stone, 0, h * .42, r * .98, .25 * rib, h * .84, .32, { top: [.72, .55], shear: [0, -(r - w) * .95], mat: S, bevel: .04 });
    block(g, C.ironDark, 0, h * .86, w * 1.05, .2 * rib, .1, .2, { mat: I, bevel: .02 });
  }, T);
  if (crenel) ringOf(crenel, w * 1.04, (x, z, t) => block(spun(p, x, h + .08, z, t), C.stone, 0, 0, 0, w * .3, .2, .16, { mat: S, bevel: .03 }), 0);
  if (cloth) drape(p, hue, 0, h + .012, w * 1.13, 0, w * .62, h * .62);
  return h;
}

// 5.1.0 a finale's second storey (docs/V5-GROWTH.md §1.6): a stone shaft on top of the keep, drawn in to a waist and flaring again under the
// weapon, bound with the family's trim, a lit slit in every other face. It is what makes the wide finales stand up. Returns the new height.
export function storey(p, y, r, h, { sides = 8, turn = null, trim = C.brass, lit = null, glow = null, waist = .8, lip = 1.06 } = {}) {
  const T = turn ?? TAU / sides / 2, w = r * waist;
  drum(p, C.stoneDark, 0, y, 0, [[r, 0], [r * .98, h * .12, C.stoneLight], [w * 1.03, h * .24, C.stone], [w, h * .5, C.stoneDark], [w * 1.02, h * .72, C.stone], [r * lip * .96, h * .9, C.stoneLight], [r * lip, h - .03, C.stone], [r * lip * .95, h, C.stoneLight], [r * .7, h, C.stoneDark]], sides, { mat: S, turn: T });
  band(p, trim, 0, y + h * .24, 0, w * 1.05, .032, sides, { mat: I, turn: T, tall: 1.2 });
  band(p, trim, 0, y + h * .78, 0, w * 1.1, .03, sides, { mat: I, turn: T });
  const n = sides % 2 ? sides : sides / 2;
  if (glow) ringOf(n, w * Math.cos(TAU / sides / 2), (x, z, t) => { const g = spun(p, x, y + h * .5, z, t); block(g, C.stoneDeep, 0, 0, -.005, .15, h * .4, .05, { mat: S, bevel: .015 }); block(g, lit, 0, 0, .016, .075, h * .3, .04, { mat: glow, bevel: .012 }); }, T + TAU / sides / 2);
  return y + h;
}
