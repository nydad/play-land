// 6.0.0 awakenings (G4 POWER EARLIER). Owner: POWER. Read only under s.run.v6.
// The ids are 4.0.0's (data/abilities.js; sim/awaken.js plays them, view/awaken-fx.js draws them); names, numbers and texts are this table's. An awakening
// comes at the first star now, so it is measured against a tower with few stars: I must be plain to see and worth about a third more in the branch's own
// job, II about as much again (tools/v6-duel.mjs).
import { percent } from '../units.js';
const num = v => Number(v.toFixed(2)), second = v => num(v) + '초';
const entry = (id, name, tiers, line) => Object.freeze({ id, name, tiers: Object.freeze(tiers.map((row, i) => Object.freeze({ id, tier: i + 1, ...row }))),
  text: Object.freeze(tiers.map(line)) });
const TABLE = Object.freeze({
  sniper: entry('vital', '콕 꿰뚫기', [{ every: 4, line: 4, big: 2 }, { every: 3, line: 5, big: 3 }],
    a => `${a.every}발마다 일직선 ${a.line}마리를 꿰뚫어요 · 정예·보스에게 ${num(a.big)}배`),
  rapid: entry('shower', '솔방울 소나기', [{ timed: true, every: 5, mul: 2.2, max: 10 }, { timed: true, every: 4, mul: 2.3, max: 14 }],
    a => `${second(a.every)}마다 사거리 안 적 ${a.max}마리에게 한꺼번에 쏴요 (${num(a.mul)}배)`),
  mortar: entry('ember', '불씨 밤송이', [{ r: 2.2, time: 3, burn: 0.25 }, { r: 2.8, time: 4, burn: 0.45 }],
    a => `밤송이가 떨어진 곳 ${num(a.r)}m가 ${second(a.time)} 동안 타요 (초당 피해의 ${percent(a.burn)}%)`),
  burst: entry('chainSpike', '가시 팡팡', [{ kill: true, spikes: 5, dmg: 1.2, chain: 1 }, { kill: true, spikes: 8, dmg: 1.6, chain: 2 }],
    a => `이 초소가 잡은 적이 가시 ${a.spikes}개로 터지고, 그 가시가 또 ${a.chain === 1 ? '한' : '두'} 번 터져요`),
  flip: entry('giantTrap', '왕 덫', [{ every: 3, r: 0.9, mul: 1.7, bare: 2.5, stun: 1.2 }, { every: 2, r: 0.9, mul: 1.5, bare: 2.5, stun: 1.2 }],
    a => `${a.every}번째 덫마다 왕 덫이 돼요 (${num(a.mul)}배) · 보스도 ${num(a.bare)}초 뒤집혀요`),
  carpet: entry('minefield', '또또 덫', [{ again: 1, pop: 0, mul: 0.45 }, { again: 1, pop: 0.3, mul: 0.75 }],
    a => a.pop ? `터진 덫이 한 번 더 장전돼요 · 튕기는 넓이 +${percent(a.pop)}%` : '터진 덫이 한 번 더 장전돼요'),
  freeze: entry('iceField', '꽁꽁 길', [{ every: 5, r: 2.5, time: 2, slow: 0.5, freeze: 0 }, { every: 5, r: 3, time: 2.5, slow: 0.5, freeze: 0.3 }],
    a => `물결 ${a.every}번마다 길에 ${second(a.time)} 얼음판 · ${a.freeze ? '밟은 적은 바로 얼어요 (보스는 느려져요)' : '밟은 적이 확 느려져요'}`),
  jet: entry('tsunami', '큰 물결', [{ timed: true, every: 8, push: 4, boss: 1, dmg: 2 }, { timed: true, every: 6, push: 5, boss: 1.5, dmg: 4 }],
    a => `${second(a.every)}마다 사거리 안 땅 적을 모두 ${num(a.push)}m 밀어내요 (보스 ${num(a.boss)}m)`),
  queen: entry('legion', '벌떼 우르르', [{ bees: 3, spread: 1 }, { bees: 5, spread: 2 }],
    a => `벌 +${a.bees}마리 · 독이 옆 적 ${a.spread}마리로 번져요`),
  hornet: entry('lethal', '번지는 독', [{ r: 3.2, time: 4, bodies: 3 }, { r: 3.6, time: 4.5, bodies: 5 }],
    a => `독에 녹은 적이 쓰러지면 가까운 적 ${a.bodies}마리도 ${second(a.time)} 녹아요`),
  storm: entry('bolt', '번개 쾅', [{ timed: true, every: 5, mul: 4, reach: 2 }, { timed: true, every: 3, mul: 7, reach: 2 }],
    a => `${second(a.every)}마다 사거리 ${a.reach}배 안 가장 튼튼한 적에게 벼락 (${num(a.mul)}배)`),
  coil: entry('overcharge', '찌릿 나눔', [{ chains: 2, boss: 0.5, falloff: 0.3 }, { chains: 4, boss: 0.5, falloff: 0.55 }],
    a => `큰 번개와 기절이 ${a.chains}마리 더 튀어요 · 보스도 ${num(a.boss)}초 기절`),
  lens: entry('focus', '햇살 꿰뚫기', [{ keep: 0.35, pierce: 6, share: 0.35, heat: 1.4 }, { keep: 0.5, pierce: 8, share: 0.5, heat: 3.4 }],
    a => `표적이 바뀌어도 열이 남아요 · 다 뜨거우면 ${num(a.pierce)}m 뒤까지 꿰뚫어요`),
  prism: entry('rainbow', '무지개 쫙', [{ kill: true, max: 4, time: 5 }, { kill: true, max: 7, time: 6 }],
    a => `처치할 때마다 ${second(a.time)} 동안 빛줄기 +1 (최대 +${a.max})`),
  fluff: entry('seedShower', '홀씨 소나기', [{ every: 3, seeds: 5, mul: 0.8 }, { every: 2, seeds: 9, mul: 1.1 }],
    a => `${a.every}번째 홀씨마다 다른 하늘 적 ${a.seeds}마리에게 작은 홀씨가 날아가요`),
  seednet: entry('stickySeed', '끈끈 홀씨', [{ more: 2, mark: 0.3 }, { more: 2.5, mark: 0.6 }],
    a => `떨어진 새가 ${second(a.more)} 더 머물고 ${percent(a.mark)}% 더 아파요`),
  decoy: entry('strawTwin', '짚 쌍둥이', [{ twins: 1, tauntTime: 6, beat: 4, gawk: 0.9, most: 10 }, { twins: 2, tauntTime: 9, beat: 3, gawk: 1.1, most: 16 }],
    a => `웨이브마다 대장 공격 ${a.twins === 1 ? '한' : '두'} 번을 쌍둥이가 막아요 · 딸랑이 ${a.beat}번마다 둘레 적이 멈춰 서서 구경해요`),
  chime: entry('bellCheer', '딸랑 응원', [{ haste: 1.25, time: 3, beat: 3 }, { haste: 1.4, time: 3.5, beat: 3 }],
    a => `딸랑이 ${a.beat}번마다 곁의 초소들이 ${second(a.time)} 동안 ${percent(a.haste - 1)}% 빨리 쏴요`),
});
export const AWAKEN = {
  // bought stars that awaken a Lv5 tower the first and the second time (4.0.0: 5 and 8).
  // At 2 the careful player's first one came in stage 2 (median wave 8 of the run, 24 runs); at 1 it comes in stage 1 wave 6.
  at: [1, 4],
  // the moment of waking (sim/awaken.js wakeSurge): the tower shoots `haste` times as fast for `time` s, its timed ability is ready at once and the
  // animals in its reach are slowed by `slow` for `startle` s.
  surge: { haste: 1.5, time: 6, slow: 0.5, startle: 1.5 },
  // null = data/abilities.js ABILITIES, or a whole table of the same shape (branch id -> { id, name, tiers:[I, II], text:[I, II] }).
  table: TABLE,
};
