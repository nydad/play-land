// 5.2.0 공방 (docs/V5-GROWTH.md §2): 솔방울로 만드는 열일곱 개, 판에 들고 가는 것(kit), 솔방울 셈, 곳간의 크기. 셈만 있다. 저장은 ui/v5/growth.js.
// 선반마다 앞의 것부터 만든다. 하나하나의 규칙은 sim/v5.js(kit)와 data/gear.js에 있다.
import { SECRETS } from './secrets.js';
const freeze = Object.freeze;
const item = (id, name, cost, text) => freeze({ id, name, cost, text });
const book = (id, cost) => item(id, SECRETS[id].name, cost, SECRETS[id].text[0]);
const shelf = (id, name, ...items) => freeze({ id, name, items: freeze(items) });
export const SHELVES = freeze([
  shelf('wear', '대장이 입는 것',
    item('pin', '도토리 핀', 10, '비법을 한 번 더 다시 뽑는다'),
    item('boots', '물장화', 18, '꿀을 밟은 놈이 젖는다'),
    item('feather', '깃털 어깨받이', 28, '꿀 위를 나는 새가 내려온다'),
    item('basket', '꽃 바구니', 40, '꿀 가운데 꽃이 피어 지나던 놈이 잠깐 멈춘다'),
    item('pinwheel', '바람개비', 55, '걸음이 열에 하나 빨라진다')),
  shelf('book', '비법 책', book('lone', 12), book('backroll', 16), book('markshare', 22), book('spores', 30), book('afterglow', 40)),
  shelf('tool', '초소 연장',
    item('purse1', '도토리 주머니', 14, '도토리 40을 더 들고 시작한다'),
    item('hammer', '손에 익은 망치', 22, '첫 2단 진화가 20% 싸다'),
    item('early1', '먼저 배운다', 45, '시작하자마자 비법 하나를 고른다')),
  shelf('barn', '곳간 손질',
    item('latch', '문 빗장', 16, '첫 자루는 안 뺏긴다'),
    item('lamp', '장작더미', 24, '통나무가 30% 찬 채로 시작한다'),
    item('bell', '큰 종', 30, '마지막 종이 곳간도 10 채운다'),
    item('yard', '넓은 마당', 50, '더 버티기를 시작할 때 곳간이 30 찬다')),
]);
export const SHOP_ITEMS = freeze(Object.fromEntries(SHELVES.flatMap(s => s.items.map(i => [i.id, i]))));
export const WEAR_MAX = 2, PURSE = 40;
const ids = id => SHELVES.find(s => s.id === id).items.map(i => i.id);
export const WEARS = freeze(ids('wear')), BOOKS = freeze(ids('book'));
// createSim({ kit }). made: 만든 것의 id, worn: 입은 것 (만든 것만, 둘까지).
export function kitOf(made = [], worn = []) {
  const has = id => made.includes(id);
  return { worn: WEARS.filter(id => has(id) && worn.includes(id)).slice(0, WEAR_MAX), secrets: BOOKS.filter(has), start: has('purse1') ? PURSE : 0,
    hammer: has('hammer'), early1: has('early1'), latch: has('latch'), lamp: has('lamp'), bell: has('bell'), yard: has('yard') };
}
// 어디서 온 kit이든 (저장, 도구, 빈 것) 같은 꼴로.
export function cleanKit(kit) {
  const list = (from, all) => all.filter(id => Array.isArray(from) && from.includes(id)), on = id => kit?.[id] === true;
  return { worn: list(kit?.worn, WEARS).slice(0, WEAR_MAX), secrets: list(kit?.secrets, BOOKS), start: Number.isFinite(kit?.start) ? Math.max(0, Math.min(PURSE, Math.round(kit.start))) : 0,
    hammer: on('hammer'), early1: on('early1'), latch: on('latch'), lamp: on('lamp'), bell: on('bell'), yard: on('yard') };
}
// 한 판이 준 솔방울 (§2.1). waves: 넘긴 웨이브(7까지), night: 밤이면 그 달의 단, medals·moons: 이번에 처음 딴 수, climb: 7을 넘겨 버틴 웨이브 수.
export const CONES = freeze({ wave: 1, win: 3, medal: 3, moon: 5, climb: 1, oldStage: 10 });
export function conesOf({ stage = 1, waves = 0, won = false, night = 0, medals = 0, moons = 0, climb = 0 } = {}) {
  const C = CONES;
  return waves * C.wave + (won ? C.win + stage + (night === true ? 1 : night || 0) : 0) + medals * C.medal + moons * C.moon + climb * C.climb;
}
// 산 개수로 자라는 곳간: 0 그대로, 1 울타리, 2 화분과 등, 3 다락, 4 풍향계, 5 금빛 지붕 장식.
export const BARN_STEPS = freeze([3, 6, 10, 13, 17]);
export const barnStep = n => BARN_STEPS.filter(at => n >= at).length;
