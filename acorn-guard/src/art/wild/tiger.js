// 6.0.0 호랑이 대장, a leader's rig (art/bosses.js builders: body, head, jaw, tail, four legs). First body (ANIMALS.md section 5, 모습): the round, big-headed, rather silly tiger of a
// folk painting. It takes the rig's helpers as `k`, so this file never imports bosses.js.
import { eyes, hoop, joint, oval, sweep, sides } from '../geo.js';

const FUR = '#f08a2c', BELLY = '#fff0d2', INK = '#3a2620';
export function tiger(body, parts, k) {
  body.scale.setScalar(1.2);
  sweep(body, FUR, [[0, .98, -.86, .34, .32], [0, 1.04, -.25, .56, .5], [0, 1.1, .42, .58, .52], [0, 1.06, .8, .4, .38]], 12);
  oval(body, BELLY, 0, .8, .42, .42, .34, .5, 10, 6);
  // Three broad stripes over the back: bands a little wider than the body.
  for (const [z, r] of [[-.58, .5], [-.16, .575], [.24, .6]]) { const h = hoop(body, INK, 0, 1.05, z, r, .055); h.rotation.x = 0; h.scale.y = .93; }
  const head = joint(body, 'head', 0, 1.5, .92);
  head.scale.setScalar(1.42);
  oval(head, FUR, 0, 0, .04, .46, .4, .38, 14, 9);
  for (const s of sides) {
    oval(head, BELLY, s * .15, -.13, .33, .19, .15, .15, 9, 6);
    oval(head, BELLY, s * .19, .14, .31, .1, .075, .07, 7, 4);
    oval(head, FUR, s * .34, .35, -.04, .14, .15, .08, 9, 6);
    oval(head, BELLY, s * .34, .35, .025, .08, .09, .04, 7, 4);
    for (const [y, w] of [[.02, .15], [-.1, .12]]) oval(head, INK, s * .42, y, .14, w * .55, .028, .09, 6, 3).rotation.z = s * .25;
    oval(head, '#fffaf0', s * .085, -.25, .4, .03, .065, .03, 6, 3);
  }
  for (const [y, w] of [[.375, .17], [.29, .11]]) oval(head, INK, 0, y, .2, w, .032, .1, 8, 3);
  oval(head, INK, 0, .33, .22, .03, .12, .07, 6, 3);
  oval(head, '#c9574e', 0, -.05, .47, .075, .05, .05, 8, 5);
  eyes(head, .18, .05, .36, .07, true, .35);
  k.jaw(head, parts, -.2, .2, .16);
  const tail = joint(body, 'tail', 0, 1.1, -.9);
  sweep(tail, FUR, [[0, 0, 0, .1, .1], [0, .1, -.5, .11, .11], [0, .5, -.95, .11, .11, INK], [0, 1, -1.05, .11, .11], [0, 1.4, -.9, .12, .12, INK], [0, 1.52, -.84, .03, .03, INK]], 8);
  parts.tail = tail;
  k.legs(body, parts, .34, .66, [.6, -.66], .155, FUR, BELLY);
  parts.head = head;
}
// What it drops when it runs from a dried persimmon, and the bag it sat on (props).
export const TIGER_PROPS = {};
