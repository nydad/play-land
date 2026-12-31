// 5.0.0 the five landmarks (docs/V5-DIRECTION.md E10): one thing on each v5 board that is on no other, and that answers when the board is won.
//   makeLandmark(stage) -> { root, parts, update(p), at: [x, z], yaw }
//     at, yaw   where E10 puts it. 5 is the odd one: its root is the barn itself, the palisade stands round it, and the burning hay lies in the same
//               draw at (-10, -26) from it.
//     update({ t, win })   t: the view's clock. win: seconds since the board was won (undefined before). 1 the signposts swing, 2 the beacon catches,
//               3 the wheel stops, 4 the frost lets go and the old marks light, 5 the braziers leap.
//     parts.smoke   (1, 2) an anchor for the view's own thin smoke; parts.fire0.. (5) one at each flame's foot, for embers.
// One skinned draw each, at most 3,500 triangles, the towers' own enamel.
import { TAU, FORGE, GLOW, sides, group, joint, bake } from './geo.js';
import { instance, pack } from './rig.js';
import { weather } from './evolved.js';
import { C, lift, block, beam, drum, spool, pole, plate, limb, band, shard, ringOf, spun } from './evolved-kit.js';

const S = FORGE.stone, I = FORGE.iron, W = FORGE.gloss, FIRE = GLOW.cannon, HOT = GLOW.hive;
const BARK = '#54402f', BARK_DARK = '#372a25', CHAR = '#211b1d', SPLIT = '#cfa56e', HAY = '#b8924f', HAY_DARK = '#7d5f35';
const wave = n => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); }, jitter = (n, k = 1) => (wave(n) - .5) * 2 * k;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = u => u * u * (3 - 2 * u);
// A flame: two crossed tongues, a paler one inside. Its joint stands at its foot, so the view's clock can make it lick.
function flame(p, k = 1, seed = 0) {
  // Tongues, not a bud: each leans out, comes back, and ends in a point of its own height.
  for (let i = 0; i < 4; i++) {
    const t = seed + i * TAU / 4, h = k * (.74 + .62 * wave(seed * 3 + i)), g = spun(p, 0, 0, 0, t);
    limb(g, i % 2 ? '#ff7a2c' : '#f2541c', [[0, -.04 * k, .06 * k, .12 * k, .09 * k], [.03 * k, h * .3, .2 * k, .15 * k, .1 * k], [.09 * k, h * .66, .13 * k, .075 * k, .06 * k, '#ff9a3c'], [.02 * k, h, .2 * k, .006, .006, '#ffd27a']], 3, [1, 0, 0], FIRE);
  }
  limb(p, '#ffe39a', [[0, -.02, 0, .17 * k, .17 * k], [.02, .4 * k, 0, .13 * k, .13 * k], [-.04 * k, 1.02 * k, .02, .008, .008, '#ffb347']], 4, [1, 0, 0], HOT);
}
const lick = (o, t, i, k = 1) => { const f = Math.sin(t * 7.3 + i * 2.1) * .5 + Math.sin(t * 12.7 + i * 4.4) * .3; o.scale.set(k * (1 - .08 * f), Math.max(.001, k * (1 + .2 * f)), k * (1 - .08 * f)); o.rotation.set(.05 * Math.sin(t * 3.1 + i), .3 * Math.sin(t * 1.3 + i), .07 * f); };

const BUILD = {
  // 갈림목: 벼락 맞은 그루터기. The old oak took the bolt down its middle: one half still stands, the other lies where it was thrown.
  1(root, add) {
    for (let i = 0; i < 8; i++) { const t = i * TAU / 8 + .2, k = 1.5 + .9 * wave(i); limb(spun(root, 0, 0, 0, t), i % 2 ? BARK : BARK_DARK, [[0, .95, .72, .3, .22], [0, .34, 1.15, .24, .24], [.1, .1, k * 1.05, .14, .13], [.22, -.06, k * 1.35, .03, .05]], 6); }
    // The shell: staves of a hollow trunk, each broken off at its own height.
    const n = 13, tall = [1.5, 1.9, 2.7, 3.7, 4.1, 3.4, 3.9, 2.9, 2.2, 1.6, 1.2, 1.0, 1.15];
    for (let i = 0; i < n; i++) {
      const t = i * TAU / n + 2.2, h = tall[i], g = spun(root, .98 * Math.sin(t), 0, .98 * Math.cos(t), t);
      block(g, i % 3 === 1 ? BARK_DARK : BARK, 0, h / 2, 0, .56, h, .34, { bevel: .06, top: [.62, .7], shear: [jitter(i, .05), -.16] });
      block(g, h > 2 ? SPLIT : CHAR, 0, h / 2 - .02, -.17, .44, h * .98, .1, { bevel: .02, top: [.5, .8], shear: [jitter(i, .05), -.14], worn: 1.1 });
      shard(spun(g, jitter(i, .05), h - .1, -.18, 0, -.14, jitter(i + 5, .16)), SPLIT, .16, .5 + .5 * wave(i + 3), 4, { waist: .1, flat: .5 });
    }
    drum(root, CHAR, 0, 0, 0, [[.9, 0], [.86, .8], [.5, .72], [0, .62]], 10);
    // The bolt's own road: a black scar with pale lips, down the standing half and out along a root.
    for (const [w, c, z] of [[1, SPLIT, 1.27], [.55, CHAR, 1.31]]) plate(spun(root, -.0, 0, 0, 2.9, -.03).add ? spun(root, 0, .1, 0, .42, -.05) : root, c, [[-.2 * w, 0], [.12 * w, .0], [.02 * w, .5], [.24 * w, .56], [-.0, 1.1], [.16 * w, 1.16], [-.02, 1.5], [-.2 * w, 1.0], [-.06 * w, .9], [-.24 * w, .5], [-.06 * w, .44]].map(([x, y]) => [x, y]), .06, { bevel: .012 }).position.z = z;
    // The thrown half, and what is left of its crown.
    const f = spun(root, 1.7, .52, 1.3, 1.05, 0, 0);
    spool(f, BARK, [0, 0, 0], [0, -.12, 3.3], [[.2, 0, SPLIT], [.5, .04, SPLIT], [.56, .2, BARK], [.46, 1.6, BARK_DARK], [.36, 2.7, BARK], [.24, 3.0, SPLIT], [.04, 3.4, SPLIT]], 7, { foot: true });
    for (const [z, x, y, k] of [[1.3, .5, .7, .13], [2.0, -.7, .5, .1], [2.6, .5, .5, .08]]) limb(f, BARK_DARK, [[0, 0, z, k, k], [x, y, z + .3, k * .8, k * .8], [x * 1.4, y * 1.5, z + .8, .02, .02]], 5);
    for (let i = 0; i < 6; i++) shard(spun(f, jitter(i, .3), jitter(i + 9, .25), .05, 0, -1.4 + jitter(i + 4, .3)), SPLIT, .09, .4 + .3 * wave(i), 4, { waist: .1 });
    // Two boards nailed to it, pointing the two ways the road once went. Blank: weather took the words.
    const sign = (name, x, y, z, yaw, dir, c) => {
      const g = add(root, name, x, y, z); g.rotation.set(0, yaw, dir * .06);
      plate(g, c, [[-.12, -.24], [1.42, -.26], [1.8, .0], [1.42, .27], [-.12, .25]].map(([u, v]) => [dir * u, v]), .12, { bevel: .025 });
      for (const v of [-.09, .08]) block(g, lift(c, .62), dir * .74, v, .068, 1.1, .035, .02, { bevel: 0 });
      drum(spun(g, 0, 0, .06, 0, Math.PI / 2), C.steel, 0, 0, 0, [[.07, 0], [.05, .06]], 6, { mat: I });
    };
    sign('sign0', .62, 2.3, 1.12, .3, 1, C.rawPale); sign('sign1', .28, 1.66, 1.24, .12, -1, C.raw);
    add(root, 'smoke', -.1, 1.1, .1);
  },
  // 능선: 돌 봉화대. Dry stone, five metres, a stair wound round it, the basket cold until the board is won.
  2(root, add) {
    drum(root, C.stoneDeep, 0, 0, 0, [[2.1, 0], [1.96, .22, C.stoneDark], [1.62, .26, C.stoneLight], [1.5, .3]], 10, { mat: S });
    let y = .26;
    for (let row = 0; row < 6; row++) {
      const r0 = 1.42 - row * .098, h = .585, n = 8 - (row > 3 ? 1 : 0), tones = [C.stoneDark, C.stone, '#857b70', '#6a6664'];
      ringOf(n, r0 - .2, (x, z, t, i) => { const w = 2 * Math.PI * r0 / n; block(spun(root, x, y + h / 2, z, t), tones[(i * 3 + row) % 4], 0, 0, jitter(i + row * 9, .05), w * (.98 + jitter(i + row, .04)), h * .97, .5, { mat: S, bevel: .055 }); }, row * .37);
      y += h;
    }
    drum(root, C.stoneDeep, 0, .3, 0, [[1.1, 0], [.7, y - .4]], 8);
    drum(root, C.stoneDark, 0, y, 0, [[.92, 0], [1.22, .12, C.stone], [1.24, .34, C.stoneLight], [.94, .36], [.86, .16], [0, .16]], 9, { mat: S });
    ringOf(5, 1.08, (x, z, t) => block(spun(root, x, y + .5, z, t), C.stone, 0, 0, 0, .4, .36, .26, { mat: S, bevel: .05, top: [.8, .8] }));
    for (let i = 0; i < 9; i++) { const t = -.5 + i * .4, r = 1.62 - i * .045; block(spun(root, r * Math.sin(t), .3 + i * .33, r * Math.cos(t), t), i % 2 ? C.stoneLight : C.stone, 0, 0, 0, .62, .16, .54, { mat: S, bevel: .035 }); }
    // The basket: iron ribs, charred billets stacked in it.
    const b = y + .3; for (let i = 0; i < 6; i++) limb(spun(root, 0, b, 0, i * TAU / 6), C.ironDark, [[0, -.1, .3, .05, .05], [0, .22, .66, .05, .05], [0, .62, .8, .045, .045], [0, .9, .72, .015, .015]], 4, [1, 0, 0], I);
    band(root, C.iron, 0, b + .56, 0, .8, .045, 9, { mat: I, tall: 1.4 }); band(root, C.iron, 0, b + .2, 0, .66, .04, 9, { mat: I });
    for (let i = 0; i < 4; i++) { const t = i * 1.57; beam(root, i % 2 ? CHAR : BARK_DARK, [.5 * Math.sin(t), b, .5 * Math.cos(t)], [-.2 * Math.sin(t), b + .86, -.2 * Math.cos(t)], .17, .17); }
    const fire = add(root, 'fire', 0, b + .3, 0); flame(fire, 1.75, .4);
    // A coal always lives at the bottom, or there would be no smoke.
    drum(root, '#ff7a2c', 0, b + .12, 0, [[.4, 0], [.34, .12], [0, .2]], 7, { mat: FIRE });
    add(root, 'smoke', 0, b + 1, 0);
  },
  // 늪길: 반쯤 잠긴 물레방아. The mill is gone; the wheel still turns for nobody.
  3(root, add) {
    drum(root, '#26322e', 0, 0, 0, [[3.4, 0], [3.2, .05, '#1d2826'], [0, .05, '#18211f']], 13, { mat: W }).scale.set(1, 1, .72);
    ringOf(9, 3.2, (x, z, t, i) => { const g = spun(root, x, 0, z * .74, t); for (let k = 0; k < 2; k++) limb(g, k ? '#77805a' : '#8f8a60', [[k * .12 - .1, 0, 0, .025, .02], [k * .16 - .12, .6 + .3 * wave(i + k), .06, .025, .02], [k * .3 - .3, .95 + .5 * wave(i + k), .2, .006, .006]], 3); if (i % 2) block(g, '#4c5a50', .3, .06, -.1, .5, .26, .4, { mat: S, bevel: .07 }); }, .3);
    // Two trestles, one sunk deeper: the axle is not level, so the whole wheel leans.
    for (const s of sides) { const z = s * .84, d = s < 0 ? 0 : -.22; beam(root, '#4b4338', [-1.2, -.1, z], [-.1, 1.86 + d, z], .24, .24); beam(root, '#4b4338', [1.2, -.1, z], [.1, 1.86 + d, z], .24, .24); block(root, '#5d5344', 0, .72 + d, z, 1.9, .17, .16, { bevel: .03 }); block(root, C.ironDark, 0, 1.86 + d, z, .5, .32, .3, { mat: I, bevel: .05 }); }
    const tilt = group(root, 0, 1.78, 0); tilt.rotation.x = -.13;
    const w = add(tilt, 'wheel', 0, 0, 0), R = 2.12, N = 12;
    const hub = group(w); hub.rotation.x = Math.PI / 2; drum(hub, '#453c33', 0, -1.05, 0, [[.16, 0], [.2, .1], [.2, .5], [.34, .62, C.iron], [.34, 1.48, C.iron], [.2, 1.6], [.2, 2.0], [.16, 2.1]], 8, { foot: true });
    for (let i = 0; i < N; i++) {
      const a = i * TAU / N, g = spun(w, 0, 0, 0, 0, 0, a), broken = i === 3 || i === 8;
      for (const s of sides) {
        pole(g, '#5a4e40', [0, .3, s * .34], [0, R - .06, s * .46], .075, .06, 5);
        // Rim felloes, one arc a bay; two bays have lost theirs.
        if (!broken) { const e = [R * Math.sin(TAU / N), R * Math.cos(TAU / N)]; beam(g, i % 2 ? '#64574a' : '#4f453a', [-.04, R, s * .46], [e[0] + .03, e[1], s * .46], .22, .13, { bevel: .03 }); }
      }
      if (i !== 8) block(g, i % 3 ? '#6d5e49' : '#5c6446', .02, R - .06, 0, .1, .66, 1.12, { bevel: .025, top: [1, .94] });
      if (i % 4 === 1) limb(g, '#66734c', [[.06, R + .14, .3, .1, .05], [.12, R - .4, .36, .07, .04], [.16, R - .95, .3, .01, .01]], 4);
    }
    drum(root, '#5d5344', 2.75, 0, -.5, [[.2, 0], [.17, 1.5], [.12, 1.7, C.rawPale], [0, 1.9, C.rawPale]], 6); drum(root, '#4b4338', 3.2, 0, .3, [[.18, 0], [.15, .9], [0, 1.2, C.rawPale]], 6);
    add(root, 'smoke', 0, .2, .8);
  },
  // 솔밭: 선돌 셋. Older than the wood. Frost has them to the shoulder.
  4(root, add) {
    const patch = (x, z, r, i) => { drum(spun(frost, x, 0, z, i), '#b9cddb', 0, 0, 0, [[r, 0], [r * .84, .05, '#cfdee8'], [0, .075, '#dce8ef']], 7).scale.z = .6; };
    const stones = [[-1.75, .15, 3.5, .52, -.09, 1.02], [0, -.55, 4.15, .0, .04, 1.16], [1.7, .3, 3.0, -.5, .13, .96]], frost = add(root, 'frost', 0, 0, 0), marks = add(root, 'marks', 0, 0, 0);
    stones.forEach(([x, z, h, yaw, lean, w], i) => {
      const g = spun(root, x, -.1, z, yaw, -.05, lean), q = spun(frost, x, -.1, z, yaw, -.05, lean), m = spun(marks, x, -.1, z, yaw, -.05, lean);
      const at = [[w * .62, 0], [w * .6, h * .2], [w * .55, h * .52], [w * .52, h * .78], [w * .34, h * .95], [w * .1, h]];
      drum(g, i === 1 ? '#626872' : '#575d68', 0, 0, 0, at.map(([r, y], k) => [r, y, ['#4a505a', '#5b616c', '#666c76', '#5f6570', '#7a818c'][k - 1]]), 6, { mat: S, turn: .3 + i }).scale.z = .62;
      block(g, '#4c525d', w * .5, h * .3, 0, .24, h * .5, w * .5, { mat: S, bevel: .07, top: [.4, .7], shear: [-.12, 0] });
      // Frost: a hood over each crown, tongues running down, needles at the foot.
      drum(q, '#dfeaf2', -.02, h * .86, .01, [[w * .43, -.05, '#a9c3d6'], [w * .47, .02], [w * .36, h * .105], [w * .1, h * .155, '#f4fafd']], 6, { mat: W, turn: .3 + i }).scale.z = .7;
      patch(x + .1, z + .5, w * 1.15, i);
      for (let k = 0; k < 6; k++) { const t = k * TAU / 6 + .3 + i + TAU / 12, r = w * .5, e = .64 + .36 * Math.abs(Math.sin(t)); limb(spun(q, 0, 0, 0, t), k % 2 ? '#c9dcea' : '#dfeaf2', [[0, h * .88, r * e * .8, .2, .05], [.02, h * (.76 - .08 * wave(k)), r * e, .16, .05], [.03, h * (.62 - .2 * wave(k + i)), r * e * 1.05, .015, .02]], 4, [1, 0, 0], W); }
      for (let k = 0; k < 5; k++) { const t = k * 1.3 - .6; shard(spun(q, w * .72 * Math.sin(t), .06, w * .56 * Math.cos(t) + .12, t, .5), '#cfe2ee', .09, .42 + .3 * wave(k + i * 5), 4, { mat: W, waist: .2 }); }
      // The old marks: a ring, a stroke, a ring. Dark until the frost lets go.
      const front = w * .39;
      for (const [y, k] of [[h * .62, .2], [h * .36, .14]]) for (let s = 0; s < 6; s++) { const t = s * TAU / 6; block(spun(m, k * Math.sin(t), y + k * Math.cos(t), front + .03, 0, 0, -t), '#c9f4ff', 0, 0, 0, k * .95, .05, .06, { mat: GLOW.fountain, bevel: .01 }); }
      block(m, '#c9f4ff', 0, h * .5, front + .03, .05, h * .11, .06, { mat: GLOW.fountain, bevel: .01 });
    });
    for (const [x, z, k] of [[-2.7, 1.1, .5], [2.8, .9, .42], [.7, 1.3, .3]]) { block(spun(root, x, .14, z, x), '#575d68', 0, 0, 0, k * 1.5, k, k, { mat: S, bevel: .09 }); drum(frost, '#dfeaf2', x, .1 + k * .45, z, [[k * .6, 0], [k * .44, .1], [0, .14]], 6, { mat: W }); }
    add(root, 'smoke', 0, 1, .6);
  },
  // 마지막 곳간: 목책과 화로, 타는 낟가리. Root is the barn. The roads come in from -Z and +X: the wall is open there.
  5(root, add) {
    const R = 5.05, post = (a, i, k = 1) => { const h = (1.5 + .42 * wave(i)) * k, g = spun(root, R * Math.sin(a), 0, R * Math.cos(a), a, -.1 + jitter(i, .05), jitter(i + 3, .05)); drum(g, [BARK, '#65503c', BARK_DARK][i % 3], 0, -.1, 0, [[.24, 0], [.23, h], [.17, h + .1, C.raw], [0, h + .46, C.rawPale]], 5, { turn: i }); };
    // Angles from +Z: the front stands low so the store shows over it.
    const runs = [[-.98, -.2, .62], [.28, 1.02, .62], [2.15, 2.78, 1], [3.5, 4.28, 1]]; let i = 0;
    for (const [from, to, k] of runs) {
      const n = Math.max(2, Math.round((to - from) * R / .47)); for (let q = 0; q <= n; q++) post(from + (to - from) * q / n, i++, k);
      for (const y of [.5, 1.05]) if (k === 1 || y < 1) for (let q = 0; q < 2; q++) { const a = from + (to - from) * q / 2, b = from + (to - from) * (q + 1) / 2, r = R - .24; beam(root, C.oakDark, [r * Math.sin(a), y * (k === 1 ? 1 : .9), r * Math.cos(a)], [r * Math.sin(b), y * (k === 1 ? 1 : .9), r * Math.cos(b)], .15, .13); }
    }
    // Two braziers flank the way in from the south.
    for (const [k, a] of [[0, -1.16], [1, 1.16]]) {
      const x = (R + .1) * Math.sin(a), z = (R + .1) * Math.cos(a), g = group(root, x, 0, z);
      drum(g, C.stoneDark, 0, 0, 0, [[.52, 0], [.44, .26, C.stone], [.3, .3, C.stoneLight]], 7, { mat: S });
      for (let q = 0; q < 3; q++) limb(spun(g, 0, 0, 0, q * TAU / 3), C.ironDark, [[0, .2, .34, .06, .06], [0, .8, .14, .05, .05], [0, 1.26, .44, .05, .05]], 4, [1, 0, 0], I);
      drum(g, C.iron, 0, 1.12, 0, [[.16, 0], [.46, .14], [.62, .42], [.54, .42], [.4, .22, CHAR], [0, .2, CHAR]], 9, { mat: I });
      const f = add(root, 'fire' + k, x, 1.36, z); flame(f, 1.05, k);
    }
    // Out at the road's end: three ricks, already lost.
    const hx = -10, hz = -26;
    [[0, 0, 1.25], [2.7, .7, 1.0], [-1.5, 2.3, .88]].forEach(([x, z, k], n) => {
      const g = spun(root, hx + x, 0, hz + z, n * 1.3); g.scale.setScalar(k);
      drum(g, HAY_DARK, 0, 0, 0, [[1.26, 0], [1.34, .4, HAY], [1.2, .9, HAY_DARK], [1.0, 1.3, '#5a4330'], [.6, 1.84, CHAR], [.12, 2.2, CHAR]], 9);
      pole(g, CHAR, [0, 1.9, 0], [.06, 2.7, 0], .07, .05, 5);
      for (let q = 0; q < 6; q++) { const t = q * 1.05; limb(spun(g, 0, 0, 0, t), q % 2 ? HAY : '#94703c', [[0, 1.3, .92, .22, .06], [.05, .74, 1.3, .2, .06], [.08, .16, 1.42, .05, .03]], 4); }
      for (let q = 0; q < 3; q++) { const t = q * TAU / 3 + n + .5, r = q ? .9 : .35, f = add(root, 'fire' + (2 + n * 3 + q), hx + x + k * r * Math.sin(t), k * (q ? .95 : 1.5), hz + z + k * r * Math.cos(t)); flame(f, (q ? .86 : 1.25) * k, q + n); }
    });
    add(root, 'smoke', hx, 2.6, hz);
  },
};
const POSE = {
  1({ parts, rest }, t, win) { for (const [n, s, k] of [['sign0', 1, 1], ['sign1', -1, 1.25]]) parts[n].rotation.z = rest[n].z + .012 * Math.sin(t * 1.3 + s) + (win === undefined ? 0 : s * .42 * Math.exp(-win * .9 / k) * Math.sin(win * 8 / k)); },
  2({ parts }, t, win) { const k = win === undefined ? 0 : win < .35 ? 0 : 1 + .7 * Math.exp(-(win - .35) * 3) - Math.exp(-(win - .35) * 9); if (k > 0) lick(parts.fire, t, 0, k); else parts.fire.scale.setScalar(.001); },
  3(rig, t, win) { const { parts } = rig; if (win === undefined) { rig.turn = t * .34; rig.held = null; } else rig.held ??= rig.turn ?? t * .34; parts.wheel.rotation.z = -(win === undefined ? rig.turn : rig.held + .34 * 1.1 * (1 - Math.exp(-win / 1.1)) - .05 * Math.exp(-win * .8) * Math.sin(win * 3)); },
  4({ parts }, t, win) { const u = win === undefined ? 0 : ease(clamp((win - .2) / 1.6)); parts.frost.scale.set(1 - .05 * u, 1 - .0 * u, 1); parts.frost.position.y = -4.6 * u; parts.marks.scale.set(1, 1, 1); parts.marks.position.z = -.5 + .5 * u + .012 * u * Math.sin(t * 2.4); },
  5({ parts }, t, win) { for (let i = 0; i < 11; i++) { const leap = i < 2 && win !== undefined ? .35 + 1.15 * Math.exp(-((win - .5) ** 2) * 2.2) : 0; lick(parts['fire' + i], t, i, 1 + leap); } },
};
export const LANDMARKS = Object.freeze({
  1: { at: [11, -5], yaw: 0, name: 'stump' }, 2: { at: [-13, -5], yaw: 0, name: 'beacon' }, 3: { at: [8, -9], yaw: 0, name: 'wheel' }, 4: { at: [6, -19], yaw: 0, name: 'stones' }, 5: { at: [0, 0], yaw: 0, name: 'palisade' },
});
export function makeLandmark(stage) {
  if (!Object.hasOwn(BUILD, stage)) throw new RangeError('No landmark for stage ' + stage);
  const { root, parts } = instance('v5landmark:' + stage, () => {
    const root = group(), parts = {};
    BUILD[stage](root, (p, name, x, y, z) => parts[name] = joint(p, name, x, y, z));
    bake(root, true); weather(root); pack(root);
    return { root, parts };
  });
  const rig = { parts, rest: Object.fromEntries(Object.entries(parts).map(([n, o]) => [n, o.rotation.clone()])) };
  let clock = 0;
  const update = ({ t, win } = {}) => { clock = t ?? clock; POSE[stage](rig, clock, win); };
  update();
  return { root, parts, update, at: LANDMARKS[stage].at, yaw: LANDMARKS[stage].yaw };
}
