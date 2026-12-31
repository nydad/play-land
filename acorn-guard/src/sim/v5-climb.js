// 5.2.0 더 버티기 (docs/V5-GROWTH.md §3): 이긴 판 그대로 8웨이브부터 끝없이. 웨이브의 셈은 data/v5/climb.js, 여기는 켜고, 숨 돌리고, 끝내는 규칙.
// s.grow.climb = { wave 지금(또는 곧 올) 웨이브, twist 바뀐 규칙의 id, best 다 막은 웨이브, over 끝났나 }. 이긴 판에서 '더 버티기'를 안 누르면 null이다.
import { CLIMB, CLIMB_TWISTS, climbAt, climbRest, climbTwist } from '../data/v5/climb.js';
import { isSmall } from '../data/v5/horde.js';
import { earnMoney } from './world.js';

export const waveNo = (c, index) => climbAt(c.data.WAVES[0].length, index);
// 이 웨이브가 버티기의 것이면 그 번호, 아니면 0. 버티기를 안 켰으면 늘 0.
export const climbNo = (c, index) => c.s.grow?.climb ? waveNo(c, index) : 0;
export const twistOf = c => c.s.grow?.climb ? CLIMB_TWISTS[c.s.grow.climb.twist] ?? null : null;
export const climbHold = c => climbRest(climbNo(c, c.s.wave.next));
// 체크포인트에서 이은 버티기. 웨이브의 끝(total)은 checkpoint.js restore가 비운다.
export function restoreClimb(c, row) {
  c.s.grow.climb = row ? { wave: row.wave, twist: row.twist, best: row.best, over: false } : null;
  if (row) c.s.grow.slots = CLIMB.slots;
}
// 켠다 (v5.js stay가 부른다).
export function openClimb(c) {
  const s = c.s, w = s.wave;
  s.grow.climb = { wave: CLIMB.from, twist: null, best: CLIMB.from - 1, over: false }; s.grow.slots = CLIMB.slots;
  s.barn.hp = Math.max(s.barn.hp, Math.min(s.barn.maxHp, CLIMB.barn));
  if (c.v5.kit.yard) s.barn.hp = Math.min(s.barn.maxHp, s.barn.hp + CLIMB.yard);
  s.loss = null; s.risk = null;
  w.total = null; w.next = w.latest + 1; w.nextMod = null; w.nextChampions = [];
  c.emit('stay', { wave: CLIMB.from });
}
// 숨 돌리는 틈이 시작했다: 다음 세 웨이브의 규칙과 도토리.
export function climbBreath(c) {
  const n = climbNo(c, c.s.wave.next), k = c.s.grow.climb;
  if (!climbRest(n)) return;
  k.twist = climbTwist(c.s.stage5, c.v5.seed, n);
  earnMoney(c, CLIMB.gift);
  c.emit('climbTwist', { id: k.twist, wave: n, until: n + CLIMB.gap - 1, acorns: CLIMB.gift });
}
// 통나무와 그 불이 큰 놈에게 드는 몫. log.from 웨이브까지는 온전하고 그 뒤로 줄어든다: 밀어 세워 놓고 통나무만 기다리면 끝이 안 난다 (쉰 웨이브를 넘긴 봇이 있었다).
export function climbLog(c) { const k = c.s.grow.climb; return k ? CLIMB.log.fade ** Math.max(0, k.wave - CLIMB.log.from) : 1; }
// 버티기에서 큰 놈이 물러나는 길이: 하나마다 합이 push까지다.
export function climbPush(c, e, m, distance) {
  if (!c.s.grow?.climb || isSmall(e)) return distance;
  const d = Math.min(distance, Math.max(0, CLIMB.push - (m.pushed ?? 0))); m.pushed = (m.pushed ?? 0) + d;
  return d;
}
export function climbStart(c, index) { const n = climbNo(c, index); if (n) c.s.grow.climb.wave = n; }
// 다 막은 웨이브: 아직 도는 것 가운데 제일 앞의 바로 앞.
export function climbHeld(c) {
  const k = c.s.grow.climb, w = c.s.wave;
  if (!k) return;
  k.best = Math.max(k.best, waveNo(c, w.running.length ? Math.min(...w.running.map(r => r.globalIndex)) : w.latest + 1) - 1);
}
// 곳간이 비었다: 진 것이 아니라 거기까지가 기록이다. 판은 'lost' 국면으로 멈추지만 lost 이벤트도 s.loss도 없다. 참이면 여기서 끝난 것이다.
export function climbOver(c) {
  const k = c.s.grow.climb;
  if (!k) return false;
  climbHeld(c); k.over = true; c.v5.point = null;
  c.emit('climbOver', { wave: k.best, reached: k.wave });
  return true;
}
