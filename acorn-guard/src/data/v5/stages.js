// 5.0.0 다섯 판 (docs/V5.md §3): 이름, 물음, 대장, 메달, 위험 고르기, 체력, 돈, 쉬는 틈. 한 판이 sim의 한 '장'이다 (s.chapter는 늘 1, s.stage5가 판).
import { CHAPTERS } from '../chapters.js';
import { V5_MAPS } from './maps.js';
import { V5_WAVES } from './waves.js';
import { tuningFor } from './tuning.js';

const freeze = Object.freeze;
const extra = (path, enemy, count, interval, delay = 2) => freeze({ enemy, count, interval, delay, path, elite: false, hpScale: 1 });
// 위험 고르기: wave(1부터)의 앞 쉬는 틈에 낸다. 고르면 more가 더 오고 reward를 곧바로 받는다.
const risk = (wave, desc, more, reward) => freeze({ wave, desc, more: freeze(more), reward: freeze(reward) });
const ROWS = [
  { name: '갈림목', question: '한 길에 굽이가 둘이다. 어디에 모을까', hp: 6, boss: 1.6, ult: 6000, money: 380, build: 40, rests: [0, 17, 18, 18, 20, 20, 24], bosses: ['boar'], threats: ['swarm', 'fast'],
    intro: '길은 하나, 굽이는 둘이다. 이어진 터에 다른 초소를 세우면 끝까지 진화한다.', clear: '첫 고비를 넘겼다. 능선 쪽에서 연기가 오른다.',
    special: freeze({ id: 'noCannon', text: '대포 없이 막는다' }),
    risks: [risk(3, '족제비 여섯이 먼저 뛰어든다', [extra('N', 'weasel', 6, 1.2, 1)], { acorns: 130 }), risk(5, '너구리 넷이 따라붙는다', [extra('N', 'raccoon', 4, 1.8, 6)], { evolve: 0.4 })] },
  { name: '두 갈래 능선', question: '두 길이 만나는 자리는 터가 둘뿐이다', hp: 4.95, boss: 1.65, ult: 6500, money: 420, build: 40, rests: [0, 17, 18, 20, 20, 22, 26], bosses: ['crowking'], threats: ['armored', 'flying'],
    intro: '두 길이 가운데서 만난다. 갑옷은 땅으로, 새는 하늘로 온다. 한 초소로는 둘 다 못 막는다.', clear: '능선이 조용해졌다. 늪에서 땅 파는 소리가 난다.',
    special: freeze({ id: 'sixTowers', text: '초소를 여섯까지만 세운다' }),
    risks: [risk(3, '까마귀 다섯이 서쪽으로 더 온다', [extra('W', 'crow', 5, 1.3, 3)], { acorns: 140 }), risk(5, '달팽이 넷이 동쪽으로 더 온다', [extra('E', 'snail', 4, 2, 1)], { evolve: 0.4 })] },
  { name: '안개 늪길', question: '길이 길다. 앞에서 막을까 뒤에서 막을까', hp: 5.5, boss: 1.4, ult: 7000, money: 420, build: 40, rests: [0, 17, 18, 20, 22, 22, 26], bosses: ['moleking'], threats: ['hidden', 'swarm'],
    intro: '두더지는 땅속에 있을 때 겨눌 수 없다. 덫과 물은 땅속까지 닿는다.', clear: '늪이 도로 잠잠하다. 솔밭의 새들이 한꺼번에 날아올랐다.',
    special: freeze({ id: 'noSack', text: '자루를 하나도 뺏기지 않는다' }),
    risks: [risk(3, '두더지 다섯이 더 온다', [extra('E', 'mole', 5, 1.2, 2)], { acorns: 150 }), risk(5, '개미 서른이 앞장선다', [extra('E', 'ant', 30, 0.25, 0)], { evolve: 0.4 })] },
  { name: '검은 솔밭', question: '길이 셋이다. 다 막을 돈은 없다', hp: 2.75, boss: 0.7, ult: 7500, money: 630, build: 45, rests: [0, 18, 19, 20, 22, 22, 27], bosses: ['hedgeking'], threats: ['armored', 'fast', 'flying'],
    intro: '세 길로 저마다 다른 놈이 온다. 언덕 둘은 두 길을 함께 본다.', clear: '솔밭이 비었다. 이제 곳간뿐이다.',
    special: freeze({ id: 'fourFinales', text: '완성형 넷을 세운다' }),
    risks: [risk(3, '병정개미 여섯이 동쪽으로 더 온다', [extra('E', 'soldierAnt', 6, 0.9, 1)], { acorns: 170 }), risk(5, '족제비 여덟이 서쪽으로 더 온다', [extra('W', 'weasel', 8, 0.9, 2)], { evolve: 0.4 })] },
  { name: '마지막 곳간', question: '두 대장이 다른 길로 온다', hp: 2.5, boss: 0.6, ult: 8000, money: 560, build: 45, rests: [0, 18, 20, 21, 22, 24, 28], bosses: ['antking', 'bear'], threats: ['swarm', 'fast', 'armored', 'flying', 'hidden'],
    intro: '여태 만난 놈들이 다 온다. 개미왕은 서쪽, 대왕 곰은 북쪽이다.', clear: '곳간은 그대로다. 겨울이 와도 된다.',
    special: freeze({ id: 'twoResonances', text: '공명 둘을 한꺼번에 울린다' }),
    risks: [risk(3, '달팽이 넷이 북쪽으로 더 온다', [extra('N', 'snail', 4, 2, 1)], { acorns: 180 }), risk(5, '두더지 일곱이 남쪽으로 더 온다', [extra('S', 'mole', 7, 1, 1)], { evolve: 0.4 })] },
];
export const V5_STAGES = freeze(ROWS.map((row, i) => {
  const map = V5_MAPS[i], waves = V5_WAVES[i];
  const chapter = freeze({ id: 1, name: row.name, intro: row.intro, clear: row.clear, buildTime: row.build, countdown: row.rests[1], rests: freeze(row.rests), startMoney: row.money,
    unlock: CHAPTERS[0].unlock, newPaths: freeze(map.paths.map(p => p.id)), newEnemies: freeze([...new Set(waves.flatMap(w => w.groups.map(g => g.enemy)))]), boss: row.bosses[0], bosses: freeze(row.bosses) });
  return freeze({ id: i + 1, name: row.name, question: row.question, threats: freeze(row.threats), bosses: chapter.bosses, special: row.special, risks: freeze(row.risks), chapter,
    data: freeze({ MAP: map, WAVES: freeze([waves]), CHAPTERS: freeze([chapter]), TUNING: tuningFor(row), adapt: false, jackpots: false }) });
}));
export const stageOf = n => V5_STAGES[Math.min(V5_STAGES.length, Math.max(1, Number.isInteger(n) ? n : 1)) - 1];
