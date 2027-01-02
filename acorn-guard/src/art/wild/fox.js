// 6.0.0 흉내쟁이 여우. The animal (mimicFox), and the tail and the ears it cannot hide on its copy. First bodies (ANIMALS.md section 4, 모습).
import { group, oval, sweep, sides } from '../geo.js';
import { face } from '../details.js';

const FUR = '#f0762b', CREAM = '#fff0dc', INK = '#3a2620';
function tail(p) {
  sweep(p, FUR, [[0, .25, 0, .1, .1], [.16, .5, -.3, .26, .25], [.1, 1, -.62, .34, .32], [-.1, 1.55, -.68, .28, .27, '#fff3e0'], [-.16, 1.95, -.6, .05, .05, '#fff3e0']], 9);
}
function ears(p) {
  for (const s of sides) {
    const e = group(p, s * .3, 0, 0);
    e.rotation.z = -s * .25;
    sweep(e, FUR, [[0, 0, 0, .17, .1], [0, .25, 0, .12, .07], [0, .5, 0, .02, .02, INK]], 6);
    oval(e, '#ffe2c4', 0, .16, .07, .08, .13, .03, 6, 4);
  }
}
function fox(p) {
  oval(p, FUR, 0, .36, -.1, .26, .25, .44, 9, 6);
  oval(p, CREAM, 0, .34, .24, .2, .2, .18, 8, 5);
  oval(p, FUR, 0, .66, .3, .33, .28, .29, 10, 7);
  oval(p, CREAM, 0, .57, .5, .2, .12, .18, 8, 5);
  oval(p, INK, 0, .62, .68, .06, .045, .045, 6, 4);
  const e = group(p, 0, .84, .24), t = group(p, 0, .1, -.35);
  e.scale.setScalar(.75); ears(e);
  t.scale.setScalar(.72); tail(t);
  face(p, .14, .7, .55, .06);
  for (const s of sides) for (const z of [-.34, .2]) oval(p, INK, s * .17, .08, z, .08, .08, .12, 6, 3);
}
export const FOX_MODELS = { mimicFox: fox };
export const FOX_RADIUS = { mimicFox: .48 };
export const FOX_PROPS = { fox_tail: tail, fox_ears: ears };
