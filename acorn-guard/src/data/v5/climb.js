// 5.2.0 더 버티기 (docs/V5-GROWTH.md §3): 8웨이브부터 끝없이. 모두 (판, 씨앗, n)의 셈이라 sim 난수를 안 뽑고, 같은 값이면 늘 같은 웨이브다.
// 자료의 셈일 뿐이다. 언제 부르는지는 sim/v5.js v5Wave, 사는 법은 sim/v5-climb.js.
import { mix } from '../mix.js';
import { ENEMIES, flies } from '../enemies.js';
import { V5_RULES } from './tuning.js';
import { V5_STAGES } from './stages.js';
import { hordeWave, rushed, smallType, crownMore, thicken } from './horde.js';
import { nightWave } from './vary.js';
const freeze = Object.freeze, round = n => Math.round(n * 1000) / 1000;

// from: 첫 웨이브. loop: 돌려 쓰는 틀. many·big: 웨이브마다 느는 작은 놈의 수와 큰 놈의 체력. tough: every 웨이브마다 작은 놈의 체력. stage: 판마다 큰 놈의 체력에, boss: 우두머리의 체력에 곱하는 몫. 다섯 판이 비슷한 데서 끝나게 맞춘다. bite: 우두머리가 무는 곳간의 꼭대기 (한 번 놓쳐도 끝나지 않는다).
// barn: 이보다 빈 곳간은 이만큼 채워서 시작한다. push: 큰 놈 하나가 물러나는 길이의 합(m). 그 뒤로는 안 밀린다: 끝없이 밀어 세우면 기록이 멈춘다.
// rest: 숨 돌리는 틈(초), count: 그 밖의 웨이브 앞(초), gift: 그때 주는 도토리, gap: 틈 사이의 웨이브. pay·coins: 웨이브 값의 꼭대기, 작은 놈 도토리의 몫. log: 이 웨이브 뒤로 통나무가 큰 놈에게 드는 몫이 fade씩 줄어든다. need: 10레벨부터 드는 점수 (판 점수 합의 몫).
export const CLIMB = freeze({ from: 8, loop: freeze([3, 4, 5, 6]), many: 1.08, cap: 240, big: 1.27, tough: freeze({ every: 5, mul: 1.5 }), stage: freeze([0.75, 1.45, 1.4, 0.71, 0.8]), boss: freeze([0.12, 0.65, 0.7, 0.21, 0.5]),
  bossEvery: 5, bite: 45, barn: 40, push: 12, count: 5, escort: 0.3, gap: 3, rest: 10, gift: 60, pay: 160, coins: 0.5, slots: 8, yard: 30, log: freeze({ from: 18, fade: 0.85 }), need: freeze([1.1, 0.16, 0.05]) });
// 세 웨이브마다 바뀌는 규칙. pace: 도둑이 돌아가는 걸음, sack: 자루마다 더.
export const CLIMB_TWISTS = freeze({
  birds: freeze({ name: '새가 먼저 온다', late: 6 }), thieves: freeze({ name: '도둑이 빨라진다', pace: 2.4 }), crowns: freeze({ name: '왕관이 셋 더 온다', count: 3 }),
  rushes: freeze({ name: '두 번 몰려온다', after: 18 }), sacks: freeze({ name: '자루가 무거워졌다', sack: 1 }),
});
const TWISTS = Object.keys(CLIMB_TWISTS);
// 판의 웨이브 수(len) 뒤의 index가 몇 번째 버티기 웨이브인가 (8, 9, …). 아니면 0. 진짜 판은 len이 7이라 그대로다.
export const climbAt = (len, index) => index > len ? index - len + CLIMB.from - 1 : 0;
export const climbRest = n => n >= CLIMB.from && (n - CLIMB.from) % CLIMB.gap === 0;
const block = n => Math.floor((n - CLIMB.from) / CLIMB.gap), loopAt = n => CLIMB.loop[(n - CLIMB.from) % CLIMB.loop.length];
// n이 든 세 웨이브의 규칙. 잇달아 같은 것이 안 나온다.
export function climbTwist(stage, seed, n) {
  const start = Math.floor(mix(seed, stage, 0xc1a0) * TWISTS.length), step = 1 + Math.floor(mix(seed, stage, 0xc1a1) * (TWISTS.length - 1));
  return TWISTS[(start + block(n) * step) % TWISTS.length];
}
// 10, 15, 20…의 우두머리. 그 판의 마지막 우두머리가 먼저 다시 오고 그다음부터 돈다: 처음 보는 놈이 첫 벽이 되지 않는다. 개미왕의 행렬은 서쪽 길로 온다: 서쪽이 없는 판에는 안 온다.
const BOSSES = ['boar', 'crowking', 'moleking', 'hedgeking', 'antking', 'bear'];
export function climbBoss(stage, n) {
  if (n < CLIMB.from || n % CLIMB.bossEvery) return null;
  const west = V5_STAGES[stage - 1].data.MAP.paths.some(p => p.id === 'W'), own = V5_STAGES[stage - 1].bosses, last = Math.max(...own.map(id => BOSSES.indexOf(id)));
  const order = [...BOSSES.slice(last), ...BOSSES.slice(0, last)].filter(id => west || id !== 'antking');
  return order[(n / CLIMB.bossEvery - 2) % order.length];
}
// 웨이브가 오르는 몫 (enemies.js waveHp의 rise × curve 자리): 큰 놈과 왕관. 작은 놈은 climbTough.
export const climbRise = (stage, n, curve = V5_STAGES[stage - 1].data.TUNING.curve) => (1 + V5_RULES.rise * (CLIMB.from - 2)) * (curve[loopAt(n) - 1] ?? 1) * CLIMB.big ** (n - CLIMB.from + 1) * CLIMB.stage[stage - 1];
export const climbTough = n => n < CLIMB.from ? 1 : CLIMB.tough.mul ** Math.floor((n - CLIMB.from + 1) / CLIMB.tough.every);

// 돌 때마다 큰 무리 하나가 다른 판의 동물로 바뀐다. 무게(체력 × 수)는 그대로다.
const GUESTS = ['soldierAnt', 'snail', 'raccoon', 'mole', 'crow', 'beetle', 'hedgehog', 'ladybug'], big = g => !g.elite && !ENEMIES[g.enemy].boss && !smallType(g.enemy);
// birds: 새 웨이브인데 새가 없다. keep: 새 웨이브라 있는 새는 안 바꾼다.
function guest(groups, stage, seed, n, birds, keep) {
  const old = groups.filter(g => big(g) && !(keep && flies(g.enemy))).sort((a, b) => V5_RULES.hp[b.enemy] * b.count - V5_RULES.hp[a.enemy] * a.count)[0];
  if (!old) return birds ? [...groups, freeze({ enemy: 'crow', count: 8, interval: 1.2, delay: 2, path: groups[0].path, elite: false, hpScale: 1 })] : groups;
  const mine = new Set(groups.map(g => g.enemy)), list = birds ? ['crow'] : GUESTS.filter(id => !mine.has(id)), enemy = list[Math.floor(mix(seed, stage * 4096 + n, 0xc1a2) * list.length)];
  const count = Math.max(1, Math.round(old.count * V5_RULES.hp[old.enemy] / V5_RULES.hp[enemy]));
  return groups.map(g => g !== old ? g : freeze({ ...g, enemy, count, interval: round(Math.max(0.5, g.interval * g.count / count)) }));
}
export function climbWave(stage, seed, n) {
  const row = V5_STAGES[stage - 1], k = loopAt(n), twist = climbTwist(stage, seed, n), boss = climbBoss(stage, n), birds = twist === 'birds';
  const base = hordeWave(row, k, row.data.WAVES[0][k - 1], 1);
  let groups = guest([...base.groups], stage, seed, n, birds && !base.groups.some(g => flies(g.enemy)), birds);
  if (boss) {
    // 우두머리의 체력은 그 판의 마지막 우두머리에 맞춘다: 어느 놈이 오든 무게가 같다.
    const own = Math.max(...row.bosses.map(id => V5_RULES.hp[id])), path = boss === 'antking' ? 'W' : row.data.CHAPTERS[0].newPaths[Math.floor(mix(seed, stage, 0xc1a3) * row.data.CHAPTERS[0].newPaths.length)];
    groups = [freeze({ enemy: boss, count: 1, interval: 1, delay: 4, path, elite: false, hpScale: round(own / V5_RULES.hp[boss] * CLIMB.boss[stage - 1] * CLIMB.big ** (n - CLIMB.from + 1)) }),
      ...groups.map(g => big(g) ? freeze({ ...g, count: Math.max(1, Math.round(g.count * CLIMB.escort)) }) : g)];
  }
  let wave = thicken({ pay: CLIMB.pay, twist, groups: freeze(groups) }, CLIMB.many ** (n - CLIMB.from + 1), CLIMB.cap);
  if (birds) wave = nightWave(wave, CLIMB_BIRDS);
  else if (twist === 'crowns') wave = crownMore(wave, CLIMB_TWISTS.crowns.count);
  else if (twist === 'rushes') {
    // 몰려오는 떼가 한 번 더. 떼가 없는 틀이면 먼저 만든다.
    const one = wave.groups.some(g => g.rush) ? wave.groups : rushed([...wave.groups]), first = one.find(g => g.rush);
    if (first) wave = { ...wave, groups: [...one, freeze({ ...first, delay: first.delay + CLIMB_TWISTS.rushes.after })] };
  }
  return freeze({ ...wave, groups: freeze(wave.groups) });
}
const CLIMB_BIRDS = freeze({ birds: true, late: CLIMB_TWISTS.birds.late });
// 화면과 소리가 읽는 한 웨이브의 대본: 7까지는 그 판의 표, 그 뒤는 버티기. 어느 쪽도 없으면 null.
export const waveOf = (stage, seed, n) => V5_STAGES[stage - 1]?.data.WAVES[0][n - 1] ?? (V5_STAGES[stage - 1] && n >= CLIMB.from ? climbWave(stage, seed, n) : null);
