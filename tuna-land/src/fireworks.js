// 불꽃: 한 자리(또는 자리 여럿)에서 쏘아 올린다. 그림과 소리뿐이라 게임 난수를 쓰지 않는다(이 파일의 작은 LCG와 quiet).
//   fireworks(game, at, n, gap)  gap초 간격으로 n발. at: [x, z] 또는 [[x, z], …](발마다 하나를 고른다)
//   launchOne(game, at)          지금 한 발
import * as THREE from 'three';
import { DECK_Y } from './config.js';
import { quiet } from './fx.js';

const _p = new THREE.Vector3();
const COLORS = [['#ffd34d', '#fff3c0'], ['#ff5d5d', '#ffd0d0'], ['#5fd1ff', '#e0f7ff'], ['#7dff9a', '#ffffff'], ['#ff8fe0', '#ffffff']];
let seed = 0x3c6ef35f;
const rnd = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const pick = (list) => list[Math.floor(rnd() * list.length)];

export function launchOne(game, at) {
  const [ox, oz] = Array.isArray(at[0]) ? pick(at) : at;
  const x = ox + (rnd() - 0.5) * 1.5;
  const z = oz + (rnd() - 0.5) * 1.5;
  const y = DECK_Y + 4.5 + rnd() * 2.5;
  const cols = pick(COLORS);
  quiet(() => {
    game.particles.emit(_p.set(x, y, z), { count: game.reduceMotion ? 18 : 40, colors: [...cols, '#ffffff'], speed: 3.6, up: 0.6, size: 0.1, life: 1.2, gravity: -2.2, drag: 1.1 });
    if (game.onScreen(x, z)) game.audio.firework();
  });
}

export function fireworks(game, at, n, gap = 0.4) {
  for (let i = 0; i < n; i++) game.after(i * gap, () => launchOne(game, at));
}
