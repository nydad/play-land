// 6.0.0 흉내쟁이 여우: the animal (mimicFox), and the two things it cannot hide on its copy, the tail and the ears (ANIMALS.md section 4, 모습).
import { PAL } from '../palette.js';
import { group, oval, sweep, sides } from '../geo.js';
import { stamp } from '../details.js';

const FUR = '#f58232', CREAM = '#fff3e0', INK = '#3a2620', PINK = '#ffc9a8';
// From its root back and up, a fat brush with a cream tip.
function tail(p) {
  sweep(p, FUR, [[0, .2, .05, .09, .09], [.1, .42, -.22, .24, .23], [.1, .85, -.5, .36, .34], [0, 1.28, -.6, .36, .34]], 10);
  sweep(p, CREAM, [[0, 1.24, -.6, .375, .355], [-.08, 1.55, -.56, .3, .28], [-.14, 1.84, -.44, .06, .06]], 10);
}
function ears(p) {
  for (const s of sides) {
    const e = group(p, s * .3, 0, 0);
    e.rotation.z = -s * .25;
    sweep(e, FUR, [[0, 0, 0, .19, .11], [0, .27, 0, .13, .08], [0, .42, 0, .07, .05]], 7);
    sweep(e, INK, [[0, .4, 0, .078, .056], [0, .58, 0, .015, .015]], 6);
    oval(e, PINK, 0, .17, .085, .085, .14, .03, 6, 4);
  }
}
// A tuft of its fur: what its copy throws.
function fluff(p) {
  oval(p, FUR, 0, 0, 0, .2, .18, .2, 8, 6);
  for (const [x, y, z, c] of [[.13, .07, .08, FUR], [-.14, .03, .1, CREAM], [.02, .15, -.05, CREAM], [-.05, -.1, -.13, FUR], [.1, -.08, .12, CREAM]]) oval(p, c, x, y, z, .11, .1, .11, 6, 4);
}
function fox(p) {
  oval(p, FUR, 0, .36, -.1, .27, .26, .44, 10, 7);
  oval(p, CREAM, 0, .33, .22, .2, .2, .18, 8, 5);
  oval(p, FUR, 0, .68, .3, .36, .3, .3, 11, 8);
  for (const s of sides) oval(p, CREAM, s * .17, .6, .42, .17, .13, .16, 8, 5);
  oval(p, CREAM, 0, .575, .54, .13, .1, .15, 8, 5);
  oval(p, INK, 0, .64, .7, .065, .05, .05, 7, 4);
  const e = group(p, 0, .88, .24), t = group(p, 0, .1, -.35);
  e.scale.setScalar(.82); ears(e);
  t.scale.setScalar(.74); tail(t);
  // Sly half-moon eyes, a cheek each.
  for (const s of sides) { stamp(p, PAL.eye, s * .15, .74, .575, .06, .075, s * .35, 8); stamp(p, '#ffffff', s * .15 - .02, .77, .6, .022, .022, s * .35, 5); stamp(p, PAL.cheek, s * .26, .64, .535, .05, .035, s * .6, 7); }
  for (const s of sides) for (const z of [-.34, .2]) oval(p, INK, s * .17, .08, z, .08, .09, .12, 6, 4);
}
export const FOX_MODELS = { mimicFox: fox };
export const FOX_RADIUS = { mimicFox: .48 };
export const FOX_PROPS = { fox_tail: tail, fox_ears: ears, fox_fluff: fluff };
