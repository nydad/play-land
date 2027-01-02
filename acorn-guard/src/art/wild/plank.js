// 6.0.0 판자 든 들쥐 떼: one board, standing on the origin, its face to +z. First body (ANIMALS.md section 2, 모습).
import { box, rod } from '../geo.js';

function board(p) {
  for (const [x, c] of [[-.27, '#c98f4e'], [0, '#dca45f'], [.27, '#bf8446']]) box(p, c, x, .52, 0, .255, 1.02 - Math.abs(x) * .2, .07);
  for (const y of [.24, .8]) box(p, '#8a5a33', 0, y, -.05, .78, .09, .05);
  for (const x of [-.27, .27]) for (const y of [.24, .8]) rod(p, '#e9ddc0', [x, y, .03], [x, y, .055], .025, .025, 5);
}
export const PLANK_PROPS = { board };
