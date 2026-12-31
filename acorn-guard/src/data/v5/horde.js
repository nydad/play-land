// 5.1.0 떼 (docs/V5-GROWTH.md §1.1): 작은 놈은 체력이 안 늘고 그만큼 마릿수가 는다. 다섯 판의 대본(waves.js, vary.js)을 떼로 바꾸는 셈이다.
// 자료의 셈일 뿐이라 난수가 없다. 어느 판이 언제 부르는지는 sim/v5.js v5Wave에 있다.
import { V5_GROW as G } from './grow.js';
import { V5_RULES } from './tuning.js';
import { ENEMIES } from '../enemies.js';

const freeze = Object.freeze, H = G.horde, R = G.rush, round = n => Math.round(n * 1000) / 1000;
export const smallType = type => G.small.hp[type] !== undefined;
// 작은 놈: 왕관을 안 쓴 개미, 박쥐, 들쥐, 족제비.
export const isSmall = e => !e.elite && smallType(e.type);
const herd = g => !g.elite && !g.risk && smallType(g.enemy);
// 5.0.0의 체력: 종의 체력 × 판 × 웨이브가 오르는 몫 × 그 무리의 몫.
const onceHp = (stage, index, g) => V5_RULES.hp[g.enemy] * stage.data.TUNING.chapterHpMul[0] * (1 + V5_RULES.rise * (index - 1)) * (stage.data.TUNING.curve[index - 1] ?? 1) * g.hpScale;
const grown = (g, n) => freeze({ ...g, count: n, interval: round(Math.max(H.gap, g.interval * g.count / n)), hpScale: 1 });
const more = ([path, enemy, count, interval = 0.25, delay = 0]) => freeze({ enemy, count, interval, delay, path, elite: false, hpScale: 1 });
// stage: V5_STAGES의 한 줄. crowd: 바뀐 판과 밤의 체력 배수가 마릿수에 드는 몫.
export function hordeWave(stage, index, wave, crowd = 1) {
  const row = stage.id - 1, many = Math.min(H.crowd, crowd), times = n => Math.max(1, Math.round(n * many));
  let groups = stage.id === 1 && index === 1 ? H.opening.map(o => { const g = more(o); return grown(g, times(g.count)); })
    : wave.groups.map(g => herd(g) ? grown(g, times(g.count * Math.max(1, onceHp(stage, index, g) / G.small.hp[g.enemy]) * H.dens[row][index - 1])) : g);
  const extra = H.add[row][index];
  if (extra) { const g = more(extra); groups.push(grown(g, times(g.count))); }
  // 보스 옆이 비지 않게 개미를 고르게 흘린다.
  if (groups.some(g => ENEMIES[g.enemy].boss)) { const [from, to] = H.bossFlow; groups = groups.map(g => herd(g) && g.enemy === 'ant' ? freeze({ ...g, delay: from, interval: round((to - from) / g.count) }) : g); }
  if (R.waves[row].includes(index)) groups = rushed(groups);
  return freeze({ ...wave, groups: freeze(groups) });
}
// 제일 큰 떼 하나를 time초 안에 쏟는다. 넘는 수는 뒤에 잇는다.
export function rushed(groups) {
  const kind = R.order.find(type => groups.some(g => herd(g) && g.enemy === type));
  if (!kind) return groups;
  const big = groups.filter(g => herd(g) && g.enemy === kind).reduce((a, b) => b.count > a.count ? b : a), n = Math.min(R.count[1], Math.max(R.count[0], big.count)), delay = Math.max(R.warn, big.delay), rest = big.count - n;
  return groups.flatMap(g => g !== big ? [g] : [freeze({ ...big, count: n, interval: round(R.time / n), delay, rush: true }), ...(rest > 0 ? [freeze({ ...big, count: rest, interval: R.rest, delay: delay + R.after })] : [])]);
}

// ---- 5.2.0 밤 사다리와 더 버티기가 웨이브에 더하는 것 (docs/V5-GROWTH.md §2.3, §3) ----
// 떼를 times배로. 나오는 시간은 같다. cap: 한 무리의 꼭대기.
export const thicken = (wave, times, cap = Infinity) => freeze({ ...wave, groups: freeze(wave.groups.map(g => herd(g) ? freeze({ ...grown(g, Math.max(g.count, Math.min(cap, Math.round(g.count * times)))), hpScale: g.hpScale }) : g)) });
// 왕관 쓴 놈 n마리 더: 그 웨이브에서 제일 무거운 무리의 동물이 쓴다. 우두머리와 위험이 부른 놈은 아니다. hp: 그 왕관의 체력의 몫.
export function crownMore(wave, n, hp = 1) {
  const weight = g => V5_RULES.hp[g.enemy] * g.count, all = wave.groups.filter(g => !g.elite && !g.risk && !ENEMIES[g.enemy].boss).sort((a, b) => weight(b) - weight(a)), big = all.filter(g => !smallType(g.enemy)), pool = big.length ? big : all.slice(0, 1);
  if (!pool.length) return wave;
  return freeze({ ...wave, groups: freeze([...wave.groups, ...Array.from({ length: n }, (_, i) => { const g = pool[i % Math.min(2, pool.length)]; return freeze({ enemy: g.enemy, count: 1, interval: 1, delay: 8 + 6 * i, path: g.path, elite: true, hpScale: hp }); })]) });
}
