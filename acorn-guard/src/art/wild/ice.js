// 6.0.0 살얼음: a frozen puddle six metres long across the road, its middle at the origin, its length along z (ANIMALS.md section 7, 모습): a soft rim of snow, pale ice with a sheen, a fish under
// it; a crack a metre long; the water and the floes that are left of it; snowdrops for the last ice of the winter.
import * as THREE from 'three';
import { group, oval, piece, rod, leaf, sides, TAU } from '../geo.js';

// A puddle: a flat shape with a wandering edge, half w by half l metres.
const edge = (a, w, l) => { const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3) * (1 + 0.035 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a)); return [w * k * c, l * k * s]; };
function pool(p, color, y, w, l, n = 30) {
  const v = [0, y, 0], f = [];
  for (let i = 0; i < n; i++) { const [x, z] = edge(i / n * TAU, w, l); v.push(x, y, z); }
  for (let i = 0; i < n; i++) f.push(0, 1 + (i + 1) % n, 1 + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(f); g.computeVertexNormals();
  return piece(p, g, color, 0, 0, 0);
}
// Snow about its edge, soft lumps of all sizes.
function rim(p) {
  pool(p, '#eef8fd', .03, 1.62, 3.28);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, [x, z] = edge(a, 1.52, 3.14), r = .17 + .09 * Math.sin(i * 2.4); oval(p, i % 3 ? '#ffffff' : '#e3f3fb', x, .03, z, r, r * .55, r * 1.2, 7, 4); }
}
function sheet(p) {
  pool(p, '#a8ddf2', .05, 1.44, 3.04);
  pool(p, '#bfe9f8', .058, 1.2, 2.74);
  // The sheen: a few long pale strokes across it.
  for (const [x, z, l] of [[-.55, -1.7, .9], [-.3, -1.5, .5], [.5, .5, 1.1], [.76, .75, .6], [-.6, 1.9, .7]]) rod(p, '#f2fcff', [x - .2 * l, .062, z + .4 * l], [x + .2 * l, .062, z - .4 * l], .03, .03, 4);
}
function water(p) { pool(p, '#3d93c0', .045, 1.44, 3.04); pool(p, '#57add6', .052, 1.25, 2.82); pool(p, '#3d93c0', .058, .8, 2.1); }
function crack(p) { const m = piece(p, new THREE.BoxGeometry(.055, .012, 1), '#2f7fa6', 0, 0, 0); m.position.y = .004; const n = piece(p, new THREE.BoxGeometry(.02, .014, 1), '#ffffff', .04, 0, 0); n.position.y = .004; }
function floe(p) {
  const v = [0, .12, 0], f = [], n = 6;
  for (const y of [.12, 0]) for (let i = 0; i < n; i++) { const a = i / n * TAU, r = .42 * (1 + .22 * Math.sin(i * 2.3)); v.push(r * Math.cos(a), y, r * Math.sin(a)); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + n + j, 1 + i, 1 + n + j, 1 + n + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(f);
  const h = g.toNonIndexed(); h.computeVertexNormals();
  piece(p, h, '#e4f6fd', 0, 0, 0);
}
// A goldfish, from above: it swims under the ice, and jumps for joy when it is gone.
function fish(p) {
  oval(p, '#ff9a4a', 0, 0, .03, .16, .1, .3, 9, 6);
  for (const s of sides) { oval(p, '#ff7a3a', s * .07, 0, -.34, .07, .03, .15, 6, 3).rotation.y = s * -.5; oval(p, '#ffc08a', s * .17, 0, .04, .09, .025, .06, 6, 3); oval(p, '#272438', s * .1, .06, .2, .03, .03, .03, 5, 3); }
  oval(p, '#fff0dc', 0, .05, -.05, .08, .06, .13, 6, 4);
}
function drops(p) {
  for (const [x, z, h, t] of [[0, 0, .34, .1], [.14, .08, .27, -.15], [-.13, .06, .24, .2]]) {
    const g = group(p, x, 0, z); g.rotation.z = t;
    rod(g, '#6fa85a', [0, 0, 0], [0, h, 0], .018, .014, 4); rod(g, '#6fa85a', [0, h, 0], [.06, h - .02, .02], .013, .01, 4);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; oval(g, '#ffffff', .07 + .025 * Math.cos(a), h - .07, .02 + .025 * Math.sin(a), .025, .06, .025, 5, 4); }
    leaf(g, '#7cb562', .02, .02, 0, .2, .05, .5);
  }
}
export const ICE_PROPS = { ice_rim: rim, ice_sheet: sheet, ice_water: water, ice_crack: crack, ice_floe: floe, ice_fish: fish, ice_drops: drops };
