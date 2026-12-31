// 5.0.0 다섯 판 (docs/V5.md §3, docs/V5-DIRECTION.md A5, B): 이름, 물음, 우두머리, 메달, 위험 고르기, 판의 물건, 체력, 돈. 한 판이 sim의 한 '장'이다 (s.chapter는 늘 1, s.stage5가 판).
import { CHAPTERS } from '../chapters.js';
import { V5_MAPS } from './maps.js';
import { V5_WAVES } from './waves.js';
import { tuningFor } from './tuning.js';
import { V5_GROW } from './grow.js';

const freeze = Object.freeze;
const extra = (path, enemy, count, interval, delay = 2) => freeze({ enemy, count, interval, delay, path, elite: false, hpScale: 1, risk: true });
// 위험 고르기 (A5): 3·5웨이브 앞 숨 돌리는 틈에 도토리와 비법 하나(draft)를 받고, more는 두 웨이브 뒤에 온다.
const risk = (wave, desc, more) => freeze({ wave, due: wave + 2, desc, more: freeze([more]), reward: freeze({ acorns: V5_GROW.risk[wave], draft: 1 }) });
// 웨이브 앞의 초 (B0): 1-2, 3-4, 5-6은 12초로 붙어 오고 3·5·7 앞은 숨 돌리는 틈이다. 첫 짓기는 15초.
export const V5_RESTS = freeze([0, 12, 10, 12, 12, 12, 14]), V5_BREATHERS = freeze([3, 5, 7]), V5_BUILD = V5_GROW.build;
// 판의 물건 (B). x, z는 서 있는 자리. 규칙은 sim/v5-set.js.
const SETS = [
  // crack [웨이브, 초]: 금이 간다. at: 길 road에서 울타리가 선 거리(m). 6초 안에 체력의 hold만큼 깎으면 버틴다.
  { kind: 'fence', x: 8, z: -17, road: 'N', at: 34, opens: 'N2', crack: [5, 12], rams: 3, ramTime: 2, hold: 0.25, stagger: 3 },
  // way: 구르는 길. share, boss: 땅 위 보통 동물과 우두머리가 잃는 최대 체력의 몫.
  { kind: 'rock', x: 0, z: -7.2, plotId: 'O', from: 3, way: [[0, -7.2], [0, -16]], speed: 6, wide: 1.6, share: 0.6, boss: 0.08, push: 4, stagger: 0 },
  // steps: 웨이브가 시작할 때 바뀌는 모습. 열리면 opens 길이 나고 도둑도 그리로 달아난다. deep: 두더지 왕이 여기를 지난 첫 파묻기에 굴로 건너뛴다.
  { kind: 'mound', x: -16, z: -23.6, opens: 'E2', steps: [[2, 'stir'], [3, 'crack'], [5, 'open']], deep: 28, shake: 3, standR: 2.2, trapR: 2.5, stagger: 4 },
  // before: 이 웨이브 앞에서 고른다. 그 웨이브부터 until 웨이브의 clear초까지 막힌 길의 땅 동물은 via로 온다.
  { kind: 'pines', x: 20, z: -17, trees: freeze({ E: freeze({ x: 20, z: -17 }), W: freeze({ x: -17, z: -18 }) }), before: 5, until: 7, creak: 14, clear: 20, via: 'N' },
  { kind: 'pile', x: -0.2, z: -14.6, plotId: 'R', from: 3, way: [[-0.2, -14.6], [0, -12], [0, -4.2]], speed: 6, wide: 1.6, share: 0.6, boss: 0.1, push: 0, stagger: 3 },
];
// hurry: 첫 판은 둘째 초소를 세우면 남은 첫 짓기가 이만큼으로 준다 (E2).
const ROWS = [
  { name: '갈림목', question: '한 길에 굽이가 둘이다. 어디에 모을까', hp: 6.1, boss: 6.1, curve: [0.84, 0.84, 1.08, 0.65, 1.35, 1.15, 1.26], ult: 6000, money: 380, bosses: ['boar'], hurry: V5_GROW.hurry, threats: ['swarm', 'fast'],
    intro: '길은 하나, 굽이는 둘이다. 첫 굽이의 울타리가 낡았다. 이어진 터에 다른 초소를 세우면 끝까지 진화한다.', clear: '첫 고비를 넘겼다. 능선 쪽에서 연기가 오른다.',
    special: freeze({ id: 'threeLines', text: '완성형 하나에 줄 셋을 잇는다' }),
    risks: [risk(3, '5웨이브에 까마귀 열한 마리가 더 온다', extra('N', 'crow', 11, 1.1, 6)), risk(5, '7웨이브에 달팽이 일곱이 더 온다', extra('N', 'snail', 7, 2, 8))] },
  { name: '두 갈래 능선', question: '두 길이 가운데서 스쳐 간다. 둘을 다 보는 터가 귀하다', hp: 4.4, boss: 2.15, curve: [0.87, 0.92, 0.74, 0.7, 1.05, 1.18, 2.52], ult: 6500, money: 420, bosses: ['crowking'], threats: ['armored', 'flying', 'swarm'],
    intro: '두 길이 가운데서 스쳐 간다. 갑옷은 땅으로, 새는 하늘로 온다. 가운데 바위는 한 번 굴릴 수 있다.', clear: '능선이 조용해졌다. 늪에서 땅 파는 소리가 난다.',
    special: freeze({ id: 'sixTowers', text: '초소를 여섯까지만 세운다' }),
    risks: [risk(3, '5웨이브에 서쪽에서 족제비 마흔다섯이 더 온다', extra('W', 'weasel', 45, 0.32, 8)), risk(5, '7웨이브에 동쪽에서 두더지 열넷이 더 온다', extra('E', 'mole', 14, 0.9, 14))] },
  { name: '안개 늪길', question: '길이 길다. 앞에서 막을까 뒤에서 막을까', hp: 5.2, boss: 1.2, curve: [0.87, 0.77, 1.37, 0.6, 1.42, 0.9, 2], ult: 7000, money: 420, bosses: ['moleking'], threats: ['hidden', 'swarm', 'flying'],
    intro: '두더지는 땅속에 있을 때 겨눌 수 없다. 덫과 종소리가 끌어 올린다. 길 가운데 흙더미가 수상하다. 다섯째 웨이브부터는 까마귀도 온다.', clear: '늪이 도로 잠잠하다. 솔밭의 새들이 한꺼번에 날아올랐다.',
    special: freeze({ id: 'fiveCatches', text: '도둑 다섯을 대장이 잡는다' }),
    risks: [risk(3, '5웨이브에 까마귀 열세 마리가 더 온다', extra('E', 'crow', 13, 1, 8)), risk(5, '7웨이브에 긴 길로 장수풍뎅이 넷이 더 온다', extra('E', 'beetle', 4, 3, 12))] },
  { name: '검은 솔밭', question: '길이 셋이다. 다 막을 돈은 없다', hp: 2.4, boss: 1.33, curve: [0.75, 0.91, 0.7, 0.83, 0.97, 0.92, 1.82], ult: 7500, money: 630, bosses: ['hedgeking'], threats: ['armored', 'swarm', 'flying'],
    intro: '세 길로 저마다 다른 놈이 온다. 기운 소나무 하나를 쓰러뜨리면 길 하나가 두 웨이브 동안 막힌다.', clear: '솔밭이 비었다. 이제 곳간뿐이다.',
    special: freeze({ id: 'noHigh', text: '높은 터를 쓰지 않는다' }),
    risks: [risk(3, '5웨이브에 북쪽에서 두더지 열 마리가 더 온다', extra('N', 'mole', 10, 1, 10))] },
  { name: '마지막 곳간', question: '두 우두머리가 다른 길로 온다', hp: 2.5, boss: 0.66, curve: [0.95, 0.6, 0.94, 0.7, 0.95, 1.12, 2.06], ult: 8000, money: 560, bosses: ['antking', 'bear'], threats: ['swarm', 'fast', 'armored', 'flying', 'hidden'],
    intro: '여태 만난 놈들이 다 온다. 개미왕은 서쪽, 대왕 곰은 북쪽이다. 문 앞의 통나무 더미는 한 번 풀 수 있다.', clear: '곳간은 그대로다. 겨울이 와도 된다.',
    special: freeze({ id: 'threeResonances', text: '서로 다른 짝 셋을 한꺼번에 잇는다' }),
    risks: [risk(3, '5웨이브에 서쪽에서 고슴도치 열둘이 더 온다', extra('W', 'hedgehog', 12, 1.3, 12)), risk(5, '7웨이브에 남쪽에서 까마귀 스무 마리가 더 온다', extra('S', 'crow', 20, 0.7, 18))] },
];
export const V5_STAGES = freeze(ROWS.map((row, i) => {
  const map = V5_MAPS[i], waves = V5_WAVES[i];
  const chapter = freeze({ id: 1, name: row.name, intro: row.intro, clear: row.clear, buildTime: V5_BUILD, countdown: V5_RESTS[1], rests: V5_RESTS, startMoney: row.money,
    unlock: CHAPTERS[0].unlock, newPaths: freeze(map.paths.map(p => p.id).filter(id => !map.lateRoads.includes(id))), newEnemies: freeze([...new Set(waves.flatMap(w => w.groups.map(g => g.enemy)))]), boss: row.bosses[0], bosses: freeze(row.bosses) });
  return freeze({ id: i + 1, name: row.name, question: row.question, threats: freeze(row.threats), bosses: chapter.bosses, special: row.special, hurry: row.hurry ?? null, risks: freeze(row.risks), set: freeze(SETS[i]), chapter,
    data: freeze({ MAP: map, WAVES: freeze([waves]), CHAPTERS: freeze([chapter]), TUNING: tuningFor(row), adapt: false, jackpots: false }) });
}));
export const stageOf = n => V5_STAGES[Math.min(V5_STAGES.length, Math.max(1, Number.isInteger(n) ? n : 1)) - 1];
