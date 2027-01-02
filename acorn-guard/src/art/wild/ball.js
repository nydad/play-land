// 6.0.0 호박 멘 개미 떼: the three balls, each a unit sphere about the origin (the view scales it to row.r and turns it as it rolls). First bodies: the owner of the
// thing finishes them (ANIMALS.md section 1, 모습).
import { group, oval, rod, leaf, sweep, TAU } from '../geo.js';

const at = (a, y, r) => [r * Math.sqrt(Math.max(0, 1 - y * y)) * Math.sin(a), r * y, r * Math.sqrt(Math.max(0, 1 - y * y)) * Math.cos(a)];
// Ten fat ribs, two oranges in turn, so its turning is seen from thirty metres; a bent stem and one leaf.
function pumpkin(p) {
  oval(p, '#d9641c', 0, 0, 0, .8, .8, .8, 12, 8);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, rib = group(p);
    rib.rotation.y = a;
    oval(rib, i % 2 ? '#ff9a2e' : '#f07f22', 0, 0, .5, .3, .86, .5, 8, 7);
  }
  sweep(p, '#6c8f3a', [[0, .78, 0, .17, .15], [.03, .98, 0, .11, .1], [.16, 1.14, .02, .09, .08], [.24, 1.16, .03, .03, .03]], 6);
  leaf(p, '#7fb04a', .12, .86, .1, .55, .2, -1.1);
}
// Packed snow: a white ball with flatter blue-white lumps.
function snow(p) {
  oval(p, '#f7fbff', 0, 0, 0, 1, 1, 1, 14, 10);
  for (let i = 0; i < 14; i++) oval(p, i % 2 ? '#dbe8f4' : '#ffffff', ...at(i * 2.39996, -.9 + i * .135, .88), .26, .22, .26, 6, 4);
}
// A watermelon: dark and light green bands from pole to pole.
function melon(p) {
  oval(p, '#3f9b4a', 0, 0, 0, .97, .97, .97, 14, 10);
  for (let i = 0; i < 8; i++) { const g = group(p); g.rotation.y = i / 8 * TAU; oval(g, '#1f5f35', 0, 0, .5, .14, .95, .52, 5, 7); }
  rod(p, '#7a8f3c', [0, .93, 0], [.05, 1.14, .04], .06, .04, 5);
}
export const BALL_PROPS = { ball_pumpkin: pumpkin, ball_snow: snow, ball_melon: melon };
