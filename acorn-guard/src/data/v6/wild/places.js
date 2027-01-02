// 6.0.0 where the new things are met (owner: package 떼; ANIMALS.md section 8).
//   PLACES[campaign][stage][wave 1..6] = { needs: [things], ...fields of an overlay row (data/v6/waves.js OVERLAY) }: laid over the wave's own row, each field in the place of
//     the one below it, when every thing it `needs` is on; else the wave is what it was. `add: [...]` therefore takes the old masses out: a new thing never comes on top of them.
//     pin: true keeps the roads of the table (1부 deals the roads of a late wave anew, sim/roads.js). A wave with a thing that stands on a road needs it.
//   PLACES[campaign][stage].spots = [{ thing, path, d (the metre of the road to look from: sim/wild findPlace takes the nearest free one), waves: [1..6], ... }]
//     needs: [...] of a place: it stands only when these are on too (a tree whose birds come with the fox).
//   PLACES[campaign][stage].seat = { boar: 'tiger' }: this leader's seats of the stage (health, pace and place) go to another (and the small ones of that wave walk with it:
//     data/v6/index.js company).
// path: 1부 a road, 2부 an opening slot, as in a wave's groups. In each campaign one thing comes in stage 1 and one in stage 2, and after that there is a new one or a new pair in
// every stage that is marked so: nobody plays the same script twice.
import { horde, OVERLAY } from '../waves.js';
import { BALL } from './ball.js';
import { PLANK } from './plank.js';

const MELT = { span: 3.2, hpScale: 1 };
// The two hordes with a trick. share: what the horde weighs, as a share of the wave's own health (sim/dust.js): more than an ordinary mass, for it has to live to show its trick.
const ball = (path, delay, { n = BALL.count, share = 0.9, skin = 'pumpkin' } = {}) => ({ ...horde('ant', path, n, { ...MELT, delay }), trick: 'ball', share, skin });
const snowball = (path, delay, more) => ball(path, delay, { ...more, skin: 'snow' }), melon = (path, delay, more) => ball(path, delay, { ...more, skin: 'melon' });
const planks = (path, delay, { n = PLANK.count, share = 1 } = {}) => ({ ...horde('mouse', path, n, { ...MELT, span: 3.4, delay }), trick: 'plank', share });
// An animal that comes alone. Its number is literal (`solo`: the stage's count does not double it).
const one = (enemy, path, delay, more) => ({ enemy, path, count: 1, interval: 0, delay, elite: false, solo: true, ...more });
const thread = (path, delay) => one('spider', path, delay), mimic = (path, delay) => one('mimicFox', path, delay), tiger = (path, delay) => ({ enemy: 'tiger', path, count: 1, interval: 0, delay, elite: false });
const ants = (path, n, delay, hpScale = 1.2) => horde('ant', path, n, { ...MELT, delay, hpScale }), mice = (path, n, delay, hpScale = 1.2) => horde('mouse', path, n, { ...MELT, delay, hpScale });
// The heavy mass the wave had beside its small ones (waves.js TURNS): it stays, and what comes with it is new.
const exam = (enemy, path, delay) => horde(enemy, path, { hedgehog: 32, snail: 30, mole: 36 }[enemy], { span: 5.5, delay });
const crows = (path, n, delay) => horde('crow', path, n, { span: 6, delay });
// (For the scenes of the tests and the films: tools/wild/scene.mjs.)
export const LAY = Object.freeze({ ball, snowball, melon, planks, one, thread, mimic, tiger, ants, mice, crows });
// (Small ones that have to live until they come to the place where their trick is.)
const heavy = (group, share) => ({ ...group, share });
const row = (needs, tip, count, add, more) => ({ needs, tip, count, add, pin: true, ...more });
const T = {
  ball: BALL.text.pumpkin.tip, snow: BALL.text.snow.tip, melon: BALL.text.melon.tip, plank: PLANK.text.tip,
  thread: '길 한가운데로 줄이 내려와요! 낚아채서 떼 사이로 끌고 달려요.', again: '왕거미가 또 와요! 이번엔 떼가 줄 밑에 다 모이면 낚아채 봐요.', tree: '까마귀가 감나무에 앉아요. 새까매지면 쿵 들이받아요!', cherry: '새들이 앵두나무에 앉아요. 잔뜩 앉으면 쿵 들이받아요!',
  tiger: '호랑이가 나만 쫓아와요! 떼 속에 서 있다가 동그라미가 멈추면 비켜요.', lead: '호랑이가 떼를 몰고 와요! 떼 속에 서 있다가 동그라미가 멈추면 비켜요.',
  first: '서쪽 길 감나무에 까마귀가 앉아요. 새까매지면 쿵 들이받아요!', fox: '초소가 하나 늘었다고요? 꼬리 달린 초소를 찾아요.',
  ice: '길에 살얼음이 얼었어요. 두 번 뛰어 금을 내고, 떼가 올라오면 한 번 더!', ice1: '살얼음에 벌써 금이 갔어요. 떼가 올라오면 뛰어서 건너요!',
  train: '판자 든 들쥐 뒤로 호박이 와요! 호박을 차면 어디로 굴러갈까요?', train2: '판자 든 들쥐 뒤로 수박이 와요! 수박을 차면 어디로 굴러갈까요?', threads: '줄이 두 가닥 내려와요! 어느 떼부터 묶을까요?', balls: '호박이 두 길로 와요! 떼가 다 넘어질 만큼 세게 차 봐요.', balls2: '수박이 두 길로 와요! 떼가 다 넘어질 만큼 세게 차 봐요.',
  both: '한 길엔 눈덩이, 다른 길엔 판자가 와요! 어디부터 갈까요?', both2: '한 길엔 수박, 다른 길엔 판자가 와요! 어디부터 갈까요?',
  persimmon: '호랑이가 세상에서 제일 무서워하는 게 뭘까요? 감나무로 데려가 봐요.', iceBall: '눈덩이가 살얼음 위로 와요! 둘 다 깨 봐요.', tigerFox: '가짜 초소 곁으로 호랑이를 데려가면 어떻게 될까요?',
  all: '오늘은 다 같이 왔어요! 하나로 다른 하나를 막아 봐요.',
};

// The tiger leads the last wave: only its line is another.
const led = { needs: ['tiger'], tip: T.lead };
const winter = {
  1: { 5: row(['ball'], T.ball, 0.6, [ball('N', 14)]) },
  2: { 3: row(['spider'], T.thread, 0.5, [thread('E', 13), heavy(ants('E', 90, 15), 0.75)]), 5: row(['plank'], T.plank, 0.75, [planks('N', 14)]) },
  // (Wave 2 shows the tree: its last crows come as one flock that turns it black. Wave 5 fills it with a mass.)
  3: { spots: [{ thing: 'tree', path: 'W', d: 23, waves: [2, 5] }], 2: { needs: ['tree'], tip: T.first, pin: true, replace: OVERLAY.winter[3][2].replace.filter(g => g.enemy !== 'crow' || g.delay < 8),
    add: [horde('crow', 'W', 17, { span: 1.6, delay: 13 })] }, 3: row(['ball'], T.ball, 0.65, [ball('E', 14)]), 5: row(['tree'], T.tree, 0.65, [crows('W', 45, 15)]) },
  4: { 3: row(['spider'], T.again, 0.9, [thread('N', 11), ants('N', 110, 13)]) },
  5: { 3: row(['ball', 'plank'], T.train, 0.6, [planks('S', 11), ball('S', 17, { share: 0.5 })]) },
  6: { 3: row(['spider'], T.threads, 0.65, [thread('W', 10), ants('W', 75, 12), thread('N', 23), ants('N', 75, 25)]) },
  7: { 4: row(['tiger'], T.tiger, 0.65, [ants('N', 110, 9), tiger('N', 9)]) },
  8: { 3: row(['spider'], T.again, 0.7, [thread('E', 13), mice('E', 95, 15)]), 4: row(['ball'], T.balls, 0.65, [ball('E', 12, { share: 0.6 }), ball('S', 12.5, { share: 0.6 })]) },
  9: { seat: { boar: 'tiger' }, 6: led, spots: [{ thing: 'tree', path: 'E', d: 14, waves: [4, 5] }], 4: row(['tree'], T.tree, 0.7, [crows('E', 43, 12)]) },
  10: { 2: row(['fox'], T.fox, 0.55, [mimic('W', 8), ants('W', 80, 13)]) },
  11: { 4: row(['ball'], T.snow, 0.7, [snowball('S', 10, { share: 0.7 }), mice('N', 113, 17), ants('E', 113, 24)]) },
  // (From here on the waves of a shape change places with every visit: waves.js ORDER. A thing stands in the wave whose own mass it takes the place of. In 15 the crows of wave 3
  // sit down in the tree first.)
  12: { spots: [{ thing: 'ice', path: 'W', d: 15.5, waves: [4] }], 2: row(['ball', 'plank'], T.both, 0.7, [snowball('E', 11, { share: 0.6 }), planks('S', 13, { share: 0.9 })]), 4: row(['ice'], T.ice, 0.75, [ants('W', 120, 13)]) },
  13: { spots: [{ thing: 'ice', path: 'N', d: 20, waves: [3] }], 3: row(['ice', 'ball'], T.iceBall, 0.65, [snowball('N', 12)]) },
  14: { seat: { boar: 'tiger' }, 6: led, 4: row(['fox', 'plank'], T.fox, 0.7, [mimic('S', 8), planks('S', 13)]) },
  15: { spots: [{ thing: 'tree', path: 'S', d: 27, waves: [3, 4, 5] }], 2: row(['plank'], T.plank, 0.7, [planks('S', 12), exam('hedgehog', 'E', 14)]), 3: { needs: ['tree'], tip: T.tree, pin: true }, 4: row(['tiger', 'tree'], T.persimmon, 0.7, [ants('S', 110, 11), tiger('S', 13)]) },
  16: { 5: row(['spider', 'plank'], T.threads, 0.7, [thread('E', 9), planks('E', 11), ants('N', 120, 18), thread('W', 24), mice('W', 120, 26)]) },
  17: { spots: [{ thing: 'ice', path: 'E', d: 9, waves: [3] }], 2: row(['ball'], T.snow, 0.7, [snowball('N', 11), exam('snail', 'N', 16)]), 3: row(['ice', 'fox'], T.ice, 0.65, [mimic('N', 9), ants('E', 130, 14)]) },
  18: { seat: { boar: 'tiger' }, 6: led, 3: row(['ball', 'spider'], T.snow, 0.65, [thread('N', 11), snowball('N', 12)]), 5: row(['ball', 'plank'], T.train, 0.65, [planks('W', 11), snowball('W', 17, { share: 0.55 })]) },
  19: { spots: [{ thing: 'tree', path: 'W', d: 17, waves: [2, 3], needs: ['fox'] }], 2: row(['tree', 'fox'], T.fox, 0.7, [mimic('W', 8), crows('W', 43, 12)]), 5: row(['plank'], T.plank, 0.7, [planks('W', 12), exam('mole', 'N', 14)]) },
  20: { spots: [{ thing: 'ice', path: 'W', d: 15.5, waves: [3] }], 3: row(['ball', 'plank', 'spider', 'ice'], T.all, 0.7, [snowball('N', 10, { share: 0.6 }), planks('E', 17, { share: 0.5 }), thread('S', 22), ants('W', 120, 24)]), 5: row(['ball'], T.snow, 0.7, [snowball('S', 13), exam('snail', 'E', 11)]) },
};
const spring = {
  1: { spots: [{ thing: 'ice', path: 'N', d: 14, waves: [3], cracks: 1 }], 3: row(['ice'], T.ice1, 0.75, [heavy(ants('N', 90, 17, 1), 0.8)]) },
  2: { 3: row(['ball'], T.melon, 0.65, [melon('E', 15)], { hp: 0.85 }) },
  // (One close flock that turns the tree black: whoever rams it keeps most of them off the barn. Thirty in a long file were a wall so early.)
  3: { spots: [{ thing: 'tree', path: 'W', d: 17, waves: [4, 5] }], 4: row(['tree'], T.cherry, 1, [horde('crow', 'W', 16, { span: 1.6, delay: 14 })]) },
  4: { 3: row(['plank'], T.plank, 0.6, [planks('S', 12)]) },
  5: { 3: row(['spider'], T.thread, 0.5, [thread('S', 12), ants('S', 110, 13)]) },
  6: { 4: row(['tiger'], T.tiger, 0.65, [ants('S', 80, 9), tiger('S', 9)]) },
  7: { 3: row(['ball', 'plank'], T.train2, 0.65, [planks('W', 11), melon('W', 17, { share: 0.55 })]) },
  8: { 3: row(['fox'], T.fox, 0.6, [mimic('E', 8), mice('E', 90, 13)]) },
  9: { seat: { boar: 'tiger' }, 6: led },
  10: { 4: row(['ball'], T.balls2, 0.7, [melon('W', 10, { share: 0.6 }), melon('S', 11, { share: 0.6 }), ants('N', 109, 24)]) },
  11: { 5: row(['spider', 'plank'], T.threads, 0.65, [thread('N', 10), planks('N', 12), mice('E', 80, 16)]) },
  12: { spots: [{ thing: 'tree', path: 'N', d: 17, waves: [3], needs: ['fox'] }], 2: row(['plank'], T.plank, 0.7, [planks('N', 12), exam('hedgehog', 'W', 14)]), 3: row(['tree', 'fox'], T.fox, 0.7, [mimic('N', 8), crows('N', 43, 12)]) },
  13: { 4: row(['spider', 'ball'], T.melon, 0.65, [thread('E', 11), melon('E', 12)]) },
  14: { 2: row(['ball'], T.melon, 0.7, [melon('E', 14), exam('snail', 'E', 10)]), 3: row(['fox', 'plank'], T.fox, 0.7, [mimic('S', 8), planks('S', 13)]) },
  15: { 5: row(['ball', 'plank', 'spider'], T.all, 0.7, [melon('S', 10, { share: 0.6 }), planks('N', 17, { share: 0.5 }), thread('E', 22), ants('E', 128, 24)]) },
  16: { 2: row(['tiger', 'fox'], T.tigerFox, 0.65, [mimic('E', 8), tiger('E', 10), mice('E', 119, 16)]), 5: row(['ball', 'plank'], T.both2, 0.7, [planks('W', 11, { share: 0.9 }), melon('N', 13, { share: 0.6 })]) },
};
export const PLACES = { winter, spring };
