// 6.0.0 싹쓸이 선물 and 합체 (owner: CARDS; docs/V6.md section 15): { gift, forms, link }. null: no gift, every card keeps its plain form, no links.
// sim/combine.js reads it as c.v6.combine, the screens through v6Of(s).
// forms: a rule card and a tower of `family` with enough stars (need) become one bigger thing: `row` lies over the card's own row of CARD_PLAY (data/v6/cards.js) while the
// effect comes from an awakened tower of that family. `name` and `text` are what the offer, the banner and 내 카드 say.
import { CARDS, CARD_PLAY as P } from './cards.js';
const times = (list, k) => list.map(v => Number((v * k).toFixed(2)));
const form = (family, name, text, row) => Object.freeze({ family, name, text, row: Object.freeze(row) });
export const COMBINE = Object.freeze({
  // A swept horde opens the card that is owed: `wait` ticks after its last fall, while nothing presses, `window` ticks at most; `door`: no animal nearer
  // than this to the barn along its road (m).
  // blow: 한 방 싹쓸이. Of a horde of at least `least`, `share` fell inside one sweep (HORDE.sweepWindow s; the
  // careful player does it with nearly every horde of stages 1 and 2, where it is learned, and with one in three after that, where four heaps come one behind the other): the card that is owed comes as a golden hand (one card of
  // it makes a big form or comes nearest to one, and its first reroll is free); with no card owed it is full of
  // acorns: a supply crate's purse for every `per` animals of that blow, `most` purses at most (so it is worth about the same at every stage).
  gift: Object.freeze({ wait: 72, window: 600, door: 14, blow: Object.freeze({ least: 60, share: 0.6, per: 60, most: 2.5 }) }),
  // 합체 사다리: how many bought stars the 1st, 2nd, ... form of a run asks of its tower. The first two belong to the first minutes; the rest are what the stars of the
  // long middle are for (23 sites stand finished after stage 6: until this list all nine forms were made on the first evening, each for the cheapest star there is).
  // 2부 has half as many sites again to spread its stars over and four stages fewer.
  need: Object.freeze({ winter: Object.freeze([1, 1, 2, 3, 4, 5, 6, 7, 8]), spring: Object.freeze([1, 1, 2, 2, 3, 3, 4, 5, 6]) }),
  forms: Object.freeze({
    splitCone: form('sling', '솔방울 부채', '솔방울이 열 조각 부채로 쫙 퍼져요.', { pieces: 10, r: 5 }),
    rollNut: form('cannon', '눈덩이 밤송이', '밤송이가 눈덩이처럼 커지며 길을 쓸어요.', { every: [3, 2], of: 1.1, length: times(P.rollNut.length, 1.8), width: 1.8, hits: 40, push: 2.5 }),
    trapDomino: form('trap', '덫 줄줄이', '덫 여덟 개가 줄줄이 팡팡 터져요.', { depth: [8, 8], reach: 4.5, share: [0.16, 0.2], rest: 3 }),
    puddle: form('fountain', '꽁꽁 웅덩이', '웅덩이가 얼어서 밟으면 꽁꽁 얼어요.', { freeze: 0.7 }),
    birdFall: form('dandelion', '쿵쿵 소나기', '떨어진 새가 쿵! 넓게 울려 다 넘어져요.', { r: times(P.birdFall.r, 1.8), most: 20, stun: 0.9 }),
    strawDance: form('scarecrow', '으라차차 춤', '춤추면 둘레 동물이 밀리고 넘어져요.', { stun: 0.8 }),
    babyBee: form('hive', '아기벌 대가족', '아기벌이 잡으면 아기벌이 또 나와요.', { bees: [4, 6], again: true }),
    // (sting: what a bolt leaves on a body without venom, a second, as a share of the bolt: the form needs no hive beside it.)
    venomZap: form('shroom', '찌릿찌릿 번짐', '번개가 독도 묻혀요. 그 독이 크게 터져 옮아요.', { r: 3.2, most: 14, own: 0.22, cap: 0.1, again: 1, sting: 0.25, max: 5 }),
    mirrorLink: form('mirror', '무지개 빛줄', '빛줄이 두꺼운 무지개가 돼요.', { of: times(P.mirrorLink.of, 1.35), width: 1.5, most: 30 }),
  }),
  // One card's fall may set off one other card, once; said on the field at most every `every` s.
  link: Object.freeze({ every: 6 }),
});
// The field's words (view/numbers.js) carry one number: a card's place in the list, 100 more in its big form, and two cards of a link in one.
const RULES = CARDS.filter(c => c.rule);
export const cardCode = (id, big = false) => RULES.findIndex(c => c.id === id) + (big ? 100 : 0);
export const cardWord = n => { const c = RULES[n % 100]; return (n >= 100 && COMBINE.forms[c?.id]?.name) || c?.name || ''; };
export const linkCode = (from, to) => cardCode(from) * 100 + cardCode(to);
export const linkWord = n => cardWord(Math.floor(n / 100)) + ' → ' + cardWord(n % 100);
