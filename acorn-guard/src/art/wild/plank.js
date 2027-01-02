// 6.0.0 판자 든 들쥐 떼: what they found to hide behind, each standing on the origin with its face to +z (ANIMALS.md section 2, 모습), and the two eyes over the edge.
import { box, oval, rod } from '../geo.js';

// Three planks and two battens, a nail in every crossing.
function board(p) {
  for (const [x, c, h] of [[-.27, '#c98f4e', .96], [0, '#dca45f', 1.04], [.27, '#bf8446', .99]]) box(p, c, x, h / 2, 0, .255, h, .07);
  for (const y of [.24, .8]) box(p, '#8a5a33', 0, y, -.05, .78, .09, .05);
  for (const x of [-.27, .27]) for (const y of [.24, .8]) rod(p, '#e9ddc0', [x, y, .03], [x, y, .055], .025, .025, 5);
}
// Somebody's front door, red, with its knob and a round window.
function board_door(p) {
  box(p, '#d9573f', 0, .5, 0, .74, 1, .07); box(p, '#f0e2c0', 0, .98, 0, .8, .09, .09);
  for (const x of [-.38, .38]) box(p, '#f0e2c0', x, .5, 0, .07, 1, .09);
  box(p, '#b94431', 0, .27, .035, .5, .34, .03);
  rod(p, '#f0e2c0', [0, .7, .03], [0, .7, .06], .17, .17, 10); rod(p, '#8fd0e8', [0, .7, .05], [0, .7, .07], .12, .12, 10);
  oval(p, '#ffcf4a', .27, .46, .07, .055, .055, .05, 6, 4);
}
// A sign somebody will miss: an acorn on it, and half of its post.
function board_sign(p) {
  box(p, '#e7c68c', 0, .6, 0, .8, .74, .07); box(p, '#9b6a3c', 0, .2, -.03, .13, .44, .08);
  for (const y of [.25, .95]) box(p, '#9b6a3c', 0, y, .01, .84, .06, .08);
  oval(p, '#b8702f', 0, .54, .04, .15, .18, .05, 9, 5); oval(p, '#6d4427', 0, .69, .05, .18, .08, .06, 9, 4); rod(p, '#6d4427', [0, .74, .05], [.03, .84, .05], .025, .02, 5);
}
function board_eyes(p) {
  for (const x of [-.13, .13]) { oval(p, '#ffffff', x, .1, 0, .125, .15, .1, 9, 6); oval(p, '#2b1c26', x + .015, .1, .075, .062, .08, .045, 7, 5); oval(p, '#ffffff', x + .035, .135, .115, .022, .024, .014, 5, 3); }
  for (const x of [-.3, .3]) { oval(p, '#e9a4a8', x, .0, .05, .075, .055, .08, 7, 4); oval(p, '#c48a72', x * 1.02, .25, -.1, .13, .15, .05, 8, 5); oval(p, '#f2b4b4', x * 1.02, .25, -.06, .08, .1, .04, 7, 4); }
}
export const PLANK_PROPS = { board, board_door, board_sign, board_eyes };
