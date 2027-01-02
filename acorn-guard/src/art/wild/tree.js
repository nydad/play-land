// 6.0.0 까치밥 감나무 and 앵두나무 (ANIMALS.md section 6, 모습): a gnarled bare trunk with seven dark boughs over the road (its road is at +z), a dozen orange persimmons left on
// them; in 2부 the same tree in white blossom with small red cherries. Where the boughs are and where who sits: data/v6/wild/tree.js.
import { BOUGHS, PERCHES } from '../../data/v6/wild/tree.js';
import { oval, rod, sweep, TAU } from '../geo.js';

const DARK = '#3b2a28', DEEP = '#2c201f', SNAG = '#54403a', GREY = '#6b5148';
const part = (i, k) => (i * k) % 1;
// Twelve fruits: under the ends of the boughs first, where nothing stands before them.
export const FRUIT = PERCHES.slice(0, 14).filter((_, i) => i !== 8 && i !== 12).map(([x, y, z], i) => [x + 0.1 * Math.sin(i * 2.4), y - 0.42 - 0.16 * part(i + 1, 0.618), z + 0.16]);
function trunk(p, bark, deep) {
  // A fat foot with roots, a bend at the hip and a knot like an eye: an old fellow of a tree.
  sweep(p, bark, [[0, 0, 0, 0.56, 0.5], [-0.06, 0.24, 0, 0.38, 0.35], [-0.16, 0.8, 0.02, 0.3, 0.28], [-0.02, 1.4, 0, 0.29, 0.27], [0.04, 1.95, -0.03, 0.24, 0.22], [0.02, 2.6, -0.08, 0.17, 0.16], [0.08, 3.3, -0.1, 0.1, 0.09], [0.05, 3.7, -0.1, 0.05, 0.05]], 8);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; rod(p, bark, [0.2 * Math.sin(a), 0.26, 0.2 * Math.cos(a)], [0.78 * Math.sin(a), 0.03, 0.72 * Math.cos(a)], 0.17, 0.07, 5); }
  oval(p, deep, -0.06, 1.12, 0.27, 0.13, 0.17, 0.07, 9, 6);
  oval(p, bark, -0.06, 1.3, 0.28, 0.17, 0.06, 0.08, 8, 4);
}
function boughs(p, bark, deep) {
  BOUGHS.forEach((b, i) => {
    const r = [0.16, 0.115, 0.08, 0.035];
    sweep(p, bark, b.map((q, k) => [...q, r[k], r[k]]), 6);
    // Two twigs a bough, turned up like fingers.
    for (const f of [1, 2]) { const q = b[f], s = (i + f) % 2 ? 1 : -1, l = 0.42 + 0.2 * part(i + f, 0.4); rod(p, deep, q, [q[0] + s * 0.3 * l, q[1] + l, q[2] - 0.12], 0.05, 0.018, 3); }
  });
}
function persimmon(p) {
  oval(p, '#ff7a1a', 0, 0, 0, 0.31, 0.27, 0.31, 12, 8);
  oval(p, '#ffb257', -0.1, 0.1, 0.16, 0.1, 0.08, 0.08, 7, 5);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; oval(p, '#6f8a35', 0.12 * Math.sin(a), 0.24, 0.12 * Math.cos(a), 0.11, 0.035, 0.11, 6, 4); }
  rod(p, DEEP, [0, 0.24, 0], [0.03, 0.44, 0], 0.03, 0.025, 5);
}
// White blossom in puffs along the boughs, never over the fruit: the birds and the cherries are what is dark and red in it.
function blossom(p) {
  BOUGHS.forEach((b, i) => {
    for (const [k, r] of [[1, 0.36], [2, 0.42], [3, 0.3]]) {
      const [x, y, z] = b[k];
      oval(p, (i + k) % 3 ? '#fff6f6' : '#ffd9e2', x, y + 0.14, z - 0.16, r, r * 0.72, r * 0.9, 6, 3);
      if (k === 2) oval(p, '#ffe7ec', x + 0.24, y + 0.3, z - 0.3, 0.26, 0.2, 0.24, 5, 3);
    }
  });
  for (let i = 0; i < 4; i++) oval(p, i % 2 ? '#fff6f6' : '#ffd9e2', 0.34 * Math.sin(i * 1.7), 3.2 + 0.2 * i, -0.22 + 0.2 * Math.cos(i * 1.7), 0.4, 0.3, 0.36, 6, 3);
}
function cherry(p) {
  for (const [x, z] of [[-0.14, 0.03], [0.14, 0.05]]) { oval(p, '#e0243a', x, 0, z, 0.16, 0.16, 0.16, 10, 7); oval(p, '#ff8f97', x - 0.05, 0.07, z + 0.1, 0.045, 0.04, 0.03, 5, 4); rod(p, '#6f8a35', [x, 0.13, z], [0, 0.42, 0], 0.022, 0.022, 4); }
  oval(p, '#86b24a', 0.1, 0.42, 0, 0.15, 0.035, 0.08, 6, 4);
}
// What is left of a fruit on the road, and one black feather.
function splat(p, skin, heart) {
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, l = 0.3 + 0.16 * part(i + 1, 0.618); oval(p, skin, l * Math.sin(a), 0.02, l * Math.cos(a), 0.14, 0.025, 0.14, 7, 4); }
  oval(p, skin, 0, 0.03, 0, 0.32, 0.04, 0.32, 12, 5); oval(p, heart, 0, 0.055, 0, 0.17, 0.03, 0.17, 9, 4);
}
export const TREE_PROPS = {
  tree_persimmon: p => trunk(p, DARK, DEEP), boughs_persimmon: p => boughs(p, DARK, DEEP), tree_cherry: p => trunk(p, GREY, SNAG), boughs_cherry: p => boughs(p, GREY, SNAG), blossom_cherry: blossom,
  fruit_persimmon: persimmon, fruit_cherry: cherry, splat_persimmon: p => splat(p, '#f26a18', '#ffb04a'), splat_cherry: p => splat(p, '#c51f33', '#ff7d86'),
};
