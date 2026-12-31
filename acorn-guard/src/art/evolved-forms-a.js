// 5.0.0 evolved towers, first half: sling, cannon, trap, fountain. See evolved.js for the contract. Every weapon aims at +Z.
// Each form breaks the footing's outline in ONE way, and the two branches of a family break it in opposite ways (tall against wide).
import { sides, TAU, MAT, FORGE, group } from './geo.js';
import { C, lift, block, beam, drum, spool, pole, plate, limb, band, hoopUp, shard, ringOf, spun, rivets, logFoot, collar, keep, storey } from './evolved-kit.js';
const I = FORGE.iron, S = FORGE.stone, W = FORGE.gloss;

// One bow, lying flat: two limbs from the riser at (0, 0, z) out to the tips, and its string back to the nock.
function bow(p, c, { span, z = .5, rise = .02, back = .55, w = .1, d = .09, nock = -.5, tip = C.steel, mat, kick = .1 }) {
  for (const s of sides) {
    limb(p, c, [[0, 0, z, d, w], [s * span * .34, rise, z + kick, d * .95, w * .95], [s * span * .72, rise * 2, z - back * .28, d * .72, w * .8], [s * span, rise * 2.5, z - back, d * .45, w * .5]], 5, [0, 1, 0], mat);
    limb(p, tip, [[s * span * .97, rise * 2.5, z - back * .93, d * .6, w * .7], [s * span * 1.1, rise * 3, z - back * .9, d * .2, w * .3]], 4, [0, 1, 0], I);
    if (nock !== null) pole(p, C.bone, [s * span * .99, rise * 2.5, z - back], [0, .06, nock], .014, .014, 3);
  }
}
function arrow(p, x, y, z, len, r, head, mat = I, shaft = C.rawPale) {
  const g = group(p, x, y, z);
  pole(g, shaft, [0, 0, 0], [0, 0, len], r, r * .9, 5);
  spool(g, head, [0, 0, len * .94], [0, 0, len + r * 9], [[r * .8, 0], [r * 3, r * 2], [0, r * 9]], 4, { mat, foot: true });
  return g;
}

export const sling = {
  // Y: one forked trunk, barely trimmed.
  base({ base, frame, swivel, tip, parts, joint }) {
    logFoot(base); const p = frame(.2);
    drum(p, C.oak, 0, 0, 0, [[.25, 0], [.2, .12], [.17, .42]], 7);
    band(p, C.rope, 0, .3, 0, .19, .04, 7);
    const h = swivel(.4);
    limb(h, C.raw, [[0, -.05, 0, .16, .15], [0, .2, 0, .17, .15], [0, .34, 0, .2, .13]], 6);
    for (const s of sides) {
      limb(h, C.raw, [[s * .05, .22, 0, .13, .12], [s * .3, .52, -.03, .105, .1], [s * .4, .86, .02, .085, .08], [s * .36, 1.16, .06, .065, .06]], 6);
      drum(spun(h, s * .355, 1.13, .06, 0, 0, s * .1), C.rawPale, 0, 0, 0, [[.075, 0], [.06, .05]], 6);
      band(h, C.rope, s * .385, .97, .045, .085, .026, 7);
      limb(h, C.oakDark, [[s * .38, .6, -.06, .04, .04], [s * .58, .74, -.16, .015, .015]], 4);
    }
    const b = parts.band = joint(h, 'band', 0, .97, .05);
    for (const s of sides) beam(b, '#8f3d32', [s * .36, 0, 0], [s * .06, -.1, -.42], .05, .03, { bevel: .008 });
    block(b, C.oakDark, 0, -.1, -.43, .2, .15, .06, { bevel: .02 });
    drum(b, C.bronze, 0, -.18, -.36, [[.04, 0], [.1, .07], [.09, .15], [0, .2]], 6);
    tip(0, 1.0, .1);
  },
  // An upright war bow taller than the post it stands on.
  longbow({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.4, 0], [.3, .1], [.2, .16], [.17, .62], [.26, .7]], 6);
    for (const s of sides) beam(p, C.oak, [s * .5, 0, -.12], [s * .12, .6, 0], .11, .1);
    const h = swivel(.74);
    drum(h, C.iron, 0, -.06, 0, [[.24, 0], [.24, .1], [.14, .16]], 6, { mat: I });
    // Held canted, as a marksman holds it: from above the whole bow shows.
    const lean = spun(h, 0, .46, 0, 0, 0, .95), g = group(lean);
    g.rotation.z = Math.PI / 2;
    bow(g, C.rawPale, { span: 1.32, z: .6, back: .74, w: .17, d: .13, nock: null, rise: 0, tip: C.bone });
    for (const s of sides) for (const k of [.3, .62]) block(spun(g, s * 1.32 * k, .02, .68 - k * .42, s * k * .5), hue, 0, 0, 0, .13, .22, .3, { bevel: .03 });
    block(lean, C.oakDark, 0, 0, .14, .15, .17, 1.35, { bevel: .03 });
    block(lean, C.iron, 0, 0, .6, .2, .42, .16, { mat: I, bevel: .03 });
    band(lean, C.rope, 0, 0, .3, .11, .03, 6).rotation.x = Math.PI / 2;
    const b = parts.band = joint(lean, 'band', 0, 0, -.12);
    for (const s of sides) pole(b, '#f2e8d0', [0, s * 1.3, -.02], [0, 0, -.5], .022, .022, 3);
    arrow(b, .12, 0, -.5, 1.62, .042, C.steel);
    for (const s of sides) plate(spun(b, .12 + s * .05, 0, -.42, s * Math.PI / 2, 0, 0), hue, [[-.02, 0], [.26, 0], [.34, .15], [.06, .15]], .03, { bevel: .008 });
    tip(0, .52, 1.05);
  },
  // Stage 3, tall: a watch spire under one enormous lance.
  lance({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.0, h: 2.12, sides: 6, neck: .54, buttress: 3, trim: C.brass, turn: 0 }); const p = frame(2.12);
    drum(p, C.stone, 0, -.02, 0, [[.46, 0], [.34, .1, C.stoneDark], [.3, .4, C.stone], [.4, .5, C.stoneLight], [.36, .56]], 6, { mat: S });
    const h = swivel(.56), g = group(h, 0, .38, 0);
    g.rotation.x = -.1;
    drum(h, C.ironDark, 0, 0, 0, [[.32, 0], [.32, .12], [.2, .2]], 6, { mat: I });
    for (const s of sides) block(h, C.iron, s * .2, .3, 0, .09, .46, .38, { mat: I, top: [1, .5] });
    block(g, C.oakDark, 0, 0, .1, .2, .22, 1.9, { bevel: .04 });
    block(g, C.brass, 0, .13, .2, .1, .05, 1.9, { mat: I, bevel: .015 });
    // Recurved steel limbs, raked back like a stooping hawk.
    const v = group(g, 0, .02, 0);
    bow(v, C.steel, { span: .98, z: .78, back: .95, w: .16, d: .07, nock: null, rise: .1, mat: I, kick: .16, tip: C.brass });
    for (const s of sides) block(g, C.brass, s * .16, .02, .84, .14, .34, .2, { mat: I, bevel: .03 });
    const b = parts.band = joint(g, 'band', 0, .2, -.3);
    for (const s of sides) pole(b, C.bone, [s * .97, .1, .14], [0, .02, -.5], .017, .017, 3);
    // The lance itself: its fuller burns blue, from the nock to the point.
    limb(b, C.steel, [[0, .02, -.5, .045, .045], [0, .02, 1.2, .06, .06], [0, .02, 1.42, .16, .05], [0, .02, 2.25, .005, .005]], 4, [1, 0, 0], I);
    limb(b, '#bfe6ff', [[0, .06, -.4, .024, .03], [0, .075, 1.3, .032, .04], [0, .06, 2.0, .02, .03]], 4, [1, 0, 0], glow);
    for (const s of sides) plate(spun(b, s * .05, .03, -.42, s * Math.PI / 2, 0, 0), hue, [[-.02, 0], [.3, 0], [.4, .16], [.08, .16]], .03, { bevel: .008 });
    tip(0, .75, 1.9);
  },
  // A squat crossbow fed from a drum.
  repeater({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.42, 0], [.36, .12], [.2, .16], [.2, .3]], 8);
    const h = swivel(.36);
    drum(h, C.iron, 0, -.06, 0, [[.3, 0], [.3, .08], [.16, .12]], 8, { mat: I });
    block(h, C.oak, 0, .14, .08, .34, .18, 1.35, { bevel: .04 });
    bow(h, C.raw, { span: .98, z: .6, back: .5, w: .11, d: .1, nock: null });
    block(h, C.iron, 0, .16, .62, .46, .26, .16, { mat: I, bevel: .03 });
    // The magazine: a big drum on its side, bolts showing round its rim.
    const m = parts.spin = joint(h, 'spin', 0, .5, -.12);
    const d = spun(m, 0, 0, 0); d.rotation.z = Math.PI / 2;
    drum(d, C.oakDark, 0, -.2, 0, [[.1, 0], [.34, 0, C.iron], [.34, .06, C.iron], [.28, .08], [.28, .32], [.34, .34, C.iron], [.34, .4, C.iron], [.1, .4, C.iron]], 9, { mat: I });
    ringOf(9, .3, (x, z) => pole(d, C.steel, [x, -.24, z], [x, .25, z], .028, .028, 4, I));
    const b = parts.band = joint(h, 'band', 0, .27, .1);
    for (const s of sides) pole(b, C.bone, [s * .97, -.06, 0], [0, 0, -.32], .015, .015, 3);
    for (const x of [-.1, 0, .1]) arrow(b, x, 0, -.3, .95, .024, C.steel);
    tip(0, .3, .95);
  },
  // Stage 3, wide: a storm of bolts held open like a fan behind two crossed bows.
  gale({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.06, h: .56, sides: 8, neck: .86, buttress: 4, trim: C.brass, cloth: true }); const p = frame(storey(base, .56, .7, .72, { glow, lit: '#bfe6ff' }));
    drum(p, C.ironDark, 0, 0, 0, [[.62, 0], [.62, .06], [.5, .1], [.3, .14], [.3, .26]], 10, { mat: I });
    const h = swivel(.3);
    drum(h, C.iron, 0, -.05, 0, [[.4, 0], [.42, .1], [.24, .16]], 8, { mat: I });
    block(h, C.oakDark, 0, .16, .05, .44, .2, 1.2, { bevel: .05 });
    bow(h, C.oak, { span: 1.34, z: .58, back: .5, w: .13, d: .1, nock: null, tip: C.brass, kick: .14 });
    const up = group(h, 0, .24, -.12);
    bow(up, C.steel, { span: 1.05, z: .55, back: .55, w: .1, d: .07, nock: null, mat: I, tip: C.brass });
    block(h, C.brass, 0, .2, .66, .56, .34, .14, { mat: I, bevel: .04 });
    // The fan: nine bolts splayed from one hub, points out, tilted back over the crew.
    const fan = parts.fan = joint(h, 'fan', 0, .42, -.28);
    fan.rotation.x = -.62;
    plate(fan, C.oakDark, Array.from({ length: 11 }, (_, i) => { const t = -1.25 + i * .25; return [.6 * Math.sin(t), .6 * Math.cos(t)]; }).concat([[.2, -.12], [-.2, -.12]]), .09, { bevel: .02 });
    for (let i = 0; i < 9; i++) {
      const t = -1.2 + i * .3, g = spun(fan, 0, 0, 0, 0, 0, -t), long = i % 2 ? 1.05 : 1.24;
      pole(g, C.rawPale, [0, .1, .05], [0, long, .05], .026, .024, 4);
      plate(g, C.steel, [[-.085, long - .04], [0, long - .1], [.085, long - .04], [0, long + .24]], .05, { mat: I, bevel: .012 });
    }
    for (const r of [.44]) for (let i = 0; i < 8; i++) { const t = -1.05 + i * .3; block(spun(fan, r * Math.sin(t), r * Math.cos(t), .075, 0, 0, -t), '#bfe6ff', 0, 0, 0, .1, .05, .04, { mat: glow, bevel: .01 }); }
    drum(spun(fan, 0, 0, .02, 0, Math.PI / 2), C.brass, 0, 0, 0, [[.2, 0], [.2, .08], [.1, .13]], 8, { mat: I });
    const b = parts.band = joint(h, 'band', 0, .3, .1);
    for (const s of sides) pole(b, C.bone, [s * 1.33, -.08, 0], [0, 0, -.34], .016, .016, 3);
    tip(0, .42, .95);
  },
};

export const cannon = {
  // A hollowed log, bound with wet rope, in a cradle of forked sticks.
  base({ base, frame, swivel, tip }) {
    logFoot(base, { r: .7 }); const p = frame(.2);
    for (const s of sides) for (const z of [-.2, .2]) beam(p, C.oak, [s * .4, -.02, z * 1.4], [-s * .2, .62, z * 1.1], .1);
    for (const z of [-.24, .24]) for (const s of sides) limb(p, C.raw, [[s * .02, .4, z, .05, .05], [s * .42, .84, z * 1.2, .05, .05], [s * .56, 1.02, z * 1.3, .03, .03, C.rawPale]], 5);
    const h = swivel(.4), g = group(h, 0, .06, -.05);
    g.rotation.x = 1.12;
    drum(g, C.raw, 0, 0, 0, [[.16, -.5, C.rawDark], [.3, -.46, C.rawDark], [.31, -.2], [.28, .3], [.3, .62], [.23, .64, C.rawPale], [.2, .62, C.rawPale], [.18, .2, C.hollow], [0, .2, C.hollow]], 8);
    for (const y of [-.28, -.2, .06, .14, .42]) band(g, C.rope, 0, y, 0, .315, .034, 8);
    limb(g, C.oak, [[.24, .02, .12, .07, .07], [.42, .12, .2, .05, .05], [.46, .14, .22, .045, .045, C.rawPale]], 5);
    tip(0, .4, .66);
  },
  // A pot of iron staring at the sky.
  mortar({ base, frame, swivel, tip, hue }) {
    collar(base, hue, { r: .88 }); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.55, 0], [.52, .12], [.3, .14]], 8);
    const h = swivel(.18);
    for (const s of sides) block(h, C.oak, s * .5, .28, 0, .14, .62, .62, { top: [1, .5], bevel: .04 });
    for (const s of sides) drum(spun(h, s * .52, .42, 0, 0, 0, -s * Math.PI / 2), C.iron, 0, 0, 0, [[.13, 0], [.13, .1], [.06, .14]], 7, { mat: I });
    const g = group(h, 0, .42, 0); g.rotation.x = .5;
    drum(g, C.ironDark, 0, 0, 0, [[.18, -.42], [.34, -.36], [.4, -.14], [.36, .2], [.33, .52], [.4, .6, C.iron], [.46, .74, C.iron], [.4, .79, C.steel], [.29, .76, C.iron], [.27, .3, C.hollow], [0, .3, C.hollow]], 10, { mat: I });
    band(g, C.bronze, 0, -.06, 0, .405, .04, 10, { mat: I, tall: 1.3 }); band(g, C.bronze, 0, .3, 0, .36, .035, 10, { mat: I, tall: 1.3 });
    // Two splayed legs take the kick; the outline is a squat beast on its forefeet.
    for (const s of sides) {
      beam(h, C.oak, [s * .3, .5, .2], [s * .86, -.18, .5], .12, .12); block(h, C.iron, s * .87, -.2, .5, .26, .1, .26, { mat: I, bevel: .03 });
      beam(h, C.iron, [s * .34, .2, -.3], [s * .62, -.14, -.74], .09, .09, { mat: I });
    }
    tip(0, .98, .3);
  },
  // Stage 3, tall: a bombard as long as a tree, hung between two stone cheeks.
  siege({ base, frame, swivel, tip, hue, glow }) {
    keep(base, hue, { r: 1.08, h: .7, sides: 8, neck: .8, buttress: 4, rib: 1.25, trim: C.bronze }); const p = frame(.7);
    drum(p, C.ironDark, 0, 0, 0, [[.7, 0], [.68, .08], [.4, .1]], 12, { mat: I });
    const h = swivel(.1);
    for (const s of sides) {
      block(h, C.stoneDark, s * .6, .42, -.06, .24, .86, .84, { top: [.8, .46], mat: S, bevel: .05 });
      block(h, C.bronze, s * .6, .88, -.06, .28, .12, .46, { mat: I, bevel: .03 });
      drum(spun(h, s * .7, .72, -.06, 0, 0, -s * Math.PI / 2), C.bronze, 0, 0, 0, [[.17, 0], [.17, .08], [.08, .14]], 8, { mat: I });
      beam(h, C.oakDark, [s * .5, .12, -.8], [s * .5, .62, -.1], .13);
    }
    const g = group(h, 0, .72, -.06); g.rotation.x = .56;
    drum(g, C.ironDark, 0, 0, 0, [[.1, -.86], [.18, -.8, C.bronze], [.18, -.72, C.bronze], [.4, -.62], [.5, -.36], [.5, 0], [.4, .1], [.36, .9], [.4, 1.0, C.iron], [.5, 1.16, C.iron], [.52, 1.32, C.iron], [.44, 1.38, C.steel], [.34, 1.34, C.iron], [.31, .9, C.hollow], [0, .9, C.hollow]], 12, { mat: I });
    for (const [y, r] of [[-.34, .52], [.02, .51], [.42, .42], [.74, .42]]) band(g, C.bronze, 0, y, 0, r, .045, 12, { mat: I, tall: 1.4 });
    // The hoist: a mast behind the breech, its jib over the bore, and the next shell already hanging.
    beam(h, C.oakDark, [-.52, .1, -.66], [-.52, 2.36, -.5], .17, .17, { end: .8 }); beam(h, C.oakDark, [-.52, 2.2, -.62], [.12, 2.52, .52], .13, .15, { end: .8 });
    beam(h, C.oak, [-.52, 1.5, -.54], [-.24, 2.3, -.12], .09); block(h, C.iron, -.52, 2.24, -.55, .26, .2, .3, { mat: I });
    pole(h, C.steel, [.1, 2.46, .48], [.1, 2.24, .48], .02, .02, 4, I);
    drum(h, C.iron, .1, 1.82, .48, [[0, -.02], [.2, .08], [.25, .24], [.18, .38], [.08, .44, C.bronze], [.05, .46]], 8, { mat: I });
    // The bore still holds the last shot's heat; so do four vents along the breech.
    drum(g, '#ff9a52', 0, .92, 0, [[.31, 0], [.32, .16], [.0, .1]], 10, { mat: glow });
    ringOf(6, .5, (x, z, t) => block(spun(g, x, -.17, z, t), '#ff9a52', 0, 0, 0, .1, .15, .05, { mat: glow, bevel: .01 }), .3);
    tip(0, 1.92, .72);
  },
  // A bell-mouthed blunderbuss, low on its wheels.
  scatter({ base, frame, swivel, tip, hue }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.42, 0], [.36, .1], [.24, .12], [.24, .2]], 8);
    const h = swivel(.26);
    block(h, C.oak, 0, .08, -.1, .4, .18, 1.0, { bevel: .04 });
    for (const s of sides) {
      const w = spun(h, s * .3, .2, -.06, 0, 0, -s * Math.PI / 2);
      drum(w, C.oakDark, 0, 0, 0, [[.34, 0], [.34, .1], [.28, .12, C.iron], [.1, .12], [.1, .17, C.iron], [.06, .2, C.iron]], 10);
    }
    const g = group(h, 0, .3, -.1); g.rotation.x = 1.42;
    drum(g, C.iron, 0, 0, 0, [[.12, -.42], [.22, -.36], [.24, -.1], [.18, .02, C.ironDark], [.2, .42, C.ironDark], [.36, .74, C.iron], [.52, .88, C.bronze], [.5, .95, C.bronze], [.4, .9, C.ironDark], [.18, .5, C.hollow], [0, .5, C.hollow]], 11, { mat: I });
    band(g, C.bronze, 0, -.08, 0, .25, .035, 9, { mat: I, tall: 1.4 });
    band(g, C.bronze, 0, .3, 0, .22, .03, 9, { mat: I, tall: 1.4 });
    tip(0, .44, .86);
  },
  // Stage 3, wide: five bell mouths in one bank, a mane of iron quills behind them.
  shrapnel({ base, frame, swivel, tip, hue, glow }) {
    keep(base, hue, { r: 1.1, h: .46, sides: 8, neck: .92, buttress: 4, rib: 1.3, trim: C.bronze, cloth: true }); const p = frame(storey(base, .46, .78, .74, { trim: C.bronze, glow, lit: '#ff9a52' }));
    drum(p, C.ironDark, 0, 0, 0, [[.74, 0], [.72, .08], [.4, .1], [.4, .16]], 12, { mat: I });
    const h = swivel(.2);
    plate(spun(h, 0, .1, 0, 0, Math.PI / 2), C.oakDark, [[-.5, -.6], [.5, -.6], [1.0, .16], [.8, .34], [-.8, .34], [-1.0, .16]], .2, { bevel: .05 });
    for (let i = -2; i <= 2; i++) {
      const g = spun(h, i * .2, .36, -.3, i * .33, 1.42);
      const k = 1 - .05 * Math.abs(i);
      drum(g, C.ironDark, 0, 0, 0, [[.1, -.26], [.16, -.2], [.16, .1], [.14, .5], [.2, .78, C.iron], [.31, .98 * k, C.bronze], [.29, 1.05 * k, C.bronze], [.2, .98 * k, C.ironDark], [.1, .7, C.hollow], [0, .7, C.hollow]], 8, { mat: I });
      drum(g, '#ff9a52', 0, .7, 0, [[.13, 0], [.0, .05]], 7, { mat: glow });
      band(g, C.bronze, 0, .2, 0, .165, .03, 8, { mat: I, tall: 1.5 });
    }
    block(h, C.bronze, 0, .52, .08, 1.35, .14, .16, { mat: I, bevel: .04 });
    // The mane.
    for (let i = 0; i < 13; i++) {
      const t = -1.32 + i * .22, long = (i % 2 ? 1.12 : 1.66) * (1 - .4 * Math.abs(t) / 1.32);
      const g = spun(h, .34 * Math.sin(t), .3, -.36, 0, -.36, -t);
      shard(g, i % 2 ? C.iron : C.steel, .085, long, 4, { waist: .2, mat: I, turn: TAU / 8 });
    }
    drum(spun(h, 0, .26, -.42, 0, -.5), C.ironDark, 0, 0, 0, [[.52, 0], [.54, .14], [.3, .32], [0, .36]], 9, { mat: I });
    tip(0, .52, .8);
  },
};

export const trap = {
  // A bent sapling pulled down by its own noose.
  base({ base, frame, swivel, tip, parts, joint }) {
    logFoot(base); const p = frame(.2);
    drum(p, C.oak, 0, 0, 0, [[.36, 0], [.3, .16], [.27, .2, C.rawPale]], 8);
    const h = swivel(.2);
    for (const s of sides) beam(h, C.raw, [s * .28, 0, -.2], [s * .12, .42, .02], .09);
    pole(h, C.oakDark, [-.26, .4, .02], [.26, .4, .02], .055, .055, 6);
    const arm = parts.arm = joint(h, 'arm', 0, .4, .02);
    limb(arm, C.raw, [[0, -.3, -.12, .07, .07], [0, .2, .02, .08, .08], [0, .68, .16, .06, .06], [0, 1.02, .5, .045, .045], [0, .98, .86, .03, .03]], 6);
    band(arm, C.rope, 0, .16, .02, .09, .03, 6);
    pole(arm, C.rope, [0, .97, .84], [0, .62, .86], .018, .018, 4);
    hoopUp(group(arm, 0, .42, .86), C.rope, .19, .026, 9);
    drum(arm, C.stoneDark, 0, -.5, -.16, [[.1, 0], [.19, .1, C.stone], [.17, .26, C.stone], [.08, .3]], 6, { mat: S });
    tip(0, .9, .6);
  },
  // A great lever: iron fork at one end, a boulder at the other.
  flip({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.44, 0], [.36, .1], [.26, .12]], 8);
    const h = swivel(.12);
    for (const s of sides) {
      beam(h, C.oak, [s * .36, 0, -.32], [s * .2, .82, 0], .13);
      beam(h, C.oak, [s * .36, 0, .32], [s * .2, .82, 0], .13);
      block(h, C.iron, s * .2, .84, 0, .14, .22, .26, { mat: I });
    }
    pole(h, C.steel, [-.36, .86, 0], [.36, .86, 0], .055, .055, 6, I);
    const arm = parts.arm = joint(h, 'arm', 0, .86, 0);
    const g = group(arm); g.rotation.x = .5;
    block(g, C.rawPale, 0, .44, 0, .24, 1.72, .22, { top: [.74, .74], bevel: .04 });
    band(g, C.iron, 0, .1, 0, .13, .035, 4, { mat: I, turn: TAU / 8, tall: 1.6 });
    band(g, C.iron, 0, .8, 0, .12, .03, 4, { mat: I, turn: TAU / 8, tall: 1.6 });
    drum(g, C.stoneDark, 0, -.86, 0, [[.2, -.04], [.42, .12, C.stone], [.44, .38, C.stoneLight], [.3, .56, C.stoneLight], [.12, .58]], 7, { mat: S });
    // The fork that gets under a shell: a steel yoke as broad as the footing, its cloth tied under it.
    block(g, C.iron, 0, 1.24, 0, .5, .16, .24, { mat: I, bevel: .04 }); band(g, hue, 0, 1.04, 0, .17, .07, 6, { tall: 1.5 });
    for (const s of sides) limb(g, C.steel, [[s * .12, 1.24, 0, .12, .1], [s * .46, 1.4, .02, .12, .1], [s * .56, 1.72, .12, .09, .09], [s * .42, 2.06, .34, .01, .01]], 5, [1, 0, 0], I);
    tip(0, 1.7, .9);
  },
  // Stage 3, tall: a gallows of a trebuchet, claw up, its counterweight a millstone.
  upend({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.04, h: .6, sides: 4, neck: .82, buttress: 4, trim: C.brass, turn: TAU / 8 }); const p = frame(.6);
    drum(p, C.ironDark, 0, 0, 0, [[.6, 0], [.58, .08], [.34, .1]], 10, { mat: I });
    const h = swivel(.1);
    for (const s of sides) {
      beam(h, C.oakDark, [s * .5, -.02, -.5], [s * .27, 1.5, 0], .16);
      beam(h, C.oakDark, [s * .5, -.02, .5], [s * .27, 1.5, 0], .16);
      block(h, C.oak, s * .4, .6, 0, .12, .13, .66);
      block(h, C.iron, s * .27, 1.5, 0, .2, .34, .34, { mat: I, top: [.8, .7], bevel: .04 });
      shard(group(h, s * .27, 1.62, 0), C.brass, .08, .34, 4, { mat: I });
    }
    pole(h, C.steel, [-.44, 1.5, 0], [.44, 1.5, 0], .07, .07, 6, I);
    const arm = parts.arm = joint(h, 'arm', 0, 1.5, 0);
    const g = group(arm); g.rotation.x = .3;
    block(g, C.oak, 0, .3, 0, .22, 2.3, .2, { top: [.6, .6], bevel: .04 });
    for (const y of [-.35, .22, .7, 1.1]) block(g, C.iron, 0, y, 0, .27 - y * .05, .1, .25 - y * .05, { mat: I, bevel: .02 });
    const w = spun(g, -.19, -.82, 0, 0, 0, -Math.PI / 2);
    drum(w, C.stoneDark, 0, 0, 0, [[.44, 0], [.5, .04, C.stone], [.5, .34, C.stoneLight], [.44, .38, C.stoneLight], [.16, .38], [.16, .42, C.iron]], 10, { mat: S });
    for (const s of sides) { const q = spun(g, s * .2, -.82, 0, 0, 0, -s * Math.PI / 2); ringOf(5, .31, (x, z, t) => block(spun(q, x, .015, z, t), '#a5ffbe', 0, 0, 0, .06, .03, .15, { mat: glow, bevel: .008 })); }
    // The claw: three talons round a palm.
    drum(g, C.iron, 0, 1.4, 0, [[.1, 0], [.18, .1], [.14, .2]], 6, { mat: I });
    for (let i = 0; i < 3; i++) {
      const q = spun(g, 0, 1.52, 0, i * TAU / 3 + Math.PI / 3);
      limb(q, C.steel, [[0, -.04, .06, .13, .1], [0, .16, .46, .13, .11], [0, .5, .58, .1, .09], [0, .84, .3, .01, .01]], 5, [1, 0, 0], I);
      block(q, '#a5ffbe', 0, .2, .57, .06, .2, .05, { mat: glow, bevel: .012 }).rotation.x = .4;
    }
    tip(0, 2.6, .9);
  },
  // One jaw trap, and a rack of the next ones.
  carpet({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.5, 0], [.46, .1], [.3, .12]], 8);
    const h = swivel(.12);
    // The chute the traps slide down.
    block(h, C.oak, 0, .2, .16, .74, .1, 1.35, { bevel: .03 }).rotation.x = .16;
    for (const s of sides) block(h, C.oakDark, s * .38, .28, .16, .09, .2, 1.4, { bevel: .03 }).rotation.x = .16;
    for (let i = 0; i < 3; i++) jawDisc(group(h, 0, .42 + i * .17, -.42), .4 - i * .02, 9);
    for (const s of sides) beam(h, C.iron, [s * .42, .1, -.42], [s * .42, 1.02, -.42], .07, .07, { mat: I });
    const a = parts.arm = joint(h, 'arm', 0, .34, .34);
    jawDisc(spun(a, 0, 0, .1, 0, .16), .34, 9);
    tip(0, .4, .8);
  },
  // Stage 3, wide: jaws a leader could stand in, sprung open.
  mineline({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.08, h: .46, sides: 10, neck: .88, buttress: 5, trim: C.brass }); const p = frame(storey(base, .46, .7, .84, { sides: 10, glow, lit: '#a5ffbe' }));
    drum(p, C.ironDark, 0, 0, 0, [[.86, 0], [.84, .08], [.5, .1]], 12, { mat: I });
    const h = swivel(.12);
    drum(h, C.iron, 0, 0, 0, [[.42, 0], [.44, .1], [.36, .16], [.2, .18], [.2, .24, C.brass]], 10, { mat: I });
    drum(h, '#a5ffbe', 0, .22, 0, [[.17, 0], [.15, .07], [.0, .1]], 8, { mat: glow });
    pole(h, C.brass, [-1.08, .14, 0], [1.08, .14, 0], .09, .09, 6, I);
    for (const s of sides) drum(spun(h, s * 1.02, .14, 0, 0, 0, -s * Math.PI / 2), C.brass, 0, 0, 0, [[.2, 0], [.2, .12], [.1, .2]], 7, { mat: I });
    const jaw = (name, dir) => {
      const j = parts[name] = joint(h, name, 0, .16, 0);
      j.rotation.x = dir * .5;
      const outer = [], inner = [], n = 14;
      for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i * Math.PI / n; outer.push([1.04 * Math.sin(t), 1.1 * Math.cos(t)]); }
      for (let i = n; i >= 0; i--) { const t = -Math.PI / 2 + i * Math.PI / n; inner.push([.86 * Math.sin(t), .9 * Math.cos(t)]); }
      plate(j, C.steel, outer.concat(inner), .13, { mat: I, bevel: .035 });
      for (let i = 0; i < 8; i++) {
        const t = -1.32 + i * 2.64 / 7, g = spun(j, .95 * Math.sin(t), 1.0 * Math.cos(t), 0, 0, 0, -t);
        shard(g, C.bone, .09, i % 2 ? .3 : .4, 4, { mat: I, waist: .15 });
      }
    };
    jaw('jawF', 1); jaw('jawB', -1);
    tip(0, .7, .7);
  },
};
function jawDisc(g, r, teeth) {
  drum(g, C.ironDark, 0, 0, 0, [[r * .92, 0], [r, .04, C.iron], [r, .08, C.iron], [r * .7, .1], [r * .3, .11], [r * .26, .14, C.brass]], teeth, { mat: I });
  ringOf(teeth, r * .92, (x, z, t) => { const q = spun(g, x, .07, z, t, .5); shard(q, C.steel, .05, .17, 4, { mat: I, waist: .2 }); });
}

const WATER = '#5fb9cf', FOAM = '#d9f3f2', ICE = '#8fcfe6';
export const fountain = {
  // A tapped trunk and a dug-out basin.
  base({ base, frame, swivel, tip }) {
    logFoot(base, { r: .7, h: .16 }); const p = frame(.16);
    drum(p, C.oak, 0, 0, 0, [[.56, 0], [.6, .3, C.raw], [.54, .32, C.rawPale], [.5, .22, C.rawDark], [0, .22, C.rawDark]], 9);
    band(p, C.rope, 0, .14, 0, .6, .035, 9);
    drum(p, WATER, 0, .235, 0, [[.5, 0], [.3, .02], [0, .015]], 9, { mat: W });
    const h = swivel(.2);
    limb(h, C.raw, [[0, 0, -.22, .17, .15], [.02, .6, -.26, .13, .12], [-.06, 1.24, -.24, .1, .1], [-.22, 1.62, -.26, .05, .05, C.rawPale]], 7);
    limb(h, C.oak, [[-.04, .9, -.24, .06, .06], [.34, 1.3, -.28, .045, .045], [.42, 1.56, -.24, .015, .015]], 5);
    spool(h, C.rawPale, [0, .72, -.2], [0, .6, .32], [[.1, 0], [.1, .5], [.075, .52, C.hollow], [.07, .4, C.hollow]], 7);
    band(h, C.rope, 0, .7, -.22, .16, .032, 7);
    limb(h, WATER, [[0, .6, .28, .055, .05], [0, .48, .42, .06, .05], [0, .24, .48, .05, .045], [0, .06, .49, .09, .07, FOAM]], 5, [1, 0, 0], W);
    tip(0, .62, .4);
  },
  // Frost has burst the well from inside.
  frost({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue, { r: .86 }); const p = frame(.46);
    drum(p, C.stoneDark, 0, 0, 0, [[.66, 0], [.66, .16, C.stone], [.56, .18, C.stoneLight], [.52, .08], [0, .08]], 8, { mat: S, turn: TAU / 16 });
    drum(p, '#bfe6ee', 0, .1, 0, [[.54, 0], [.3, .05], [0, .04]], 8, { mat: W });
    const h = swivel(.1);
    shard(spun(h, 0, 0, -.04, .3, .04), ICE, .26, 1.34, 5, { mat: W });
    for (const [t, r, k, q] of [[.5, .34, .84, .2], [1.8, .32, .62, .17], [3.0, .34, .92, .19], [4.2, .34, .56, .16], [5.4, .32, .74, .18]])
      shard(spun(h, r * Math.sin(t), 0, r * Math.cos(t), t, .42), t > 2 && t < 4 ? '#79bcdc' : ICE, q, k, 5, { mat: W });
    for (const s of sides) limb(h, C.iron, [[s * .6, -.06, 0, .05, .05], [s * .62, .3, 0, .05, .05], [s * .3, .52, 0, .04, .04]], 4, [0, 0, 1], I);
    tip(0, 1.2, .1);
  },
  // Stage 3, tall: one glacier spire, broken rings of ice turning round it.
  glacier({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.0, h: .62, sides: 6, neck: .74, buttress: 3, trim: C.steel, turn: 0 }); const p = frame(.62);
    drum(p, C.stoneDark, 0, 0, 0, [[.62, 0], [.66, .14, C.stone], [.54, .18, C.stoneLight], [.5, .1], [0, .1]], 6, { mat: S });
    const h = swivel(.1);
    shard(spun(h, 0, 0, 0, .2, .02, -.03), ICE, .38, 2.36, 6, { mat: W, waist: .34 });
    shard(spun(h, .24, 0, .1, .9, .05, -.2), '#79bcdc', .22, 1.36, 5, { mat: W });
    shard(spun(h, -.26, 0, -.06, 2, -.02, .24), '#a7dcec', .22, 1.52, 5, { mat: W });
    shard(spun(h, .06, 0, -.28, 4, -.2, 0), '#79bcdc', .2, 1.12, 5, { mat: W });
    for (const [t, k] of [[.5, .5], [1.6, .42], [2.6, .56], [3.7, .4], [4.8, .54], [5.8, .44]]) shard(spun(h, .42 * Math.sin(t), -.02, .42 * Math.cos(t), t, .8), '#b9e4ee', .12, k, 4, { mat: W });
    // The frozen heart shows through one split in the spire.
    for (const [x, y, k, q] of [[.0, .5, .52, .2], [.02, .98, .5, .14]]) shard(spun(h, x, y, .2 - y * .06, 0, -.02), '#c9fbff', q * .62, k, 4, { mat: glow, waist: .5, flat: 1.1 });
    const spin = parts.spin = joint(h, 'spin', 0, 1.12, 0);
    ringOf(3, .74, (x, z, t, i) => { const q = spun(spin, x, i * .16 - .16, z, t, 0, .16); limb(q, '#c4ebf3', [[-.36, .1, -.12, .02, .02], [-.16, .02, .02, .08, .07], [.16, -.02, .02, .08, .07], [.36, .06, -.12, .02, .02]], 4, [0, 1, 0], W); });
    tip(0, 1.9, .2);
  },
  // A wheel that throws water flat.
  torrent({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.stoneDark, 0, 0, 0, [[.5, 0], [.46, .12, C.stone], [.32, .16]], 8, { mat: S });
    const h = swivel(.16);
    // Barrel pump and its brass mouth.
    const g = group(h, 0, .36, 0); g.rotation.x = 1.36;
    drum(g, C.oak, 0, 0, 0, [[.2, -.5], [.3, -.46], [.34, -.1], [.3, .26], [.2, .34, C.iron], [.17, .7, C.iron], [.25, .8, C.brass], [.25, .9, C.brass], [.17, .92, C.brass], [.15, .7, WATER], [0, .7, WATER]], 9, { mat: I });
    for (const y of [-.34, -.02, .2]) band(g, C.iron, 0, y, 0, .335 - Math.abs(y + .08) * .12, .03, 9, { mat: I, tall: 1.5 });
    for (const s of sides) block(h, C.oakDark, s * .3, .14, 0, .12, .42, .5, { top: [1, .6] });
    // The paddle wheel at its side.
    const w = parts.wheel = joint(h, 'wheel', -.52, .46, -.1), q = group(w); q.rotation.y = Math.PI / 2;
    hoopUp(q, C.oakDark, .5, .05, 12, undefined, .08);
    for (let i = 0; i < 8; i++) { const a = spun(q, 0, 0, 0, 0, 0, i * TAU / 8); block(a, C.raw, 0, .3, 0, .055, .5, .055, { bevel: .01 }); block(a, C.rawPale, 0, .56, 0, .05, .2, .26, { bevel: .015 }); }
    drum(spun(w, .1, 0, 0, 0, 0, Math.PI / 2), C.iron, 0, 0, 0, [[.1, 0], [.12, .06], [.12, .2], [.06, .24]], 7, { mat: I });
    tip(0, .56, .92);
  },
  // Stage 3, wide: a dam in the shape of the wave it lets go.
  surge({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.1, h: .46, sides: 8, neck: .92, buttress: 4, trim: C.steel }); const p = frame(storey(base, .46, .76, .56, { trim: C.steel, glow, lit: '#c9fbff' }));
    drum(p, C.stoneDark, 0, 0, 0, [[.84, 0], [.86, .1, C.stone], [.76, .12, C.stoneLight], [.72, .06], [0, .06]], 10, { mat: S });
    drum(p, WATER, 0, .07, 0, [[.74, 0], [.4, .03], [0, .02]], 10, { mat: W });
    const h = swivel(.1);
    // Two breakers thrown apart by one gate: each a curl standing on edge, a smaller one breaking in front of it, foam along the lip.
    const curl = [[.02, 0], [.06, .5], [.2, .96], [.5, 1.3], [.9, 1.38], [1.24, 1.18], [1.38, .86], [1.24, .62], [1.02, .66], [1.06, .88], [.9, 1.02], [.7, .92], [.6, .64], [.66, .32], [.84, 0]];
    const lip = [[.02, .5], [.16, .99], [.48, 1.35], [.91, 1.44], [1.29, 1.21], [1.45, .85], [1.24, .55], [1.2, .78], [1.22, .9], [1.1, 1.08], [.86, 1.22], [.56, 1.14], [.32, .86], [.2, .5]];
    for (const s of sides) for (const [z, k, tall, c, yaw] of [[-.24, 1.06, 1.12, '#3b87a2', .1], [.2, .7, .74, WATER, .3]]) {
      const g = spun(h, 0, .02, z, -s * yaw), way = q => q.map(([x, y]) => [s * x * k, y * tall]);
      plate(g, c, way(curl), .42 * k, { mat: W, bevel: .06, worn: 1.2 });
      plate(g, FOAM, way(lip), .5 * k, { mat: W, bevel: .03, worn: 1 });
    }
    for (const s of sides) for (const [x, y, z, r] of [[1.5, .5, -.1, .07], [1.18, .34, .3, .055], [1.62, .92, -.2, .05]]) drum(h, FOAM, s * x, y, z, [[0, -r], [r, 0], [0, r]], 5, { mat: W });
    // The gate that parted them, its slit lit from below.
    block(h, C.stone, 0, .74, -.1, .4, 1.54, .7, { mat: S, top: [.62, .7], bevel: .05 });
    block(h, C.stoneLight, 0, 1.56, -.1, .4, .14, .6, { mat: S, bevel: .04 });
    shard(group(h, 0, 1.62, -.1), C.steel, .14, .66, 4, { mat: I, waist: .2 });
    block(h, '#c9fbff', 0, .56, .25, .13, .84, .06, { mat: glow, bevel: .015 }).rotation.x = -.07;
    tip(0, .7, .7);
  },
};
