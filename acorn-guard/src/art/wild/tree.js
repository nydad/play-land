// 6.0.0 까치밥 감나무 and 앵두나무: a bare trunk with six boughs over the road (its road is at +z), and one fruit of each kind. First bodies (ANIMALS.md section 6, 모습).
import { oval, rod, sweep, TAU } from '../geo.js';
import { PAL as P } from '../palette.js';

// Where the fruits hang and the birds sit, in the tree's own metres (the view and the sim's `perch` read the same list): two a bough.
export const BOUGHS = Array.from({ length: 6 }, (_, i) => {
  const a = (i - 2.5) * .55, L = 1.5 + .5 * ((i * .618) % 1), y = 1.6 + .17 * i, end = [Math.sin(a) * L, y + .55, Math.cos(a) * L];
  return { from: [0, y - .2, 0], end };
});
export const FRUIT = BOUGHS.flatMap(b => [.62, .98].map(f => b.end.map((v, k) => b.from[k] + (v - b.from[k]) * f - (k === 1 ? .3 : 0))));
function trunk(p) {
  sweep(p, P.bark, [[0, 0, 0, .42, .36], [-.05, .3, 0, .3, .27], [.12, 1.1, .05, .24, .22], [0, 1.9, 0, .2, .18], [.1, 2.6, -.1, .13, .12]], 10);
  for (const b of BOUGHS) rod(p, P.bark, b.from, b.end, .12, .05);
}
function persimmon(p) { oval(p, '#ff6a1f', 0, 0, 0, .3, .26, .3, 10, 7); oval(p, '#7a8f3c', 0, .22, 0, .2, .06, .2, 6, 3); }
function cherry(p) { for (const [x, z] of [[-.13, 0], [.13, .05], [0, -.12]]) { oval(p, '#e2323f', x, 0, z, .14, .14, .14, 8, 6); rod(p, '#7a8f3c', [x, .1, z], [0, .32, 0], .02, .02, 4); } }
function leaves(p) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; oval(p, i % 2 ? '#8fc25a' : '#7ab04a', Math.sin(a) * .8, 2.5 + .3 * (i % 3), Math.cos(a) * .7 - .2, .6, .4, .55, 7, 5); } }
export const TREE_PROPS = { tree_persimmon: trunk, tree_cherry: p => { trunk(p); leaves(p); }, fruit_persimmon: persimmon, fruit_cherry: cherry };
