// 6.0.0 호박 멘 개미 떼: the three balls, each a unit sphere about the origin (the view scales it to row.r and turns it as it rolls), the pieces they break into, and the ant
// that stands on top and calls the step (ANIMALS.md section 1, 모습).
import { group, oval, rod, leaf, sweep, sides, TAU } from '../geo.js';

const at = (a, y, r) => [r * Math.sqrt(Math.max(0, 1 - y * y)) * Math.sin(a), r * y, r * Math.sqrt(Math.max(0, 1 - y * y)) * Math.cos(a)];
// Ten fat ribs, two oranges in turn, so its turning is seen from thirty metres; a bent stem and one leaf.
function pumpkin(p) {
  oval(p, '#d9641c', 0, 0, 0, .8, .8, .8, 10, 6);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, rib = group(p);
    rib.rotation.y = a;
    oval(rib, i % 2 ? '#ffa238' : '#ee7a1e', 0, 0, .5, .3, .86, .5, 8, 7);
  }
  sweep(p, '#6c8f3a', [[0, .74, 0, .2, .18], [.03, .98, 0, .13, .12], [.18, 1.18, .02, .1, .09], [.3, 1.2, .03, .03, .03]], 6);
  leaf(p, '#7fb04a', .12, .86, .1, .62, .24, -1.1);
}
// Packed snow: a white ball with flatter blue-white lumps and two twigs it has picked up, so that it is seen to roll.
function snow(p) {
  oval(p, '#f7fbff', 0, 0, 0, 1, 1, 1, 14, 10);
  for (let i = 0; i < 14; i++) oval(p, i % 2 ? '#c9dcf0' : '#ffffff', ...at(i * 2.39996, -.9 + i * .135, .88), .26, .22, .26, 6, 4);
  rod(p, '#8a5a33', at(.4, .5, .9), at(.7, .62, 1.3), .05, .03, 5);
  rod(p, '#8a5a33', at(3.4, -.3, .9), at(3.1, -.2, 1.28), .05, .03, 5);
  oval(p, '#d9641c', ...at(2, .3, .96), .16, .12, .16, 6, 4);
}
// A watermelon: dark and light green bands from pole to pole.
function melon(p) {
  oval(p, '#54b457', 0, 0, 0, .97, .97, .97, 14, 10);
  for (let i = 0; i < 8; i++) { const g = group(p); g.rotation.y = i / 8 * TAU; oval(g, '#1f6a3a', 0, 0, .5, .15, .95, .52, 5, 7); }
  rod(p, '#8a9a44', [0, .93, 0], [.05, 1.18, .04], .08, .05, 5);
}
// A piece of shell, curved, its inside up; about a metre across at scale 1.
const shard = (skin, flesh, seed) => p => {
  sweep(p, skin, [[-.5, .1, 0, .06, .05], [-.25, -.04, 0, .28, .09], [.05, -.08, 0, .34, .1], [.32, -.02, 0, .24, .09], [.5, .12, 0, .05, .05]], 7, [0, 0, 1]);
  oval(p, flesh, 0, .02, 0, .36, .07, .24, 8, 4);
  if (seed) for (let i = 0; i < 4; i++) oval(p, seed, -.2 + .13 * i, .1, .1 * (i % 2 ? 1 : -1), .05, .025, .03, 5, 3);
};
// The caller: a small ant on its hind legs, cheeks puffed, a leaf for a baton.
function caller(p) {
  const C = '#8f2f22', D = '#5e1d1a';
  for (const s of sides) { rod(p, D, [s * .1, .22, 0], [s * .15, 0, .05], .045, .05, 5); rod(p, D, [s * .15, .46, .03], [s * .36, .72, .1], .035, .03, 5); }
  oval(p, C, 0, .28, -.04, .19, .22, .18, 8, 6);
  oval(p, C, 0, .47, 0, .14, .13, .13, 8, 5);
  const head = group(p, 0, .74, .03);
  oval(head, '#a8402c', 0, 0, 0, .25, .22, .22, 10, 7);
  for (const s of sides) {
    oval(head, '#ffffff', s * .1, .05, .17, .085, .1, .05, 8, 5); oval(head, '#2a1a22', s * .095, .045, .21, .042, .058, .03, 6, 4);
    oval(head, '#ff9b7d', s * .18, -.06, .12, .05, .035, .04, 6, 4);
    rod(head, D, [s * .08, .18, .02], [s * .2, .4, .08], .022, .018, 4); oval(head, D, s * .2, .41, .08, .04, .04, .04, 5, 4);
  }
  oval(head, '#4a1214', 0, -.08, .2, .055, .05, .03, 6, 4);
  // (From above his cap is what is seen of him.)
  oval(head, '#6fae3c', 0, .15, -.03, .3, .1, .28, 10, 5); leaf(head, '#9ad153', 0, .2, -.05, .5, .17, -.5); leaf(head, '#7fbf45', 0, .2, -.05, .5, .17, .6);
  leaf(p, '#ffd95a', .38, .66, .12, .62, .2, -.3);
}
export const BALL_PROPS = {
  ball_pumpkin: pumpkin, ball_snow: snow, ball_melon: melon, ball_caller: caller,
  shard_pumpkin: shard('#ee7a1e', '#ffc765', '#fff1c4'), shard_snow: p => { oval(p, '#f7fbff', 0, 0, 0, .34, .26, .3, 8, 5); oval(p, '#c9dcf0', .2, .08, .1, .18, .14, .18, 6, 4); },
  shard_melon: shard('#2f8a48', '#ff5d5d', '#3a2020'),
};
