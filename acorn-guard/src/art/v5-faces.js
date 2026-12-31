// 5.0.0 faces for the v5 boards (docs/V5-DIRECTION.md E6, E7, E11). The older campaigns keep their own models: nothing here is reached by them.
//   makeBarnV5(step = 0)         the store under a shingled roof. Same parts and update as makeBarn, and update({ lamps }) lights 0..4 lanterns.
//                                step 0..5: how far the workshop has built it up (v5-yard.js, data/v5/shop.js barnStep).
//   makeRaiderGeometry(type)     makeEnemyGeometry's shape of answer: a lean field mouse and a stone-shelled snail, and every other coat a fifth duller
//   makeRaiderCrownGeometry()    what a crowned raider (e.crown) wears: the band of a broken helmet, one coal in front
//   makeSackGeometry()           the sack a thief carries on its back, acorns showing at the mouth
import * as THREE from 'three';
import { TAU, FORGE, GLOW, MAT, sides, group, joint, bake, seatOnGround, geometryOf } from './geo.js';
import { cached, instance, pack } from './rig.js';
import { makeEnemyGeometry } from './enemies.js';
import { hollowOak, storedAcorn } from './village.js';
import { BARN_STEP_MAX, dressBarn } from './v5-yard.js';
import { C, lift, block, beam, drum, spool, pole, plate, limb, band, shard, ringOf, spun } from './evolved-kit.js';

const S = FORGE.stone, I = FORGE.iron, W = FORGE.gloss;
const wave = n => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); }, jitter = (n, k = 1) => (wave(n) - .5) * 2 * k;

// --- the store ------------------------------------------------------------------------------------------------------------------------------------------
// The roof still has the old cap's round eave and colour; above it climbs in courses of split bark to a lantern. [radius, height] at the head of each course.
const COURSES = [[3.34, 3.86], [2.78, 4.72], [2.2, 5.42], [1.62, 6.0], [1.08, 6.58], [.58, 7.14]];
const SHAKES = ['#6b3329', '#5a2b26', '#743d2e', '#4f2925', '#643628'];
function roof(house) {
  const cap = joint(house, 'roof', 0, 0, 0);
  // Under the eave: rafters over a dark soffit, seen from the road.
  drum(cap, '#3a2422', 0, 0, 0, [[2.1, 3.98], [3.1, 3.62], [3.24, 3.7, '#4a2d28'], [3.16, 3.86, '#4a2d28'], [2.6, 4.5]], 20, { cap: false });
  for (let i = 0; i < 20; i++) beam(spun(cap, 0, 0, 0, i * TAU / 20), i % 2 ? C.oakDark : C.oak, [0, 4.02, 2.3], [0, 3.66, 3.34], .13, .16);
  for (let k = 0; k < COURSES.length - 1; k++) {
    const [r0, y0] = COURSES[k], [r1, y1] = COURSES[k + 1], n = Math.max(7, Math.round(r0 * TAU / .86)), half = r0 * Math.tan(Math.PI / n) * 1.12, up = r1 * Math.tan(Math.PI / n) * 1.12;
    for (let i = 0; i < n; i++) {
      const id = k * 31 + i, g = spun(cap, 0, 0, 0, (i + (k % 2) * .5) * TAU / n + jitter(id, .02)), long = 1 + .13 * wave(id), c = SHAKES[(id * 7 + (wave(id) > .6 ? 1 : 0)) % 5], w = half * (.9 + .1 * wave(id + 2));
      // Butt end thick and turned out a little: each course throws a line of shade on the next.
      const z0 = r1 + (r0 - r1) * long + .06, yb = y1 + (y0 - y1) * long;
      const b = plate(g, lift(c, .84 + .3 * wave(id + 9)), [[-w, 0], [-w * .45, -.05 * wave(id)], [w * .3, .03], [w, -.03], [up, 1], [-up, 1]].map(([x, u]) => [x, u]), .13, { bevel: .03, worn: 1.22 });
      const slope = Math.hypot(z0 - r1, y1 - yb); b.scale.y = slope * 1.08; b.position.set(0, yb, z0); b.rotation.x = -Math.atan2(z0 - r1, y1 - yb) ;
      if (wave(id + 40) > .9 && k < 3) block(spun(g, jitter(id, w * .4), yb + (y1 - yb) * .45, r1 + (z0 - r1) * .55 + .1, 0, 0), '#5f6b3c', 0, 0, 0, .34, .1, .22, { bevel: .04 }).rotation.x = .7;
    }
  }
  // Four hips of iron-bound timber hold the courses down, each ending in a hook over the eave.
  for (let i = 0; i < 4; i++) {
    const g = spun(cap, 0, 0, 0, i * TAU / 4 + TAU / 8), at = COURSES.map(([r, y]) => [0, y + .12, r + .05]);
    for (let k = 0; k < 5; k++) beam(g, C.oakDark, at[k], at[k + 1], .26, .2, { bevel: .04 });
    limb(g, C.ironDark, [[0, 4.0, 3.2, .16, .06], [0, 3.8, 3.52, .15, .06], [0, 3.98, 3.82, .1, .05], [0, 4.24, 3.78, .02, .02]], 4, [1, 0, 0], I);
    for (const k of [1, 3]) block(spun(g, 0, at[k][1] + .02, at[k][2], 0, -.7), C.iron, 0, 0, 0, .36, .12, .26, { mat: I, bevel: .03 });
  }
  // A lantern house at the peak; the watch keeps one light there.
  band(cap, C.brass, 0, 7.12, 0, .62, .07, 8, { mat: I, tall: 1.6, turn: TAU / 16 });
  drum(cap, C.oakDark, 0, 7.12, 0, [[.52, 0], [.46, .14], [.3, .16]], 8);
  for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + TAU / 8; beam(cap, C.oak, [.32 * Math.sin(t), 7.2, .32 * Math.cos(t)], [.28 * Math.sin(t), 7.74, .28 * Math.cos(t)], .1, .1); }
  drum(cap, '#4f2925', 0, 7.7, 0, [[.6, 0, '#3a2422'], [.62, .05], [.3, .3], [.05, .62]], 8); shard(group(cap, 0, 8.24, 0), C.brass, .07, .4, 4, { mat: I, waist: .3 });
}
function door(front) {
  // The mouth of the store: heavy jambs, a cut lintel with the acorn mark, iron-strapped leaves folded back.
  block(front, '#3a2620', 0, .8, 2.02, 1.8, 1.7, .08, { bevel: .02 });
  block(front, C.stoneDark, 0, .08, 2.62, 2.1, .18, .86, { mat: S, bevel: .05 });
  for (const s of sides) {
    block(front, C.oak, s * .98, .86, 2.6, .32, 1.7, .36, { bevel: .05, top: [.86, .9] }); block(front, C.iron, s * .98, .5, 2.62, .4, .13, .42, { mat: I, bevel: .03 });
    const leaf = spun(front, s * 1.1, .1, 2.68, s * 1.0); for (let i = 0; i < 3; i++) block(leaf, i % 2 ? C.oak : C.oakDark, s * (.13 + i * .23), .74, 0, .22, 1.44 + .05 * i, .1, { bevel: .025 }); for (const y of [.36, 1.1]) block(leaf, C.iron, s * .36, y, .07, .72, .1, .05, { mat: I, bevel: .015 });
  }
  block(front, C.oakDark, 0, 1.92, 2.64, 2.46, .36, .42, { bevel: .06, top: [.92, .9] });
  const mark = group(front, 0, 1.92, 2.87); drum(mark, C.brass, 0, -.13, 0, [[.0, -.05], [.1, .02], [.12, .16]], 7, { mat: I }).scale.z = .4; drum(mark, C.bronze, 0, .02, 0, [[.15, 0], [.13, .08], [.03, .13]], 7, { mat: I }).scale.z = .45;
  // A plain weathered canvas on two poles, one corner torn.
  for (let i = 0; i < 5; i++) { const x = (i - 2) * .46; plate(spun(front, x, 2.36, 2.62, 0, -1.02), i % 2 ? '#6d4a3a' : '#7d5a43', [[-.23, 0], [.23, 0], [.23, -.5 + (i === 4 ? .22 : 0)], [.02, -.58 + .1 * wave(i)], [-.23, -.52]], .05, { bevel: .012 }); }
  for (const s of sides) pole(front, C.oakDark, [s * 1.1, 2.36, 2.6], [s * 1.12, 2.1, 3.06], .05, .045, 5); pole(front, C.oakDark, [-1.22, 2.1, 3.06], [1.22, 2.1, 3.06], .045, .045, 5);
}
function buildBarnV5(step) {
  const root = group(), house = joint(root, 'house'), pile = joint(house, 'pile'), stores = joint(house, 'stores'), parts = { pile };
  hollowOak(house);
  parts.door = joint(house, 'door', 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const yaw = i * TAU / 4, front = group(i === 0 ? parts.door : house), corner = group(house); front.rotation.y = yaw; corner.rotation.y = yaw + TAU / 8;
    door(front);
    const store = joint(stores, 'store' + i, 2.41 * Math.sin(yaw), .13, 2.41 * Math.cos(yaw)); store.rotation.y = yaw;
    for (let row = 0; row < 3; row++) for (let n = 0; n < 4 - row; n++) storedAcorn(store, (n - (3 - row) * .5) * .37, .2 + row * .3, -.1 * row + .07 * Math.sin(n * 3), .24, .48 * Math.sin(n * 3.8 + row), true);
    // A slit window under an iron hood; roots gripping the ground; buttress staves up to the eave.
    block(corner, '#241a1c', 0, 2.36, 2.52, .46, .8, .3, { bevel: .03 }); for (const s of sides) block(corner, C.oak, s * .3, 2.36, 2.62, .16, 1.0, .26, { bevel: .035 }); block(corner, C.oakDark, 0, 2.92, 2.66, .92, .16, .4, { bevel: .04 }); block(corner, C.oakDark, 0, 1.82, 2.66, .84, .14, .36, { bevel: .04 }); pole(corner, C.ironDark, [0, 1.86, 2.7], [0, 2.86, 2.7], .035, .035, 4, I);
    limb(corner, '#54402f', [[0, .0, 3.3, .42, .16], [-.1, .26, 2.9, .34, .26], [-.31, .9, 2.62, .24, .18], [-.5, 1.7, 2.54, .17, .14], [-.54, 3.9, 2.6, .09, .06]], 6);
    for (const s of sides) limb(spun(front, 0, 0, 0, s * .52), '#5d4735', [[0, .02, 3.04, .2, .14], [s * .12, .7, 2.7, .14, .12], [s * .06, 2.2, 2.66, .09, .07], [0, 4.0, 2.7, .05, .04]], 5);
    // The lantern: its light is a joint of its own, so the four can go out one by one.
    const arm = spun(house, 0, 0, 0, yaw - .5); limb(arm, C.ironDark, [[0, 2.62, 2.5, .05, .05], [0, 2.8, 2.9, .045, .045], [0, 2.7, 3.16, .035, .035], [0, 2.5, 3.16, .02, .02]], 4, [1, 0, 0], I);
    drum(arm, C.ironDark, 0, 1.98, 3.16, [[.17, 0], [.2, .05], [.16, .08]], 6, { mat: I, foot: true }); drum(arm, C.ironDark, 0, 2.36, 3.16, [[.24, 0], [.2, .06], [.04, .2]], 6, { mat: I, foot: true }); for (let k = 0; k < 3; k++) { const t = k * TAU / 3; pole(arm, C.ironDark, [.16 * Math.sin(t), 2.02, 3.16 + .16 * Math.cos(t)], [.16 * Math.sin(t), 2.4, 3.16 + .16 * Math.cos(t)], .018, .018, 3, I); }
    const a = yaw - .5, lamp = parts['lamp' + i] = joint(house, 'lamp' + i, 3.16 * Math.sin(a), 2.21, 3.16 * Math.cos(a)); drum(lamp, '#ffce7a', 0, -.15, 0, [[.1, 0], [.13, .12], [.1, .28], [.03, .32]], 6, { mat: MAT.amber, foot: true });
    // Barrels and a sack by each corner: a store that is used.
    if (i % 2) { const g = group(corner, .62, 0, 2.95); drum(g, C.oak, 0, 0, 0, [[.3, 0], [.38, .32], [.31, .68], [.26, .68, C.rawPale], [.26, .62, C.oakDark]], 9); for (const y of [.16, .5]) band(g, C.iron, 0, y, 0, .36, .03, 9, { mat: I }); }
    else drum(group(corner, .6, 0, 2.95), '#9a8256', 0, 0, 0, [[.3, 0], [.4, .2], [.36, .46], [.14, .62, '#c4ab7c'], [.2, .74, '#9a8256']], 8);
  }
  const top = parts.lamp4 = joint(house, 'lamp4', 0, 7.48, 0); drum(top, '#ffce7a', 0, -.22, 0, [[.16, 0], [.2, .16], [.15, .36], [.04, .42]], 6, { mat: MAT.amber, foot: true });
  roof(house);
  pile.position.set(1.5, 0, 2.62);
  for (let row = 0; row < 4; row++) { const count = [9, 7, 4, 1][row], r = [.56, .41, .24, 0][row]; for (let i = 0; i < count; i++) { const a = i * TAU / count + row * .74; storedAcorn(pile, r * Math.cos(a) + row * .026, .266 + row * .28 + .03 * Math.sin(i * 4), r * .74 * Math.sin(a), .27 + .025 * Math.sin(i * 3), .8 * Math.cos(a)); } }
  if (dressBarn(root, house, step).vane) parts.vane = house.getObjectByName('vane');
  bake(root, true); seatOnGround(house); seatOnGround(pile);
  pack(root, [parts.door, pile, stores]);
  return { root, parts };
}
// lamps: how many of the five lights burn (the peak's last to go). flicker 0..1: an uneasy light for a store that is nearly empty.
export function makeBarnV5(step = 0) {
  step = Math.max(0, Math.min(BARN_STEP_MAX, step | 0));
  const { root, parts } = instance(step ? 'barn5/' + step : 'barn5', () => buildBarnV5(step)), house = root.getObjectByName('house'), pile = parts.pile, stores = Array.from({ length: 4 }, (_, i) => root.getObjectByName('store' + i)), lit = [1, 1, 1, 1, 1];
  return { root, parts, update(dt, { hpFrac = 1, hitT = Infinity, t = 0, lamps = 5, flicker = 0 } = {}) {
    const shake = Math.max(0, 1 - hitT / .38), fill = Math.cbrt(Math.max(0, Math.min(1, hpFrac)));
    house.rotation.z = shake * Math.sin((shake * 8 + t) * 3.4) * .044;
    if (parts.vane) parts.vane.rotation.y = -.5 + .42 * Math.sin(t * .37) + .16 * Math.sin(t * 1.3 + 1) + shake * 2.2;
    pile.scale.setScalar(fill); for (const s of stores) s.scale.setScalar(fill);
    for (let i = 0; i < 5; i++) { lit[i] += ((i < 5 - lamps ? 0 : 1) - lit[i]) * (dt > 0 ? Math.min(1, dt * 9) : 1); const f = flicker * (.32 * Math.sin(t * 13 + i * 2) + .2 * Math.sin(t * 29 + i)); parts['lamp' + i].scale.setScalar(Math.max(.001, lit[i] * (1 - Math.max(0, f)))); }
  } };
}

// --- the raiders ----------------------------------------------------------------------------------------------------------------------------------------
function coal(p, s, x, y, z, r, yaw = .5) { const g = spun(p, s * x, y, z, s * yaw, -.35, s * .4); block(g, '#191215', 0, 0, 0, r * 2.5, r * 1.3, r * .6, { bevel: r * .3 }); block(g, '#e0a23c', -s * r * .15, -r * .05, r * .28, r * 1.2, r * .5, r * .3, { bevel: r * .1 }); block(g, '#241c20', 0, r * .8, r * .2, r * 2.9, r * .6, r * .8, { bevel: r * .15 }); }
const MODELS = {
  // A field mouse at the end of a hard autumn: long, low, ribs showing, one ear bitten.
  mouse(p) {
    const fur = '#756f70', dark = '#544d50', pale = '#a59a90';
    limb(p, fur, [[0, .3, -.46, .13, .13, dark], [0, .36, -.28, .29, .27], [0, .36, .02, .27, .26, dark], [0, .38, .22, .26, .24], [0, .42, .44, .23, .21], [0, .37, .66, .13, .12, pale], [0, .34, .8, .055, .05, '#5a4345']], 7);
    limb(p, pale, [[0, .15, -.24, .15, .05], [0, .13, .1, .15, .05], [0, .19, .36, .1, .05]], 4);
    for (const s of sides) { const e = spun(p, s * .19, .6, .3, s * .5, -.2, -s * .5); plate(e, fur, s < 0 ? [[-.09, 0], [.09, 0], [.13, .15], [.04, .17], [.05, .25], [-.06, .26], [-.13, .14]] : [[-.09, 0], [.09, 0], [.13, .15], [.05, .28], [-.06, .27], [-.13, .14]], .06, { bevel: .015 }); plate(e, '#8d6a66', [[-.05, .03], [.05, .03], [.06, .14], [0, .2], [-.06, .14]], .075, { bevel: 0 }); coal(p, s, .15, .5, .52, .05); }
    limb(p, '#7c5c5c', [[0, .27, -.48, .05, .05], [.12, .2, -.74, .038, .038], [-.02, .16, -.98, .026, .026], [.1, .22, -1.16, .005, .005]], 4);
    for (const s of sides) for (const [z, r] of [[-.24, .085], [.26, .07]]) limb(p, dark, [[s * .2, .24, z, r, r], [s * .24, .09, z + .04, r * .7, r * .7], [s * .25, .02, z + .13, r * .8, r * .35, '#8a6b68']], 4);
    hair(p, dark, [[0, .58, -.02, .14], [.05, .6, -.18, .16], [-.05, .56, -.32, .13]]);
    // A sliver of bark strapped to the flank: they came to carry things off.
    for (const s of sides) shard(spun(p, s * .035, .3, .76, 0, 2.4), '#e2d6bb', .02, .09, 3);
  },
  snail(p, cracked = false) {
    const foot = '#6b6a52', dark = '#4c4a3b', shell = '#6f5c56', edge = '#8f7b6d';
    limb(p, foot, [[0, .07, -.62, .06, .04, dark], [0, .12, -.34, .2, .1], [0, .15, .08, .23, .13], [0, .26, .42, .17, .16], [0, .42, .58, .15, .14], [0, .42, .72, .06, .07, dark]], 7);
    for (const s of sides) { limb(p, foot, [[s * .08, .5, .56, .035, .035], [s * .15, .72, .66, .028, .028], [s * .17, .8, .72, .045, .045, '#2a2226']], 5); block(p, '#e0a23c', s * .17, .8, .765, .04, .025, .02, { bevel: .005 }); }
    // The shell: a wound horn of stone, three turns, each stepped off the last.
    for (const s of sides) { const g = spun(p, 0, .5, -.12, s * Math.PI / 2, 0, 0); drum(spun(g, 0, 0, 0, 0, Math.PI / 2), shell, 0, 0, 0, [[.46, 0], [.45, .1, edge], [.36, .17, shell], [.33, .16, dark], [.31, .22, edge], [.21, .28, shell], [.18, .26, dark], [.16, .32, edge], [.0, .38, shell]], 9, { turn: s * .3 }); }
    for (let i = 0; i < 5; i++) { const t = -.5 + i * .55; block(spun(p, 0, .5 + .45 * Math.cos(t), -.12 - .45 * Math.sin(t), 0, -t), i % 2 ? '#7f6c62' : '#5c4c48', 0, 0, 0, .23 - .015 * i, .09, .2, { bevel: .03 }); }
    if (cracked) for (const [x, y, z, r] of [[.24, .72, .02, .5], [.2, .5, -.3, -.4], [-.24, .66, -.16, .3]]) plate(spun(p, x, y, z, Math.sign(x) * 1.35, 0, r), '#1d1517', [[-.03, -.2], [.05, -.02], [.0, .02], [.05, .2], [-.03, .05], [-.05, -.03]], .05, { bevel: 0 });
  },
  snail_cracked(p) { MODELS.snail(p, true); },
};
const hair = (p, c, rows) => rows.forEach(([x, y, z, k]) => shard(spun(p, x, y, z, 0, -1.1), c, .05, k * 1.5, 3, { waist: .16 }));
const RADIUS = { mouse: .5, snail: .49, snail_cracked: .49 };
const hsl = {}, tone = new THREE.Color();
// The other coats: less syrup, a touch darker. Eyes and fire keep their colour.
function graded(type) {
  const base = makeEnemyGeometry(type), geometry = base.geometry.clone(), col = geometry.attributes.color = base.geometry.attributes.color.clone(), k = type === 'ladybug' ? .72 : .78;
  for (let i = 0; i < col.count; i++) { tone.fromBufferAttribute(col, i).getHSL(hsl); const keep = hsl.s > .92 && hsl.l > .5; if (keep) continue; tone.setHSL(hsl.h, hsl.s * k, hsl.l * (hsl.l > .6 ? .86 : .95)); col.setXYZ(i, tone.r, tone.g, tone.b); }
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return { geometry, size: base.size, height: base.height };
}
export function makeRaiderGeometry(type) {
  return cached('raider:' + type, () => {
    if (!Object.hasOwn(MODELS, type)) return graded(type);
    const p = group(); MODELS[type](p); const geometry = geometryOf(p);
    return { geometry, size: RADIUS[type], height: geometry.boundingBox.max.y };
  });
}
export const makeRaiderCrownGeometry = () => cached('raiderCrown', () => {
  const p = group();
  drum(p, '#7c838b', 0, 0, 0, [[.2, 0], [.225, .035], [.21, .09], [.18, .09], [.17, .0]], 8, { cap: false });
  for (let i = 0; i < 7; i++) { const t = i * TAU / 7, k = [.26, .13, .2, .09, .19, .1, .17][i]; plate(spun(p, .205 * Math.sin(t), .06, .205 * Math.cos(t), t, -.1, i === 3 ? .5 : 0), i ? '#c79a4c' : '#e0b45a', [[-.075, 0], [.075, 0], [.035, k * .55], [0, k], [-.035, k * .55]], .04, { bevel: .009 }); }
  drum(spun(p, 0, .09, .215, 0, Math.PI / 2), '#ff6a3c', 0, 0, 0, [[.05, 0], [.035, .035], [0, .05]], 5);
  return geometryOf(p);
});
export const makeSackGeometry = () => cached('raiderSack', () => {
  const p = group(), cloth = '#a08456';
  drum(p, cloth, 0, 0, 0, [[.13, 0], [.23, .08], [.25, .2, '#92774b'], [.2, .32], [.09, .39], [.075, .42, '#7d653f'], [.13, .5, '#b3986a'], [.1, .5, '#4a3826']], 8);
  band(p, C.rope, 0, .405, 0, .09, .022, 7); limb(p, C.rope, [[.08, .4, .05, .02, .02], [.17, .33, .13, .016, .016], [.18, .22, .16, .005, .005]], 4);
  plate(spun(p, .02, .17, .235, 0, -.1, .2), '#7f6640', [[-.07, -.06], [.06, -.07], [.07, .06], [-.06, .07]], .03, { bevel: .008 });
  for (const [x, z, y] of [[.045, .03, .53], [-.05, .01, .52], [.0, -.05, .55]]) { drum(p, '#8a5a34', x, y, z, [[0, -.05], [.045, -.01], [.05, .03]], 6); drum(p, '#5d3b28', x, y + .02, z, [[.056, 0], [.04, .035], [.0, .05]], 6); }
  return geometryOf(p);
});
