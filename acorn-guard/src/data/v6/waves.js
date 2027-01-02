// 6.0.0 the wave overlay (G2 two threats at once, G3 HORDES). Owner: THREAT. Read only under s.run.v6, laid over the campaign's own wave table
// (data/waves.js, data/spring/waves.js) when the run is made: OVERLAY[campaign][stage][wave 1..6] = {
//   add:     [group, ...] appended after the wave's own groups (so a saved crown plan keeps its indexes)
//   replace: [group, ...] instead of the wave's own groups (a whole new wave; `add` still goes after it)
//   split:   { species: road, ... } the wave's ordinary files of that species all leave this burrow, marked twin (two threats, two roads, one moment)
//   count, hp, pace: multipliers on this wave's ordinary groups (on top of THREAT.ramp)
//   air: one more health multiplier, on this wave's ordinary flyers only
//   lead:    the wave's last leader (and only he) leaves his burrow so many seconds into it
//   tip, crunch:     replace the wave's notice line / its set-piece mark }
// A group: { enemy, path, count, interval, delay, elite?, hpScale?, pace? }. path: 1부 a road (N E W S), 2부 an opening slot (N E W S too: the deal turns it).
// A group made with horde() is a mass: its count, interval and delay are literal (seconds after the wave starts; the stage's count and tempo do
// not touch it), it teaches XP without raising the hero's prices, the spawner warns HORDE.warn s ahead (event hordeWarn) and s.hordes follows it.
// Groups marked twin:true are ordinary groups of a two-road wave; the mark only reaches the forecast (preview row `twin`).
import { THREAT } from './threat.js';
export const HORDE = {
  warn: 6.5,          // seconds of notice before the first body (time to walk to that road; the hush begins 4 s before it)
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
    1: { tip: '같은 초소가 둘을 넘으면 값이 점점 올라요. 여러 초소를 골고루 섞어 봐요!' },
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
// Stages 6-20 of 1부 (and 6-16 of 2부): six shapes, dealt so that no stage is like the one before it. They used to be one rule with the roads turned, and from stage
// 8 on nobody read the card any more. Each act still climbs (`step` 0, 1, 2) and the next one opens a little lower (THREAT.hp follows the same steps).
//   hidden  shells down one road with an ant mass behind them; what mows ants does not reach the crows over them
//   rush    everything runs: weasels down two roads, a mouse mass, a weasel mass
//   night   moles under one road and crows over another, a mole mass, a crow mass
//   siege   no mass at first: one line of hard bodies that does not end, then masses behind beetles
//   twins   two small leaders at once in wave 3, each down a road of its own
//   storm   quiet waves, and one that comes from everywhere
// A shape that comes back does not come back the same (`turn` 0, 1, 2: how often the campaign has played it): its waves are dealt in another order (ORDER), its
// small ones change kind, and the storm breaks a wave later or a wave sooner. The last wave has six endings of its own (ENDS), dealt by stage.
// The roads rotate, and the tip names none of them: the run may deal the roads of a late wave anew (sim/roads.js), and the forecast says where it comes.
const ROADS = ['N', 'E', 'W', 'S'];
const LEADS = [['boar', 'moleking'], ['crowking', 'boar'], ['kingbeetle', 'moleking'], ['moleking', 'boar']];
// carry: armoured ants run in the same dust; no hand stops them and no cone does much to them (data/v6/hands.js, dust.js).
function shaper(stage, step, turn) {
  const n = Math.min(170, 125 + 5 * (stage - 6)), road = k => ROADS[(stage + k) % 4], hpScale = 1.2 + 0.04 * (stage - 6), armed = stage >= 8;
  const small = (kind, k, delay, part = 1) => [horde(turn % 2 ? kind === 'ant' ? 'mouse' : 'ant' : kind, road(k), Math.round(n * part), { span: 3.4 * part, delay, hpScale }), ...(armed ? [horde('soldierAnt', road(k), 5 + 2 * step, { span: 2, delay: delay + 0.8 })] : [])];
  const big = (kind, k, delay, part = 1) => horde(kind, road(k), Math.round(TURNS[kind] * part), { span: 5.5 * part, delay });
  return { n, road, small, big, step, turn };
}
const SHAPES = {
  hidden: ({ road, small, big, step }) => ({
    2: { tip: '단단한 껍데기들 뒤에 작은 떼가 숨어서 와요!', split: { beetle: road(2), snail: road(2), soldierAnt: road(2), hedgehog: road(3), weasel: road(3), crow: road(3) }, add: small('ant', 2, 16, 0.6) },
    3: mass('작은 떼가 두 굴에서 한꺼번에 몰려와요!', 0.65, ...small('ant', 0, 12, 0.6), ...small('ant', 2, 12.5, 0.6)),
    4: { split: { beetle: road(2), snail: road(2), weasel: road(3), hedgehog: road(3) }, tip: '껍데기 줄 위로는 까마귀가, 달리는 동물 밑으로는 두더지가 같이 와요.', add: [...files('crow', road(2), 8 + 2 * step, { first: 6, every: 4 }), ...files('mole', road(3), 8 + 6 * step, { first: 4, every: 6 })] },
    5: mass(LATE_TIP.beetle, 0.65, big('beetle', 1, 11), ...small('mouse', 3, 13, 0.7)),
  }),
  rush: ({ road, small, big }) => ({
    2: { tip: '빠른 족제비들이 두 길로 달려와요. 느리게 하는 초소가 좋아요.', count: 0.85, add: [...run(road(3), 32), ...run(road(1), 16, { first: 5 })] },
    3: mass('작은 떼가 지나가면 족제비 떼가 바로 따라와요!', 0.65, ...small('mouse', 0, 12), big('weasel', 2, 19, 0.6)),
    4: mass(LATE_TIP.hedgehog, 0.75, big('hedgehog', 1, 12), ...run(road(3), 24, { first: 4 })),
    5: mass(LATE_TIP.weasel, 0.65, big('weasel', 0, 11, 1.2), ...small('ant', 2, 13, 0.7)),
  }),
  night: ({ road, small, big }) => ({
    2: { tip: '땅속으로는 두더지, 하늘로는 까마귀가 와요.', count: 0.85, split: { mole: road(0), crow: road(2) }, add: [...files('mole', road(0), 24, { every: 5 }), ...files('crow', road(2), 20, { first: 4, every: 5 })] },
    3: mass('두더지 떼가 땅속으로 와요! 다른 길에선 작은 떼가 달려와요.', 0.65, big('mole', 1, 11), ...small('mouse', 3, 14, 0.8)),
    4: mass('까마귀 떼가 하늘을 덮어요! 땅은 두더지가 맡았대요.', 0.7, big('crow', 0, 12, 0.85), ...files('mole', road(2), 16, { first: 5, every: 5 })),
    5: mass(LATE_TIP.hedgehog, 0.65, big('hedgehog', 2, 11), ...small('ant', 0, 13, 0.7)),
  }),
  siege: ({ road, small, big, step }) => ({
    2: { tip: '단단한 동물이 끊이지 않고 줄지어 와요. 갑옷을 깎는 초소가 좋아요.', count: 0.8, add: [...files('snail', road(0), 26, { size: 2, every: 2.2, gap: 0.6 }), ...files('beetle', road(2), 12 + 2 * step, { size: 1, every: 3 })] },
    3: mass('장수풍뎅이 떼가 길을 열면 족제비가 뒤따라요!', 0.7, big('beetle', 1, 10), ...files('weasel', road(1), 24, { first: 15, size: 3, every: 2.4, gap: 0.5 })),
    4: mass('작은 떼 둘이 양쪽에서 조여 와요!', 0.65, ...small('ant', 0, 12, 0.7), ...small('mouse', 2, 15, 0.7)),
    5: mass(LATE_TIP.snail, 0.65, big('snail', 3, 10), ...small('ant', 3, 15, 0.8)),
  }),
  twins: ({ road, small, big }, stage) => ({
    2: { tip: '단단한 껍데기와 달리는 동물이 다른 길로 같이 와요.', split: { beetle: road(1), snail: road(1), weasel: road(3), hedgehog: road(3) }, add: small('mouse', 3, 15, 0.5) },
    3: mass('작은 대장 둘이 다른 길로 함께 와요!', 0.65, lead(LEADS[stage % 4][0], road(0), 9), lead(LEADS[stage % 4][1], road(2), 21), ...small('mouse', 1, 16, 0.7)),
    4: mass('작은 떼가 두 굴에서 한꺼번에 몰려와요!', 0.65, ...small('ant', 1, 12, 0.6), ...small('ant', 3, 12.5, 0.6)),
    5: mass(LATE_TIP.mole, 0.65, big('mole', 2, 11), ...small('mouse', 0, 13, 0.7)),
  }),
  storm: ({ road, small, big }) => ({
    1: { count: 0.75 },
    2: { count: 0.7, tip: '오늘은 숲이 이상하게 조용해요. 언제 터질지 몰라요.' },
    3: { count: 0.75, tip: '아직도 조용해요. 곧 큰 떼가 와요! 도토리를 아끼지 말고 준비해요.' },
    4: mass('사방에서 떼가 차례로 몰려와요!', 0.7, ...small('ant', 0, 10, 0.75), ...small('mouse', 1, 17, 0.75), ...small('ant', 2, 24, 0.75), big('weasel', 3, 31, 0.7)),
    5: mass(LATE_TIP.snail, 0.65, big('snail', 1, 11), ...small('mouse', 3, 14, 0.7)),
  }),
};
// Which of a shape's own waves 2-5 stands at each place, by the time it has come: the second visit opens with its heavy mass and keeps its opening for the end, the
// third brings the crossed roads first. Two small leaders stay in wave 3 (4.0.0 sends one of its own in wave 4). The storm breaks in wave 4, then 5, then 3.
const ORDER = { storm: [[2, 3, 4, 5], [2, 3, 5, 4], [3, 4, 2, 5]], twins: [[2, 3, 4, 5], [4, 3, 2, 5]], all: [[2, 3, 4, 5], [5, 4, 3, 2], [4, 2, 5, 3]] };
// The last wave of a late stage: what comes around its leaders. `road(3)` is a road of the stage's rotation; `push` closes an act.
//   push   three pushes with a breath between them, and the last leader walks in with the third
//   guard  one road: shells in front, a great mass right behind them
//   jaws   two masses at the same moment on two roads
//   tide   four small heaps, one road after another, and no end to the running about
//   under  mice on the road and moles below it
//   hush   hardly anybody, and then the largest mass of the stage
const ENDS = {
  push: ({ small, big }) => ({ hp: 0.88, lead: THREAT.finale.lead, add: [...small('ant', 3, 20, 0.6), big('weasel', 1, 42, 0.7), ...small('mouse', 2, 64, 0.8)] }),
  guard: ({ road, small }) => ({ hp: 0.88, tip: '단단한 동물이 앞장서고 바로 뒤에 큰 떼가 따라와요. 앞줄부터 뚫어요!', split: { beetle: road(3), snail: road(3) }, add: small('ant', 3, 20, 0.85) }),
  jaws: ({ small }) => ({ hp: 0.88, tip: '두 길에서 같은 순간에 떼가 쏟아져요. 어느 쪽에 설지 미리 정해요.', add: [...small('ant', 3, 22, 0.5), ...small('mouse', 1, 22.5, 0.5)] }),
  tide: ({ road, n }) => ({ hp: 0.88, tip: '작은 떼가 길을 바꿔 가며 잇따라 와요. 다음 길을 먼저 봐요.', add: [3, 1, 2, 0].map((k, i) => horde(i % 2 ? 'mouse' : 'ant', road(k), Math.round(n * 0.3), { span: 1.4, delay: 14 + 10 * i, hpScale: 1.5 })) }),
  under: ({ small, big }) => ({ hp: 0.86, tip: '길 위로는 작은 떼가, 땅속으로는 두더지 떼가 같이 와요.', add: [...small('mouse', 3, 18, 0.6), big('mole', 3, 23, 0.6)] }),
  hush: ({ small }) => ({ hp: 0.9, count: 0.85, tip: '조용하다고 마음 놓지 마요. 끝 무렵에 오늘 제일 큰 떼가 와요!', add: small('ant', 1, 38, 1) }),
};
function late(stage, step, shape, turn, end) {
  const k = shaper(stage, step, turn), rows = SHAPES[shape](k, stage), order = (ORDER[shape] ?? ORDER.all)[turn], out = { ...(rows[1] && { 1: rows[1] }) };
  order.forEach((from, i) => { out[i + 2] = rows[from]; });
  return { ...out, 6: ENDS[end](k) };
}
// The shape and the ending of every late stage, from stage 6 on.
export const SHAPE = {
  winter: ['hidden', 'rush', 'twins', 'night', 'siege', 'storm', 'twins', 'hidden', 'rush', 'night', 'storm', 'siege', 'hidden', 'night', 'storm'],
  spring: ['rush', 'night', 'siege', 'hidden', 'storm', 'twins', 'night', 'rush', 'siege', 'storm', 'twins'],
};
export const ENDING = {
  winter: ['jaws', 'tide', 'push', 'guard', 'under', 'hush', 'push', 'tide', 'jaws', 'hush', 'push', 'guard', 'under', 'jaws', 'push'],
  spring: ['guard', 'tide', 'push', 'jaws', 'hush', 'under', 'push', 'tide', 'guard', 'jaws', 'push'],
};
const turnOf = (list, i) => list.slice(0, i).filter(shape => shape === list[i]).length;
for (let stage = 6; stage <= 20; stage++) { const i = stage - 6; winter[stage] = late(stage, i % 3, SHAPE.winter[i], turnOf(SHAPE.winter, i), ENDING.winter[i]); }   // acts: 6-8, 9-11, 12-14, 15-17, 18-20
// The crows killed one run in two of the late winter by themselves: out of their own night they are half as heavy.
for (let stage = 6; stage <= 20; stage++) for (let wave = 1; wave <= 6; wave++) (winter[stage][wave] ??= {}).air = SHAPE.winter[stage - 6] === 'night' ? 0.75 : 0.5;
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
    1: { count: 0.85, split: { crow: 'N', snail: 'E', mole: 'E' }, tip: '같은 초소가 둘을 넘으면 값이 점점 올라요. 여러 초소를 골고루 섞어 봐요!' },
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
for (let stage = 6; stage <= 16; stage++) { const i = stage - 6; spring[stage] = late(stage, [0, 1, 1, 2][(stage - 5) % 4], SHAPE.spring[i], turnOf(SHAPE.spring, i), ENDING.spring[i]); }   // 2부's acts are four stages: 5-8, 9-12, 13-16
// 2부's own waves are half flyers, and whether a board has slings enough decided its late stages alone: two boards in three stood a whole stage with nobody at
// the keys, the third lost the barn to swallows with a careful hand. So what walks got much heavier there (threat.js LATE) and what flies keeps its old weight.
for (let stage = 6; stage <= 16; stage++) for (let wave = 1; wave <= 6; wave++) (spring[stage][wave] ??= {}).air = stage < 11 ? 0.24 : 0.28;
export const OVERLAY = { winter, spring };
