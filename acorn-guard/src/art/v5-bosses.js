// 5.0.0 the six leaders of the v5 boards, cut again in the towers' own hand (docs/V5-DIRECTION.md C, E6, E11): the same six animals as before,
// without the pyjama cap, the hard hat, the sack and the round plush. bosses.js keeps the old ones for the older campaigns.
//   makeBossV5(type) -> { root, parts, update(dt, p) }     type: boar crowking moleking hedgeking antking bear (any other type: the old model)
//   parts.crown   its crown (the boar has none: parts.tusk): a joint of its own. While p.down runs it is hidden here, and the view may set
//                 makeBossTrophy(type) on the field instead: { root, update(age) } falls, bounces twice and lies there.
//   p: everything makeBoss takes (speed, hitT, flying, t, hpFrac), and
//     move, moveT   the sim's word for what it does (bossTell.move) and the seconds from the blow: negative through the warning, 0 the blow, then on.
//     open          > 0 while it reels or lies turned over (e.openT); openK 'flip' | 'reel' to choose, left out: each one's own
//     phase         1 2 3: from the third on it carries itself lower and breathes harder
//     down          seconds since it was put down
// `ability` still works: an old word is read as the nearest move, so a view that knows nothing of `move` loses nothing.
import { TAU, FORGE, GLOW, sides, group, joint, bake } from './geo.js';
import { instance, pack } from './rig.js';
import { makeBoss } from './bosses.js';
import { C, lift, block, beam, drum, spool, pole, plate, limb, band, shard, ringOf, spun } from './evolved-kit.js';

const S = FORGE.stone, I = FORGE.iron, W = FORGE.gloss, EMBER = GLOW.cannon;
const wave = n => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); }, jitter = (n, k = 1) => (wave(n) - .5) * 2 * k;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, out = u => 1 - (1 - u) ** 3;
const BONE = '#e6dabd', BONE_OLD = '#bfae88', HORN = '#8d7a5e', WOUND = '#b3705a', IRON_OLD = '#565c64';

// Two coals under a heavy brow: narrow, slanted, set to be seen from above.
function coals(head, x, y, z, r, { yaw = .35, brow = '#201719', pitch = -.25 } = {}) {
  for (const s of sides) {
    const g = spun(head, s * x, y, z, s * yaw, pitch, s * .36);
    block(g, '#170f11', 0, 0, 0, r * 2.7, r * 1.3, r * .7, { bevel: r * .3 });
    block(g, '#ff8a3a', -s * r * .1, -r * .04, r * .34, r * 1.7, r * .52, r * .3, { mat: EMBER, bevel: r * .12 });
    block(g, brow, -s * r * .1, r * .85, r * .22, r * 3.2, r * .7, r * 1.1, { bevel: r * .25, top: [.8, .6] });
  }
}
// Coarse hair: flat blades along a line, each [x, y, z, length, lean back, roll].
const hair = (p, c, rows, w = .1) => rows.forEach(([x, y, z, k, lean, roll = 0], i) => shard(spun(p, x, y, z, 0, -lean, -roll), i % 3 ? c : lift(c, 1.35), w * (.8 + .5 * wave(i)), k, 4, { waist: .16, flat: .55, light: 1.05 }));
const claw = (p, x, y, z, k, pitch = 1.2, c = BONE) => limb(p, c, [[x, y, z, k * .2, k * .2], [x, y - k * .16, z + k * .5, k * .15, k * .16], [x, y - k * .62, z + k * .84, .006, .006, lift(c, .8)]], 4);
// A leg on its own joint: thigh, shank, foot. `y` is where the hip sits; the foot reaches the ground.
function leg(body, parts, name, x, y, z, r, c, foot, { claws = 0, hoof = false, splay = 0 } = {}) {
  const g = parts[name] = joint(body, name, x, y, z), s = Math.sign(x) || 1;
  limb(g, c, [[0, .12, 0, r * 1.05, r * 1.15], [s * splay * .5, -y * .42, -.02, r * .86, r * .9], [s * splay, -y * .78, .03, r * .6, r * .62], [s * splay, -y * .93, .06, r * .74, r * .8, foot]], 6);
  if (hoof) for (const q of sides) block(g, foot, s * splay + q * r * .36, -y + .09, r * .3, r * .62, .18, r * 1.3, { bevel: .03, top: [.8, .7] });
  else block(g, foot, s * splay, -y + .09, r * .42, r * 1.7, .18, r * 2.1, { bevel: .05, top: [.78, .7] });
  for (let i = 0; i < claws; i++) claw(g, s * splay + (i - (claws - 1) / 2) * r * .62, -y + .12, r * 1.3, .22);
  return g;
}
const seam = (p, x, y, z, yaw, k, roll = 0, pitch = 0) => { const g = spun(p, x, y, z, yaw, pitch, roll); plate(g, WOUND, [[-.05 * k, -.4 * k], [.04 * k, -.2 * k], [.07 * k, .1 * k], [.02 * k, .42 * k], [-.04 * k, .12 * k], [-.08 * k, -.12 * k]], .05, { bevel: .012, worn: .8 }); };

// --- the crowns: loose things, so they can be knocked off -------------------------------------------------------------------------------------------
const CROWNS = {
  // The boar never had one. It carries one whole tusk and this one, which breaks.
  boar(p) { limb(p, BONE, [[0, 0, 0, .15, .15, BONE_OLD], [.16, -.06, .22, .14, .13], [.3, .1, .38, .115, .1], [.34, .42, .34, .07, .07], [.24, .7, .2, .008, .008, '#fff6e0']], 6); drum(spun(p, .01, 0, .03, .7, Math.PI / 2 - .2), IRON_OLD, 0, 0, 0, [[.17, 0], [.18, .05], [.165, .1]], 7, { mat: I, cap: false }); },
  crowking(p) {
    drum(p, C.brass, 0, 0, 0, [[.29, 0], [.33, .06], [.3, .1], [.34, .2]], 8, { mat: I, cap: false }); drum(p, '#4d3a22', 0, .02, 0, [[.27, 0], [.27, .16]], 8);
    for (let i = 0; i < 8; i++) { const t = i * TAU / 8 + .2, k = i === 2 ? .12 : i % 2 ? .3 : .46; plate(spun(p, .32 * Math.sin(t), .16, .32 * Math.cos(t), t, .16, i === 5 ? .4 : 0), i % 3 ? C.brass : '#dcb15a', [[-.12, 0], [.12, 0], [.05, k * .5], [0, k], [-.05, k * .5]], .05, { mat: I, bevel: .012 }); }
  },
  // An army cook's pot, hammered by every wheel that ever went over it, worn upside down.
  moleking(p) {
    drum(p, IRON_OLD, 0, 0, 0, [[.7, -.02, '#474c54'], [.78, .02, '#8a9099'], [.77, .1, '#6d747d'], [.66, .13], [.69, .34, '#646b74'], [.63, .56], [.5, .7, '#747b85'], [.0, .74, '#7d848e']], 11, { mat: I });
    drum(spun(p, .4, .44, .4, .8, 1.0), '#3b4047', 0, 0, 0, [[.24, .05], [.15, -.02, '#50565e'], [0, -.06, '#50565e']], 7, { mat: I });
    drum(spun(p, -.46, .5, .12, -1.3, .8), '#3f444b', 0, 0, 0, [[.17, .06], [.1, .0, '#50565e'], [0, -.02]], 6, { mat: I });
    for (const s of sides) limb(p, '#474c54', [[s * .7, .26, -.13, .04, .045], [s * .92, .3, -.1, .04, .045], [s * .94, .3, .1, .04, .045], [s * .7, .26, .13, .04, .045]], 4, [0, 1, 0], I);
    band(p, C.bronze, 0, .22, 0, .7, .04, 11, { mat: I, tall: 1.5 });
    // Three bent spoons and a fork through the band: the crown he thinks it is.
    for (const [t, k, r] of [[-.75, .5, .16], [-.25, .66, -.06], [.25, .6, .08], [.8, .44, -.2]]) { const g = spun(p, .72 * Math.sin(t), .16, .72 * Math.cos(t), t, .12, r); limb(g, C.brass, [[0, 0, 0, .035, .03], [0, k * .62, .02, .035, .03], [0, k * .8, .03, .11, .035], [0, k * 1.1, .02, .05, .015]], 5, [1, 0, 0], I); }
  },
  hedgeking(p) {
    drum(p, IRON_OLD, 0, 0, 0, [[.36, 0], [.4, .05], [.38, .13]], 9, { mat: I, cap: false });
    for (let i = 0; i < 9; i++) { const t = i * TAU / 9, k = i === 4 ? .2 : .42 + .3 * wave(i + 2); limb(spun(p, .38 * Math.sin(t), .05, .38 * Math.cos(t), t), i % 2 ? '#4f3a30' : '#6b4d3a', [[0, 0, 0, .065, .06], [.04, k * .5, .1, .05, .045], [0, k, .13, .006, .006, BONE]], 4); }
    for (let i = 0; i < 5; i++) { const t = i * TAU / 5 + .3; limb(p, '#4f3a30', [[.39 * Math.sin(t), .0, .39 * Math.cos(t), .04, .04], [.44 * Math.sin(t + .6), .14, .44 * Math.cos(t + .6), .045, .045], [.39 * Math.sin(t + 1.25), .05, .39 * Math.cos(t + 1.25), .035, .035]], 4, [0, 1, 0]); }
  },
  antking(p) {
    drum(p, C.brass, 0, 0, 0, [[.33, 0], [.37, .07], [.34, .12], [.4, .22]], 9, { mat: I, cap: false });
    for (let i = 0; i < 9; i++) { const t = i * TAU / 9, k = i % 3 === 0 ? .56 : .3; limb(spun(p, .37 * Math.sin(t), .16, .37 * Math.cos(t), t), i % 3 ? C.brass : '#dcb15a', [[0, 0, 0, .09, .035], [0, k * .5, .06, .06, .03], [0, k, -.02, .006, .006]], 4, [1, 0, 0], I); if (i % 3 === 0) shard(spun(p, .42 * Math.sin(t), .06, .42 * Math.cos(t), t), '#8e2f2c', .06, .15, 4, { mat: W, waist: .5 }); }
  },
  // Another beast's antlers on an iron hoop, one side snapped short.
  bear(p) {
    drum(p, IRON_OLD, 0, -.02, 0, [[.5, 0], [.55, .06], [.52, .16]], 9, { mat: I, cap: false });
    for (const [s, k] of [[1, 1], [-1, .48]]) {
      const pts = [[.42, .06, .06, .13], [.74, .34, .0, .11], [1.02, .74, -.04, .09], [1.06, 1.18, .04, .07], [.86, 1.56, .14, .05]], n = k === 1 ? 5 : 3;
      limb(p, HORN, pts.slice(0, n).map(([x, y, z, r], i) => [s * x, y, z, i === n - 1 && k === 1 ? .01 : r, i === n - 1 && k === 1 ? .01 : r, i === n - 1 && k < 1 ? BONE : undefined]), 5);
      const tines = k === 1 ? [[.74, .34, 0, .5, .5], [1.02, .74, -.04, .56, .2], [1.06, 1.16, .02, .44, -.3]] : [[.74, .34, 0, .4, .5]];
      for (const [x, y, z, q, l] of tines) limb(p, HORN, [[s * x, y, z, .075, .075], [s * (x - .06 + l * .2), y + q * .55, z + .24, .06, .06], [s * (x - .1), y + q, z + .34, .006, .006, BONE]], 5);
      if (k < 1) for (let i = 0; i < 3; i++) shard(spun(p, s * (1.0 + .04 * i), .74, -.04 + jitter(i, .05), 0, jitter(i, .3), -s * .3), BONE, .05, .16 + .05 * i, 4, { waist: .1 });
    }
    for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + .6; block(spun(p, .54 * Math.sin(t), .07, .54 * Math.cos(t), t), C.brass, 0, 0, 0, .13, .13, .06, { mat: I, bevel: .02 }); }
  },
};
// How each sits: on the head joint, [x, y, z], [pitch, yaw, roll], size.
const WORN = { boar: [[-.36, -.2, .62], [0, 0, 0], 1], crowking: [[0, .4, -.02], [-.02, 0, -.1], .86], moleking: [[0, .3, -.16], [-.24, .3, .12], .92], hedgeking: [[0, .4, .14], [.2, 0, .06], 1.05], antking: [[0, .45, .3], [.12, 0, .1], .95], bear: [[0, .4, -.08], [-.06, 0, -.05], 1] };
function wear(type, head, parts) {
  const [at, turn, k] = WORN[type], name = type === 'boar' ? 'tusk' : 'crown', g = parts[name] = joint(head, name, ...at);
  g.rotation.set(...turn); const inner = group(g); inner.scale.setScalar(k); if (type === 'boar') inner.scale.x *= -1;
  CROWNS[type](inner);
}

const BUILD = {
  boar(body, parts) {
    const hide = '#6e4a3a', dark = '#46312c', pale = '#8c6450';
    // Shoulders like a hill, a spine that falls away to a narrow rump.
    limb(body, hide, [[0, 1.02, -1.3, .3, .34, dark], [0, 1.1, -.98, .6, .56], [0, 1.18, -.4, .72, .66], [0, 1.36, .2, .86, .84], [0, 1.34, .62, .74, .74, dark], [0, 1.2, .94, .5, .5, dark]], 10);
    limb(body, dark, [[0, .62, -.9, .4, .12], [0, .54, 0, .52, .16], [0, .66, .7, .42, .14]], 6);
    hair(body, '#2c2124', Array.from({ length: 15 }, (_, i) => [jitter(i, .1), 2.1 - .0 * i - Math.max(0, i - 3) * .062, .66 - i * .14, .58 - .018 * i + .2 * wave(i), .5 + .05 * i, jitter(i + 5, .34)]), .13);
    for (const s of sides) hair(body, dark, Array.from({ length: 5 }, (_, i) => [s * (.5 + .05 * i), 1.86 - i * .1, .5 - i * .2, .42, .7, s * .8]), .12);
    seam(body, .74, 1.6, .1, 1.1, .9, .5, -.4); seam(body, .7, 1.5, -.16, 1.1, .7, .5, -.4); seam(body, -.62, 1.62, -.3, -1.1, .8, -.6, -.5);
    // What is left of the red neckerchief, pulled through an iron ring.
    drum(spun(body, 0, 1.28, .8, 0, 1.24), '#76302c', 0, 0, 0, [[.62, -.1], [.7, 0, '#8d3b33'], [.62, .1]], 9, { cap: false });
    for (const [x, k, r] of [[-.2, .5, .1], [.1, .34, -.16]]) plate(spun(body, x, .92, 1.12, 0, .1, r), '#8d3b33', [[-.12, .1], [.13, .1], [.1, -k * .6], [.02, -k * .4], [-.06, -k]], .05, { bevel: .01 });
    const head = parts.head = joint(body, 'head', 0, 1.3, .86);
    limb(head, hide, [[0, .1, -.24, .56, .54], [0, .06, .18, .52, .48], [0, -.06, .52, .38, .36, pale], [0, -.2, .86, .27, .25, pale], [0, -.24, 1.04, .29, .26, '#a8705f']], 9);
    drum(spun(head, 0, -.24, 1.03, 0, Math.PI / 2 - .12), '#b67d69', 0, 0, 0, [[.29, 0], [.3, .05, '#8b5a4c'], [.24, .09]], 9);
    for (const s of sides) { block(spun(head, s * .11, -.25, 1.12, 0, 0, s * .3), '#3a2423', 0, 0, 0, .08, .13, .05, { bevel: .02 }); const e = spun(head, s * .42, .42, -.06, s * .5, -.3, -s * .85); plate(e, dark, [[-.13, 0], [.13, 0], [.15, .22], [s * .04, .5], [-.1, .26]], .08, { bevel: .02 }); plate(e, '#8f5c50', [[-.06, .05], [.06, .05], [.04, .3]], .1, { bevel: .01 }); }
    plate(spun(head, .47, .72, -.14, .5, -.3, -.85), hide, [[0, 0], [.08, .02], [.02, .1]], .06, { bevel: .01 });
    coals(head, .33, .3, .36, .105, { yaw: .55, pitch: -.6 });
    limb(head, BONE, [[.27, -.26, .74, .13, .13, BONE_OLD], [.48, -.24, .92, .12, .11], [.6, .0, .98, .09, .08], [.56, .26, .86, .008, .008, '#fff6e0']], 6);
    const mouth = parts.jaw = joint(head, 'jaw', 0, -.3, .36); limb(mouth, dark, [[0, -.02, 0, .28, .13], [0, -.1, .36, .2, .1], [0, -.08, .62, .1, .06, pale]], 6); for (const s of sides) shard(group(mouth, s * .13, -.02, .5), BONE, .035, .14, 4);
    wear('boar', head, parts);
    leg(body, parts, 'legL', .46, .86, .56, .25, hide, '#2b2224', { hoof: true, splay: .06 }); leg(body, parts, 'legR', -.46, .86, .56, .25, hide, '#2b2224', { hoof: true, splay: .06 });
    leg(body, parts, 'hindL', .4, .84, -.8, .23, hide, '#2b2224', { hoof: true }); leg(body, parts, 'hindR', -.4, .84, -.8, .23, hide, '#2b2224', { hoof: true });
    const tail = parts.tail = joint(body, 'tail', 0, 1.24, -1.34); limb(tail, dark, [[0, 0, 0, .06, .06], [.05, -.1, -.26, .045, .045], [.0, -.42, -.36, .05, .05], [.02, -.62, -.34, .01, .01]], 5);
  },
  crowking(body, parts) {
    const ink = '#2b2f45', dark = '#1b1d2c', sheen = '#46507a';
    limb(body, ink, [[0, .74, -.62, .2, .16, dark], [0, 1.0, -.36, .5, .46], [0, 1.4, .0, .62, .6, sheen], [0, 1.78, .16, .46, .46], [0, 2.0, .2, .3, .3, dark]], 9);
    // A mantle of the old purple, gone to rags at the hem.
    for (let i = 0; i < 9; i++) { const t = Math.PI + (i - 4) * .4; limb(spun(body, 0, 0, 0, t), i % 2 ? '#584072' : '#49355f', [[0, 1.86, .24, .2, .06], [0, 1.42, .62, .26, .07], [0, .96, .86, .22, .05], [jitter(i, .1), .5 + .22 * wave(i), .98, .03, .02, '#33244a']], 4, [1, 0, 0]); }
    drum(body, C.brass, .3, 1.66, .44, [[.0, -.04], [.12, .02], [.1, .08], [0, .1]], 7, { mat: I });
    // The ruff: dagger feathers standing off the neck.
    for (let i = 0; i < 12; i++) { const t = i * TAU / 12; limb(spun(body, 0, 1.8, .16, t), i % 2 ? sheen : ink, [[0, .1, .2, .1, .05], [0, -.02, .5, .11, .045], [0, -.26, .72, .01, .01, dark]], 4, [1, 0, 0]); }
    const head = parts.head = joint(body, 'head', 0, 2.1, .26);
    limb(head, ink, [[0, -.12, -.36, .2, .18], [0, .06, -.1, .42, .4], [0, .08, .2, .38, .34], [0, .0, .44, .24, .22, dark]], 8);
    limb(head, '#3b3a3e', [[0, .04, .34, .2, .17], [0, .04, .66, .16, .15], [0, -.06, 1.0, .1, .1], [0, -.3, 1.2, .015, .015, '#5b5450']], 6, [1, 0, 0], W);
    limb(head, '#c08a3c', [[0, .12, .36, .1, .08], [0, .17, .62, .07, .04], [0, .08, .84, .01, .01]], 4);
    const mouth = parts.jaw = joint(head, 'jaw', 0, -.1, .34); limb(mouth, '#2e2c30', [[0, 0, 0, .17, .07], [0, -.03, .36, .11, .05], [0, -.05, .62, .015, .015]], 5, [1, 0, 0], W);
    coals(head, .26, .16, .3, .09, { yaw: .55, brow: dark });
    hair(head, sheen, [[.1, .3, -.3, .4, 1.2, .2], [-.1, .3, -.3, .46, 1.2, -.2], [0, .2, -.42, .5, 1.5, 0]], .09);
    wear('crowking', head, parts);
    // Wings: an arm, a row of coverts, nine primaries like drawn knives.
    for (const s of sides) {
      const j = parts[s < 0 ? 'wingR' : 'wingL'] = joint(body, s < 0 ? 'wingR' : 'wingL', s * .42, 1.72, -.02), w = group(j); w.scale.setScalar(1.2);
      limb(w, ink, [[0, 0, 0, .16, .12], [s * .7, .16, .06, .15, .1], [s * 1.3, .1, .0, .1, .07], [s * 1.7, 0, -.1, .02, .02]], 5, [0, 0, 1]);
      for (let i = 0; i < 10; i++) { const u = i / 9, x = s * (.24 + 1.42 * u), k = 1.0 + .5 * Math.sin(u * 2.4), a = s * (.12 + u * .92), g = spun(w, x, .06 - .05 * u, -.02, a, 0, 0); limb(g, i % 2 ? '#343a55' : ink, [[0, 0, .06, .07, .025], [0, -.03, -k * .5, .115, .022], [0, -.09, -k, .012, .01, dark]], 4, [1, 0, 0]); }
      for (let i = 0; i < 6; i++) { const u = i / 5; limb(spun(w, s * (.2 + 1.0 * u), .13 - .04 * u, .0, s * u * .7), sheen, [[0, 0, .06, .08, .03], [0, -.0, -.26, .12, .03], [0, -.05, -.52, .015, .01]], 4, [1, 0, 0]); }
    }
    const tail = parts.tail = joint(body, 'tail', 0, .96, -.56); for (let i = -2; i <= 2; i++) limb(spun(tail, 0, .02 * Math.abs(i), 0, i * .24), i % 2 ? sheen : ink, [[0, 0, 0, .1, .03], [0, -.1, -.6, .16, .025], [0, -.24, -1.12 + .08 * Math.abs(i), .03, .012]], 4);
    for (const s of sides) { const l = parts[s < 0 ? 'legR' : 'legL'] = joint(body, s < 0 ? 'legR' : 'legL', s * .24, .86, .06); limb(l, dark, [[0, .06, 0, .18, .18], [0, -.24, .02, .1, .1], [0, -.34, .04, .05, .05, '#7d6a4c'], [0, -.76, 0, .045, .045, '#7d6a4c']], 6); for (const [a, k] of [[-.5, .4], [0, .48], [.5, .4], [Math.PI, .32]]) limb(spun(l, 0, -.8, .02, a), '#7d6a4c', [[0, 0, 0, .06, .05], [0, .03, k * .6, .045, .045], [0, -.04, k, .008, .008, C.hollow]], 4); }
  },
  moleking(body, parts) {
    const fur = '#4b4250', dark = '#322b36', skin = '#a37f80';
    limb(body, fur, [[0, .5, -.86, .4, .36, dark], [0, .84, -.6, .78, .7], [0, 1.1, -.1, .92, .88], [0, 1.36, .26, .8, .74], [0, 1.6, .4, .52, .5, dark]], 10);
    limb(body, '#7d6a68', [[0, .5, .52, .42, .16], [0, .9, .74, .52, .18], [0, 1.24, .78, .36, .14]], 7);
    hair(body, dark, Array.from({ length: 12 }, (_, i) => [jitter(i, .5), 1.86 - .1 * i, -.34 - .05 * i, .36 + .16 * wave(i), 1.0 + .07 * i, jitter(i + 3, .5)]), .13);
    // A hauling chain over one shoulder, for a sash.
    for (let i = 0; i < 9; i++) { const u = i / 8, x = -.62 + 1.2 * u, y = 1.72 - .82 * u; const g = spun(body, x, y, .62 + .32 * Math.sin(u * 3.1), .0, -.2, .6 + (i % 2) * 1.5); drum(g, i % 2 ? '#6a6f77' : IRON_OLD, 0, 0, 0, [[.1, -.03], [.13, 0], [.1, .03]], 6, { mat: I }); }
    const head = parts.head = joint(body, 'head', 0, 1.72, .34);
    limb(head, fur, [[0, 0, -.3, .5, .46], [0, .0, .04, .58, .5], [0, -.1, .4, .42, .36], [0, -.2, .72, .22, .2, skin], [0, -.2, .88, .13, .12, '#c08a88']], 9);
    // The star of his nose: blunt pink fingers.
    for (let i = 0; i < 9; i++) { const t = i * TAU / 9; limb(spun(head, 0, -.2, .86, 0, 0, t), '#b9777a', [[0, .04, 0, .045, .04], [0, .17, .07, .04, .035], [0, .25, .1, .012, .012]], 4); }
    coals(head, .27, .2, .5, .085, { yaw: .4, brow: dark, pitch: -.6 });
    for (const s of sides) for (let i = 0; i < 2; i++) shard(spun(head, s * (.07 + .09 * i), -.4, .62 - .05 * i, 0, Math.PI - .2), BONE, .035, .16, 4);
    wear('moleking', head, parts);
    for (const s of sides) {
      const a = parts[s < 0 ? 'armR' : 'armL'] = joint(body, s < 0 ? 'armR' : 'armL', s * .72, 1.34, .24);
      limb(a, fur, [[0, .06, -.04, .3, .28], [s * .26, -.12, .16, .28, .26], [s * .36, -.36, .5, .22, .2, dark]], 7);
      // The hand is a spade.
      limb(a, skin, [[s * .34, -.36, .42, .2, .12], [s * .4, -.46, .72, .34, .13], [s * .42, -.52, .92, .3, .1]], 6);
      for (let i = 0; i < 5; i++) claw(a, s * .42 + (i - 2) * .15, -.5, .9 - .05 * Math.abs(i - 2), .42 - .04 * Math.abs(i - 2), 1, BONE);
    }
    leg(body, parts, 'legL', .42, .52, .1, .25, fur, skin, { claws: 3 }); leg(body, parts, 'legR', -.42, .52, .1, .25, fur, skin, { claws: 3 });
  },
  hedgeking(body, parts) {
    const hide = '#6b5546', belly = '#b59b78', dark = '#3c2f2a';
    limb(body, hide, [[0, .74, -1.0, .34, .34, dark], [0, .96, -.66, .78, .7], [0, 1.04, -.08, .92, .84], [0, .96, .46, .74, .66], [0, .86, .78, .48, .44]], 9);
    limb(body, belly, [[0, .44, -.7, .4, .16], [0, .3, -.1, .66, .16], [0, .4, .5, .5, .18], [0, .6, .84, .32, .16]], 7);
    // Spines: hollow daggers, bone at the tip. The whole coat is one joint, so it can bristle.
    const coat = parts.spines = joint(body, 'spines', 0, 1.0, -.1), G = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 58; i++) {
      const y = 1 - 1.28 * (i + .5) / 58, w = Math.sqrt(1 - y * y), t = i * G, x = w * Math.sin(t), z = w * Math.cos(t); if (z > .62 && y < .5) continue;
      const k = .58 + .34 * wave(i) + (y > .5 ? .12 : 0), b = [x * .8, y * .72, z * .92], d = [x * .92, y + .16, z * .8 - .42], n = Math.hypot(...d);
      spool(coat, i % 3 ? '#4a3930' : '#7c6148', b, b.map((v, q) => v + d[q] / n * k), [[.085, 0], [.06, k * .55], [.05, k * .56, BONE_OLD], [0, k, BONE]], 4);
    }
    const head = parts.head = joint(body, 'head', 0, .92, .84);
    limb(head, '#8b7056', [[0, .06, -.2, .44, .4], [0, .04, .12, .42, .36], [0, -.1, .46, .24, .22, belly], [0, -.14, .8, .11, .1, belly]], 8);
    drum(spun(head, 0, -.13, .82, 0, Math.PI / 2), '#33262a', 0, 0, 0, [[.1, -.03], [.12, .04], [.05, .1]], 6, { mat: W });
    for (const s of sides) { plate(spun(head, s * .36, .24, -.02, s * .5, -.2, -s * .5), dark, [[-.12, 0], [.12, 0], [.1, .2], [0, .27], [-.1, .2]], .07, { bevel: .02 }); shard(spun(head, s * .1, -.24, .56, 0, Math.PI), BONE, .035, .15, 4); }
    coals(head, .23, .22, .34, .085, { yaw: .5, brow: dark }); hair(head, '#4a3930', [[.0, .34, -.1, .3, 1.1, 0], [.2, .3, -.1, .3, 1.1, .4], [-.2, .3, -.1, .3, 1.1, -.4]], .08);
    wear('hedgeking', head, parts);
    leg(body, parts, 'legL', .48, .56, .46, .17, hide, dark, { claws: 3, splay: .1 }); leg(body, parts, 'legR', -.48, .56, .46, .17, hide, dark, { claws: 3, splay: .1 }); leg(body, parts, 'hindL', .5, .54, -.56, .18, hide, dark, { claws: 2, splay: .1 }); leg(body, parts, 'hindR', -.5, .54, -.56, .18, hide, dark, { claws: 2, splay: .1 });
  },
  antking(body, parts) {
    const red = '#8f3530', dark = '#4d2024', shine = '#b8493c';
    limb(body, red, [[0, 1.02, -.62, .14, .13, dark], [0, 1.14, -.4, .3, .28], [0, 1.26, .02, .46, .44, shine], [0, 1.3, .36, .34, .32], [0, 1.3, .6, .16, .16, dark]], 8, [1, 0, 0], W);
    for (let i = 0; i < 3; i++) shard(spun(body, 0, 1.62 - .1 * i, .16 - .28 * i, 0, -.7), dark, .12, .4 - .06 * i, 4, { waist: .14, flat: .6 });
    // The abdomen swings on its own joint: he throws his acid with it.
    const ab = parts.abdomen = joint(body, 'abdomen', 0, 1.04, -.66);
    drum(spun(ab, 0, 0, -.08, 0, -Math.PI / 2), dark, 0, 0, 0, [[.13, 0], [.2, .1], [.12, .2]], 7, { mat: W });
    const rings = [[.2, -.18], [.62, -.4], [.8, -.78], [.84, -1.18], [.72, -1.58], [.46, -1.92], [.16, -2.16]];
    for (let i = 0; i < 6; i++) { const [r0, z0] = rings[i], [r1, z1] = rings[i + 1]; limb(ab, i % 2 ? red : shine, [[0, .1, z0 + .05, r0 * 1.03, r0 * .92, dark], [0, .12, z0, r0 * 1.06, r0 * .96], [0, .12, z1 + .04, r1 * 1.0, r1 * .9]], 9); }
    limb(ab, '#d8c25a', [[0, .04, -2.1, .12, .12], [0, -.04, -2.4, .008, .008]], 5, [1, 0, 0], W);
    hair(ab, dark, [[0, .84, -.72, .4, .9], [.1, .92, -1.06, .56, .9, .1], [-.08, .86, -1.42, .42, 1.0, -.1], [.04, .7, -1.76, .4, 1.2]], .13);
    const head = parts.head = joint(body, 'head', 0, 1.36, .74);
    limb(head, red, [[0, .0, -.14, .3, .28, dark], [0, .06, .14, .56, .46, shine], [0, .0, .5, .5, .4], [0, -.12, .8, .28, .22, dark]], 8, [1, 0, 0], W);
    coals(head, .36, .2, .52, .1, { yaw: .7, brow: dark });
    for (const s of sides) limb(head, dark, [[s * .2, .34, .36, .05, .05], [s * .42, .86, .56, .04, .04], [s * .56, .96, 1.06, .03, .03], [s * .52, .8, 1.5, .008, .008]], 5);
    const mouth = parts.jaw = joint(head, 'jaw', 0, -.14, .66);
    for (const s of sides) { const m = parts[s < 0 ? 'biteR' : 'biteL'] = joint(mouth, s < 0 ? 'biteR' : 'biteL', s * .2, 0, 0); limb(m, BONE_OLD, [[0, 0, -.04, .13, .1, dark], [s * .24, -.02, .28, .12, .08], [s * .26, .0, .62, .09, .06], [-s * .02, .06, .94, .008, .008, BONE]], 5); for (const [z, k] of [[.4, .13], [.6, .11]]) limb(m, BONE, [[s * .18, 0, z, .05, .04], [s * .04, .02, z + .04, .006, .006]], 4, [0, 0, 1]); }
    wear('antking', head, parts);
    for (let i = 0; i < 3; i++) for (const s of sides) {
      const l = parts['foot' + i + (s < 0 ? 'R' : 'L')] = joint(body, 'foot' + i + (s < 0 ? 'R' : 'L'), s * .34, 1.16, .34 - i * .36), z = (1 - i) * .5;
      limb(l, i % 2 ? red : dark, [[0, 0, 0, .13, .12], [s * .5, .34, z * .5, .1, .09], [s * .96, -.2, z * .9, .07, .065], [s * 1.18, -1.08, z * 1.3, .03, .03], [s * 1.3, -1.15, z * 1.5, .008, .008]], 5, [0, 0, 1], W);
    }
  },
  bear(body, parts) {
    const fur = '#5f4034', dark = '#3a2825', pale = '#7f5846';
    // He has stood up. The weight is all in the shoulders and the arms hang to the knee.
    limb(body, fur, [[0, .6, -.3, .62, .5, dark], [0, 1.0, -.2, .84, .72], [0, 1.5, -.06, .9, .76], [0, 2.02, .04, 1.0, .74], [0, 2.36, .12, .78, .6], [0, 2.52, .2, .46, .4, dark]], 10);
    limb(body, pale, [[0, .74, .32, .44, .16], [0, 1.2, .5, .56, .2], [0, 1.72, .58, .5, .2], [0, 2.06, .56, .3, .14]], 7);
    // The hide is torn: raw stripes over chest and shoulder, a flap hanging, an old spear broken off in the back.
    for (const [x, y, z, r] of [[-.3, 1.62, .78, .5], [-.12, 1.56, .82, .5], [.06, 1.5, .81, .5]]) seam(body, x, y, z, x * .4, 1.05, r, -.08);
    seam(body, .86, 2.24, .34, .9, .9, .8, -.7); seam(body, .74, 2.36, .12, .9, .7, .9, -.9);
    plate(spun(body, -.78, 1.7, .44, -.7, .16, .2), dark, [[-.26, .3], [.24, .34], [.2, -.1], [.08, -.02], [.0, -.4], [-.1, -.06], [-.24, -.24]], .08, { bevel: .02 });
    pole(body, C.oak, [.42, 2.3, -.4], [.72, 2.94, -.82], .055, .05, 5); shard(spun(body, .72, 2.94, -.82, 0, -.5, -.4), C.rawPale, .07, .2, 4, { waist: .1 }); band(spun(body, .5, 2.46, -.51, 0, -.52, -.4), '#7a2f2b', 0, 0, 0, .08, .05, 6, { tall: 1.8 });
    hair(body, dark, Array.from({ length: 13 }, (_, i) => [jitter(i, .6), 2.52 - .1 * i, -.42 - .012 * i, .46 + .2 * wave(i), 1.0 + .08 * i, jitter(i + 7, .5)]), .16);
    for (const s of sides) hair(body, fur, Array.from({ length: 4 }, (_, i) => [s * (.72 + .06 * i), 2.42 - .12 * i, .0 - .1 * i, .36, .9, s * .9]), .14);
    const head = parts.head = joint(body, 'head', 0, 2.5, .34);
    limb(head, fur, [[0, .04, -.3, .5, .46, dark], [0, .06, .06, .58, .5], [0, -.04, .4, .4, .36], [0, -.16, .74, .25, .23, pale], [0, -.18, .92, .2, .18, pale]], 9);
    drum(spun(head, 0, -.1, .9, 0, Math.PI / 2 - .3), '#241a1c', 0, 0, 0, [[.13, 0], [.15, .06], [.07, .12]], 6, { mat: W });
    for (const s of sides) { const e = spun(head, s * .46, .34, -.1, s * .4, 0, -s * .5); drum(spun(e, 0, 0, 0, 0, Math.PI / 2), dark, 0, 0, 0, [[.2, -.06], [.24, .02], [.18, .06, '#6e4a3e']], 7); if (s > 0) block(e, fur, .12, .2, 0, .14, .12, .2, { bevel: .02 }); }
    coals(head, .27, .12, .42, .1, { yaw: .45, brow: dark }); seam(head, -.2, .16, .5, -.4, .56, .3, -.6);
    const mouth = parts.jaw = joint(head, 'jaw', 0, -.24, .26); limb(mouth, dark, [[0, 0, 0, .3, .13], [0, -.08, .34, .22, .1], [0, -.06, .6, .1, .06, pale]], 6); limb(mouth, '#8e4744', [[0, .1, .1, .16, .04], [0, .06, .5, .1, .03]], 5); for (const s of sides) { shard(group(mouth, s * .15, .0, .46), BONE, .045, .2, 4); shard(spun(head, s * .15, -.3, .72, 0, Math.PI), BONE, .05, .24, 4); }
    wear('bear', head, parts);
    for (const s of sides) {
      const a = parts[s < 0 ? 'armR' : 'armL'] = joint(body, s < 0 ? 'armR' : 'armL', s * .88, 2.1, .1);
      limb(a, fur, [[0, .16, 0, .34, .36], [s * .2, -.3, .06, .34, .34], [s * .3, -.82, .18, .3, .3, dark], [s * .28, -1.16, .34, .34, .3, dark], [s * .28, -1.36, .5, .33, .2, '#2b1f1f']], 8);
      hair(a, dark, [[s * .4, -.5, -.12, .34, 2.5, s * .4], [s * .44, -.74, -.06, .36, 2.5, s * .4], [s * .42, -.96, .02, .3, 2.4, s * .4]], .12);
      if (s < 0) { drum(spun(a, s * .29, -.78, .18, 0, .2), IRON_OLD, 0, 0, 0, [[.34, -.07], [.37, 0], [.34, .08]], 8, { mat: I, cap: false }); for (let i = 0; i < 3; i++) drum(spun(a, s * (.62 + .03 * i), -.86 - .17 * i, .2, i * 1.5, 1.2), IRON_OLD, 0, 0, 0, [[.06, -.025], [.09, 0], [.06, .025]], 6, { mat: I }); }
      for (let i = 0; i < 4; i++) claw(a, s * .28 + (i - 1.5) * .16, -1.26, .58, .42, 1, BONE);
    }
    leg(body, parts, 'legL', .44, .72, .02, .34, fur, dark, { claws: 4, splay: .06 }); leg(body, parts, 'legR', -.44, .72, .02, .34, fur, dark, { claws: 4, splay: .06 });
  },
};
export const V5_BOSSES = Object.freeze(Object.keys(BUILD));

// --- how they carry themselves ----------------------------------------------------------------------------------------------------------------------
// A pose is a few numbers; every move writes the ones it cares about and the body eases to them, so one runs into the next without a cut.
const KEYS = ['y', 'z', 'pitch', 'roll', 'yaw', 'head', 'headYaw', 'jaw', 'arm', 'armOut', 'wing', 'fold', 'sweep', 'leg', 'lift', 'curl', 'bristle', 'tail', 'squash'];
const REST = Object.fromEntries(KEYS.map(k => [k, 0]));
const WORDS = { charge: 'charge', roar: 'roar', swoop: 'swoop', burrow: 'burrow', dig: 'burrow', slam: 'slam', curl: 'roll', acid: 'acid', call: 'column', summon: 'roar', thorns: 'thorns', rain: 'quills', brace: 'roar', sprint: 'sprint' };
const beatOf = (t, f) => Math.sin(t * f);
const MOVES = {
  // The warning: two slow scrapes of one forefoot, head sinking, weight gone back. Then the run.
  charge(q, T, t) { if (T < 0) { const s = ((T % .75) + .75) % .75 / .75; q.z = -.26; q.y = -.1; q.pitch = .1; q.head = .46; q.paw = s < .3 ? s / .3 : 1 - (s - .3) / .7; q.tail = .5; } else { q.pitch = .13 + .06 * beatOf(t, 19); q.head = .42; q.y = .05 * Math.abs(beatOf(t, 19)); q.gallop = 1; } },
  ram(q, T) { if (T < 0) { const u = clamp(1 + T / .7); q.z = -.95 * out(u); q.pitch = -.06 * u; q.head = .5 * u; q.y = -.08 * u; q.paw = u < .8 ? Math.abs(Math.sin(T * 9)) * .7 : 0; } else { const hit = Math.exp(-T * 5); q.z = 1.0 * hit; q.pitch = .22 * hit; q.head = .55 - .75 * Math.exp(-T * 6) * Math.sin(Math.min(1, T * 5) * Math.PI); q.squash = .12 * hit; q.snap = T < .1; } },
  // Down on something high: wings thrown wide to brake, then shut, and the look over the shoulder.
  perch(q, T, t) { if (T < 0) { q.wing = .85 + .3 * beatOf(t, 9); q.pitch = -.42; q.leg = -.7; q.tail = -.6; } else { q.fold = out(clamp(T / .5)); q.wing = (1 - q.fold) * .8; q.pitch = -.1; q.y = -.16; q.head = -.12; q.headYaw = .75 * Math.sign(Math.sin(t * 1.15)) * Math.min(1, Math.abs(Math.sin(t * 1.15)) * 5); q.leg = -.18; } },
  swoop(q, T, t) { if (T < 0) { q.wing = 1.0 + .12 * beatOf(t, 7); q.pitch = -.5; q.jaw = .5; q.head = -.2; } else { q.sweep = 1; q.pitch = .85; q.leg = .9; q.head = -.45; } },
  // He goes in nose first; the arms never stop.
  // The sim's word is said while he is under: the blow is his coming up. He bursts out, arms thrown wide, and drops back on his feet.
  burrow(q, T, t) { if (T < 0) { q.dig = 1; q.head = .3; q.pitch = .34; q.y = -.12; } else { const up = Math.exp(-T * 3.2); q.y = .5 * up * Math.sin(Math.min(1, T * 3.4) * Math.PI); q.pitch = -.52 * up; q.head = -.5 * up; q.jaw = .7 * up; q.arm = -1.5 * up; q.armOut = .9 * up; q.snap = T < .12; } },
  tunnel(q, T, t) { q.dig = 1; q.pitch = .5; q.y = T < 0 ? -.4 : -1.35 + .12 * beatOf(t, 11); q.head = .4; },
  roll(q, T) { q.curl = 1; if (T < 0) { q.y = -.1; } else q.spin = 1; },
  thorns(q, T, t) { if (T < 0) { q.bristle = .5 + .5 * clamp(1 + T); q.y = -.16; q.head = .35; q.shiver = 1; } else { q.bristle = 1.5 * Math.exp(-T * 7) - .28 * clamp(T * 5) * clamp(1.6 - T); q.y = .18 * Math.exp(-T * 5); q.head = -.2; } },
  acid(q, T) { if (T < 0) { const u = clamp(1 + T / 1.2); q.abdomen = 1.35 * u; q.pitch = -.3 * u; q.head = .2; q.bite = .5 * u; q.y = .16 * u; } else { q.abdomen = 1.35 + .5 * Math.exp(-T * 6) - 1.85 * clamp(T * 1.6); q.pitch = -.3 * Math.exp(-T * 3); q.bite = 0; } },
  column(q, T, t) { q.pitch = -.26; q.head = -.42; q.bite = .42 + .3 * beatOf(t, 17); q.y = .1; q.feel = 1; },
  slam(q, T) { if (T < 0) { const u = out(clamp(1 + T / 1.4)); q.arm = -2.9 * u; q.armOut = .28 * u; q.pitch = -.24 * u; q.head = -.3 * u; q.jaw = .5 * u; q.y = .08 * u; } else { const hit = Math.exp(-T * 3.4); q.arm = -.95 * hit; q.armOut = -.1; q.pitch = .5 * hit; q.y = -.3 * hit; q.head = -.1; q.squash = .1 * Math.exp(-T * 9); q.snap = T < .12; } },
  roar(q, T, t) { if (T < 0) { const u = clamp(1 + T / 1.2); q.pitch = .2 * u; q.head = .4 * u; q.arm = .3 * u; q.armOut = .15; q.y = -.14 * u; q.wing = .2; } else { q.pitch = -.3; q.head = -.52; q.jaw = .85 + .07 * beatOf(t, 31); q.arm = -.5; q.armOut = .95; q.wing = .95; q.bristle = .6; q.shiver = .6; q.bite = .7; q.y = .1; } },
  sprint(q, T, t) { if (T < 0) return MOVES.roar(q, .1, t); q.pitch = .2; q.head = .16; q.y = -.06 + .07 * Math.abs(beatOf(t, 21)); q.gallop = 1; q.sweep = .55; q.jaw = .35; },
};
MOVES.quills = MOVES.thorns;
// Turned over or reeling: who lies how. The belly has to face the camera's side, or nobody reads it.
const OPEN = {
  boar: (q, t) => { q.roll = 1.5; q.y = .8; q.x = 1; q.kick = 1; q.head = -.2; q.jaw = .3; }, crowking: (q, t) => { q.roll = .5; q.pitch = -.5; q.y = -.2; q.wing = -.34 + .3 * beatOf(t, 13); q.jaw = .5; q.head = .2 * beatOf(t, 5); q.kick = .6; },
  moleking: (q, t) => { q.pitch = -.3; q.y = -.2; q.roll = .12 * beatOf(t, 4.4); q.headRoll = .34 * beatOf(t, 4.4 + .3); q.arm = -.3; q.armOut = .4; q.jaw = .3; }, hedgeking: (q, t) => { q.flip = 1; q.y = .35; q.kick = 1; q.head = -.3; },
  antking: (q, t) => { q.roll = .2 * beatOf(t, 4); q.y = -.42; q.head = .5; q.bite = .5; q.sprawl = 1; }, bear: (q, t) => { q.pitch = .34; q.y = -.52; q.roll = .1 * beatOf(t, 3.4); q.head = .4; q.arm = -.5; q.armOut = .2; q.jaw = .25; q.leg = -.8; },
};
// How far a fallen one is raised so that it lies on the ground and not in it.
const LIE = { boar: .3, crowking: .55, moleking: .7, hedgeking: .6, antking: .6, bear: .75 };
const SPIN_Y = { hedgeking: 1.0 };
export function makeBossV5(type) {
  if (!Object.hasOwn(BUILD, type)) return makeBoss(type);
  const { root, parts } = instance('boss5:' + type, () => { const root = group(), body = joint(root, 'body'), parts = { body }; BUILD[type](body, parts); bake(root, true); pack(root); return { root, parts }; });
  const rest = Object.fromEntries(Object.entries(parts).map(([n, o]) => [n, { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() }]));
  const legs = Object.keys(parts).filter(n => /^(leg|hind|foot)/.test(n)), trophy = parts.crown ?? parts.tusk, wide = type === 'crowking', six = type === 'antking';
  const now = { ...REST, x: 0, flip: 0, sprawl: 0, headRoll: 0, abdomen: 0, bite: 0 }, q = {};
  let clock = 0, stride = 0, spin = 0, fallen = 1;
  function update(dt, { speed = 0, ability = '', move, moveT, hpFrac = 1, hitT = Infinity, t, open = 0, openK, phase = 1, down } = {}) {
    clock = t ?? clock + dt;
    const word = move ?? WORDS[ability] ?? '', T = Number.isFinite(moveT) ? moveT : 0, dead = down !== undefined || hpFrac <= 0;
    for (const k in now) q[k] = 0; q.paw = q.gallop = q.dig = q.spin = q.shiver = q.kick = q.feel = 0; q.snap = false;
    if (dead) { q.jaw = .25; q.head = .2; q.kick = Math.max(0, .5 - (down ?? 9)); } else if (open > 0) (openK === 'reel' && type !== 'moleking' ? OPEN.bear : OPEN[type])(q, clock); else MOVES[word]?.(q, T, clock);
    if (phase >= 3 && !dead) { q.y -= .05; q.head += .08; }
    const ease = dt > 0 ? 1 - Math.exp(-dt * (q.snap ? 40 : 13)) : 1; for (const k in now) now[k] += (q[k] - now[k]) * ease;
    const b = parts.body, held = dead || open > 0, run = held ? 0 : clamp(speed * .8) * (q.gallop ? 2.2 : 1), breath = Math.sin(clock * (phase >= 3 ? 4.4 : 2.4));
    stride += dt * (q.gallop ? 19 : 5.6 + run * 3); const step = Math.sin(stride) * Math.min(1, run);
    // Fallen: over sideways like a felled tree, one bounce, and still.
    fallen = dead ? clamp((down ?? 9) / .62) : 0; const over = fallen ? (fallen < 1 ? fallen ** 2.2 : 1 - .07 * Math.exp(-((down ?? 9) - .62) * 6) * Math.abs(Math.sin(((down ?? 9) - .62) * 12))) : 0, shiver = q.shiver * .022 * Math.sin(clock * 61);
    b.position.set(shiver + now.x, now.y + (held ? 0 : .016 * breath + .055 * Math.abs(step) * (wide ? .4 : 1)) + over * (wide ? .32 : .42) - over * .2 + over * LIE[type], now.z);
    b.rotation.set(now.pitch * (1 - over), now.yaw, now.roll + .03 * step + .05 * Math.max(0, 1 - hitT / .16) + over * 1.42);
    b.scale.set(1 + now.squash * .6, 1 - now.squash, 1 + now.squash * .6);
    if (type === 'hedgeking') {
      spin += q.spin ? dt * 13 : (Math.round(spin / TAU) * TAU - spin) * Math.min(1, dt * 8);
      const turn = spin + now.flip * Math.PI, c = SPIN_Y.hedgeking; b.rotation.x += turn;
      // Turning about its own middle, not its feet.
      b.position.y += c - c * Math.cos(turn) - .12 * now.flip; b.position.z += -c * Math.sin(turn);
      const k = 1 + .34 * now.bristle + .05 * now.curl; parts.spines.scale.set(k, k, k);
    }
    const h = parts.head, r = rest.head; h.rotation.set(r.r.x + now.head + (held ? 0 : .03 * breath), now.headYaw + .05 * step, now.headRoll); h.position.copy(r.p);
    if (now.curl > .001) { h.position.y -= now.curl * .16; h.position.z -= now.curl * .74; h.scale.setScalar(1 - .55 * now.curl); h.rotation.x += 1.0 * now.curl; } else h.scale.setScalar(1);
    if (parts.jaw) parts.jaw.rotation.x = now.jaw + .02 * breath;
    for (const [n, s] of [['biteL', 1], ['biteR', -1]]) if (parts[n]) parts[n].rotation.y = s * (.05 + now.bite) + (q.feel ? 0 : s * .04 * breath);
    if (parts.abdomen) { parts.abdomen.rotation.x = now.abdomen + .04 * breath; parts.abdomen.rotation.y = .06 * step; }
    legs.forEach((n, i) => {
      const o = parts[n], home = rest[n], s = n.endsWith('R') ? -1 : 1, front = n.startsWith('leg'), beat = q.gallop ? (front ? step : -step) : (i % 4 === 1 || i % 4 === 2 ? -step : step);
      o.position.copy(home.p); o.scale.setScalar(1 - .9 * now.curl); if (now.curl > .001) o.position.multiplyScalar(1 - .4 * now.curl);
      let a = now.leg + beat * (six ? .28 : .6); if (q.kick) a += q.kick * .7 * Math.sin(clock * 11 + i * 1.9);
      // The pawing foot: lifted, thrown forward, dragged back.
      if (n === 'legR' && q.paw) { a += -.95 * q.paw + .3; o.position.y += .14 * Math.sin(q.paw * Math.PI); }
      o.rotation.set(a, 0, six ? s * .5 * now.sprawl + s * .12 * Math.sin(stride + i * 2.1) * Math.min(1, run) : 0);
      if (six) o.rotation.y = beat * .3;
    });
    for (const [n, s] of [['armL', 1], ['armR', -1]]) if (parts[n]) { const o = parts[n]; o.rotation.set(now.arm + (q.dig ? -.5 + .85 * Math.sin(clock * 17 + s * 1.5) : -.42 * step * s) + over * .5, 0, s * (now.armOut + .04 * breath)); }
    if (wide) for (const [n, s] of [['wingL', 1], ['wingR', -1]]) {
      const beat = held && !open ? 0 : now.fold > .5 || now.sweep > .5 ? .02 : .42 * Math.sin(clock * 5.4), f = now.fold, w = now.sweep;
      parts[n].rotation.set(-.1 * f, s * (.1 + 1.28 * f + 1.02 * w), s * (.14 + now.wing * .8 + beat * (1 - .8 * Math.min(1, Math.abs(now.wing))) - .62 * f - .1 * w - over * .7)); parts[n].scale.set(1 - .2 * f, 1, 1);
    }
    if (parts.tail) parts.tail.rotation.set(now.tail * .5 + .07 * breath, .2 * Math.sin(clock * 2.3) * (held ? 0 : 1), 0);
    trophy.scale.setScalar(dead ? .001 : 1);
  }
  update(0, { t: 0 });
  return { root, parts, update };
}
// What comes off when it is put down: it flies up from the head, bounces twice, rolls and stays. age: seconds since. toward: where +Z of the leader was.
export function makeBossTrophy(type) {
  if (!Object.hasOwn(CROWNS, type)) type = 'crowking';
  const { root, parts } = instance('trophy5:' + type, () => { const root = group(), g = joint(root, 'spin'); const k = group(g); k.scale.setScalar(1.25); CROWNS[type](k); bake(root, true); pack(root); return { root, parts: { spin: g } }; });
  const high = { bear: 3.0, moleking: 2.1, crowking: 2.6, antking: 1.9, hedgeking: 1.5, boar: 1.3 }[type], lie = { boar: .16, bear: .3 }[type] ?? .34, last = { boar: [1.3, .4, .3], moleking: [2.7, 0, .2], bear: [1.35, 0, .5] }[type] ?? [1.36, 0, .24];
  const HOPS = [[0, .62, high, .9], [.62, .42, lie, .5], [1.04, .26, lie, .18]];
  return { root, parts, update(age = 9) {
    const g = parts.spin; let y = lie, u = clamp(age / 1.3);
    for (const [from, long, start, up] of HOPS) if (age >= from && age < from + long) { const v = (age - from) / long; y = start + (lie - start) * v * v + 4 * up * v * (1 - v); }
    const w = 1 - (1 - u) ** 2; g.position.set(1.1 * w, y, .9 * w); g.rotation.set(last[0] + (1 - w) * 7.4, last[1] + (1 - w) * 3, last[2]);
  } };
}
