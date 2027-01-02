// 6.0.0 왕거미와 새끼 거미. Models of art/enemies.js (bodyRadius beside them) and the props of her show (ANIMALS.md section 3, 모습): round, violet, yellow spots, big eyes and rosy cheeks:
// nobody should mind looking at her.
import { PAL } from '../palette.js';
import { group, oval, rod, sides, TAU } from '../geo.js';
import { stamp } from '../details.js';

const FUR = '#8a66c8', PALE = '#a98be0', DARK = '#54398c', SPOT = '#ffd95e', SILK = '#fffdf4', MOUTH = '#5a2b4a';
// Her round back half, her head, her face. wide: her eyes are wide open and her mouth is a round O (she was caught).
function trunk(p, wide = false) {
  oval(p, FUR, 0, .52, -.36, .5, .46, .5, 13, 9);
  for (const [x, z, r] of [[0, -.3, .15], [-.23, -.54, .1], [.23, -.54, .1], [0, -.72, .07]]) oval(p, SPOT, x, .52 + .43 * Math.sqrt(Math.max(.2, 1 - (x / .5) ** 2 - ((z + .36) / .5) ** 2)), z, r, .055, r, 8, 4);
  oval(p, PALE, 0, .5, .21, .34, .31, .31, 11, 8);
  for (const s of sides) {
    oval(p, '#ffffff', s * .15, .6, .44, wide ? .125 : .11, wide ? .14 : .12, .07, 8, 6);
    stamp(p, PAL.eye, s * (wide ? .14 : .145), .6, .51, wide ? .045 : .07, wide ? .05 : .08, s * .2, 7);
    if (!wide) stamp(p, '#ffffff', s * .145 - .02, .63, .525, .024, .024, s * .2, 5);
    stamp(p, PAL.cheek, s * .255, .46, .425, .055, .04, s * .6, 7);
  }
  if (wide) oval(p, MOUTH, 0, .4, .48, .07, .09, .04, 8, 5);
  else { oval(p, MOUTH, 0, .42, .5, .07, .028, .025, 7, 4); for (const s of sides) oval(p, '#ffffff', s * .035, .405, .515, .018, .026, .014, 5, 3); }
}
// One leg of eight, by its root, knee and foot, with a yellow sock.
function leg(p, a, k, f) { rod(p, DARK, a, k, .055, .05, 5); rod(p, DARK, k, f, .05, .03, 5); oval(p, SPOT, f[0], f[1] + .02, f[2], .045, .04, .05, 5, 3); }
function legs(p) {
  for (const s of sides) for (let i = 0; i < 4; i++) {
    const a = -.75 + i * .5, x = Math.cos(a), z = Math.sin(a) * 1.1 + .05;
    leg(p, [s * .22, .5, z * .25 + .05], [s * (.32 + .34 * x), .84, z * .7], [s * (.42 + .62 * x), .03, z * 1.05]);
  }
}
// One of them by itself, from her middle out along +x: the layer draws eight of these when she kicks.
function one(p) { leg(p, [.16, 0, 0], [.58, .3, 0], [.98, -.3, 0]); }
function young(p) {
  oval(p, '#b79cf0', 0, .21, -.06, .19, .18, .2, 8, 5);
  oval(p, SPOT, 0, .375, -.1, .07, .03, .07, 6, 3);
  for (const s of sides) { oval(p, '#ffffff', s * .07, .27, .1, .062, .068, .04, 6, 4); stamp(p, PAL.eye, s * .065, .27, .137, .034, .04, s * .2, 6); }
  for (const s of sides) for (const z of [-.13, .04, .2]) rod(p, DARK, [s * .1, .2, z * .6], [s * .3, .01, z], .026, .016, 4);
}
// What a tangled one wears: loops of silk about a unit ball.
function wrap(p) {
  for (let k = 0; k < 4; k++) {
    const g = group(p); g.rotation.set(k * .8, k * 1.1, 0);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, b = (i + 1) / 7 * TAU; rod(g, SILK, [Math.sin(a), 0, Math.cos(a)], [Math.sin(b), 0, Math.cos(b)], .065, .065, 4); }
  }
}
// One metre of thread about its middle, along y; its loose end: a little knot.
function thread(p) { rod(p, SILK, [0, -.5, 0], [0, .5, 0], 1, 1, 5); }
function knot(p) { oval(p, SILK, 0, 0, 0, .1, .1, .1, 7, 5); for (const s of sides) rod(p, SILK, [0, 0, 0], [s * .15, -.16, .03], .03, .02, 4); }

export const SPIDER_MODELS = { spider: p => { trunk(p); legs(p); }, spiderling: young };
export const SPIDER_RADIUS = { spider: .55, spiderling: .2 };
export const SPIDER_PROPS = { spider_trunk: p => trunk(p), spider_eek: p => trunk(p, true), spider_leg: one, silk_wrap: wrap, thread, thread_knot: knot };
