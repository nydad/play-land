// 6.0.0 the wave overlay (G2 two threats at once, G3 HORDES). Owner: THREAT. Read only under s.run.v6, laid over the campaign's own wave table
// (data/waves.js, data/spring/waves.js) when the run is made: OVERLAY[campaign][stage][wave 1..6] = {
//   add:     [group, ...] appended after the wave's own groups (so a saved crown plan keeps its indexes)
//   replace: [group, ...] instead of the wave's own groups (a whole new wave; `add` still goes after it)
//   split:   { species: road, ... } the wave's ordinary files of that species all leave this burrow, marked twin (two threats, two roads, one moment)
//   count, hp, pace: multipliers on this wave's ordinary groups (on top of THREAT.ramp)
//   air: one more health multiplier, on this wave's ordinary flyers only
//   tip, crunch:     replace the wave's notice line / its set-piece mark }
// A group: { enemy, path, count, interval, delay, elite?, hpScale?, pace? }. path: 1부 a road (N E W S), 2부 an opening slot (N E W S too: the deal turns it).
// A group made with horde() is a mass: its count, interval and delay are literal (seconds after the wave starts; the stage's count and tempo do
// not touch it), it teaches XP without raising the hero's prices, the spawner warns HORDE.warn s ahead (event hordeWarn) and s.hordes follows it.
// Groups marked twin:true are ordinary groups of a two-road wave; the mark only reaches the forecast (preview row `twin`).
export const HORDE = {
  warn: 4,            // seconds of notice before the first body
  sweepShare: 0.9,    // the share of a horde that must fall (not leak) for 'hordeSwept' to say clean:true
  sweepWindow: 1.5,   // seconds: the kills inside this window are one sweep (s.sweep.best, the gate's "largest single sweep")
  tiers: [20, 40, 80],// sweep sizes that emit 'sweep' (each once per sweep)
};
export const horde = (enemy, path, count, { span = 6, delay = 12, hpScale = 1, pace = 1 } = {}) =>
  ({ enemy, path, count, interval: span / Math.max(1, count - 1), delay, elite: false, hpScale, pace, horde: true, bonusXp: true });
// A file of a hand-made wave: `total` animals of one species on one road in packets of `size`, one packet every `every` s (the stage's tempo stretches it).
const files = (enemy, path, total, { first = 0, size = 4, every = 6, gap = 0.36, ...more } = {}) => {
  const list = [];
  for (let left = total, k = 0; left > 0; left -= size, k++) list.push({ enemy, path, count: Math.min(size, left), interval: gap, delay: first + k * every, elite: false, ...more });
  return list;
};
// The small ones come packed (a cannon's or a fountain's work), runners one behind another (a lane of their own: never closer than `gap`).
const pack = (enemy, path, total, more) => files(enemy, path, total, { size: 19, every: 7, gap: 0.095, ...more });
const run = (path, total, more) => files('weasel', path, total, { size: 8, every: 8, gap: 0.7, minInterval: 0.7, ...more });
const lead = (enemy, path, at) => ({ enemy, path, count: 1, interval: 0, delay: at, elite: false });
// G2: one road's threat marked for the forecast. Two of them in a wave ask for two different answers in two places at once.
const twin = groups => groups.map(g => ({ ...g, twin: true }));
// A wave whose crowd is the event: fewer ordinary animals around it (`count`), the mass on top.
const mass = (tip, count, ...add) => ({ count, add, ...(tip && { tip }) });

// Wave 5 from stage 2 on sends another body than the mass of wave 3 (owner: THREAT; docs/V6.md section 13): what swept the ants is the wrong answer now. It is
// written here, not drawn, so the forecast and the tip are right about it, and every body has been met in an earlier wave of the same story. No tip names a road.
const EXAM = {
  weasel: [45, 6, '이번 떼는 아주 빨라요. 느리게 하는 초소나 연발 새총이 좋아요.'],
  crow: [45, 6, '개미는 대포로 쓸었죠? 이번 떼는 하늘로 와요.'],
  hedgehog: [30, 5.5, '공처럼 굴러오는 떼예요. 구를 땐 솔방울이 튕겨요. 번개 버섯을 써 봐요.'],
  snail: [28, 5, '느리고 단단한 떼와 빠른 들쥐 떼가 같이 와요. 어느 쪽부터 막을까요?'],
  mole: [36, 5.5, '땅속으로 오는 떼예요. 낙엽 덫을 밟으면 퐁 튀어나와요.'],
  beetle: [14, 5, '갑옷 입은 떼예요. 번개와 햇살이 뚫고, 벌이 갑옷을 깎아요.'],
};
const exam = (enemy, path, delay) => horde(enemy, path, EXAM[enemy][0], { span: EXAM[enemy][1], delay });
// From stage 6 on the bodies take turns.
const TURNS = { mole: 36, crow: 50, hedgehog: 32, snail: 30, beetle: 14, weasel: 50 }, TURN = Object.keys(TURNS);
const LATE_TIP = { ...Object.fromEntries(TURN.map(id => [id, EXAM[id][2]])), snail: '느리고 단단한 떼가 몰려와요. 번개와 햇살이 껍데기를 뚫어요.' };

const winter = {
  1: {
    1: { count: 0.8 },
    2: { count: 0.85 },
    3: mass('개미 떼가 한 덩어리로 몰려와요!', 0.6, horde('ant', 'N', 90, { span: 3.2, delay: 16 })),
    4: { tip: '곧 멧돼지 대장이 와요. 큰 덩치엔 거울, 새총, 번개 버섯이 잘 들어요.' },
    5: mass('들쥐 떼가 한꺼번에 쏟아져요!', 0.6, horde('mouse', 'N', 90, { span: 3.6, delay: 15 })),
    6: { tip: '멧돼지 대장이 휘청이면 꿀단지를 던져요! 포효에 멈춘 초소는 곁에 가서 깨워요.' },
  },
  2: {
    1: { tip: '초소가 늘수록 새 초소는 비싸져요. 하나 더 지을까요, 있는 걸 키울까요?' },
    // (The second road has just opened: its first two attacks are a little softer than the curve, so a thin board is pressed, not run over.)
    2: { hp: 0.85, tip: '북쪽엔 단단한 달팽이, 동쪽엔 빠른 족제비가 같이 와요.', replace: [
      ...twin([...files('snail', 'N', 16, { every: 7 }), ...pack('ant', 'N', 57, { first: 3 })]), ...twin([...run('E', 32), ...pack('mouse', 'E', 57, { first: 5 })])] },
    3: { ...mass('동쪽에서 개미 떼가 한 덩어리로 몰려와요!', 0.65, horde('ant', 'E', 110, { span: 3.2, delay: 15, pace: 0.7 })), hp: 0.85 },
    5: { tip: EXAM.weasel[2], replace: [
      ...twin([...files('mole', 'E', 16, { every: 6 }), ...files('snail', 'E', 12, { first: 3, every: 8 })]), ...pack('mouse', 'N', 57, { every: 9 })],
      add: [exam('weasel', 'N', 15)] },
    6: { replace: [lead('moleking', 'E', 23), ...files('mole', 'E', 12, { every: 9 }), ...files('snail', 'N', 24, { every: 5 }), ...files('raccoon', 'N', 16, { first: 2, every: 7 }), ...pack('mouse', 'N', 95, { every: 7 })],
      add: [horde('ant', 'N', 90, { span: 3, delay: 20, pace: 0.7 })] },
  },
  3: {
    2: { tip: '서쪽 하늘엔 까마귀, 동쪽 땅엔 달팽이와 두더지가 같이 와요.', replace: [
      ...twin([...files('crow', 'W', 24, { every: 5 }), ...files('caterpillar', 'W', 6, { first: 3, size: 3, every: 12 })]),
      ...twin([...files('snail', 'E', 20, { every: 6 }), ...files('mole', 'E', 12, { first: 2, every: 9 })]), ...pack('ant', 'N', 95, { first: 2 })] },
    3: mass('동쪽에서 개미 떼가 한 덩어리로 몰려와요! 서쪽 하늘의 까마귀도 살펴요.', 0.65, horde('ant', 'E', 120, { span: 3.2, delay: 16, pace: 0.65, hpScale: 1.3 }), ...files('snail', 'E', 14, { first: 6, every: 6 })),
    4: { replace: [lead('moleking', 'E', 21), ...files('caterpillar', 'N', 24, { every: 5 }), ...files('snail', 'W', 32, { every: 4 }), ...pack('ant', 'W', 114, { first: 3, every: 6 })] },
    5: mass(EXAM.crow[2], 0.65, exam('crow', 'W', 15), ...files('crow', 'N', 16, { first: 6, every: 6 })),
    6: { air: 0.8, replace: [lead('crowking', 'W', 23), ...files('snail', 'E', 44, { every: 3 }), ...files('crow', 'E', 32, { first: 2, every: 5 }), ...files('caterpillar', 'N', 20, { first: 4, every: 6 }), ...pack('mouse', 'E', 114, { first: 3, every: 6 })],
      add: [horde('mouse', 'N', 120, { span: 3.2, delay: 20, pace: 0.65, hpScale: 1.3 })] },
  },
  4: {
    2: { tip: '남쪽엔 장수풍뎅이, 서쪽엔 구르는 고슴도치가 같이 와요.', replace: [
      ...twin([...files('beetle', 'S', 20, { every: 7 }), ...pack('ant', 'S', 57, { first: 4 })]), ...twin([...files('hedgehog', 'W', 20, { every: 6 }), ...files('crow', 'W', 16, { first: 3, every: 8 })]),
      ...files('crow', 'E', 16, { every: 8 }), ...pack('ant', 'N', 76, { first: 2, every: 9 })] },
    3: mass('북쪽에서 개미 떼가 한 덩어리로 몰려와요!', 0.65, horde('ant', 'N', 140, { span: 3.6, delay: 13 }), ...files('mole', 'S', 14, { first: 4, every: 5 })),
    5: mass(EXAM.hedgehog[2], 0.65, exam('hedgehog', 'E', 12), ...files('mole', 'W', 18, { first: 3, every: 5 })),
    6: mass(undefined, 0.85, horde('ant', 'N', 100, { span: 3, delay: 20 })),
  },
  5: {
    2: { tip: '동쪽엔 구르는 고슴도치, 북쪽엔 장수풍뎅이가 같이 와요.', replace: [
      ...twin([...files('hedgehog', 'E', 24, { every: 5 }), ...pack('mouse', 'E', 57, { first: 3 })]), ...twin([...files('beetle', 'N', 20, { every: 6 }), ...pack('ant', 'N', 38, { first: 4 })]),
      ...files('crow', 'W', 20, { every: 6 }), ...files('crow', 'S', 16, { first: 3, every: 7 }), ...run('S', 10, { first: 4 })] },
    3: mass('남쪽에서 개미 떼가 한 덩어리로 몰려와요!', 0.65, horde('ant', 'S', 150, { span: 3.6, delay: 12 })),
    5: mass(EXAM.snail[2], 0.6, exam('snail', 'E', 11), horde('mouse', 'W', 90, { span: 2.8, delay: 13 })),
    6: mass(undefined, 0.85, horde('ant', 'S', 110, { span: 3, delay: 18 })),
  },
};
// Stages 6-20 of 1부 (and 6-16 of 2부): one rule, and it breathes. Each act climbs (`step` 0, 1, 2) and the next one opens a little lower, so a hard stage is
// followed by a lighter one (THREAT.hp follows the same steps). What makes a stage hard is what the animals do together:
//   wave 2  shells down one road with an ant mass hidden behind them, runners and flyers down another
//   wave 3  the ant mass (two burrows from stage 9 on), and from step 1 crows over its road: what mows ants does not reach them
//   wave 4  shells and runners apart again, from step 1 crows over the shells and moles under the runners
//   wave 5  the body of the turn in a mass (and a mouse mass from a second burrow from stage 9 on), at step 2 a file of weasels through a third burrow
//   wave 6  the leaders; at step 2 one more mass behind them
// The roads rotate, and the tip names none of them: the run may deal the roads of a late wave anew (sim/roads.js), and the forecast says where it comes.
const ROADS = ['N', 'E', 'W', 'S'];
function late(stage, step, turn) {
  const n = Math.min(170, 125 + 5 * (stage - 6)), road = k => ROADS[(stage + k) % 4], two = stage >= 9, hpScale = 1.2 + 0.04 * (stage - 6);
  const crowd = (enemy, from, delay) => two ? [0, 2].map(k => horde(enemy, road(from + k), Math.round(n * 0.55), { span: 2.8, delay: delay + k / 2, hpScale })) : [horde(enemy, road(from), n, { span: 3.4, delay, hpScale })];
  const body = TURN[turn % TURN.length];
  // Shells down one road while runners and flyers take another.
  const shells = road(2), swift = road(3);
  const split = { beetle: shells, snail: shells, soldierAnt: shells, hedgehog: swift, weasel: swift, crow: swift };
  const crows = (path, total, first) => total ? files('crow', path, total, { first, every: 4 }) : [];
  return {
    2: { tip: '단단한 껍데기들 뒤에 개미 떼가 숨어서 와요!', split, add: [horde('ant', shells, 70 + 15 * step, { span: 2.6, delay: 16, hpScale })] },
    3: mass((two ? '개미 떼가 두 굴에서 한꺼번에 몰려와요!' : '개미 떼가 한 덩어리로 몰려와요!') + (step ? ' 그 위로 까마귀도 날아와요.' : ''), 0.65, ...crowd('ant', 0, 12), ...crows(road(0), 8 * step, 9)),
    4: { split, ...(step && { tip: '껍데기 줄 위로는 까마귀가, 달리는 동물 밑으로는 두더지가 같이 와요.', add: [...crows(shells, 8 * step, 6), ...files('mole', swift, 6 * step, { first: 4, every: 6 })] }) },
    5: mass(LATE_TIP[body], 0.65, horde(body, road(1), TURNS[body], { span: 5.5, delay: 11 }), ...(two ? crowd('mouse', 1, 11).slice(1) : []), ...(step > 1 ? run(road(2), 16, { first: 8 }) : [])),
    // The finale is a wall already (every site stands by stage 7): a little lower, so the hordes before it are the stage's heart.
    6: { hp: 0.88, ...(step > 1 && { add: [horde('ant', road(3), 90, { span: 3, delay: 22, hpScale })] }) } };
}
for (let stage = 6; stage <= 20; stage++) winter[stage] = late(stage, (stage - 6) % 3, stage - 6);   // 6-8, 9-11, 12-14, 15-17, 18-20
// The crows of stages 4 and 5 come from every side at once: as heavy as the rest they took the barn of a good board by themselves (data/v6/index.js air).
for (const [stage, list] of [[4, [1, 0.85, 0.8, 1, 1, 0.85]], [5, [1, 0.85, 0.68, 1, 0.85, 0.8]]]) list.forEach((air, i) => { if (air !== 1) (winter[stage][i + 1] ??= {}).air = air; });
// 2부 by hand (its stage 1 plays five waves, its stage 2 opens as strong as 1부's stage 3). The roads are opening slots: no tip names one.
const spring = {
  1: {
    1: { count: 0.8 },
    2: { count: 0.85 },
    3: mass(undefined, 0.75, horde('ant', 'N', 90, { span: 3.2, delay: 17 })),
    4: mass('들쥐 떼가 쏟아져요! 그다음엔 멧돼지 대장이 와요.', 0.65, horde('mouse', 'N', 90, { span: 3.6, delay: 15 })),
    5: { tip: '멧돼지 대장이 휘청이면 꿀단지를 던져요! 포효에 멈춘 초소는 곁에 가서 깨워요.' },
  },
  2: {
    1: { count: 0.85, split: { crow: 'N', snail: 'E', mole: 'E' }, tip: '초소가 늘수록 새 초소는 비싸져요. 하나 더 지을까요, 있는 걸 키울까요?' },
    2: { split: { crow: 'N', caterpillar: 'N', mole: 'E' }, hp: 0.85 },
    3: { ...mass('개미 떼가 한 덩어리로 몰려와요! 다른 길 하늘의 까마귀도 살펴요.', 0.65, horde('ant', 'E', 110, { span: 3.2, delay: 16, pace: 0.65 })), hp: 0.85 },
    5: mass(EXAM.weasel[2], 0.65, exam('weasel', 'N', 15)),
    6: { ...mass(undefined, 0.8, horde('ant', 'N', 90, { span: 3, delay: 20, pace: 0.65 })), hp: 0.92 },
  },
  3: {
    1: { split: { beetle: 'N', snail: 'N', crow: 'W' } },
    2: { split: { beetle: 'E', hedgehog: 'W', crow: 'W' } },
    3: mass('개미 떼가 한 덩어리로 몰려와요!', 0.65, horde('ant', 'W', 130, { span: 3.4, delay: 13 })),
    // (Crows over the files of the last waves: a board of ground towers alone has no answer to them.)
    4: { add: files('crow', 'W', 28, { first: 4, every: 5 }) },
    5: mass(EXAM.hedgehog[2], 0.65, exam('hedgehog', 'E', 12), ...files('crow', 'W', 16, { first: 5, every: 5 })),
    6: mass(undefined, 0.85, horde('ant', 'N', 100, { span: 3, delay: 20 }), ...files('crow', 'E', 36, { first: 3, every: 4 }), ...files('hedgehog', 'E', 10, { first: 8, every: 5 })),
  },
  4: {
    2: { split: { beetle: 'N', hedgehog: 'E', weasel: 'E', crow: 'W' } },
    3: mass('개미 떼가 한 덩어리로 몰려와요!', 0.6, horde('ant', 'S', 140, { span: 3.4, delay: 12 })),
    5: mass(EXAM.crow[2], 0.6, exam('crow', 'E', 12)),
    6: mass(undefined, 0.8, horde('ant', 'N', 100, { span: 3, delay: 20 })),
  },
  5: {
    2: { split: { beetle: 'N', crow: 'W', weasel: 'W' } },
    3: mass(undefined, 0.6, horde('ant', 'S', 130, { span: 3.4, delay: 12 })),
    5: mass(EXAM.snail[2], 0.6, exam('snail', 'N', 11), horde('mouse', 'S', 90, { span: 2.8, delay: 12 })),
    6: mass(undefined, 0.8, horde('ant', 'E', 110, { span: 3, delay: 18 })),
  },
};
for (let stage = 6; stage <= 16; stage++) spring[stage] = late(stage, [0, 1, 1, 2][(stage - 5) % 4], stage - 5);   // 2부's acts are four stages: 5-8, 9-12, 13-16
// 2부's own waves are half flyers, and whether a board has slings enough decided its late stages alone: two boards in three stood a whole stage with nobody at
// the keys, the third lost the barn to swallows with a careful hand. So what walks got much heavier there (threat.js LATE) and what flies keeps its old weight.
for (let stage = 6; stage <= 16; stage++) for (let wave = 1; wave <= 6; wave++) (spring[stage][wave] ??= {}).air = stage < 11 ? 0.24 : 0.28;
export const OVERLAY = { winter, spring };
