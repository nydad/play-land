// 6.0.0 the words of the new things' rules on a body (e.trick, sim/wild), as poses. view/enemies.js draws the body as it would any other and hands its pose over last; a word with no
// entry here changes nothing but this: a body with a trick stands exactly where the sim has it (e.x, e.y, e.z), out of the crowd's lanes. Each thing's file has its own words.
import { place } from '../instances.js';
import { BALL_POSES } from './ball.js';
import { PLANK_POSES } from './plank.js';
import { SPIDER_POSES } from './spider.js';
import { FOX_POSES } from './fox.js';
import { TIGER_POSES } from './tiger.js';
import { TREE_POSES } from './tree.js';

export const POSES = { ...BALL_POSES, ...PLANK_POSES, ...SPIDER_POSES, ...FOX_POSES, ...TIGER_POSES, ...TREE_POSES };
const P = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, yaw: 0, rx: 0, rz: 0 };
// A pose: (e, P, t (s), k (1, or less under reduced motion)) => { P.y += ...; }. It may change anything in P and keeps nothing.
export function trickPlace(e, t, k, x, y, z, sx, sy, sz, yaw, rx, rz) {
  P.x = x; P.y = y; P.z = z; P.sx = sx; P.sy = sy; P.sz = sz; P.yaw = yaw; P.rx = rx; P.rz = rz;
  POSES[e.trick]?.(e, P, t, k);
  return place(P.x, P.y, P.z, P.sx, P.sy, P.sz, P.yaw, P.rx, P.rz);
}
