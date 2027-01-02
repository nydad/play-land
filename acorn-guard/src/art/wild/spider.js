// 6.0.0 왕거미와 새끼 거미. Models of art/enemies.js (bodyRadius beside them) and the props of her show. First bodies (ANIMALS.md section 3, 모습): round, violet, yellow spots, a friendly
// face: nobody should mind looking at her.
import { group, oval, rod, sides, TAU } from '../geo.js';
import { face } from '../details.js';

const FUR = '#7c5ab8', DARK = '#4c3580', SPOT = '#ffd95e', SILK = '#fffdf4';
// ball: her legs drawn in (she swings on the thread).
function big(p, ball = false) {
  oval(p, FUR, 0, .5, -.34, .46, .42, .48, 12, 8);
  for (const [x, z, r] of [[0, -.3, .15], [-.2, -.5, .09], [.2, -.5, .09]]) oval(p, SPOT, x, .5 + .4 * (r > .1 ? 1 : .82), z, r, .05, r, 8, 4);
  oval(p, FUR, 0, .45, .2, .3, .27, .28, 10, 7);
  face(p, .12, .5, .43, .085);
  for (const s of sides) oval(p, '#ffffff', s * .06, .3, .46, .035, .055, .03, 5, 3);
  for (const s of sides) for (let i = 0; i < 4; i++) {
    const a = -.75 + i * .5, x = Math.cos(a), z = Math.sin(a) * 1.1 + .05;
    if (ball) { rod(p, DARK, [s * .2, .5, z * .3], [s * .42, .2, z * .55], .05, .04, 5); continue; }
    rod(p, DARK, [s * .2, .5, z * .25 + .05], [s * (.32 + .34 * x), .82, z * .7], .055, .05, 5);
    rod(p, DARK, [s * (.32 + .34 * x), .82, z * .7], [s * (.42 + .62 * x), .03, z * 1.05], .05, .025, 5);
  }
}
function young(p) {
  oval(p, '#9a7ad0', 0, .2, -.06, .17, .16, .18, 7, 4);
  oval(p, SPOT, 0, .34, -.1, .06, .03, .06, 5, 3);
  face(p, .06, .24, .1, .035);
  for (const s of sides) for (const z of [-.12, .04, .18]) rod(p, DARK, [s * .1, .2, z * .6], [s * .27, .01, z], .022, .012, 4);
}
// What a tangled one wears: three loops of silk about a unit ball.
function wrap(p) {
  for (let k = 0; k < 3; k++) {
    const g = group(p); g.rotation.set(k * .9, k * 1.1, 0);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, b = (i + 1) / 9 * TAU; rod(g, SILK, [Math.sin(a), 0, Math.cos(a)], [Math.sin(b), 0, Math.cos(b)], .05, .05, 4); }
  }
}
// One metre of thread, from the origin up.
function thread(p) { rod(p, SILK, [0, 0, 0], [0, 1, 0], .032, .032, 5); }

export const SPIDER_MODELS = { spider: p => big(p), spiderling: young };
export const SPIDER_RADIUS = { spider: .55, spiderling: .2 };
export const SPIDER_PROPS = { spider_ball: p => big(p, true), silk_wrap: wrap, thread };
