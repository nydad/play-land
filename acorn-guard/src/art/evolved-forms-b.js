// 5.0.0 evolved towers, second half: hive, shroom, mirror, dandelion, scarecrow. See evolved.js for the contract. Every weapon aims at +Z.
import { sides, TAU, FORGE, group } from './geo.js';
import { C, lift, block, beam, drum, spool, pole, plate, limb, band, hoopUp, shard, ringOf, spun, logFoot, collar, keep, storey } from './evolved-kit.js';
const I = FORGE.iron, S = FORGE.stone, W = FORGE.gloss;

const COMB = '#d99a33', COMB_DARK = '#9b6322', PAPER = '#a08468', PAPER_DARK = '#6e5444';
// A hexagonal cell bank: an upright prism with a sunk mouth.
function cell(p, c, x, y, z, r, h, inner, mat = W) {
  return drum(p, c, x, y, z, [[r, 0], [r, h - r * .16], [r * .9, h, lift(c, 1.25)], [r * .66, h, lift(c, 1.25)], [r * .56, h - r * .4, inner], [0, h - r * .4, inner]], 6, { mat });
}
export const hive = {
  // A straw skep on a cut stump.
  base({ base, frame, swivel, tip }) {
    logFoot(base); const p = frame(.2);
    drum(p, C.oak, 0, 0, 0, [[.4, 0], [.32, .1], [.34, .24], [.3, .27, C.rawPale]], 8);
    for (const s of sides) limb(p, C.raw, [[s * .5, -.02, -.3, .06, .06], [s * .56, .6, -.3, .05, .05], [s * .3, 1.12, -.2, .045, .045], [0, 1.3, -.1, .04, .04]], 5);
    band(p, C.rope, 0, 1.28, -.1, .07, .03, 6);
    const h = swivel(.28);
    const rows = [[.36, 0], [.44, .12], [.45, .28], [.41, .44], [.33, .6], [.21, .73], [.08, .8]];
    for (let i = 0; i < 6; i++) drum(h, i % 2 ? '#b98a42' : C.straw, 0, rows[i][1], 0, [[rows[i][0] * .94, 0], [rows[i][0] * 1.03, .05], [rows[i][0] * .98, .125], [rows[i + 1][0] * .9, .14]], 10);
    pole(h, C.rope, [0, .82, 0], [0, 1.0, -.1], .025, .025, 4);
    drum(spun(h, 0, .2, .4, 0, Math.PI / 2), C.oakDark, 0, 0, 0, [[.15, 0], [.13, .06], [.09, .06], [.08, .02, C.hollow]], 7);
    tip(0, .24, .5);
  },
  // The comb has outgrown its skep and gone up.
  queen({ base, frame, swivel, tip, hue }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.52, 0], [.5, .1], [.3, .12]], 6);
    const h = swivel(.12);
    cell(h, COMB, 0, 0, -.04, .3, 1.78, '#6b3a12');
    cell(h, COMB_DARK, -.42, 0, .1, .23, .78, '#5a2f10');
    cell(h, '#e0ab49', .42, 0, .1, .23, 1.2, '#6b3a12');
    cell(h, COMB_DARK, .02, 0, .42, .22, .5, '#5a2f10');
    for (const y of [.3, .92]) band(h, C.iron, 0, y, -.04, .3, .03, 6, { mat: I, tall: 1.4 });
    drum(spun(h, 0, .84, .22, 0, Math.PI / 2), C.oakDark, 0, 0, 0, [[.13, 0], [.12, .05], [.07, .05], [.06, .01, C.hollow]], 6);
    limb(h, '#f0b33c', [[.42, 1.0, .3, .06, .04], [.42, .74, .345, .05, .04], [.42, .56, .33, .02, .02]], 5, [1, 0, 0], W);
    tip(0, .84, .5);
  },
  // Stage 3, wide: a city of combs on spreading arms, every mouth lit.
  legion({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.06, h: .5, sides: 6, neck: .88, buttress: 6, trim: C.brass, cloth: true }); const p = frame(storey(base, .5, .72, .62, { sides: 6, glow, lit: '#ffd27a' }));
    drum(p, C.oakDark, 0, 0, 0, [[.7, 0], [.66, .1], [.4, .13]], 6);
    const h = swivel(.12), lit = '#ffd27a';
    const comb = (x, y, z, r, k, c, light = true) => {
      cell(h, c, x, y, z, r, k, '#5a2f10');
      if (light) drum(h, lit, x, y + k - r * .38, z, [[r * .54, 0], [0, .02]], 6, { mat: glow });
    };
    comb(0, 0, -.1, .38, 1.7, COMB); comb(-.26, 0, -.5, .26, 1.2, '#e0ab49'); comb(.27, 0, -.5, .24, .9, COMB_DARK); band(h, C.brass, 0, .72, -.1, .36, .035, 6, { mat: I, tall: 1.4 });
    comb(-.5, .02, .24, .27, .62, COMB_DARK, false); comb(.5, .02, .24, .27, .7, COMB_DARK, false); comb(0, .02, .5, .25, .4, '#e0ab49', false);
    for (const s of sides) {
      // Two boughs reach out, a hanging comb under each, an open one on top.
      limb(h, C.oakDark, [[s * .2, .3, -.3, .13, .13], [s * .62, .74, -.34, .11, .11], [s * 1.02, .96, -.2, .08, .08], [s * 1.3, 1.22, -.06, .04, .04]], 6);
      limb(h, C.oakDark, [[s * .62, .72, -.34, .07, .07], [s * .74, 1.2, -.44, .035, .035]], 5);
      comb(s * 1.02, .94, -.18, .25, .38, COMB); comb(s * .66, 1.06, -.42, .2, .46, '#e0ab49');
      drum(h, COMB_DARK, s * 1.02, .36, -.18, [[.05, 0], [.18, .16], [.24, .36, COMB], [.22, .56, COMB_DARK]], 6, { mat: W });
    }
    const spin = parts.spin = joint(h, 'spin', 0, 1.9, -.1);
    ringOf(4, .62, (x, z, t, i) => { const g = spun(spin, x, .12 * (i % 2), z, t + Math.PI / 2); drum(g, '#3b2a1c', 0, 0, 0, [[.02, -.1], [.06, -.04, '#f0b33c'], [.06, .03], [.0, .1]], 5).rotation.x = Math.PI / 2; for (const s of sides) block(g, C.bone, s * .09, .05, 0, .13, .012, .07, { bevel: .004 }).rotation.z = s * .4; });
    tip(0, 1.0, .5);
  },
  // Chewed paper drawn down to a point.
  hornet({ base, frame, swivel, tip, hue }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.4, 0], [.34, .08], [.2, .1]], 7);
    limb(p, C.oakDark, [[-.1, 0, -.42, .13, .13], [-.2, .72, -.48, .1, .1], [-.1, 1.42, -.34, .08, .08], [.06, 1.66, .02, .055, .055], [.12, 1.62, .3, .02, .02]], 6);
    limb(p, C.oakDark, [[-.15, 1.2, -.42, .05, .05], [-.42, 1.5, -.5, .015, .015]], 4);
    const h = swivel(.3);
    // An inverted teardrop, banded like a wasp.
    drum(h, PAPER, 0, 0, 0, [[0, -.06, '#3a2a26'], [.1, .14, '#3a2a26'], [.22, .34, PAPER_DARK], [.3, .4, PAPER], [.36, .62, '#c9803a'], [.42, .68, PAPER], [.42, .9, PAPER_DARK], [.36, .98, '#c9803a'], [.26, 1.16, PAPER], [.08, 1.26, PAPER_DARK]], 9);
    for (let i = 0; i < 7; i++) { const t = i * TAU / 7 + .3; shard(spun(h, .37 * Math.sin(t), .72, .37 * Math.cos(t), t, 1.9), C.bone, .06, .32, 4, { waist: .15 }); }
    drum(spun(h, 0, .56, .3, 0, 1.4), C.hollow, 0, 0, 0, [[.13, 0], [.11, .08, PAPER_DARK], [.07, .06], [0, 0]], 7);
    tip(0, .56, .46);
  },
  // Stage 3, tall: the nest has grown a sting and holds it over the road.
  venom({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: .98, h: .72, sides: 7, neck: .72, buttress: 0, trim: C.bronze }); const p = frame(.72);
    ringOf(7, .6, (x, z, t) => limb(spun(p, x, -.6, z, t), '#4d3a3a', [[0, 0, .14, .1, .09], [0, .42, .1, .08, .07], [0, .8, -.04, .05, .05], [0, 1.0, .06, .01, .01]], 4));
    drum(p, '#4d3a3a', 0, 0, 0, [[.5, 0], [.46, .1], [.3, .13]], 7);
    const h = swivel(.1);
    drum(h, PAPER, 0, 0, 0, [[.34, 0], [.46, .16, '#c9803a'], [.5, .3, PAPER], [.5, .52, PAPER_DARK], [.44, .6, '#c9803a'], [.42, .8, PAPER], [.3, .98, PAPER_DARK], [.2, 1.06, PAPER]], 9);
    for (let i = 0; i < 11; i++) { const t = i * TAU / 11, y = .4 + .06 * (i % 2); block(spun(h, .48 * Math.sin(t), y, .48 * Math.cos(t), t), '#ffc46a', 0, 0, 0, .06, .15, .06, { mat: glow, bevel: .03 }); }
    // The tail: plated segments rising from the back and hooking forward.
    const tail = parts.tail = joint(h, 'tail', 0, .7, -.18);
    const at = [[.08, 0, 0, .25], [-.3, .3, -.2, .24], [-.62, .74, -.2, .22], [-.66, 1.24, -.06, .2], [-.36, 1.6, .16, .18], [.04, 1.62, .36, .15]];
    for (let i = 0; i < 5; i++) {
      const A = at[i], B = at[i + 1];
      const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
      spool(tail, i % 2 ? '#33272b' : '#c9803a', A.slice(0, 3), B.slice(0, 3), [[A[3] * .7, -.05], [A[3] * 1.12, len * .3], [A[3], len * .82], [A[3] * .7, len * 1.05]], 6, { mat: W });
    }
    drum(spun(tail, .14, 1.5, .44, 0, .3, .5), '#ffc46a', 0, 0, 0, [[.12, -.22], [.27, -.06], [.27, .1], [.13, .22]], 6, { mat: glow });
    limb(tail, '#33272b', [[.2, 1.38, .5, .15, .14], [.36, 1.1, .58, .11, .11], [.42, .8, .62, .07, .07], [.36, .42, .66, .006, .006, C.bone]], 6, [1, 0, 0], W);
    tip(.36, 1.2, .66);
  },
};

const CAP = '#7a6c98', CAP_DARK = '#5a506f', GILL = '#c9a9b8', STEM = '#cdbb9e';
// A hard-edged cap: skirt, gills, and a crown drawn in.
const FOLD = '#cdb9dd';
function cap(p, x, y, z, r, h, c = CAP, { sides: n = 9, lean = [0, 0], tip = .12 } = {}) {
  const g = spun(p, x, y, z, .3, lean[0], lean[1]);
  drum(g, c, 0, 0, 0, [[r * .2, .05 * h, GILL], [r * .84, -.04 * h, GILL], [r, -.1 * h, lift(c, 1.35)], [r * .98, .06 * h, lift(c, 1.35)], [r * .74, .42 * h, c], [r * .4, .74 * h, c], [r * tip, h, lift(c, 1.2)]], n, { mat: W });
  // Three pale folds down the cap where the old one had white spots (docs/V5-DIRECTION.md E11).
  for (let i = 0; i < 3; i++) limb(spun(g, 0, 0, 0, .5 + i * TAU / 3 + r), FOLD, [[0, .8 * h, r * .36, r * .03, r * .03], [0, .47 * h, r * .74, r * .075, r * .05], [0, .1 * h, r * .99, r * .05, r * .04]], 4);
  return g;
}
export const shroom = {
  // One tall ink-cap, sparks caught under its skirt, on a split log.
  base({ base, frame, swivel, tip }) {
    logFoot(base, { r: .66 }); const p = frame(.2);
    drum(p, C.rawDark, 0, 0, 0, [[.4, 0], [.34, .1], [.32, .22], [.26, .25, C.raw]], 8);
    const h = swivel(.2);
    limb(h, STEM, [[0, 0, 0, .19, .18], [.06, .4, 0, .12, .11], [.0, .84, 0, .09, .09], [-.06, 1.1, 0, .11, .1]], 7);
    cap(h, -.06, 1.0, 0, .42, .6, CAP, { lean: [.04, .1], tip: .05 });
    limb(h, STEM, [[.2, -.02, .16, .08, .08], [.46, .3, .2, .05, .05], [.52, .5, .2, .055, .055]], 6);
    cap(h, .53, .44, .2, .24, .26, CAP_DARK, { sides: 7, lean: [.1, -.2] });
    for (const y of [.12, .2]) band(h, C.rope, .03, y, 0, .17, .028, 7);
    tip(0, 1.35, .1);
  },
  // Shelf upon shelf, broad as an anvil cloud.
  storm({ base, frame, swivel, tip, hue }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.rawDark, 0, 0, 0, [[.46, 0], [.38, .1], [.26, .12]], 8);
    const h = swivel(.1);
    limb(h, STEM, [[0, 0, 0, .22, .2], [.05, .5, 0, .16, .15], [0, .95, 0, .13, .12]], 7);
    band(h, C.iron, .02, .2, 0, .21, .035, 7, { mat: I, tall: 1.6 });
    // An anvil cloud in three decks, each pushed out past the one above.
    cap(h, .06, 1.12, -.06, .66, .3, CAP, { sides: 10, tip: .3 });
    limb(h, STEM, [[0, .42, 0, .08, .08], [-.5, .66, .06, .06, .06]], 5); cap(h, -.56, .66, .08, .5, .2, CAP_DARK, { sides: 9, tip: .3, lean: [.06, .14] });
    limb(h, STEM, [[0, .2, 0, .08, .08], [.5, .36, .2, .06, .06]], 5); cap(h, .6, .36, .24, .44, .18, CAP_DARK, { sides: 9, tip: .3, lean: [.06, -.14] });
    for (const [x, y, z, k] of [[-.2, 1.3, .14, .4], [.2, 1.36, .02, .62], [.44, 1.26, -.2, .36], [-.74, .8, .1, .4], [.74, .48, .3, .34]]) shard(spun(h, x, y, z, 0, .1, -x * .2), C.copper, .05, k, 4, { mat: I });
    tip(0, 1.3, 0);
  },
  // Stage 3, tall: a pagoda of caps skewered on a forked rod.
  skybolt({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: .94, h: .7, sides: 8, neck: .7, buttress: 4, trim: C.copper }); const p = frame(.7);
    drum(p, C.rawDark, 0, 0, 0, [[.52, 0], [.42, .1], [.26, .13]], 8);
    const h = swivel(.1);
    limb(h, STEM, [[0, 0, 0, .23, .21], [.04, .6, 0, .15, .14], [0, 1.6, 0, .1, .1]], 7);
    cap(h, 0, .34, 0, .68, .3, CAP_DARK, { sides: 9, tip: .22 }); cap(h, .02, 1.3, 0, .4, .3, CAP, { sides: 9, tip: .22 });
    for (let i = 0; i < 4; i++) band(h, C.copper, .02, .74 + i * .12, 0, .2 - i * .012, .035, 8, { mat: I, turn: i * .4 });
    for (const [y, r] of [[.3, .5], [1.26, .3]]) ringOf(6, r, (x, z, t) => drum(h, '#d9b0ff', x, y - .1, z, [[.0, -.05], [.05, .02], [.0, .1]], 5, { mat: glow }), .3);
    pole(h, C.copper, [0, 1.75, 0], [0, 2.1, 0], .055, .045, 6, I);
    // The fork: a bolt that has already struck and stayed.
    const fork = group(h, 0, 2.04, 0); fork.scale.setScalar(1.4); fork.rotation.x = -.42;
    plate(fork, C.brass, [[-.06, -.06], [.06, -.06], [.09, .12], [.36, .2], [.3, .38], [.44, .42], [.34, .78], [.3, .5], [.17, .46], [.2, .32], [.07, .28], [.07, .62], [0, 1.02], [-.07, .62], [-.07, .28], [-.2, .32], [-.17, .46], [-.3, .5], [-.34, .78], [-.44, .42], [-.3, .38], [-.36, .2], [-.09, .12]], .1, { mat: I, bevel: .02 });
    drum(fork, '#d9b0ff', 0, .08, .04, [[.0, -.2], [.2, 0], [.0, .22]], 6, { mat: glow });
    tip(0, 2.9, -.1);
  },
  // A cap wound with copper, holding one charge.
  coil({ base, frame, swivel, tip, hue }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.ironDark, 0, 0, 0, [[.46, 0], [.44, .1], [.28, .12]], 8, { mat: I });
    const h = swivel(.1);
    limb(h, STEM, [[0, 0, 0, .19, .19], [0, .8, 0, .15, .15]], 8);
    for (let i = 0; i < 6; i++) band(h, C.copper, 0, .1 + i * .115, 0, .3 - i * .012, .05, 10, { mat: I, turn: i * .3 });
    cap(h, 0, .82, 0, .5, .2, CAP, { tip: .4 });
    drum(h, C.copper, 0, 1.08, 0, [[.17, 0], [.17, .06], [.07, .1], [.06, .24]], 8, { mat: I });
    drum(h, C.steel, 0, 1.24, 0, [[.06, 0], [.24, .1], [.31, .27], [.25, .44], [.07, .54]], 9, { mat: I });
    for (const s of sides) limb(h, C.copper, [[s * .28, .06, 0, .05, .05], [s * .62, .5, 0, .045, .045], [s * .6, 1.1, 0, .035, .035], [s * .42, 1.42, 0, .01, .01]], 4, [0, 0, 1], I);
    tip(0, 1.52, 0);
  },
  // Stage 3, wide: a caged charge between four leaning pylons.
  overload({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.08, h: .5, sides: 8, neck: .9, buttress: 0, trim: C.copper }); const p = frame(storey(base, .5, .56, .84, { trim: C.copper, glow, lit: '#d9b0ff' }));
    // Pylons stand on the footing, not the head: horns bent back outward, a coil on each.
    ringOf(4, .84, (x, z, t) => {
      const g = spun(p, x, -1.08, z, t);
      block(g, C.stoneDark, 0, .24, .1, .36, .52, .4, { mat: S, top: [.8, .7], bevel: .05 });
      limb(g, C.ironDark, [[0, .36, .1, .13, .13], [0, 1.1, .24, .12, .12], [0, 1.86, .22, .1, .1], [0, 2.52, .04, .07, .07], [0, 3.02, -.36, .015, .015, C.copper]], 5, [1, 0, 0], I);
      for (let i = 0; i < 4; i++) { const q = spun(g, 0, 1.24 + i * .16, .235, 0, .05 - .04 * i); band(q, C.copper, 0, 0, 0, .18 - .008 * i, .042, 8, { mat: I }); }
    }, TAU / 8);
    drum(p, C.ironDark, 0, 0, 0, [[.62, 0], [.6, .08], [.36, .12]], 10, { mat: I });
    const h = swivel(.1);
    drum(h, C.copper, 0, 0, 0, [[.34, 0], [.36, .08], [.2, .14], [.16, .34], [.24, .42]], 9, { mat: I });
    cap(h, 0, .4, 0, .66, .24, CAP, { sides: 10, tip: .4 });
    const spin = parts.spin = joint(h, 'spin', 0, .98, 0);
    drum(spin, '#d9b0ff', 0, 0, 0, [[0, -.3], [.24, -.2], [.32, 0], [.24, .2], [0, .3]], 8, { mat: glow });
    for (let i = 0; i < 2; i++) { const q = spun(spin, 0, 0, 0, i * Math.PI / 2, .5 - i); hoopUp(q, C.copper, .46, .045, 12, I); }
    tip(0, .98, .1);
  },
};

const GLASS = '#b9d3da', SILVER = '#dfe9ea';
export const mirror = {
  // A beaten bronze dish wedged in a fork.
  base({ base, frame, swivel, tip }) {
    logFoot(base, { r: .64 }); const p = frame(.2);
    drum(p, C.oak, 0, 0, 0, [[.24, 0], [.17, .1], [.14, .42]], 7); band(p, C.rope, 0, .34, 0, .16, .04, 7);
    for (let i = 0; i < 3; i++) { const t = i * TAU / 3 + .5; beam(p, C.raw, [.42 * Math.sin(t), 0, .42 * Math.cos(t)], [.06 * Math.sin(t), .34, .06 * Math.cos(t)], .08); }
    const h = swivel(.42);
    for (const s of sides) limb(h, C.raw, [[s * .04, -.04, -.06, .08, .08], [s * .36, .2, -.06, .07, .07], [s * .56, .6, -.04, .055, .055], [s * .74, 1.12, -.08, .02, .02]], 6);
    const g = spun(h, 0, .74, .02, 0, Math.PI / 2 - .3);
    drum(g, C.bronze, 0, -.06, 0, [[.32, 0], [.51, .05], [.52, .1, C.bronze], [.44, .12, '#e0a860'], [.2, .07, '#f0c98a'], [0, .05, '#f0c98a']], 11, { mat: I });
    for (const s of sides) band(h, C.rope, s * .55, .62, .0, .07, .03, 6);
    tip(0, .78, .2);
  },
  // A burning-glass on a swung arm.
  lens({ base, frame, swivel, tip, hue }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.4, 0], [.34, .1], [.18, .14], [.16, .46], [.22, .5, C.iron]], 7);
    const h = swivel(.52);
    for (const s of sides) limb(h, C.iron, [[0, -.02, 0, .1, .1], [s * .5, .08, 0, .09, .09], [s * .78, .6, 0, .07, .07], [s * .92, 1.16, -.1, .015, .015]], 4, [0, 0, 1], I);
    const g = spun(h, 0, .68, 0, 0, -.2);
    hoopUp(g, C.brass, .56, .075, 14, I, .12);
    drum(spun(g, 0, 0, -.03, 0, Math.PI / 2), GLASS, 0, 0, 0, [[.52, -.04], [.34, .1, SILVER], [0, .16, SILVER]], 12, { mat: W });
    drum(spun(g, 0, 0, .03, 0, -Math.PI / 2), GLASS, 0, 0, 0, [[.52, -.04], [.3, .05], [0, .07]], 12, { mat: W });
    // A second, small glass held out in front.
    for (const s of sides) pole(g, C.brass, [s * .4, -.38, .06], [s * .13, -.05, .62], .03, .025, 5, I);
    hoopUp(group(g, 0, 0, .64), C.brass, .17, .045, 9, I);
    drum(spun(g, 0, 0, .62, 0, Math.PI / 2), SILVER, 0, 0, 0, [[.15, 0], [0, .06]], 9, { mat: W });
    tip(0, .7, .8);
  },
  // Stage 3, tall: a sun nailed to a mast, its spear pointing where it looks.
  sunlance({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: .94, h: .95, sides: 8, neck: .58, buttress: 4, trim: C.brass, turn: null }); const p = frame(.95);
    drum(p, C.stone, 0, -.02, 0, [[.44, 0], [.3, .1, C.stoneDark], [.26, .34, C.stone], [.34, .42, C.stoneLight]], 8, { mat: S });
    const h = swivel(.42);
    drum(h, C.brass, 0, 0, 0, [[.28, 0], [.28, .08], [.14, .14], [.12, .5]], 8, { mat: I });
    const g = spun(h, 0, 1.02, 0, 0, -.16);
    // Rays: long, short, long. The uprights run longest so the crown reads as a spire.
    const spin = parts.sun = joint(g, 'sun', 0, 0, -.06), outline = [];
    for (let i = 0; i < 32; i++) { const t = i * TAU / 32, k = i % 4 === 0 ? (i % 16 === 0 ? 1.2 : i % 8 === 0 ? 1.0 : .88) : i % 4 === 2 ? .74 : .54; outline.push([k * Math.sin(t), k * Math.cos(t)]); }
    plate(spin, C.brass, outline, .09, { mat: I, bevel: .02 });
    drum(spun(g, 0, 0, -.04, 0, Math.PI / 2), C.bronze, 0, 0, 0, [[.56, 0], [.56, .12, C.brass], [.48, .16, C.brass], [.42, .1, '#ffe39a'], [0, .06, '#ffe39a']], 12, { mat: I });
    drum(spun(g, 0, 0, .06, 0, Math.PI / 2), '#ffe9a8', 0, 0, 0, [[.42, 0], [.22, .06], [0, .09]], 12, { mat: glow });
    for (let i = 0; i < 3; i++) { const t = i * TAU / 3 + Math.PI; pole(g, C.brass, [.46 * Math.sin(t), .46 * Math.cos(t), .06], [.08 * Math.sin(t), .08 * Math.cos(t), .7], .03, .025, 4, I); }
    drum(spun(g, 0, 0, .62, 0, Math.PI / 2), C.steel, 0, 0, 0, [[.12, 0], [.16, .06], [.1, .16], [.06, .5], [0, .74]], 6, { mat: I });
    tip(0, 1.12, 1.3);
  },
  // Three plain glasses round one wedge of crystal.
  prism({ base, frame, swivel, tip, hue }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.46, 0], [.4, .1], [.24, .13], [.2, .26, C.iron]], 6);
    const h = swivel(.26);
    // One upright wedge of crystal, an edge to the front, shod in iron; three small glasses stand off it on arms.
    drum(h, C.iron, 0, -.02, 0, [[.34, 0], [.42, .1], [.46, .26, C.brass], [.4, .3]], 3, { mat: I, foot: true });
    drum(h, GLASS, 0, .16, 0, [[.36, 0], [.4, .1], [.36, .92], [.33, 1.0, SILVER], [0, 1.46, '#ffffff']], 3, { mat: W });
    band(h, C.brass, 0, .9, 0, .38, .04, 3, { mat: I, tall: 1.5 });
    for (const [t, y, r] of [[-1.05, .62, .27], [1.05, .62, .27], [Math.PI, .8, .2]]) {
      const x = Math.sin(t), z = Math.cos(t);
      limb(h, C.iron, [[x * .2, .06, z * .2, .06, .06], [x * .6, .16, z * .6, .055, .055], [x * .8, y - r * .8, z * .8, .04, .04]], 4, [0, 1, 0], I);
      const g = spun(h, x * .8, y, z * .8, t * .45, -.3);
      hoopUp(g, C.brass, r, .05, 10, I); drum(spun(g, 0, 0, -.02, 0, Math.PI / 2), SILVER, 0, 0, 0, [[r * .92, 0], [0, .06]], 10, { mat: W });
    }
    tip(0, .56, .4);
  },
  // Stage 3, wide: a crystal hung in a yoke, three wings of coloured glass each side.
  spectrum({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.04, h: .54, sides: 6, neck: .84, buttress: 6, trim: C.brass, cloth: true }); const p = frame(storey(base, .54, .68, .84, { sides: 6, glow, lit: '#ffe9a8' }));
    drum(p, C.stoneDark, 0, 0, 0, [[.56, 0], [.44, .12, C.stone], [.24, .16], [.2, .3, C.brass]], 6, { mat: S });
    const h = swivel(.3);
    drum(h, C.brass, 0, -.04, 0, [[.26, 0], [.26, .08], [.12, .14]], 6, { mat: I });
    for (const s of sides) limb(h, C.brass, [[0, .02, -.12, .1, .09], [s * .4, .1, -.16, .09, .08], [s * .84, .36, -.2, .07, .07], [s * 1.02, .8, -.2, .025, .025]], 5, [0, 0, 1], I);
    const panes = ['#8f5a58', '#a9805c', '#b5a878', '#7f9a86', '#6f93a6', '#7c738f'];
    let k = 0;
    for (const s of sides) for (let i = 0; i < 3; i++) {
      const x = .4 + i * .3, y = .12 + i * i * .1, g = spun(h, s * x, y, -.17, -s * .16, -.2, -s * (.18 + i * .25)), len = 1.6 - i * .2;
      plate(g, panes[s < 0 ? 2 - i : 3 + i], [[-.1, .02], [.1, .02], [.2, len * .66], [0, len], [-.2, len * .66]], .11, { mat: W, bevel: .028, worn: 1.5 });
      block(g, C.brass, 0, .02, 0, .26, .1, .14, { mat: I, bevel: .02 });
      k++;
    }
    const spin = parts.spin = joint(h, 'spin', 0, 1.0, .02);
    drum(spin, SILVER, 0, 0, 0, [[0, -.7], [.32, -.08], [.32, .12, '#ffffff'], [0, .86, '#cfe6ee']], 6, { mat: W });
    drum(spin, '#ffe9a8', 0, 0, 0, [[.335, -.06], [.335, .1]], 6, { mat: glow, cap: false });
    for (const s of sides) limb(h, C.brass, [[s * .16, .06, .02, .05, .05], [s * .38, .4, .02, .045, .045], [s * .33, .86, .02, .02, .02]], 4, [0, 0, 1], I);
    tip(0, .9, .3);
  },
};

const FLUFF = '#efe6d0', GOLDEN = Math.PI * (3 - Math.sqrt(5));
// The seed globe, sterner than the old one: short iron-dark ribs, each with one flat-cut plume.
function seeds(p, r, count, { plume = FLUFF, core = '#8b6a3c', big = .23, coreR = .4, mat, coreMat } = {}) {
  drum(p, core, 0, 0, 0, [[0, -r * coreR], [r * coreR * .8, -r * coreR * .5], [r * coreR, 0], [r * coreR * .8, r * coreR * .5], [0, r * coreR]], 7, { mat: coreMat });
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count, w = Math.sqrt(1 - y * y), t = i * GOLDEN, d = [w * Math.cos(t), y, w * Math.sin(t)];
    pole(p, C.rawPale, d.map(v => v * r * coreR * .9), d.map(v => v * r * .8), .014, .012, 3);
    spool(p, plume, d.map(v => v * r * .74), d, [[.012, 0], [r * big, r * .2], [r * big * .74, r * .3], [0, r * .22]], 5, { mat });
  }
}
function petal(p, c, len, w, curl, mat = W) {
  return limb(p, c, [[0, 0, 0, w * .35, .035], [0, len * .4, .1 + curl * .1, w, .045, lift(c, 1.08)], [0, len * .78, .16 + curl * .6, w * .8, .035, lift(c, 1.16)], [0, len, .16 + curl * 1.2, .02, .012, lift(c, .8)]], 4, [1, 0, 0], mat);
}
export const dandelion = {
  // One seed head tied to a stake.
  base({ base, frame, swivel, tip, parts, joint }) {
    logFoot(base, { r: .62 }); const p = frame(.2);
    drum(p, C.rawDark, 0, 0, 0, [[.34, 0], [.3, .18, C.oak], [.24, .2, C.rawPale]], 8);
    for (let i = 0; i < 5; i++) { const t = i * TAU / 5 + .5; limb(spun(p, .16 * Math.sin(t), .16, .16 * Math.cos(t), t), '#5f7a3c', [[0, 0, 0, .05, .02], [0, .16, .24, .09, .025], [0, .06, .56, .008, .008]], 4); }
    pole(p, C.raw, [.14, .1, -.1], [.12, 1.0, -.12], .05, .045, 5);
    const h = swivel(.18), stem = parts.stem = joint(h, 'stem');
    limb(stem, '#6f8a45', [[0, 0, 0, .06, .06], [.03, .45, -.03, .05, .05], [0, .86, 0, .045, .045]], 5);
    band(stem, C.rope, .05, .66, -.05, .09, .026, 6);
    const g = parts.globe = joint(stem, 'globe', 0, 1.16, 0);
    seeds(g, .4, 22);
    tip(0, 1.16, .3);
  },
  // A battery of launching tubes, loaded.
  skyburst({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.5, 0], [.46, .1], [.3, .12]], 7);
    const h = swivel(.12), stem = parts.stem = joint(h, 'stem');
    const tube = (x, z, r, k, load) => {
      const g = spun(stem, x, 0, z, 0, z * .3, -x * .3);
      drum(g, C.oak, 0, 0, 0, [[r * .9, 0], [r, .06], [r * .9, k - .12], [r * 1.12, k - .1, C.iron], [r * 1.12, k, C.iron], [r * .8, k, C.steel], [r * .7, k - .2, C.hollow], [0, k - .2, C.hollow]], 8);
      band(g, C.iron, 0, k * .4, 0, r * 1.0, .028, 8, { mat: I, tall: 1.5 });
      if (load) { const q = parts[load] = joint(g, load, 0, k + .12, 0); seeds(q, r * 1.35, 14, { big: .27 }); }
    };
    tube(0, -.16, .25, 1.02, 'globe'); tube(-.33, .16, .18, .66, 'globe2'); tube(.33, .16, .18, .66, 'globe3');
    tip(0, 1.2, .1);
  },
  // Stage 3, tall: one bloom on a stone stalk, open to the sky, about to fall.
  petalfall({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: .92, h: 1.02, sides: 7, neck: .62, buttress: 0, trim: C.brass });
    ringOf(7, .78, (x, z, t) => petal(spun(base, x, .02, z, t, .18), '#5f7a3c', .72, .19, .25));
    const p = frame(1.02);
    const h = swivel(0), stem = parts.stem = joint(h, 'stem');
    limb(stem, '#6b7f4a', [[0, -.04, 0, .28, .28], [.02, .3, 0, .16, .16], [-.03, .78, 0, .13, .13], [0, 1.16, 0, .2, .2]], 7);
    for (const [y, t, k] of [[.36, 1.1, .5], [.62, 4.1, .42]]) petal(spun(stem, 0, y, 0, t, .9), '#5f7a3c', k, .11, .2);
    band(stem, C.brass, 0, 1.12, 0, .2, .04, 7, { mat: I, tall: 1.4 });
    const g = parts.globe = joint(stem, 'globe', 0, 1.2, 0);
    for (let i = 0; i < 8; i++) petal(spun(g, 0, 0, 0, i * TAU / 8, .84), i % 2 ? '#d9bf86' : '#e6d3a0', .86, .19, .3);
    for (let i = 0; i < 8; i++) petal(spun(g, 0, .02, 0, (i + .5) * TAU / 8, .3), i % 2 ? '#efe3c0' : '#e6d3a0', .84, .16, .1);
    const heart = group(g, 0, .42, 0);
    drum(heart, '#fff2cf', 0, 0, 0, [[0, -.24], [.17, -.1], [.2, .06], [.12, .22], [0, .3]], 8, { mat: glow });
    ringOf(6, .13, (x, z, t) => { const q = spun(heart, x, .1, z, t, .3); pole(q, C.rawPale, [0, 0, 0], [0, .5, 0], .014, .012, 3); spool(q, FLUFF, [0, .46, 0], [0, 1, 0], [[.012, 0], [.1, .1], [.07, .15], [0, .1]], 5); });
    tip(0, 1.9, .1);
  },
  // A net on a hoop, cocked on a pole.
  net({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.4, 0], [.34, .1], [.18, .12], [.16, .3]], 7);
    const h = swivel(.3), stem = parts.stem = joint(h, 'stem');
    block(stem, C.oak, 0, .04, 0, .2, .18, .6, { bevel: .04 });
    drum(stem, C.stoneDark, 0, -.1, -.46, [[.1, 0], [.18, .08, C.stone], [.16, .24, C.stone], [.08, .28]], 6, { mat: S });
    limb(stem, C.raw, [[0, .06, -.5, .06, .06], [0, .3, .1, .065, .065], [0, .72, .42, .05, .05]], 5);
    const g = parts.globe = joint(stem, 'globe', 0, 1.06, .56);
    const q = spun(g, 0, 0, 0, 0, -.5);
    hoopUp(q, C.steel, .66, .085, 13, I); hoopUp(group(q, 0, 0, -.04), hue, .62, .05, 13);
    web(q, .63, 8, [.36, .7], .36, '#e9dcb8', .024);
    ringOf(8, .68, (x, y, t) => { const m = spun(q, x, y, 0, 0, 0, -t); drum(m, C.stoneLight, 0, .06, 0, [[.03, 0], [.06, .05], [.03, .1]], 5, { mat: S }); });
    tip(0, 1.1, .6);
  },
  // Stage 3, wide: a web spread on five masts, one bright knot in the middle.
  dragnet({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.0, h: .5, sides: 5, neck: .84, buttress: 5, trim: C.brass }); const p = frame(storey(base, .5, .6, .9, { sides: 5, glow, lit: '#fff2cf' }));
    drum(p, C.oakDark, 0, 0, 0, [[.5, 0], [.42, .1], [.24, .13]], 5);
    const h = swivel(.1), stem = parts.stem = joint(h, 'stem');
    drum(stem, C.oak, 0, -.02, 0, [[.2, 0], [.14, .16], [.12, .62], [.2, .7, C.brass]], 6);
    const g = parts.globe = joint(stem, 'globe', 0, .7, 0), n = 5, R = 1.36;
    // The masts lean out like the ribs of a wrecked hull.
    ringOf(n, 1, (x, z, t) => {
      const q = spun(g, 0, 0, 0, t);
      limb(q, C.oakDark, [[0, -.02, .1, .09, .08], [0, .18, .56, .075, .07], [0, .52, 1.04, .06, .055], [0, 1.0, R, .035, .035]], 5);
      block(q, C.brass, 0, .19, .58, .19, .12, .1, { mat: I, bevel: .02 });
      shard(spun(q, 0, .96, R - .01, 0, .3), C.steel, .06, .34, 4, { mat: I });
    });
    const rim = [.26, .52, .78, 1], pt = (k, i) => { const t = i * TAU / (n * 2), odd = i % 2, r = R * k * (odd ? .8 : 1), y = .98 * k ** 1.7 - (odd ? .1 * k : 0); return [r * Math.sin(t), y, r * Math.cos(t)]; };
    for (let i = 0; i < n * 2; i++) {
      if (i % 2) for (let k = 0; k < 3; k++) pole(g, C.rope, pt(rim[k], i), pt(rim[k + 1], i), .013, .013, 3);
      for (const k of rim) pole(g, C.rope, pt(k, i), pt(k, (i + 1) % (n * 2)), k === 1 ? .022 : .014, k === 1 ? .022 : .014, 3);
    }
    for (let i = 1; i < n * 2; i += 2) { const [x, y, z] = pt(1, i); drum(g, C.stoneLight, x, y - .16, z, [[.03, 0], [.08, .06], [.07, .13], [.02, .18]], 5, { mat: S }); }
    drum(g, '#fff2cf', 0, .2, 0, [[0, -.2], [.18, 0], [0, .26]], 6, { mat: glow });
    tip(0, 1.1, .1);
  },
};
function web(p, r, n, rings, depth, c, w = .012) {
  const pt = (k, i) => { const t = i * TAU / n; return [r * k * Math.sin(t), r * k * Math.cos(t), -depth * (1 - k * k)]; };
  for (let i = 0; i < n; i++) {
    pole(p, c, pt(1, i), pt(rings[0], i), w, w, 3); pole(p, c, pt(rings[0], i), [0, 0, -depth], w, w, 3);
    for (const k of rings) pole(p, c, pt(k, i), pt(k, i + 1), w, w, 3);
  }
}

// Ragged straw or cloth hung round a waist: a skirt of points.
function skirt(p, c, y, r0, r1, h, n, { mat, jag = .3, dark = .6 } = {}) {
  ringOf(n, 1, (x, z, t, i) => {
    const g = spun(p, 0, y, 0, t), w = TAU / n * .62, len = h * (i % 2 ? 1 : 1 - jag);
    limb(g, i % 2 ? c : lift(c, .82), [[0, 0, r0, r0 * w, .05], [0, -len * .6, r0 + (r1 - r0) * .62, (r0 + (r1 - r0) * .6) * w, .045], [0, -len, r1, .03, .02, lift(c, dark)]], 4, [1, 0, 0], mat);
  });
}
// A wide-brimmed hat with nothing under it but shadow.
function hat(p, x, y, z, r, c, trim, { peak = .5, lean = 0 } = {}) {
  const g = spun(p, x, y, z, 0, .06, lean);
  drum(g, c, 0, 0, 0, [[r * .5, -.02, lift(c, .4)], [r, -.07, lift(c, .4)], [r * 1.02, -.02, lift(c, 1.2)], [r * .52, .1], [r * .44, .12 + peak * .3, trim], [r * .4, .14 + peak * .32], [r * .14, .1 + peak]], 9);
  return g;
}
export const scarecrow = {
  // Two sticks, a coat nobody claimed, and a hat.
  base({ base, frame, swivel, tip, parts, joint }) {
    logFoot(base, { r: .62 }); const p = frame(.2);
    drum(p, C.rawDark, 0, 0, 0, [[.26, 0], [.2, .1], [.12, .12]], 7);
    const h = swivel(.08), b = parts.body = joint(h, 'body');
    pole(b, C.raw, [0, 0, 0], [.02, 1.2, 0], .065, .055, 6);
    for (const s of sides) {
      const arm = parts[s < 0 ? 'armL' : 'armR'] = joint(b, s < 0 ? 'armL' : 'armR', 0, .86, 0);
      pole(arm, C.raw, [0, 0, 0], [s * .72, .06, 0], .05, .04, 5);
      for (let i = 0; i < 4; i++) limb(arm, i % 2 ? C.straw : '#b98a42', [[s * (.3 + i * .13), .06, 0, .06, .05], [s * (.32 + i * .13), -.16, .02, .05, .04], [s * (.36 + i * .12), -.36 - .06 * (i % 2), .03, .008, .008]], 4);
    }
    skirt(b, '#6b5a45', .92, .15, .34, .74, 9); skirt(b, C.straw, .96, .12, .24, .3, 9, { jag: .4 });
    band(b, C.rope, 0, .9, 0, .16, .035, 8);
    hat(b, .02, 1.12, 0, .38, '#a5793f', '#6b3a2c', { peak: .36, lean: .08 });
    tip(0, 1.1, .2);
  },
  // A warden in a dead knight's shoulders.
  sentinel({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.36, 0], [.3, .1], [.16, .12]], 7);
    const h = swivel(.1), b = parts.body = joint(h, 'body');
    pole(b, C.oakDark, [0, 0, 0], [0, 1.3, 0], .08, .07, 6);
    skirt(b, '#5a4a3c', .98, .24, .44, .9, 10, { jag: .22 }); skirt(b, C.straw, 1.0, .2, .32, .34, 10, { jag: .4 });
    drum(b, C.iron, 0, .84, 0, [[.2, 0], [.3, .12], [.32, .26], [.16, .36]], 7, { mat: I });
    warden(b, joint, parts, { hue, y: 1.08, span: .4 });
    // Round shield on one arm, a bill hook on the other.
    drum(spun(parts.armL, -.52, -.24, .16, 0, Math.PI / 2), C.oak, 0, 0, 0, [[.34, 0], [.36, .05, C.iron], [.3, .08, C.iron], [.12, .1], [.1, .16, C.iron], [0, .2, C.steel]], 9, { mat: I });
    halberd(spun(parts.armR, .6, -.96, .1), 1.84, true);
    hat(b, 0, 1.3, 0, .36, '#4d4238', hue, { peak: .3 });
    tip(0, 1.3, .3);
  },
  // Stage 3, wide: two wardens back to back, blades crossed over them.
  twin({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.02, h: .5, sides: 8, neck: .88, buttress: 4, trim: C.brass, cloth: true }); const p = frame(storey(base, .5, .7, .43, { glow, lit: '#ffe0a0', waist: .86 }));
    drum(p, C.stoneDark, 0, 0, 0, [[.6, 0], [.52, .1, C.stone], [.3, .13]], 8, { mat: S });
    const h = swivel(.1), b = parts.body = joint(h, 'body'), q = parts.twin = joint(h, 'twin');
    const figure = (g, s) => {
      const f = spun(g, s * .46, 0, 0, s * .35, 0, -s * .06);
      pole(f, C.oakDark, [0, 0, 0], [0, 1.3, 0], .07, .06, 5);
      skirt(f, s < 0 ? '#5a4a3c' : '#4a4550', 1.0, .22, .42, .96, 8, { jag: .2 });
      skirt(f, C.straw, 1.02, .2, .3, .3, 8, { jag: .4 });
      drum(f, C.iron, 0, .86, 0, [[.2, 0], [.3, .12], [.32, .26], [.15, .36]], 7, { mat: I });
      for (const t of sides) limb(f, C.steel, [[t * .2, 1.2, 0, .13, .1], [t * .42, 1.2, 0, .14, .12], [t * .58, 1.04, 0, .04, .05]], 5, [0, 0, 1], I);
      hat(f, 0, 1.3, 0, .36, '#4d4238', hue, { peak: .44 });
      // Each holds the other's side: the shafts cross behind them, the blades stand clear outside.
      halberd(spun(g, -s * .4, .04, -.34, 0, -.04, -s * .58), 2.86, true, s);
    };
    figure(b, -1); figure(q, 1);
    // One watch-light between them.
    beam(h, C.oakDark, [0, 0, .42], [0, .5, .42], .1); block(h, C.brass, 0, .53, .42, .26, .07, .26, { mat: I, bevel: .02 });
    drum(h, '#ffe0a0', 0, .57, .42, [[.1, 0], [.14, .1], [.13, .26], [.07, .32]], 6, { mat: glow });
    drum(h, C.brass, 0, .87, .42, [[.19, 0], [.18, .04], [.04, .16]], 6, { mat: I });
    tip(0, 1.5, .3);
  },
  // A gate hung with tubes.
  chime({ base, frame, swivel, tip, hue, parts, joint }) {
    collar(base, hue); const p = frame(.46);
    drum(p, C.oakDark, 0, 0, 0, [[.5, 0], [.44, .08], [.2, .1]], 8);
    const h = swivel(.08), b = parts.body = joint(h, 'body');
    for (const s of sides) { beam(b, C.oak, [s * .56, 0, 0], [s * .48, 1.2, 0], .13); block(b, C.iron, s * .55, .1, 0, .2, .16, .2, { mat: I }); }
    limb(b, C.oakDark, [[-.92, 1.36, 0, .07, .06], [-.5, 1.22, 0, .1, .09], [0, 1.18, 0, .1, .09], [.5, 1.22, 0, .1, .09], [.92, 1.36, 0, .07, .06]], 5, [0, 1, 0]);
    block(b, C.oak, 0, .96, 0, 1.12, .09, .1);
    const c = parts.chimes = joint(b, 'chimes', 0, .94, 0);
    for (let i = 0; i < 5; i++) { const x = (i - 2) * .19, k = [.42, .56, .7, .52, .38][i]; pole(c, C.rope, [x, 0, 0], [x, -.1, 0], .01, .01, 3); spool(c, i % 2 ? '#d8ad5c' : '#e6c27a', [x, -.1, 0], [x, -.1 - k, 0], [[.07, 0], [.085, .05, C.bronze], [.07, .08], [.075, k]], 6, { mat: I, foot: true }); }
    tip(0, .9, .2);
  },
  // Stage 3, tall: a bell under a horned roof.
  belfry({ base, frame, swivel, tip, hue, glow, parts, joint }) {
    keep(base, hue, { r: 1.0, h: 1.1, sides: 4, neck: .74, buttress: 4, trim: C.brass, turn: TAU / 8, cloth: true }); const p = frame(1.1);
    const h = swivel(0), b = parts.body = joint(h, 'body');
    // Two great ribs lean together, cross, and end in horns; the bell hangs where they cross.
    for (const x of sides) {
      block(b, C.stoneDark, x * .62, .14, -.04, .36, .34, .46, { mat: S, bevel: .05, top: [.8, .8] });
      limb(b, C.oakDark, [[x * .6, .1, -.04, .14, .15], [x * .82, .72, -.08, .13, .14], [x * .66, 1.34, -.08, .115, .125], [x * .14, 1.82, -.05, .1, .11], [-x * .3, 2.14, -.02, .075, .08], [-x * .56, 2.62, .02, .012, .012]], 6, [0, 0, 1]);
      for (const [px, py, r] of [[.83, .74, .16], [.62, 1.38, .145]]) band(spun(b, x * px, py, -.08, 0, 0, x * (py > 1 ? .5 : -.02)), C.brass, 0, 0, 0, r, .035, 6, { mat: I, tall: 1.4 });
    }
    drum(spun(b, 0, 1.92, .08, 0, Math.PI / 2), C.brass, 0, 0, 0, [[.17, 0], [.17, .08], [.08, .14]], 8, { mat: I });
    const c = parts.chimes = joint(b, 'chimes', 0, 1.72, .06);
    drum(c, C.brass, 0, -1.2, 0, [[.36, .12, C.hollow], [.44, 0, C.bronze], [.5, .03], [.47, .13], [.35, .3], [.3, .62], [.2, .8], [.08, .86], [.06, 1.16]], 11, { mat: I });
    band(c, C.bronze, 0, -.88, 0, .37, .035, 11, { mat: I }); band(c, C.bronze, 0, -.62, 0, .325, .03, 11, { mat: I });
    ringOf(9, .352, (x, z, t) => block(spun(c, x, -.75, z, t), '#ffe0a0', 0, 0, 0, .045, .17, .05, { mat: glow, bevel: .015 }), TAU / 10);
    drum(c, C.ironDark, 0, -1.36, 0, [[0, -.02], [.11, .06], [.09, .16], [.03, .3]], 7, { mat: I });
    tip(0, 1.0, .4);
  },
};
function warden(b, joint, parts, { hue, y, span }) {
  for (const s of sides) {
    const name = s < 0 ? 'armL' : 'armR', arm = parts[name] = joint(b, name, 0, y, 0);
    limb(arm, C.steel, [[s * .12, .1, 0, .12, .1], [s * span, .12, 0, .17, .15], [s * (span + .2), -.04, 0, .05, .07]], 5, [0, 0, 1], I);
    limb(arm, C.straw, [[s * (span + .04), .02, 0, .07, .07], [s * (span + .14), -.3, .1, .06, .06], [s * (span + .12), -.42, .12, .02, .02]], 5);
  }
}
function halberd(g, h, long = false, face = 1) {
  pole(g, C.oakDark, [0, 0, 0], [0, h, 0], .035, .03, 5);
  plate(spun(g, 0, h - .34, 0, face < 0 ? Math.PI : 0), C.steel, long ? [[.02, -.1], [.3, -.2], [.4, .04], [.3, .26], [.02, .14], [-.02, .14], [-.24, .06], [-.02, -.04]] : [[.02, -.06], [.22, -.14], [.3, .04], [.22, .2], [.02, .12], [-.16, .05], [-.02, -.02]], .06, { mat: I, bevel: .018 });
  shard(group(g, 0, h - .12, 0), C.steel, .055, .42, 4, { mat: I, waist: .2 });
}
