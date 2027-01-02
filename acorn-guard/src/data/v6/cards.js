// 6.0.0 the card list of a new run (G5 CARDS THAT CHANGE THE GAME). Owner: POWER. Read only under s.run.v6, in place of data/perks.js PERKS.
// A rule card keeps the card shape { id, name, desc, rarity, max, tags, effect } with effect { kind: 'special', key }: c.special[key] holds its stacks
// for the sim to read, and every time it does something on the field the sim says cardEffect(c, id, {...}) (sim/perks.js; docs/V6.md section 6 has the
// fields). `more` is the sentence a hand shows once the run owns a copy. `rule: true` marks it for the screens.
// A card id must not reuse a 4.0.0 id with another meaning (checkpoints store ids).
import { PERKS } from '../perks.js';
import { SKILL_CHAPTER } from '../constants.js';

const rule = (rarity, id, name, tags, desc, more, from) => ({ id, name, desc, more, rarity, max: 2, tags, rule: true,
  effect: { kind: 'special', key: id, ...(from && { from }) } });
const RULES = [
  rule('common', 'splitCone', '쪼개지는 솔방울', ['sling'], '새총의 다섯 번째 솔방울마다 셋으로 쪼개져 옆 동물에게 튀어요.', '이제 세 번째 솔방울마다 쪼개져요.'),
  rule('common', 'rollNut', '데굴 밤송이', ['cannon'], '대포의 네 번째 밤송이마다 터진 뒤 길을 거슬러 데굴데굴 굴러가요.', '이제 세 번째 밤송이마다 더 멀리 굴러가요.'),
  rule('common', 'trapDomino', '덫 도미노', ['trap'], '낙엽 덫이 터지면 동물 발밑에 있는 옆 덫도 따라 터져요.', '이제 덫 세 개까지 줄줄이 따라 터져요.'),
  rule('common', 'puddle', '물웅덩이', ['fountain', 'shroom'], '분수가 두 번 칠 때마다 길에 웅덩이가 남아, 밟은 동물이 느려지고 더 아파요.', '이제 웅덩이가 더 넓고 오래 남아요.'),
  rule('common', 'birdFall', '쿵 추락', ['dandelion', 'sling'], '하늘 동물이 쓰러지면 땅에 쿵 떨어져 아래 동물을 때려요.', '이제 더 넓게, 더 세게 떨어져요.'),
  rule('common', 'strawDance', '허수아비 춤', ['scarecrow'], '허수아비 딸랑이가 네 번 울릴 때마다 둘레 동물이 놀라 뒷걸음쳐요.', '이제 세 번 울릴 때마다 뒷걸음쳐요.'),
  rule('common', 'babyBee', '아기벌', ['hive'], '벌집이 잡은 동물에서 아기벌 셋이 나와 가까운 동물을 쏘아요.', '이제 아기벌 다섯이 나와요.'),
  rule('common', 'highFive', '하이파이브', [], '대장이 초소 곁을 달려 지나가면 그 초소가 4초 동안 신나게 쏴요.', '이제 더 신나서 더 빨리 쏴요.'),
  rule('common', 'slipAcorn', '도토리 미끄럼', [], '줍지 않은 도토리를 밟은 동물이 쭉 미끄러져 잠깐 넘어져요.', '이제 더 오래 넘어져 있어요.'),
  rule('common', 'angryBarn', '화난 곳간', [], '곳간이 물리면 모든 초소가 화나서 5초 동안 빨리 쏴요.', '이제 훨씬 더 화내요.'),
  rule('rare', 'popcorn', '떼 팝콘', ['cannon', 'shroom'], '동물 여덟 마리가 한곳에서 한꺼번에 쓰러지면 도토리가 팡팡 튀어 둘레를 때려요.', '이제 여섯 마리만 쓰러져도 튀어요.'),
  rule('rare', 'honeyFire', '꿀불', ['cannon', 'mirror'], '꿀단지에 대포알이나 햇살이 닿으면 꿀에 불이 붙어요.', '이제 꿀불이 더 뜨거워요.'),
  rule('rare', 'venomZap', '찌릿 독', ['hive', 'shroom'], '번개가 독 오른 동물에 닿으면 독이 팡 터져 둘레까지 아파요.', '이제 독이 더 크게 터져요.'),
  rule('rare', 'iceShards', '얼음 조각', ['fountain'], '언 동물이 쓰러지면 얼음 조각이 튀어 옆 동물도 꽁꽁 얼어요.', '이제 얼음 조각이 더 많이 튀어요.'),
  rule('rare', 'bowling', '동물 볼링', ['fountain', 'cannon', 'scarecrow'], '밀려난 동물이 곁의 동물과 쿵 부딪혀 둘 다 아파요.', '이제 더 세게 부딪혀요.'),
  rule('rare', 'bigFall', '덩치 쿵', ['trap', 'mirror', 'sling'], '갑옷을 입었거나 왕관을 쓴 동물이 쓰러지면 땅이 울려 둘레 동물이 넘어져요.', '이제 더 멀리까지 울려요.'),
  rule('rare', 'threeHits', '셋이서 쿵', [], '종류가 다른 초소 셋이 같은 동물을 때리면 쿵 하고 한 방 더 들어가요.', '이제 쿵 소리가 더 커요.'),
  rule('rare', 'loner', '외딴 초소', [], '둘레에 다른 초소가 없는 초소는 네 번째 공격마다 두 배로 때려요.', '이제 세 번째 공격마다 두 배로 때려요.'),
  rule('rare', 'neighbor', '이웃사촌', [], '초소가 동물을 잡으면 바로 옆 다른 종류 초소가 신나서 곧바로 쏴요.', '이제 옆 초소가 더 자주 거들어요.'),
  rule('epic', 'mirrorLink', '거울 빛줄', ['mirror'], '가까운 햇살 거울 둘 사이에 빛줄이 이어져, 건너는 동물이 뜨거워요.', '이제 빛줄이 더 뜨거워요.'),
  rule('epic', 'barnKick', '곳간 뒷발차기', [], '웨이브마다 한 번, 문 앞까지 온 동물들을 곳간이 뻥 차서 날려요.', '이제 웨이브마다 두 번 차요.'),
  rule('epic', 'logBack', '통나무 되돌이', [], '불 통나무가 끝까지 굴러간 뒤 한 번 더 되굴러 와요.', '이제 되굴러 올 때 더 세요.', SKILL_CHAPTER.ult),
  rule('epic', 'acornRain', '싹쓸이 잔치', [], '한 번에 서른 마리를 잡으면 웨이브마다 한 번 도토리가 쏟아져요.', '이제 스무 마리만 잡아도 쏟아져요.'),
];
// From stage `from` on, when most of the rule cards are owned, the plainer cards of 4.0.0 that still change a fight join them, and five more 결단 cards, so no late
// level-up is an empty one.
const LATE_FROM = 9, LATE = ['wetShock', 'shatter', 'plague', 'shrapnel', 'mark', 'crit', 'chainPop', 'bossHunter', 'doubleShot', 'cheer', 'heroDmg', 'honeyWide', 'honeyQuick', 'ultCharge', 'acornValue'];
const tower = (family, stat, change) => ({ kind: 'towerStat', family, stat, ...change }), hero = (stat, change) => ({ kind: 'heroStat', stat, ...change });
const resolve = (id, name, up, down, tags, effects) => ({ id, name, desc: up + ' ' + down, up, down, rarity: 'epic', max: 1, tags, keystone: true, effect: { kind: 'multi', effects } });
const RESOLVES = [
  resolve('slingCamp', '새총 훈련소', '새총이 25% 더 아프고 10% 더 멀리 닿아요.', '대신 대포가 10% 느리게 쏴요.', ['sling'],
    [tower('sling', 'dmg', { mul: 1.25 }), tower('sling', 'range', { mul: 1.1 }), tower('cannon', 'rate', { mul: 0.9 })]),
  resolve('sunGarden', '햇살 마당', '거울 빛이 30% 더 아프고 빨리 뜨거워져요.', '대신 벌집 피해가 10% 줄어요.', ['mirror'],
    [tower('mirror', 'dmg', { mul: 1.3 }), tower('mirror', 'rampSpeed', { mul: 1.25 }), tower('hive', 'dmg', { mul: 0.9 })]),
  resolve('puffField', '홀씨 들판', '민들레 홀씨가 30% 더 아프고 20% 더 넓게 터져요.', '대신 번개 버섯 피해가 10% 줄어요.', ['dandelion'],
    [tower('dandelion', 'dmg', { mul: 1.3 }), tower('dandelion', 'splash', { mul: 1.2 }), tower('shroom', 'dmg', { mul: 0.9 })]),
  resolve('honeyHands', '꿀 바른 손', '꿀단지가 30% 더 넓고 25% 더 빨리 돌아와요.', '대신 모든 초소 피해가 4% 줄어요.', [],
    [hero('honeyR', { mul: 1.3 }), hero('honeyCd', { mul: 0.75 }), tower('all', 'dmg', { mul: 0.96 })]),
  resolve('logCamp', '장작 창고', '불 통나무의 힘이 40% 더 빨리 차요.', '대신 모든 초소 사거리가 4% 줄어요.', [],
    [hero('ultCharge', { mul: 1.4 }), tower('all', 'range', { mul: 0.96 })]),
];
// The late stages' keystones (결단) and the fallback bag stay 4.0.0's own.
export const CARDS = [...RULES, ...PERKS.filter(p => LATE.includes(p.id)).map(p => ({ ...p, effect: { ...p.effect, from: LATE_FROM } })), ...PERKS.filter(p => p.keystone), ...RESOLVES, ...PERKS.filter(p => p.fallback)];
// ownFamily: an offer always holds at least one card about a family on the board (false = 4.0.0's weighted draw).
// needs: a rule card does nothing until one of these families stands (a card that is not named works on any board, a card that is not a rule card needs one of its own
// tags). A hand holds at most `asleep` of the cards that do nothing yet (and they come `sleepy` times as often): one
// is a reason to build that tower, two are an empty hand.
// flyers: 쿵 추락 is dealt from the last hand before the first stage in which something flies on.
export const CARD_RULE = { ownFamily: true, asleep: 1, sleepy: 0.5, flyers: ['birdFall'],
  needs: { splitCone: ['sling'], rollNut: ['cannon'], trapDomino: ['trap'], puddle: ['fountain'], strawDance: ['scarecrow'], babyBee: ['hive'], honeyFire: ['cannon', 'mirror'],
    venomZap: ['shroom'], iceShards: ['fountain'], bowling: ['fountain', 'cannon', 'scarecrow'], mirrorLink: ['mirror'] } };

// The numbers of the rules, [one copy, two copies]. `share` is a part of the struck animal's own full health, so a card means the same in every stage
// (an elite takes ELITE of it, a leader BOSS); `of` is a part of the tower's own shot. sim/rulecards.js plays them.
export const CARD_PLAY = Object.freeze({
  elite: 0.35, boss: 0.04,
  hitsPerTick: 90, cuesPerTick: 5, cuesPerSecond: 5,   // the work one tick may cost (all cards together), the events one card may send
  splitCone: { every: [5, 3], pieces: 3, of: 1, r: 3.2 },
  rollNut: { every: [4, 3], of: 0.7, length: [7, 10], speed: 7, width: 0.9, hits: 8, most: 12 },
  trapDomino: { reach: 3, near: 1.7, most: 12, mul: 1.2, share: [0.1, 0.14], depth: [1, 3], rest: 3 },
  puddle: { every: 2, ahead: 4, r: [2.2, 2.8], time: [8, 12], slow: 0.4, wet: 2, mark: 0.25 },
  birdFall: { r: [1.8, 2.4], share: [0.08, 0.13], most: 8 },
  strawDance: { every: [4, 3], push: 3, share: [0.1, 0.15], rest: 3 },
  babyBee: { bees: [3, 5], of: 1, share: 0.15, r: 4 },
  highFive: { r: 2.4, pace: 3, haste: [1.4, 1.65], time: 4, rest: 7 },
  slipAcorn: { r: 0.3, time: [0.6, 1], share: [0.02, 0.04], rest: 8 },
  angryBarn: { haste: [1.35, 1.6], time: 5, rest: 8 },
  popcorn: { count: [8, 6], window: 0.4, near: 3.5, r: 3, share: [0.12, 0.17], rest: 0.5, most: 24 },
  honeyFire: { pct: [0.12, 0.18], bossPct: 0.006 },
  venomZap: { of: [1.5, 2.4], r: 1.9, side: 0.5, own: 0.22, cap: 0.1, rest: 2, most: 6 },
  iceShards: { bodies: [4, 6], r: 2.8, time: 0.9, share: 0.14, thaw: 2 },
  bowling: { min: 0.5, r: 1.2, share: [0.03, 0.05], stun: 0.2, bodies: 2, rest: 1.5 },
  bigFall: { r: [3.5, 5], stun: [0.6, 1], share: 0.05, most: 24 },
  threeHits: { families: 3, window: 2, share: [0.08, 0.13], rest: 5 },
  loner: { alone: 6, every: [4, 3], mul: 2 },
  neighbor: { near: 5.5, rest: [1.2, 0.7] },
  mirrorLink: { reach: 13, links: [3, 4], of: [1.3, 1.9], width: 0.7, period: 0.5, most: 14 },
  barnKick: { at: 2.5, reach: 14, push: 15, bossPush: 3, stun: 1.5, share: 0.3, times: [1, 2] },
  logBack: { dmg: [1.6, 2.2] },
  acornRain: { count: [30, 20], purse: 0.16 },
});
