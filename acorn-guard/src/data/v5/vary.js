// 5.0.0 바뀐 판과 밤 (docs/V5-DIRECTION.md D2, D3). 바뀐 판은 좋은 터 둘이 닫히고 터 셋에 성질이 하나씩 붙고 4·6웨이브 가운데 하나나 둘이 다른 대본이다.
// 모두 (씨앗, 판, k)의 셈이라 sim 난수를 안 뽑고, 같은 값이면 늘 같은 판이다.
import { mix } from '../mix.js';
import { ENEMIES, flies } from '../enemies.js';
import { V5_RULES } from './tuning.js';
import { V5_WAVES, g, crown } from './waves.js';
import { thicken, crownMore } from './horde.js';

const freeze = Object.freeze;
// 성질마다 더 멀리 닿는 종류. 화면의 이름은 물가, 볕, 돌밭이다.
export const V5_TRAITS = freeze({ water: freeze(['fountain', 'shroom', 'hive']), sun: freeze(['mirror', 'dandelion', 'scarecrow']), stone: freeze(['sling', 'cannon', 'trap']) });
export const TRAIT_REACH = 1.25;
const SITES = [['B', 'C', 'E', 'F', 'I'], ['B', 'D', 'F', 'G', 'K'], ['A', 'C', 'E', 'I', 'J'], ['B', 'E', 'G', 'K', 'M'], ['C', 'E', 'I', 'L', 'M']];
// 바뀐 판마다 흔히 제일 좋은 터 둘이 닫힌다 (plot.shut 'vary'). 외운 차례가 안 통하게 하는 것이다. 판의 물건이 쓰는 터는 안 닫고, 남은 터가 못 보는 길이 길마다 5m를 안 넘는 짝만 적는다 (tests/v5-vary.test.mjs).
export const V5_SHUTS = freeze([['CD', 'FG', 'DF', 'CG', 'DG'], ['MN', 'GM', 'NQ', 'MQ', 'GN'], ['IP', 'KP', 'IL', 'LP', 'IK'], ['FP', 'CF', 'JP', 'DP', 'FJ'], ['FP', 'EP', 'CF', 'KP', 'FJ']].map(rows => freeze(rows.map(pair => freeze([...pair])))));
export const shutsOf = (seed, stage, k) => { const rows = V5_SHUTS[stage - 1]; return rows[(Math.floor(mix(seed, stage, 0x7c10) * rows.length) + k) % rows.length]; };
// 바뀐 판의 체력: 터 둘이 닫혀 그만큼 더 어려워지는 판은 덜어 준다. 밤은 V5_NIGHTS hp가 대신한다.
export const V5_VARY_HP = freeze([1, 0.93, 1, 1, 0.86]);
// 성질은 닫힌 터에 안 붙는다.
export function traitsOf(seed, stage, k) {
  const shut = shutsOf(seed, stage, k), left = SITES[stage - 1].filter(id => !shut.includes(id)), out = {};
  Object.keys(V5_TRAITS).forEach((trait, i) => { out[left.splice(Math.floor(mix(seed, stage * 64 + k, 0x7a10 + i) * left.length), 1)[0]] = trait; });
  return out;
}
// 다른 대본인 웨이브들: 4, 6, 둘 다를 k가 돌아가며 고른다.
const PICKS = [[4], [6], [4, 6]];
export const swapsOf = (seed, stage, k) => PICKS[(Math.floor(mix(seed, stage, 0x7b10) * 3) + k) % 3];
const OTHER = [
  { 4: [g('N', 'hedgehog', 5, 1.8), g('N', 'ant', 50, 0.3, 3), g('N', 'mouse', 10, 1.2, 9)],
    6: [g('N', 'ant', 56, 0.27), g('N', 'weasel', 14, 0.8, 8), crown('N', 'raccoon', 5), crown('N', 'raccoon', 14)] },
  { 4: [g('W', 'beetle', 2, 3.5), g('W', 'snail', 2, 2, 3), g('E', 'crow', 8, 1.1, 6), g('W', 'weasel', 6, 1, 13)],
    6: [g('W', 'soldierAnt', 14, 0.8), g('E', 'crow', 11, 1, 5), g('W', 'raccoon', 4, 1.8, 9), crown('E', 'crow', 8), crown('E', 'crow', 15), g('E', 'bat', 20, 0.4, 16)] },
  { 4: [g('E', 'snail', 6, 2), g('E', 'ant', 60, 0.25, 4), g('E', 'mole', 4, 1.2, 9), g('E', 'weasel', 6, 1, 15)],
    6: [g('E', 'snail', 6, 2), g('E', 'weasel', 20, 0.7, 8), g('E', 'ladybug', 3, 3, 5), crown('E', 'raccoon', 10), g('E2', 'mole', 4, 1, 14), g('E', 'crow', 8, 1, 12)] },
  { 4: [g('W', 'beetle', 3, 3), g('E', 'weasel', 16, 0.8, 3), g('N', 'crow', 9, 1.1, 8), g('N', 'raccoon', 4, 1.8, 11)],
    6: [g('N', 'soldierAnt', 12, 0.8), g('E', 'hedgehog', 7, 1.5, 3), crown('E', 'snail', 8), g('W', 'crow', 11, 1, 8), g('W', 'weasel', 10, 0.8, 12)] },
  { 4: [g('N', 'beetle', 3, 3.5), g('S', 'snail', 5, 2, 2), g('W', 'weasel', 18, 0.7, 5), g('W', 'crow', 9, 1, 10)],
    6: [g('N', 'soldierAnt', 14, 0.8), g('W', 'beetle', 2, 3.5, 2), g('N', 'raccoon', 5, 1.6, 7), g('W', 'crow', 12, 0.9, 10), g('S', 'weasel', 19, 0.7, 11), crown('S', 'mole', 9), crown('S', 'mole', 15)] },
];
export const weightOf = groups => groups.reduce((n, x) => n + V5_RULES.hp[x.enemy] * x.count * x.hpScale * (x.elite ? V5_RULES.eliteHp : 1), 0);
// 다른 대본의 체력은 제 웨이브의 A대본과 같게 맞춘다.
const swapped = OTHER.map((waves, i) => freeze(Object.fromEntries(Object.entries(waves).map(([n, groups]) => {
  const a = V5_WAVES[i][n - 1], scale = Math.round(1000 * weightOf(a.groups) / weightOf(groups)) / 1000;
  return [n, freeze({ pay: a.pay, groups: freeze(groups.map(x => freeze({ ...x, hpScale: scale }))) })];
}))));
export const swapWave = (stage, index) => swapped[stage - 1][index];

// 밤: 그 판에서 든 버릇 하나를 뺏는다. shut 닫는 터, birds 새가 먼저 오고 갑옷이 late초 늦는다, home 도둑의 걸음, sells 팔 수 있나, guests 그 웨이브에 더 오는 무리 (5.2.0: 첫 판의 밤을 아무렇게나 두고는 못 넘게), boss 우두머리가 나오는 초.
export const V5_NIGHTS = freeze([
  { hp: 1.38, text: '터 둘이 무너지고 까마귀가 온다', shut: ['D', 'G'], guests: { 3: [g('N', 'crow', 3, 1.8, 8)], 4: [g('N', 'crow', 4, 1.5, 6)], 5: [g('N', 'crow', 6, 1.4, 9)], 6: [g('N', 'crow', 7, 1.3, 13)], 7: [g('N', 'crow', 10, 1.3, 16)] } },
  { hp: 1.12, text: '새가 먼저 오고 갑옷이 뒤에 숨는다', birds: true, late: 6 },
  { hp: 1.25, text: '도둑이 두 배로 빨리 달아난다', home: 3.2 },
  { hp: 0.96, text: '한 번 지으면 못 판다', sells: false },
  { hp: 0.91, text: '두 우두머리가 함께 온다', together: 3 },
].map(freeze));
const NIGHTED = new WeakMap();
export function nightWave(wave, dark, index = 0) {
  if (!dark?.birds && !dark?.together && !dark?.guests?.[index]) return wave;
  if (!NIGHTED.has(wave)) {
    const first = Math.min(...wave.groups.filter(x => flies(x.enemy) && !ENEMIES[x.enemy].boss).map(x => x.delay));
    NIGHTED.set(wave, freeze({ ...wave, groups: freeze(wave.groups.map(x => {
      const boss = !!ENEMIES[x.enemy].boss;
      const delay = dark.together && boss ? dark.together : dark.birds && !boss && flies(x.enemy) ? x.delay - first : dark.birds && ENEMIES[x.enemy].traits.includes('armored') ? x.delay + dark.late : x.delay;
      return delay === x.delay ? x : freeze({ ...x, delay });
    }).concat(dark.guests?.[index] ?? [])) }));
  }
  return NIGHTED.get(wave);
}

// 5.2.0 밤 사다리 (docs/V5-GROWTH.md §2.3): 달 다섯. 앞의 것이 쌓인다. 1단은 위의 V5_NIGHTS다.
//   crowd 떼의 수, crowns 웨이브마다 왕관 더 (crownHp: 그 왕관의 체력의 몫), barn 곳간의 처음, rage 우두머리가 사나워지는 체력에 더하는 몫.
export const V5_MOONS = freeze([
  freeze({ step: 1, text: '' }), freeze({ step: 2, text: '떼가 더 크다', crowd: 1.1 }), freeze({ step: 3, text: '왕관이 웨이브마다 하나 더 온다', crowns: 1, crownHp: 0.35 }),
  freeze({ step: 4, text: '곳간이 70에서 시작한다', barn: 70 }), freeze({ step: 5, text: '우두머리가 더 일찍 사나워진다', rage: 0.3 }),
]);
export const moonStep = night => night === true ? 1 : Math.max(0, Math.min(V5_MOONS.length, Math.floor(Number(night)) || 0));
// 그 단까지 쌓인 것 하나 (없으면 undefined).
export const moonOf = (step, key) => V5_MOONS.slice(0, step).find(m => m[key] !== undefined)?.[key];
const CLIMBED = new WeakMap();
// 떼로 바꾼 뒤의 웨이브에 2·3단을 얹는다. 같은 웨이브와 단이면 늘 같은 물건이다.
export function moonWave(wave, step) {
  if (step < 2) return wave;
  if (!CLIMBED.has(wave)) CLIMBED.set(wave, new Map());
  const kept = CLIMBED.get(wave);
  if (!kept.has(step)) { const more = thicken(wave, moonOf(step, 'crowd')); kept.set(step, step >= 3 ? crownMore(more, moonOf(step, 'crowns'), moonOf(step, 'crownHp')) : more); }
  return kept.get(step);
}
