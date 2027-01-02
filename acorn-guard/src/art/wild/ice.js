// 6.0.0 살얼음: one metre of it across the road (2.5 m wide), its top at the origin; one crack; one floe. First bodies (ANIMALS.md section 7, 모습).
import { box } from '../geo.js';

function slab(p) { box(p, '#bfe7f6', 0, -.03, 0, 2.5, .06, 1.02); for (const [x, z] of [[-.7, .2], [.4, -.25], [.9, .3]]) box(p, '#dff5fd', x, .005, z, .5, .012, .05, 0).rotation.y = x; }
function crack(p) { for (const [x, z, a, l] of [[0, 0, 0, .5], [.16, .28, .8, .36], [-.15, .25, -.9, .34], [.1, -.3, -.6, .4], [-.12, -.28, .7, .3]]) box(p, '#3f86a8', x, 0, z, .05, .012, l, 0).rotation.y = a; }
function floe(p) { box(p, '#d6f0fa', 0, 0, 0, .7, .1, .55); }
function water(p) { box(p, '#4f9fc4', 0, -.05, 0, 2.5, .04, 1.02); }
export const ICE_PROPS = { ice_slab: slab, ice_crack: crack, ice_floe: floe, ice_water: water };
