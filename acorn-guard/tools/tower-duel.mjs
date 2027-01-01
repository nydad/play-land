// Tower duel: one tower beside a straight road, a saturating stream of one animal type, real combat.
// Prints the effective damage per second (capped at the HP each hit removes) per family, level and
// branch, per 100 acorns invested, and relative to the cannon at the same level.
// Then, per animal type, the best branch per 100 acorns (top three and the winner's margin), which rows win or are weak
// (<= 30 % of the column's best) and each family's wins, and the pair gains: a tower's damage with a partner beside it over
// its damage alone (the pairings of SYNERGY, plus what the hornet's melt, the jet's push and, since 3.4.0, the seednet's drop give;
// over max(alone, 1), as the storm alone deals nothing to crows). tests/roles.test.mjs pins
// the structure: every type has its own best branch, no branch wins three types, every family wins one.
//   node tools/tower-duel.mjs [--level=5] [--scenarios=beetle,hedgehog,...] [--seconds=60] [--pairs=no]
//   node tools/tower-duel.mjs --stars=N [--level=5 ...]   every Lv5 tower in the table has N bought star upgrades (controlled: neutral
//     'refund' results, so only the growth of each star and the awakening count; the levelRoll is neutral too). Default ★0: neutral rolls.
//   node tools/tower-duel.mjs --standoff [--seconds=20]   3.4.0: the scarecrow's standoffs (PAIR_SCENARIOS): a sniper Lv5's gain with each
//     scarecrow beside it per leader, and the cap gate (beside one decoy Lv5 every leader still lands a stop in each 30 s window)
//   node tools/tower-duel.mjs --standoff=boots   3.8.0 봄숲: the 물장화 duel alone (gate 7, bootsReport); --standoff runs it last
//   node tools/tower-duel.mjs --standoff=mantis   3.9.0 꽃밭: the 꽃사마귀 여왕 with and without two scarecrows (G10, mantisReport)
//   node tools/tower-duel.mjs --standoff=stag   4.0.0 풍차 언덕: the 큰뿔 사슴 with and without a scripted log at each charge warning (G10, stagReport)
//   node tools/tower-duel.mjs --standoff=turtle   4.0.0 풍차 언덕: a turtle column before a sniper and a leaf trap or a second sniper (G10, turtleReport)
//   node tools/tower-duel.mjs --awaken [--seconds=60]   what each branch's awakening adds (3.1.5): the same tower at ★4, at ★5 and ★8
//     with and without the ability (ABILITIES {} through createSim's data), per role scenario; support branches through a mortar
//     beside them. The report prints the ability's own gain (on / off at the same stars) and the second tier over the first.
import { pathToFileURL } from 'node:url';
import { createSim } from './rules4.mjs';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { DT, HONEY } from '../src/data/constants.js';
import { ENEMIES } from '../src/data/enemies.js';
// 3.8.0 봄숲 1막: the 수달 대장's walk on a 2부 stage-4 board and the act-1 leaders' clocks (otterWalk, leaderClocks).
import { chapter } from '../src/sim/waves.js';
import { shallowsAt } from '../src/sim/zones.js';
import { sampleRoute, position } from '../src/sim/world.js';
import { startUlt } from '../src/sim/combat.js';
import { CROSSING_PLOT } from '../src/data/spring/layout.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_STRENGTH } from '../src/data/spring/standin.js';
import { SPRING_TUNING } from '../src/data/spring/tuning.js';
import { WAVES } from '../src/data/waves.js';
import { bossScale } from '../src/data/enemies.js';

// Spacing follows the real chapter 4-5 groups; the HP scale keeps every stream ahead of the strongest
// tower (about 6000 HP/s of supply), so the number is the tower's sustained damage, not the supply.
const SCENARIOS = {
  single: { enemy:'mouse', hp:1e9, interval:1000, count:1, stationary:true, note:'중립 표적 한 마리 · 단일 표적 계산값 / 예열 후 실측값' },
  beetle: { enemy: 'beetle', hp: 46, interval: 2, note: '갑옷 행렬(갑옷 12, 2초 간격)' },
  // v3.0.7: slow light-armoured bodies bunch up on the road, which is where one shell hits many.
  snail: { enemy: 'snail', hp: 60, interval: 0.35, note: '느린 달팽이 행렬(갑옷 5, 0.35초 간격 · 서로 붙어 와요)' },
  hedgehog: { enemy: 'hedgehog', hp: 67, interval: 1, note: '구르는 무리(굴 때 물리 ×0.2·폭발 ×0.5, 1초)' },
  ants: { enemy: 'ant', hp: 67, interval: 0.1, note: '개미 떼(물리 ×0.5, 0.1초)' },
  weasel: { enemy: 'weasel', hp: 177, interval: 0.65, note: '빠른 족제비(0.65초)' },
  elite: { enemy: 'beetle', hp: 23, interval: 4, elite: true, note: '왕관 정예 딱정벌레(tank, 체력 ×4, 4초)' },
  // v2.1: no sky lanes any more. Crows fly above the ground roads, so the crow column uses the same ground road.
  crow: { enemy: 'crow', hp: 75, interval: 0.5, note: '땅길 위로 나는 까마귀(0.5초)' },
  // Uncapped: the story caps a fodder body at 9 HP, which every area tower saturates; here the ants keep their scale (126 HP).
  swarm: { enemy: 'ant', hp: 14, interval: 0.01, uncapped: true, note: '단단한 개미 떼(체력 126, 0.01초): 초당 처리한 체력' },
  boss: { enemy: 'beetle', hp: 3000, interval: 1000, count: 1, elite: true, note: '혼자 지나가는 거대 정예: 한 번 지나가는 동안의 총 피해 ÷ 100(사거리도 실력)' },
  // v2.1: the leaf trap's road. Moles bob on one beat (2.4 s underground, 1.2 s up), so most towers only hit them half the time.
  mole: { enemy: 'mole', hp: 100, interval: 1, note: '두더지 줄(다 함께 2.4초 땅속·1.2초 위, 1초 간격)' },
  // v3.0.7: the healer's own column. Each ladybug mends the wounded friends within 3 m by 4 % of their health a second, so a
  // line of them only falls to bursts that outrun the mending, to bodies pushed or held apart, or to beams that stay on one.
  healer: { enemy: 'ladybug', hp: 120, interval: 0.7, note: '치유 무당벌레 줄(서로 4%씩 치료, 0.7초 간격)' },
  // 3.4.0: the dandelion's column. A bat flock weaves above the road in a tight stream, where one puff bursting in the sky hits many.
  bats: { enemy: 'bat', hp: 40, interval: 0.16, note: '박쥐 떼(지그재그 비행, 0.16초 간격)' },
};
// Scenarios of the awakening report only (not in the roles matrix): moderate health, so kills happen and an ability that lives on
// kills (the burst's spikes, the prism's rainbow, the hornet's lethal venom) shows; uncapped: the story's road factor leaves them
// alone. A row needs a stream the tower does not clear whole as it enters range (a wiped stream reads the same with and without an
// ability, whatever the tier: 'swarm' for the burst, 'flock' for the prism were such rows) and bodies that do die (the matrix
// scenarios keep every body alive on purpose, so no kill ability fires in them).
const AWAKEN_SCENARIOS = {
  pack: { enemy: 'hedgehog', hp: 10, interval: 0.5, uncapped: true, note: '무너지는 고슴도치 떼(체력 900, 0.5초): 처치가 일어나는 줄' },
  crown: { enemy: 'beetle', hp: 23, interval: 3, elite: true, note: '왕관 정예 딱정벌레(체력 ×4, 3초): 한 마리가 쓰러지면 곧 다음이 와요' },
  cohort: { enemy: 'beetle', hp: 30, interval: 2.5, elite: true, note: '왕관 정예 무리(체력 ×4, 2.5초): 표적이 자꾸 바뀌어요' },
  horde: { enemy: 'ant', hp: 40, interval: 0.01, uncapped: true, note: '빽빽한 개미 떼(체력 360, 0.01초): 한 방에 안 쓰러지고 서로 붙어 와요' },
  brood: { enemy: 'ant', hp: 110, interval: 0.03, uncapped: true, note: '더 단단한 개미 떼(체력 990, 0.03초)' },
  snails: { enemy: 'snail', hp: 20, interval: 0.2, uncapped: true, note: '달팽이 떼(체력 2200, 갑옷 5, 0.2초): 느려서 길게 이어 와요' },
  band: { enemy: 'beetle', hp: 15, interval: 0.3, uncapped: true, note: '딱정벌레 떼(체력 3900, 갑옷 12, 0.3초)' },
  dash: { enemy: 'weasel', hp: 45, interval: 0.4, uncapped: true, note: '빠른 족제비 떼(체력 990, 0.4초)' },
  // 3.4.0 the dandelion's rows: flyers that live through a burst or two.
  flock: { enemy: 'bat', hp: 150, interval: 0.3, uncapped: true, note: '단단한 박쥐 떼(체력 1800, 0.3초): 한 번 터져서는 안 떨어져요' },
  // v34 balance: 3600 HP (was 1200). At 1200 the starred towers emptied the stream: the seednet's own puffs at ★8 killed the crows before
  // the mortar's shells landed (the mortar beside it dealt less at ★8 than at ★5 with the ability off, 432 vs 469), and the fluff at ★8
  // took 70 % of the supply, so both rows read tier II low (fluff +13 % over tier I here, +38 % on these crows; seednet +2 % vs +9 %).
  crows: { enemy: 'crow', hp: 90, interval: 0.4, uncapped: true, note: '단단한 까마귀 떼(체력 3600, 0.4초)' },
};
// 3.4.0 standoffs (the scarecrow's pairs, not in the roles matrix): a leader that never walks (speed 0, health ×400 on a road of half a
// metre at (0,-25)) in front of the measured tower at P (0,-22), the partner at Q (-4,-22) beside it. What a scarecrow is for is the
// leader's stops (its roar, burial, freeze, acid, thorns, screech), so its gain is the measured tower's damage with it over without.
const standoff = (enemy, note) => ({ enemy, hp: 400, interval: 1000, count: 1, stationary: true, leader: true, note });
export const PAIR_SCENARIOS = {
  roar: standoff('boar', '멧돼지 대장의 포효(9초마다 9m, 4초 기절)'),
  fox: standoff('frostfox', '서리 여우의 얼음(14초마다 가까운 초소 셋, 5초)'),
  moleking: standoff('moleking', '두더지 왕의 흙 덮기(솟을 때마다 가까운 초소 셋, 9초)'),
  hedgeking: standoff('hedgeking', '고슴도치 대왕의 가시(12초마다 가까운 초소 셋, 4초)'),
  antking: standoff('antking', '개미왕의 개미산(12초마다 가까운 초소 둘, 6초)'),
  bear: standoff('bear', '대왕 곰의 울음(10초마다 6m, 4초)과 발 구르기(14초마다 둘, 8초)'),
  crowfall: standoff('crowking', '까마귀 왕의 울음(8초마다 7m, 3초)'),
};
// 3.7.0 솔숲 (docs/SEQUEL.md F5): the 독수리 대장's fight, not a standoff of the scarecrow's table (it stops no tower; its gust pushes the file behind
// it, and a 홀씨 그물 brings it down and holds its next gust). It stands on the standoff's road at `hp` times its species' health; eagleFight runs it
// to its fall.
export const FIGHT_SCENARIOS = {
  eagle: { ...standoff('eagle', '독수리 대장(12초마다 바람, 홀씨 그물에 1초 떨어지고 바람이 4초 늦어요)'), hp: 6 },
};
// A scenario by name: the role scenarios first, then the awakening rows' own, then the standoffs.
const scenarioOf = name => SCENARIOS[name] ?? AWAKEN_SCENARIOS[name] ?? PAIR_SCENARIOS[name];
const ATTACKERS = ['sling', 'cannon', 'fountain', 'hive', 'shroom', 'mirror', 'trap', 'dandelion'];
function field(sc,seconds,partner=null,off=false) {
  const plot = { id: 'P', chapter: 1, x: 0, z: -22, pad: [0, -19.75] };
  // A pairing partner (v3.0.7) stands 4 m upstream: the same stream passes it first.
  const plots = partner ? [plot, { id: 'Q', chapter: 1, x: -4, z: -22, pad: [-4, -19.75] }] : [plot];
  const road = { id: 'N', chapter: 1, air: false, points: sc.stationary ? [[0,-25],[0.5,-25]] : [[-16, -25], [60, -25]] };
  const count = sc.count ?? Math.ceil((seconds + 40) / sc.interval);
  // 3.4.0: every family is open (as in stage 1 of the game), so a pairing partner that is not an attacker can be built too.
  const chapter = { ...CHAPTERS[0], unlock: [...TOWER_ORDER], newPaths: ['N'], startMoney: 1e7 };
  return {
    ...(sc.stationary && {jackpots:false}),
    ...(off && {ABILITIES:{}}),
    MAP: { ...MAP, plots, paths: [road], heroStart: plot.pad },
    CHAPTERS: [chapter],
    WAVES: [[{ groups: [{ enemy: sc.enemy, count, path: 'N', delay: 0, interval: sc.interval, elite: !!sc.elite }] }]],
    TUNING: { ...TUNING, countMul: [1, 1, 1, 1, 1], intervalMul: [1, 1, 1, 1, 1], chapterHpMul: [sc.hp, 1, 1, 1, 1],
      ...((sc.stationary || sc.uncapped) && {roadFactor:undefined}),
      speedMul: [sc.stationary ? 0 : TUNING.speedMul[4], 1, 1, 1, 1], xpBase: 1e9, // chapter 5 walking speed
      // 3.4.0 a standoff's leader takes sc.hp times its species' health (a stage's own leader scale), so it outlives the measurement.
      ...(sc.leader && { bossHpMul: [sc.hp, 1, 1, 1, 1], finaleHpByBoss: {} }) },
  };
}
// opts.stars / opts.partnerStars: bought star upgrades set directly on the tower (neutral results, see the header); opts.off: no abilities;
// opts.log: an array that collects the sim's `ability` events; opts.seed: another run seed (default 3). To try other ability numbers, edit
// data/abilities.js and run --awaken: the report is the check.
const neutralRoll = () => ({ result: 'refund', jackpot: false });
const neutral = n => Array.from({ length: n }, neutralRoll);
// A Lv5 tower with n bought stars of neutral results (a fresh levelRoll and a fresh list of rolls each time).
const withStars = (tower, n) => { tower.levelRoll = neutralRoll(); tower.starUps = neutral(n); };
export function duel(name, family, lv, branch, seconds=60, partner=null, opts={}) {
  const sc=scenarioOf(name);
  // opts.v6 (6.0.0, tools/v6-duel.mjs): the new rules; opts.tables: parts of the rule set to try.
  const sim = createSim({ data: { ...field(sc,seconds,partner,opts.off), ...(opts.tables && { V6: opts.tables }) }, seed: opts.seed ?? 3, manualUpgrade: true, v6: !!opts.v6 }), s = sim.state;
  const run = n => { for (let i = 0; i < n; i++) { sim.step(DT); if (opts.log) for (const e of sim.drainEvents()) if (e.type === 'ability') opts.log.push(e); } };
  const runUntil = (seconds, done) => { for (let i = 0; i < seconds / DT && !done(); i++) sim.step(DT); };
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  ok({ type: 'skipIntro' });
  run(30);
  ok({ type: 'build', plotId: 'P', family });
  run(1);
  for (let l = 2; l <= lv; l++) {
    ok(l === 4 ? { type: 'branch', plotId: 'P', branch } : { type: 'upgrade', plotId: 'P' });
    run(1);
  }
  const t = s.towers[0];
  t.stars = 0;
  if (opts.stars !== undefined && lv === 5) withStars(t, opts.stars);
  const {dps:panel,expectedDps:expected}=sim.towerInfo(t.id);
  if (partner) {
    const q = s.plots.find(plot => plot.id === 'Q');
    Object.assign(s.hero, { x: q.padX, z: q.padZ });
    run(30);
    ok({ type: 'build', plotId: 'Q', family: partner.family });
    run(1);
    for (let l = 2; l <= (partner.level ?? 5); l++) {
      ok(l === 4 ? { type: 'branch', plotId: 'Q', branch: partner.branch } : { type: 'upgrade', plotId: 'Q' });
      run(1);
    }
    s.towers[1].stars = 0;
    // 3.4.0 review: stars (and the level roll that comes with them) only on a Lv5 partner, as in the game: a Lv1/Lv3/Lv4 partner given a
    // level roll grew by a step it cannot have (the chime Lv4 read 12 s over that step and hid its own lock-out of two leaders).
    if (opts.partnerStars !== undefined && (partner.level ?? 5) === 5) withStars(s.towers[1], opts.partnerStars);
  }
  // The hero stays far from the road: no throws, no cheering.
  Object.assign(s.hero, { x: 0, z: 25 });
  // Call the wave at once if the phase allows it; otherwise its countdown runs out on its own.
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  // The barn never falls in a duel; measure from the tower's first hit plus a short warm-up.
  s.barn.hp = s.barn.maxHp = 1e12;
  // A lone boss: the damage of one whole pass (range counts), in hundreds so it sits beside the DPS columns.
  if (sc.count === 1 && !sc.stationary) {
    runUntil(400, () => t.dmgDealt && !s.enemies.length);
    return { dps: t.dmgDealt / 100 };
  }
  runUntil(120, () => t.dmgDealt);
  run(Math.round((sc.stationary ? 12 : 5) / DT));
  // 6.0.0 opts.hold: an array that takes the seconds each body needed from x = -12 to x = 12 (nobody dies: the bodies are kept whole). opts.weak: the tower
  // only stands there.
  if (opts.hold) {
    const from = new Map();
    for (let i = 0, n = Math.round(seconds * 3 / DT); i < n; i++) {
      if (opts.weak) t.stunned = 1;
      run(1);
      for (const e of s.enemies) { e.hp = e.maxHp; if (e.x >= -12 && !from.has(e.id)) from.set(e.id, e.x < -11 ? i : -1); else if (e.x >= 12 && from.get(e.id) >= 0) { opts.hold.push((i - from.get(e.id)) * DT); from.set(e.id, -1); } }
    }
    return { dps: 0 };
  }
  const before = t.dmgDealt;
  // 3.4.0: the share of the measured time the tower stood stopped (a leader's stun or burial), and the second each stop landed.
  let stoppedTicks = 0, was = false;
  const stops = [];
  for (let i = 0, n = Math.round(seconds / DT); i < n; i++) {
    run(1);
    const now = t.stunned > 0 || t.disabled > 0;
    if (now) stoppedTicks++;
    if (now && !was) stops.push((i + 1) * DT);
    was = now;
  }
  return { panel, expected, dps: (t.dmgDealt - before) / seconds, stopped: stoppedTicks * DT / seconds, stops };
}

// The pairings the sim promises (SYNERGY): the first tower's damage with the partner beside it, over its damage alone.
// [pairing, scenario, tower, partner, what the table should show]
// A branch that only helps the others (fountain, queen, hornet, flip, jet) earns its place here instead of in a column.
export const PAIRS = [
  ['감전: 번개가 옹달샘에 젖은 적을', 'weasel', { family: 'shroom', level: 5, branch: 'A' }, { family: 'fountain', level: 5, branch: 'A' }],
  ['감전: 번개가 옹달샘에 젖은 적을', 'hedgehog', { family: 'shroom', level: 5, branch: 'A' }, { family: 'fountain', level: 5, branch: 'A' }],
  ['벌 독침: 새총이 독에 갑옷이 깎인 적을', 'beetle', { family: 'sling', level: 3 }, { family: 'hive', level: 5, branch: 'A' }],
  ['벌 독침: 새총이 독에 갑옷이 깎인 적을', 'snail', { family: 'sling', level: 3 }, { family: 'hive', level: 3 }],
  ['뒤집기: 새총이 뒤집힌 적을', 'elite', { family: 'sling', level: 3 }, { family: 'trap', level: 5, branch: 'A' }],
  ['깨짐: 박격포가 언 적을', 'snail', { family: 'cannon', level: 5, branch: 'A' }, { family: 'fountain', level: 5, branch: 'A' }],
  ['녹이기: 저격 망루가 말벌 독에 녹는 정예를', 'elite', { family: 'sling', level: 5, branch: 'A' }, { family: 'hive', level: 5, branch: 'B' }],
  ['밀치기: 박격포가 물대포에 밀려 뭉친 갑옷 행렬을', 'beetle', { family: 'cannon', level: 5, branch: 'A' }, { family: 'fountain', level: 5, branch: 'B' }],
  // 3.4.0 the seednet is a helper: the storm cannot aim at a crow at all, but one glued to the road is a ground body for it.
  ['추락: 천둥 버섯이 홀씨 그물에 떨어진 까마귀를', 'crow', { family: 'shroom', level: 5, branch: 'A' }, { family: 'dandelion', level: 5, branch: 'B' }],
  // 3.4.0: the scarecrow takes the frost fox's freeze for the sniper beside it (a standoff, PAIR_SCENARIOS).
  ['지킴: 저격 망루가 허수아비 곁에서 서리 여우를', 'fox', { family: 'sling', level: 5, branch: 'A' }, { family: 'scarecrow', level: 3 }],
];
// The gain over max(alone, 1) DPS: a tower that does nothing alone (the storm on crows) reads as its paired damage, not as infinity.
export function pairGain(name, tower, partner, seconds = 60) {
  const alone = duel(name, tower.family, tower.level, tower.branch, seconds).dps;
  const paired = duel(name, tower.family, tower.level, tower.branch, seconds, partner).dps;
  return { alone, paired, gain: paired / Math.max(alone, 1) };
}

// 3.4.0 the standoff table: per leader, a sniper Lv5's damage alone (and the share of the time it stood stopped), and its gain with each
// scarecrow beside it. The cap gate: beside one decoy Lv5, every leader still lands a stop on the sniper in each `window` s.
export const STANDOFF_PARTNERS = [['Lv1', { family: 'scarecrow', level: 1 }], ['Lv3', { family: 'scarecrow', level: 3 }],
  ['A5', { family: 'scarecrow', level: 5, branch: 'A' }], ['B5', { family: 'scarecrow', level: 5, branch: 'B' }]];
// Both towers wear neutral rolls (no star growth, no trait), so the decoy lies exactly its table's restraw.
const SNIPER = { family: 'sling', level: 5, branch: 'A' }, NEUTRAL = { stars: 0, partnerStars: 0 };
export function standoffRow(name, seconds = 20) {
  const alone = duel(name, SNIPER.family, SNIPER.level, SNIPER.branch, seconds, null, NEUTRAL);
  const gains = Object.fromEntries(STANDOFF_PARTNERS.map(([label, partner]) => {
    const r = duel(name, SNIPER.family, SNIPER.level, SNIPER.branch, seconds, partner, NEUTRAL);
    return [label, { gain: alone.dps > 0 ? r.dps / alone.dps : Infinity, stopped: r.stopped }];
  }));
  return { name, alone: alone.dps, stopped: alone.stopped, gains };
}
// 3.4.0 review: partner and stars choose the scarecrow (default the decoy Lv5 ★0); its stars grow its rattle and from ★5 awaken it (짚 분신
// takes the first stop of the wave standing). The 빠른 짚단 card needs no row of its own: at any stack it only brings a scarecrow down to
// WARD.minStraw, the decoy Lv5's own restraw (tests/star-traits.test.mjs).
export const GATE_PARTNERS = [['A5', STANDOFF_PARTNERS[2][1], 0], ['A5★3', STANDOFF_PARTNERS[2][1], 3], ['A5★5', STANDOFF_PARTNERS[2][1], 5],
  ['A5★8', STANDOFF_PARTNERS[2][1], 8], ['B5', STANDOFF_PARTNERS[3][1], 0], ['B5★8', STANDOFF_PARTNERS[3][1], 8],
  ['A4', { family: 'scarecrow', level: 4, branch: 'A' }, 0], ['B4', { family: 'scarecrow', level: 4, branch: 'B' }, 0]];
export function capGate(name, { windows = 3, window = 30, partner = STANDOFF_PARTNERS[2][1], stars = 0 } = {}) {
  const r = duel(name, SNIPER.family, SNIPER.level, SNIPER.branch, windows * window, partner, { stars: 0, partnerStars: stars });
  const per = Array.from({ length: windows }, (_, k) => r.stops.filter(at => at > k * window && at <= (k + 1) * window).length);
  return { name, stops: r.stops.length, per, stopped: r.stopped };
}
// 3.7.0 the eagle's fight: a sniper Lv5 (it reaches the sky) at P alone, the standoffs' tower; then the sniper with a ground-only Lv5 at R, which
// reaches the eagle only while a net holds it down (docs/SEQUEL.md F5 '그동안 땅 초소가 닿는다'): the mortar (cannon A), the shock mushroom
// (shroom B) and the flip trap (trap A), so the net's worth shows against the board around it. Each without and with a 홀씨 그물 Lv4 (dandelion
// branch B) at Q, all on neutral rolls, over EAGLE_SEEDS. A fight reports the winds the eagle cast (its bossCue), the seconds from its entry to its
// fall (fell: false when it outlived `limit`), each tower's share of the damage and the share of the fight the eagle spent on the road. The gate
// (docs/SEQUEL.md, 맞대결), per board: with the net at most half the winds, and the fall at least 20% sooner. It is judged on the boards with a
// ground tower beside the sniper (a board's third entry, `judged`); the sniper alone is reported only: it already hits a flyer, so grounding the
// eagle there can cancel winds but add no damage.
export const EAGLE_NET = { family: 'dandelion', level: 4, branch: 'B' }, EAGLE_GROUND = { family: 'cannon', level: 5, branch: 'A' }, EAGLE_SEEDS = [3, 4, 5, 6, 7];
export const EAGLE_BOARDS = [['저격 망루 Lv5', [['P', SNIPER]], false], ['저격 망루 Lv5 + 박격포 Lv5', [['P', SNIPER], ['R', EAGLE_GROUND]], true],
  ['저격 망루 Lv5 + 감전 버섯 Lv5', [['P', SNIPER], ['R', { family: 'shroom', level: 5, branch: 'B' }]], true],
  ['저격 망루 Lv5 + 뒤집기 덫 Lv5', [['P', SNIPER], ['R', { family: 'trap', level: 5, branch: 'A' }]], true]];
export function eagleFight(net, { board = EAGLE_BOARDS[1][1], seed = 3, limit = 600 } = {}) {
  const data = field(FIGHT_SCENARIOS.eagle, limit, EAGLE_NET);
  data.MAP.plots.push({ id: 'R', chapter: 1, x: 4, z: -22, pad: [4, -19.75] });
  const sim = createSim({ data, seed, manualUpgrade: true }), s = sim.state;
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  ok({ type: 'skipIntro' });
  run(30);
  const build = (plotId, tower) => {
    const plot = s.plots.find(p => p.id === plotId);
    Object.assign(s.hero, { x: plot.padX, z: plot.padZ });
    run(30);
    ok({ type: 'build', plotId, family: tower.family });
    run(1);
    for (let l = 2; l <= tower.level; l++) { ok(l === 4 ? { type: 'branch', plotId, branch: tower.branch } : { type: 'upgrade', plotId }); run(1); }
    const t = s.towers.find(o => o.plotId === plotId);
    t.stars = 0;
    if (tower.level === 5) withStars(t, 0);
  };
  for (const [plotId, tower] of board) build(plotId, tower);
  if (net) build('Q', EAGLE_NET);
  // The hero stays far from the road; the barn never falls.
  Object.assign(s.hero, { x: 0, z: 25 });
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  s.barn.hp = s.barn.maxHp = 1e12;
  sim.drainEvents();
  let winds = 0, from = null, i = 0, down = 0;
  for (const n = Math.round(limit / DT); i < n; i++) {
    sim.step(DT);
    for (const e of sim.drainEvents()) if (e.type === 'bossCue') winds++;
    if (from === null && s.enemies.length) from = i;
    else if (from !== null && !s.enemies.length) break;
    if (s.enemies[0]?.grounded === true) down++;
  }
  const dealt = Object.fromEntries(s.towers.map(t => [t.plotId, t.dmgDealt])), sum = Object.values(dealt).reduce((a, b) => a + b, 0) || 1;
  const time = from === null ? 0 : (i - from) * DT;
  return { winds, time, fell: from !== null && !s.enemies.length, shares: Object.fromEntries(Object.entries(dealt).map(([id, d]) => [id, d / sum])),
    down: time ? down * DT / time : 0 };
}
export function eagleRow(board = EAGLE_BOARDS[1][1], seeds = EAGLE_SEEDS) {
  const fights = net => seeds.map(seed => eagleFight(net, { board, seed })), mean = (list, f) => list.reduce((n, r) => n + f(r), 0) / list.length;
  const side = list => ({ winds: mean(list, r => r.winds), time: mean(list, r => r.time), fell: list.every(r => r.fell), down: mean(list, r => r.down),
    net: mean(list, r => r.shares.Q ?? 0), ground: mean(list, r => r.shares.R ?? 0) });
  const alone = side(fights(false)), netted = side(fights(true));
  return { alone, netted, winds: netted.winds / alone.winds, sooner: 1 - netted.time / alone.time };
}
function eagleReport() {
  console.log('독수리 대장과 맞서기: 홀씨 그물 Lv4(Q) 없이 / 있을 때, 시드 ' + EAGLE_SEEDS.join('·') + ' 평균 (게이트: 바람 ×0.50 이하, 20% 이상 빨리; ' +
    '땅 초소가 곁에 선 판만 judged, 저격 망루 혼자는 reported)');
  let misses = 0;
  for (const [label, board, judged] of EAGLE_BOARDS) {
    const r = eagleRow(board), pct = v => (100 * v).toFixed(0) + '%', pass = r.winds <= 0.5 && r.sooner >= 0.2;
    if (judged && !pass) misses++;
    console.log(label);
    for (const [name, x] of [['  그물 없이', r.alone], ['  홀씨 그물', r.netted]])
      console.log(name.padEnd(10) + ('바람 ' + x.winds.toFixed(1) + '번').padStart(10) + ('쓰러뜨리기 ' + x.time.toFixed(1) + '초' + (x.fell ? '' : '+')).padStart(16) +
        ('  땅에 ' + pct(x.down) + ' · 그물 몫 ' + pct(x.net) + ' · 땅 초소(R) 몫 ' + pct(x.ground)));
    console.log('  바람 ×' + r.winds.toFixed(2) + ', ' + pct(r.sooner) + ' 빨리: ' + (pass ? 'PASS' : 'FAIL') + (judged ? ' (judged)' : ' (reported, not judged)'));
  }
  console.log('게이트 4: ' + (misses ? 'FAIL (judged boards missed: ' + misses + ')' : 'PASS (every judged board)') + ', 그물 immune ' + ENEMIES.eagle.ability.net.immune + '초');
  if (misses) process.exitCode = 1;
  console.log('표적: ' + FIGHT_SCENARIOS.eagle.note);
}
// 3.8.0 봄숲 1막 (M2-build §5 gate 7, track (a)): the 수달 대장 against the 분수. A 2부 practice run of seed `seed` moves to stage 4 (all four
// slots: the S slot's head is always 'S', and its shallows band sits 11-14 m from the mouth on every deal), and its stage-4 wave list is the
// 수달 대장 alone (so it walks at the finale's health and pace: bossHpMul[3], finaleBossSpeed[4], with its bar and its dives). Three sites
// answer the head's first 40 m: the crossing's (CROSSING_PLOT.S), the other site that reaches the dry road before the band (the 분수's) and the
// next nearest to the band. Shrooms only: a 감전 버섯 Lv5 on the crossing and the next site, and on the third a 감전 버섯 Lv4 (1,472 acorns); with
// the 분수: a 얼음 샘 Lv5 (1,603 acorns) there in its place. No three towers fell 634,500 HP in one walk, so the 수달 대장 walks laps: past the
// last metre the towers reach (OTTER_LAP m beyond) it goes back to the mouth (never mid-dive), until it falls or `limit` s pass. The gate: it
// falls at least 20% sooner with the 분수. Neutral rolls; the hero stands far away; the barn never falls.
export const OTTER_SEEDS = [1, 2, 3], OTTER_LAP = 2;
const OTTER_SET = [['cross', 'shroom', 5, 'B'], ['next', 'shroom', 5, 'B']];
export function otterWalk(fountain, { seed = 1, limit = 1800 } = {}) {
  let c = null;
  const waves = SPRING_WAVES.map((w, i) => i === 3 ? [{ groups: [{ enemy: 'otterking', path: 'S', count: 1, delay: 0, interval: 1, elite: false }] }] : w);
  const sim = createSim({ seed, campaign: 'spring', practice: true, manualUpgrade: true, data: { jackpots: false, WAVES: waves } }, ctx => { c = ctx; }), s = sim.state;
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  s.chapter = 4; chapter(c, false);
  ok({ type: 'skipIntro' });
  s.money = 1e7;
  const route = c.paths.get('S'), band = shallowsAt(c).byPath.get('S'), at = d => sampleRoute(route, d, {});
  const near = (p, a, b) => { let m = Infinity; for (let d = a; d <= b; d += 0.25) { const o = at(d); m = Math.min(m, Math.hypot(p.x - o.x, p.z - o.z)); } return m; };
  const open = s.plots.filter(p => p.open), cross = open.find(p => p.id === CROSSING_PLOT.S);
  const dry = open.filter(p => p !== cross).sort((a, b) => near(a, 0, band[0]) - near(b, 0, band[0]))[0];
  const next = open.filter(p => p !== cross && p !== dry).sort((a, b) => near(a, band[0], band[1]) - near(b, band[0], band[1]))[0];
  const sites = { cross, dry, next };
  const build = (plot, family, level, branch) => {
    Object.assign(s.hero, { x: plot.padX, z: plot.padZ });
    run(30);
    ok({ type: 'build', plotId: plot.id, family });
    run(1);
    for (let l = 2; l <= level; l++) { ok(l === 4 ? { type: 'branch', plotId: plot.id, branch } : { type: 'upgrade', plotId: plot.id }); run(1); }
    const t = s.towers.find(o => o.plotId === plot.id);
    t.stars = 0;
    if (level === 5) withStars(t, 0);
    return t;
  };
  const towers = [...OTTER_SET, fountain ? ['dry', 'fountain', 5, 'A'] : ['dry', 'shroom', 4, 'B']].map(([site, ...tower]) => build(sites[site], ...tower));
  // A lap ends OTTER_LAP m past the last metre of the head's first 40 that a tower reaches.
  let lap = 0;
  for (let d = 0; d <= 40; d += 0.25) if (towers.some(t => { const p = c.plotById.get(t.plotId), o = at(d); return Math.hypot(p.x - o.x, p.z - o.z) <= t.range; })) lap = d;
  lap += OTTER_LAP;
  Object.assign(s.hero, { x: 30, z: 30 });
  s.barn.hp = s.barn.maxHp = 1e12;
  if (s.wave.canCall) ok({ type: 'ready' });
  while (!s.enemies.length) sim.step(DT);
  const e = s.enemies[0], m = c.mob.get(e), hp = e.maxHp;
  sim.drainEvents();
  let i = 0, laps = 1, tries = 0, splash = 0, breaks = 0, wet = 0, hidden = 0, fell = false;
  for (const n = Math.round(limit / DT); i < n; i++) {
    sim.step(DT);
    for (const v of sim.drainEvents()) {
      if (v.type === 'status' && v.status === 'dive' && v.on) tries++;
      if (v.type === 'bossAbility' && v.ability === 'splash') { tries++; splash++; }
      if (v.type === 'phaseBreak' && v.id === e.id) breaks++;
      if (v.type === 'kill' && v.id === e.id) fell = true;
    }
    if (fell || !s.enemies.includes(e)) break;
    if (e.wet > 0) wet++;
    if (e.hidden) hidden++;
    if (e.d >= lap && !e.diving) { const x = e.x, z = e.z; e.d = 0; position(e, route, m); c.grid.moved(e, x, z); laps++; }
  }
  const time = (i + 1) * DT, dealt = towers.reduce((n, t) => n + t.dmgDealt, 0) || 1;
  return { fell, time, hp, laps, tries, splash, breaks, wet: wet * DT / time, hidden: hidden * DT / time, band, lap,
    sites: Object.fromEntries(Object.entries(sites).map(([k, p]) => [k, p.id])), acorns: towers.reduce((n, t) => n + t.invested, 0),
    shares: Object.fromEntries(towers.map(t => [t.plotId + ' ' + t.type, t.dmgDealt / dealt])) };
}
export function otterRow(seeds = OTTER_SEEDS) {
  const side = fountain => seeds.map(seed => otterWalk(fountain, { seed })), mean = (list, f) => list.reduce((n, r) => n + f(r), 0) / list.length;
  const shrooms = side(false), fountain = side(true);
  return { shrooms, fountain, sooner: 1 - mean(fountain, r => r.time) / mean(shrooms, r => r.time) };
}
function otterReport() {
  const r = otterRow(), pct = v => (100 * v).toFixed(0) + '%', mean = (list, f) => list.reduce((n, x) => n + f(x), 0) / list.length;
  const first = r.shrooms[0];
  console.log('수달 대장과 분수 (게이트 7, 2부 4스테이지 S 머리, 여울 ' + first.band.join('-') + 'm, 한 바퀴 0-' + first.lap.toFixed(1) + 'm, 체력 ' + first.hp +
    ', 시드 ' + OTTER_SEEDS.join('·') + ' 평균): 감전 버섯만 / 얼음 샘이 마른 길(' + first.sites.dry + ')에 설 때');
  for (const [name, list] of [['  버섯만', r.shrooms], ['  분수', r.fountain]]) {
    const x = list[0];
    console.log(name.padEnd(8) + ('쓰러뜨리기 ' + mean(list, y => y.time).toFixed(1) + '초' + (list.every(y => y.fell) ? '' : '+')).padStart(18) +
      ('  바퀴 ' + mean(list, y => y.laps).toFixed(1) + ' · 잠수 시도 ' + mean(list, y => y.tries).toFixed(1) + ' · 첨벙 ' + mean(list, y => y.splash).toFixed(1) +
      ' · 막대 ' + mean(list, y => y.breaks).toFixed(1) + ' · 젖음 ' + pct(mean(list, y => y.wet)) + ' · 숨음 ' + pct(mean(list, y => y.hidden)) +
      ' · 도토리 ' + x.acorns + ' · 몫 ' + Object.entries(x.shares).map(([k, v]) => k + ' ' + pct(v)).join(', ')));
  }
  const pass = r.sooner >= 0.2 && r.fountain.every(x => x.fell) && r.shrooms.every(x => x.fell);
  console.log('게이트 7 (수달 대장): ' + pct(r.sooner) + ' 빨리 ' + (pass ? 'PASS' : 'FAIL') + ' (20% 이상, 둘 다 쓰러져야 해요)');
  if (!pass) process.exitCode = 1;
}
// 3.8.0 봄숲 1막 (M2-build §3.a.1 and §5 gate 7, report only): each act-1 finale's time to fall against its strength stage's 1부 finale leaders',
// one after another. The median tower set: the eagle fight's three sites with a 저격 망루 Lv5 (P), a 박격포 Lv5 (Q) and a 감전 버섯 Lv5 (R) on
// neutral rolls, against the leader standing still (the standoff's road, so its stops, armour and dives count) for `seconds` s; the clock is the
// leader's health at the median head (its stage's bossHpMul, 1부's at roadFactor 1) over the damage per second it took. A diver (the 수달 대장)
// gets a road one swim longer, swims it hidden and is set back on its spot when it comes up (the standoff's half-metre road would end its dive at
// the door).
const CLOCK_SET = [['P', SNIPER], ['Q', EAGLE_GROUND], ['R', { family: 'shroom', level: 5, branch: 'B' }]];
export function leaderDps(enemy, { seconds = 30, seed = 3 } = {}) {
  const data = field(standoff(enemy, ''), seconds, CLOCK_SET[1][1]), dive = ENEMIES[enemy].ability?.dive;
  data.MAP.plots.push({ id: 'R', chapter: 1, x: 4, z: -22, pad: [4, -19.75] });
  if (dive) data.MAP.paths = [{ ...data.MAP.paths[0], points: [[0, -25], [0.5 + dive.swim, -25]] }];
  let c = null;
  const sim = createSim({ data, seed, manualUpgrade: true, practice: true }, ctx => { c = ctx; }), s = sim.state;
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  ok({ type: 'skipIntro' });
  run(30);
  for (const [plotId, tower] of CLOCK_SET) {
    const plot = s.plots.find(p => p.id === plotId);
    Object.assign(s.hero, { x: plot.padX, z: plot.padZ });
    run(30);
    ok({ type: 'build', plotId, family: tower.family });
    run(1);
    for (let l = 2; l <= tower.level; l++) { ok(l === 4 ? { type: 'branch', plotId, branch: tower.branch } : { type: 'upgrade', plotId }); run(1); }
    const t = s.towers.find(o => o.plotId === plotId);
    t.stars = 0; withStars(t, 0);
  }
  Object.assign(s.hero, { x: 0, z: 25 });
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  s.barn.hp = s.barn.maxHp = 1e12;
  while (!s.enemies.length) sim.step(DT);
  const e = s.enemies[0], from = e.hp, m = c.mob.get(e);
  for (let i = 0; i < seconds / DT; i++) {
    sim.step(DT);
    if (dive && !e.diving && e.d > 0) { const x = e.x, z = e.z; e.d = 0; position(e, m.route, m); c.grid.moved(e, x, z); }
  }
  return (from - e.hp) / seconds;
}
// The leaders a stage is clocked on: act 1's finale (2부's health at the median head) and its strength stage's 1부 finale leaders (their health at
// roadFactor 1), each [species, health].
export function clockRows() {
  return [1, 2, 3, 4].map(st => {
    const k = SPRING_STRENGTH[st - 1], own = SPRING_WAVES[st - 1].at(-1).groups.filter(g => ENEMIES[g.enemy]?.boss).map(g => g.enemy);
    const theirs = WAVES[k - 1].at(-1).groups.filter(g => ENEMIES[g.enemy]?.boss).map(g => g.enemy);
    return { st, k, own: own.map(id => [id, ENEMIES[id].hp * bossScale(SPRING_TUNING, st, true, id)]),
      theirs: theirs.map(id => [id, ENEMIES[id].hp * bossScale(TUNING, k, true, id)]) };
  });
}
function clockReport(seconds = 30) {
  const dps = new Map(), clock = list => list.reduce((n, [id, hp]) => n + hp / (dps.get(id) ?? dps.set(id, leaderDps(id, { seconds })).get(id)), 0);
  console.log('대장 쓰러뜨리기 시간 (보고만, 중간 초소: 저격 망루 Lv5 · 박격포 Lv5 · 감전 버섯 Lv5, 선 채로 ' + seconds + '초 동안의 초당 피해로 셈)');
  for (const r of clockRows()) {
    const mine = clock(r.own), theirs = clock(r.theirs), names = list => list.map(([id, hp]) => id + ' ' + Math.round(hp)).join(' + ');
    console.log('2부 ' + r.st + '스테이지 ' + names(r.own) + ': ' + mine.toFixed(0) + '초 · 1부 ' + r.k + '스테이지 ' + names(r.theirs) + ': ' + theirs.toFixed(0) +
      '초 (×' + (mine / theirs).toFixed(2) + ')');
  }
  console.log('초당 피해: ' + [...dps].map(([id, v]) => id + ' ' + v.toFixed(0)).join(' · '));
}
// 3.8.0 봄숲 물장화 (M2-build §5 gate 7, track c): a leader that never walks (the standoff's road and health) in a hero honey pool (one pool kept
// live over it, as the hero's honey pot leaves it: HONEY.radius), without and with the boots (data/gear.js gearAt's tool override, data.gear),
// on neutral rolls, over BOOTS_SEEDS. Two boards: shrooms alone in reach (천둥 버섯 A at P, 감전 버섯 B at R; gate: their damage rises by ≥ 5%,
// the wet body taking 감전), and a mixed board (천둥 버섯 at P, 얼음 샘 at Q, 솜털 폭죽 at R; gate: neither the fountain's nor the dandelion's
// share of the damage drops by more than 2 points).
export const BOOTS_LEADERS = ['boar', 'kingbeetle', 'bear'], BOOTS_SEEDS = [3, 4, 5], BOOTS_ON = Object.freeze({ boots: true });
const STORM = { family: 'shroom', level: 5, branch: 'A' };
export const BOOTS_BOARDS = Object.freeze({
  shrooms: [['P', STORM], ['R', { family: 'shroom', level: 5, branch: 'B' }]],
  mixed: [['P', STORM], ['Q', { family: 'fountain', level: 5, branch: 'A' }], ['R', { family: 'dandelion', level: 5, branch: 'A' }]],
});
export function bootsDuel(leader, boots, { board = BOOTS_BOARDS.shrooms, seed = 3, seconds = 30 } = {}) {
  const data = field(standoff(leader, ''), seconds, EAGLE_NET);
  data.MAP.plots.push({ id: 'R', chapter: 1, x: 4, z: -22, pad: [4, -19.75] });
  if (boots) data.gear = BOOTS_ON;
  const sim = createSim({ data, seed, manualUpgrade: true }), s = sim.state;
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  ok({ type: 'skipIntro' });
  run(30);
  for (const [plotId, tower] of board) {
    const plot = s.plots.find(p => p.id === plotId);
    Object.assign(s.hero, { x: plot.padX, z: plot.padZ });
    run(30);
    ok({ type: 'build', plotId, family: tower.family });
    run(1);
    for (let l = 2; l <= tower.level; l++) { ok(l === 4 ? { type: 'branch', plotId, branch: tower.branch } : { type: 'upgrade', plotId }); run(1); }
    const t = s.towers.find(o => o.plotId === plotId);
    t.stars = 0;
    withStars(t, 0);
  }
  Object.assign(s.hero, { x: 0, z: 25 });
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  s.barn.hp = s.barn.maxHp = 1e12;
  for (let i = 0; i < 120 / DT && !s.enemies.some(e => e.boss); i++) sim.step(DT);
  const boss = s.enemies.find(e => e.boss), pool = { id: -1, x: boss.x, z: boss.z, r: HONEY.radius, t: HONEY.time, dur: HONEY.time };
  const step = () => { if (!s.pools.includes(pool)) s.pools.push(pool); pool.t = HONEY.time; sim.step(DT); };
  for (let i = 0; i < Math.round(5 / DT); i++) step();
  const before = Object.fromEntries(s.towers.map(t => [t.plotId, t.dmgDealt]));
  let wet = 0;
  for (let i = 0, n = Math.round(seconds / DT); i < n; i++) { step(); if (boss.wet > 0) wet++; }
  const dealt = Object.fromEntries(s.towers.map(t => [t.plotId, t.dmgDealt - before[t.plotId]])), sum = Object.values(dealt).reduce((a, b) => a + b, 0) || 1;
  return { dealt, sum, shares: Object.fromEntries(Object.entries(dealt).map(([id, d]) => [id, d / sum])), wet: wet * DT / seconds };
}
export function bootsRow(leader, board, seeds = BOOTS_SEEDS) {
  const side = boots => {
    const runs = seeds.map(seed => bootsDuel(leader, boots, { board, seed })), mean = f => runs.reduce((n, r) => n + f(r), 0) / runs.length;
    return { sum: mean(r => r.sum), wet: mean(r => r.wet), shares: Object.fromEntries(board.map(([id]) => [id, mean(r => r.shares[id] ?? 0)])) };
  };
  const off = side(false), on = side(true);
  return { off, on, gain: on.sum / off.sum - 1 };
}
function bootsReport() {
  const pct = v => (100 * v).toFixed(1) + '%';
  console.log('물장화: 꿀 웅덩이 속 멈춰 선 대장, 물장화 없이 / 신고, 시드 ' + BOOTS_SEEDS.join('·') + ' 평균 (게이트: 버섯 피해 +5% 이상; 섞인 판에서 분수·민들레 몫이 2점 넘게 줄지 않기)');
  let misses = 0;
  for (const leader of BOOTS_LEADERS) {
    const shrooms = bootsRow(leader, BOOTS_BOARDS.shrooms), mixed = bootsRow(leader, BOOTS_BOARDS.mixed);
    const drop = id => 100 * (mixed.off.shares[id] - mixed.on.shares[id]);
    const pass = shrooms.gain >= 0.05 && drop('Q') <= 2 && drop('R') <= 2;
    if (!pass) misses++;
    console.log(leader);
    console.log('  버섯 둘(P 천둥·R 감전)  피해 ' + Math.round(shrooms.off.sum) + ' → ' + Math.round(shrooms.on.sum) + ' (' + (shrooms.gain >= 0 ? '+' : '') + pct(shrooms.gain) +
      '), 젖은 시간 ' + pct(shrooms.off.wet) + ' → ' + pct(shrooms.on.wet));
    console.log('  섞인 판 몫  천둥 버섯 ' + pct(mixed.off.shares.P) + ' → ' + pct(mixed.on.shares.P) + ' · 얼음 샘 ' + pct(mixed.off.shares.Q) + ' → ' + pct(mixed.on.shares.Q) +
      ' · 솜털 폭죽 ' + pct(mixed.off.shares.R) + ' → ' + pct(mixed.on.shares.R) + ' (피해 ' + Math.round(mixed.off.sum) + ' → ' + Math.round(mixed.on.sum) + ')');
    console.log('  ' + (pass ? 'PASS' : 'FAIL') + ': 버섯 ' + (shrooms.gain >= 0 ? '+' : '') + pct(shrooms.gain) + ', 분수 몫 -' + drop('Q').toFixed(1) + '점, 민들레 몫 -' + drop('R').toFixed(1) + '점');
  }
  console.log('게이트 7 물장화: ' + (misses ? 'FAIL (' + misses + ' leaders)' : 'PASS (every leader)'));
  if (misses) process.exitCode = 1;
}

// 3.9.0 꽃밭 (M3 brief G10): the 꽃사마귀 여왕 standing on the standoff's road at `hp` × its health, two snipers Lv5 (P, Q: both inside its 5 m)
// shooting it to its fall, without and with two straw scarecrows Lv3 (R, S: each within its guard of one sniper) that take its stops, on neutral
// rolls over MANTIS_SEEDS. The gate: the countering setup kills it at least 20% faster.
export const MANTIS_FIGHT = { ...standoff('mantis', '꽃사마귀 여왕(12·10.5·9초마다 5m 안 초소 둘을 3초 멈춰요)'), hp: 10 }, MANTIS_SEEDS = [3, 4, 5];
const MANTIS_CROW = { family: 'scarecrow', level: 3 };
export function mantisFight(scarecrows, { seed = 3, limit = 600 } = {}) {
  const data = field(MANTIS_FIGHT, limit, SNIPER);
  data.MAP.plots.push({ id: 'R', chapter: 1, x: 4, z: -22, pad: [4, -19.75] }, { id: 'S', chapter: 1, x: -8, z: -22, pad: [-8, -19.75] });
  const sim = createSim({ data, seed, manualUpgrade: true }), s = sim.state;
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  ok({ type: 'skipIntro' });
  run(30);
  const build = (plotId, tower) => {
    const plot = s.plots.find(p => p.id === plotId);
    Object.assign(s.hero, { x: plot.padX, z: plot.padZ });
    run(30);
    ok({ type: 'build', plotId, family: tower.family });
    run(1);
    for (let l = 2; l <= tower.level; l++) { ok(l === 4 ? { type: 'branch', plotId, branch: tower.branch } : { type: 'upgrade', plotId }); run(1); }
    const t = s.towers.find(o => o.plotId === plotId);
    t.stars = 0;
    if (tower.level === 5) withStars(t, 0);
  };
  build('P', SNIPER); build('Q', SNIPER);
  if (scarecrows) { build('R', MANTIS_CROW); build('S', MANTIS_CROW); }
  Object.assign(s.hero, { x: 0, z: 25 });
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  s.barn.hp = s.barn.maxHp = 1e12;
  sim.drainEvents();
  let stops = 0, decoys = 0, from = null, i = 0;
  for (const n = Math.round(limit / DT); i < n; i++) {
    sim.step(DT);
    for (const e of sim.drainEvents()) if (e.type === 'bossAbility' && e.ability === 'stop') stops++; else if (e.type === 'decoy') decoys++;
    if (from === null && s.enemies.length) from = i;
    else if (from !== null && !s.enemies.length) break;
  }
  return { time: from === null ? 0 : (i - from) * DT, fell: from !== null && !s.enemies.length, stops, decoys };
}
function mantisReport() {
  const mean = (list, f) => list.reduce((n, r) => n + f(r), 0) / list.length;
  const off = MANTIS_SEEDS.map(seed => mantisFight(false, { seed })), on = MANTIS_SEEDS.map(seed => mantisFight(true, { seed }));
  const tOff = mean(off, r => r.time), tOn = mean(on, r => r.time), faster = 1 - tOn / tOff, pass = faster >= 0.2 && [...off, ...on].every(r => r.fell);
  console.log('꽃사마귀 여왕: 저격 망루 Lv5 둘이 쓰러뜨리는 시간, 허수아비 Lv3 둘 없이 / 곁에 두고, 시드 ' + MANTIS_SEEDS.join('·') + ' 평균 (게이트: 20% 이상 빨리)');
  console.log('  없이 ' + tOff.toFixed(1) + '초 (멈춤 ' + mean(off, r => r.stops).toFixed(1) + '번) → 허수아비 ' + tOn.toFixed(1) + '초 (멈춤 ' + mean(on, r => r.stops).toFixed(1) +
    '번, 허수아비가 대신 맞음 ' + mean(on, r => r.decoys).toFixed(1) + '번)');
  console.log('게이트 10 꽃사마귀 여왕: ' + (pass ? 'PASS' : 'FAIL') + ' (' + (100 * faster).toFixed(1) + '% 빨리)');
  if (!pass) process.exitCode = 1;
}
// 4.0.0 풍차 언덕 (M4 brief G10): the 큰뿔 사슴 walking the standoff board's long road at `hp` × its health past two snipers Lv5 (P, Q), laps as
// the 수달 대장's walk (past the last metre they reach, OTTER_LAP m beyond, it goes back to the mouth, never in a charge), without and with a
// scripted log: at each charge warning (bossAbility 'horns') the hero's log is thrown at once (combat.js startUlt with the charge full: the
// board's one stage is below the skill's), so it falls
// (콰당) instead of running. Neutral rolls over STAG_SEEDS. The gate: the logs fell it at least 20% sooner.
export const STAG_FIGHT = { enemy: 'stag', hp: 30, interval: 1000, count: 1, leader: true, note: '큰뿔 사슴(10·8·6초마다 1초 예고 뒤 6m 돌진, 불 통나무에 2초 넘어져요)' };
export const STAG_SEEDS = [3, 4, 5];
export function stagFight(logs, { seed = 3, limit = 900 } = {}) {
  let c = null;
  const data = field(STAG_FIGHT, limit, SNIPER);
  const sim = createSim({ data, seed, practice: true, manualUpgrade: true }, ctx => { c = ctx; }), s = sim.state;
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  ok({ type: 'skipIntro' });
  run(30);
  const towers = ['P', 'Q'].map(plotId => {
    const plot = s.plots.find(p => p.id === plotId);
    Object.assign(s.hero, { x: plot.padX, z: plot.padZ });
    run(30);
    ok({ type: 'build', plotId, family: SNIPER.family });
    run(1);
    for (let l = 2; l <= 5; l++) { ok(l === 4 ? { type: 'branch', plotId, branch: SNIPER.branch } : { type: 'upgrade', plotId }); run(1); }
    const t = s.towers.find(o => o.plotId === plotId);
    t.stars = 0; withStars(t, 0);
    return t;
  });
  const route = c.paths.get('N');
  let lap = 0;
  for (let d = 0; d <= route.length; d += 0.25) {
    const o = sampleRoute(route, d, {});
    if (towers.some(t => Math.hypot(t.x - o.x, t.z - o.z) <= t.range)) lap = d;
  }
  lap += OTTER_LAP;
  Object.assign(s.hero, { x: 0, z: 25 });
  s.barn.hp = s.barn.maxHp = 1e12;
  if (s.wave.canCall) ok({ type: 'ready' });
  while (!s.enemies.length) sim.step(DT);
  const e = s.enemies[0], m = c.mob.get(e);
  sim.drainEvents();
  let i = 0, warns = 0, downs = 0, thrown = 0, laps = 1, fell = false;
  for (const n = Math.round(limit / DT); i < n; i++) {
    sim.step(DT);
    for (const v of sim.drainEvents()) {
      if (v.type === 'bossAbility' && v.id === e.id && v.ability === 'horns') {
        warns++;
        if (logs) {
          // The hero steps beside it for the throw (in reach) and back to the yard: its boomerang never adds to the log's side.
          Object.assign(s.hero, { x: e.x, z: e.z + 4, ult: 1e9, ultReady: true, casting: 0, logPreview: null }); s.logs.length = 0;
          const why = startUlt(c);
          Object.assign(s.hero, { x: 0, z: 25 });
          if (why) throw Error('log: ' + why);
          thrown++;
        }
      }
      if (v.type === 'bossAbility' && v.id === e.id && v.ability === 'down') downs++;
      if (v.type === 'kill' && v.id === e.id) fell = true;
    }
    if (fell || !s.enemies.includes(e)) break;
    if (e.d >= lap && !e.horns && !e.charging && !e.down) { const x = e.x, z = e.z; e.d = 0; m.runTo = 0; position(e, route, m); c.grid.moved(e, x, z); laps++; }
  }
  return { time: (i + 1) * DT, fell, warns, downs, thrown, laps, hp: e.maxHp, lap };
}
function stagReport() {
  const mean = (list, f) => list.reduce((n, r) => n + f(r), 0) / list.length;
  const off = STAG_SEEDS.map(seed => stagFight(false, { seed })), on = STAG_SEEDS.map(seed => stagFight(true, { seed }));
  const tOff = mean(off, r => r.time), tOn = mean(on, r => r.time), sooner = 1 - tOn / tOff, pass = sooner >= 0.2 && [...off, ...on].every(r => r.fell);
  console.log('큰뿔 사슴 (체력 ' + off[0].hp + ', 한 바퀴 0-' + off[0].lap.toFixed(1) + 'm): 저격 망루 Lv5 둘이 쓰러뜨리는 시간, 통나무 없이 / 돌진 예고마다 통나무, 시드 ' +
    STAG_SEEDS.join('·') + ' 평균 (게이트: 20% 이상 빨리)');
  console.log('  없이 ' + tOff.toFixed(1) + '초 (예고 ' + mean(off, r => r.warns).toFixed(1) + '번, 바퀴 ' + mean(off, r => r.laps).toFixed(1) + ') → 통나무 ' + tOn.toFixed(1) +
    '초 (예고 ' + mean(on, r => r.warns).toFixed(1) + '번, 던짐 ' + mean(on, r => r.thrown).toFixed(1) + ', 콰당 ' + mean(on, r => r.downs).toFixed(1) + ', 바퀴 ' + mean(on, r => r.laps).toFixed(1) + ')');
  console.log('게이트 10 큰뿔 사슴: ' + (pass ? 'PASS' : 'FAIL') + ' (' + (100 * sooner).toFixed(1) + '% 빨리)');
  if (!pass) process.exitCode = 1;
}
// 4.0.0 풍차 언덕 (M4 brief G10): a column of 거북 (TURTLE_COLUMN; its health 4 units, so two snipers fell about half of it) past a sniper Lv5 (P) and, upstream at Q, a leaf trap Lv5 (its pops flip a
// shelled turtle) or a second sniper; the turtles the two fell in `seconds` s after a warm-up, on neutral rolls over STAG_SEEDS. The gate: the
// trap's pair fells them at least 20% faster than two snipers (the snipers' big hits shell a turtle at once, and its shell takes × shell.guard).
export const TURTLE_COLUMN = { enemy: 'turtle', hp: 4, interval: 1.6, note: '거북 행렬(체력 880, 갑옷 8, 1.6초 간격 · 1초에 12% 잃으면 2초 껍데기)' };
export function turtleFight(partner, { seed = 3, seconds = 90 } = {}) {
  const data = field(TURTLE_COLUMN, seconds + 60, partner);
  const sim = createSim({ data, seed, manualUpgrade: true }), s = sim.state;
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  ok({ type: 'skipIntro' });
  run(30);
  for (const [plotId, tower] of [['P', SNIPER], ['Q', partner]]) {
    const plot = s.plots.find(p => p.id === plotId);
    Object.assign(s.hero, { x: plot.padX, z: plot.padZ });
    run(30);
    ok({ type: 'build', plotId, family: tower.family });
    run(1);
    for (let l = 2; l <= tower.level; l++) { ok(l === 4 ? { type: 'branch', plotId, branch: tower.branch } : { type: 'upgrade', plotId }); run(1); }
    const t = s.towers.find(o => o.plotId === plotId);
    t.stars = 0; if (tower.level === 5) withStars(t, 0);
  }
  Object.assign(s.hero, { x: 0, z: 25 });
  s.barn.hp = s.barn.maxHp = 1e12;
  if (s.wave.canCall) ok({ type: 'ready' });
  run(Math.round(20 / DT));
  sim.drainEvents();
  let kills = 0, shells = 0, flips = 0;
  for (let i = 0, n = Math.round(seconds / DT); i < n; i++) {
    sim.step(DT);
    for (const v of sim.drainEvents()) {
      if (v.type === 'kill' && v.enemy === 'turtle') kills++;
      if (v.type === 'status' && v.status === 'shell' && v.on) shells++;
      if (v.type === 'status' && v.status === 'bare' && v.on) flips++;
    }
  }
  return { kills, shells, flips, rate: kills / seconds };
}
function turtleReport() {
  const mean = (list, f) => list.reduce((n, r) => n + f(r), 0) / list.length, trap = { family: 'trap', level: 5, branch: 'A' };
  const two = STAG_SEEDS.map(seed => turtleFight(SNIPER, { seed })), paired = STAG_SEEDS.map(seed => turtleFight(trap, { seed }));
  const a = mean(two, r => r.rate), b = mean(paired, r => r.rate), faster = b / Math.max(a, 1e-9) - 1, pass = faster >= 0.2;
  console.log(TURTLE_COLUMN.note + ': 저격 망루 Lv5 곁에 저격 망루 Lv5 / 낙엽 덫 Lv5, 90초 동안 쓰러뜨린 수, 시드 ' + STAG_SEEDS.join('·') + ' 평균 (게이트: 20% 이상 빨리)');
  console.log('  저격 둘 ' + mean(two, r => r.kills).toFixed(1) + '마리 (껍데기 ' + mean(two, r => r.shells).toFixed(1) + '번) → 덫과 함께 ' + mean(paired, r => r.kills).toFixed(1) +
    '마리 (껍데기 ' + mean(paired, r => r.shells).toFixed(1) + '번, 뒤집힘 ' + mean(paired, r => r.flips).toFixed(1) + '번)');
  console.log('게이트 10 거북: ' + (pass ? 'PASS' : 'FAIL') + ' (' + (100 * faster).toFixed(1) + '% 빨리)');
  if (!pass) process.exitCode = 1;
}
function standoffReport(seconds) {
  console.log('대장과 맞서기(' + seconds + '초): 저격 망루 Lv5가 혼자일 때 초당 피해·멈춘 시간 비율, 짚 허수아비가 곁(Q)에 있을 때의 배율');
  console.log('대장'.padEnd(12) + '혼자'.padStart(8) + '멈춤'.padStart(7) + STANDOFF_PARTNERS.map(([label]) => label.padStart(9)).join(''));
  for (const name of Object.keys(PAIR_SCENARIOS)) {
    const r = standoffRow(name, seconds);
    console.log(name.padEnd(12) + String(Math.round(r.alone)).padStart(8) + r.stopped.toFixed(2).padStart(7) +
      STANDOFF_PARTNERS.map(([label]) => ('×' + r.gains[label].gain.toFixed(2)).padStart(9)).join(''));
  }
  console.log('\n상한 점검: 허수아비 하나 곁에서도 대장마다 30초 창마다 한 번은 저격 망루를 멈춰야 해요 (30초 창별 멈춤 횟수, 서리 여우는 예외)');
  console.log('대장'.padEnd(12) + GATE_PARTNERS.map(([label]) => label.padStart(9)).join(''));
  for (const name of Object.keys(PAIR_SCENARIOS)) {
    const cells = GATE_PARTNERS.map(([, partner, stars]) => { const g = capGate(name, { partner, stars }); return (g.per.every(n => n >= 1) ? '' : '!') + g.per.join('/'); });
    console.log(name.padEnd(12) + cells.map(cell => cell.padStart(9)).join(''));
  }
  console.log('(A5 = 큰 허수아비 Lv5, B5 = 풍경 허수아비 Lv5, ★5부터 각성; !는 30초 동안 한 번도 못 멈춘 창이 있다는 뜻)');
  console.log('\n표적: ' + Object.entries(PAIR_SCENARIOS).map(([n, sc]) => n + ' = ' + sc.note).join('\n      '));
}
// The table behind the printout: one row per family (Lv1-3) or branch (Lv4-5), one cell per scenario.
// v34 balance: a Lv5 row wears neutral rolls by default (stars 0, a neutral level roll), so a lucky level-up roll cannot hide a tie
// (the coil led the healer column by x1.20 on its random roll, x1.04 on a neutral one).
export function matrix(level, { scenarios = Object.keys(SCENARIOS).filter(n => n !== 'single'), seconds = 60, stars = 0 } = {}) {
  const rows = [];
  const cost = f => [1, 2, 3, 4, 5].slice(0, level).reduce((n, l) => n + levelCost(f, l), 0);
  for (const family of ATTACKERS) {
    const found = level <= 3 ? [[null, family]] : Object.entries(TOWERS[family].branches).map(([key, b]) => [key, family + '/' + b.id]);
    for (const [branch, label] of found) {
      const cells = {};
      for (const name of scenarios) {
        const r = duel(name, family, level, branch, seconds, null, { stars });
        cells[name] = { dps: r.dps, per100: 100 * r.dps / cost(family), panel: r.panel };
      }
      rows.push({ family, branch, label, cost: cost(family), cells });
    }
  }
  return rows;
}
// Scenarios whose supply caps what any tower can take (every tower reads about the same) say little about roles.
const UNRANKED = new Set(['ants', 'single']);
// Who is best per acorn in each column, and where each row wins or is weak (<= `weak` of the column's best).
export function roleReport(rows, { weak = 0.3 } = {}) {
  const names = Object.keys(rows[0].cells).filter(n => !UNRANKED.has(n));
  const columns = {};
  for (const n of names) {
    const ranked = rows.map(r => ({ label: r.label, family: r.family, per100: r.cells[n].per100 })).sort((a, b) => b.per100 - a.per100);
    columns[n] = { top: ranked.slice(0, 3), margin: ranked[1].per100 > 0 ? ranked[0].per100 / ranked[1].per100 : Infinity, best: ranked[0].per100 };
  }
  const wins = Object.fromEntries(rows.map(r => [r.label, names.filter(n => columns[n].top[0].label === r.label)]));
  const weakAt = Object.fromEntries(rows.map(r => [r.label, names.filter(n => r.cells[n].per100 <= weak * columns[n].best)]));
  const familyWins = Object.fromEntries([...new Set(rows.map(r => r.family))].map(f => [f,
    names.filter(n => columns[n].top[0].family === f)]));
  return { names, columns, wins, weakAt, familyWins };
}

// ---- 3.1.5 awakening: what each branch's ability adds in the scenarios of its role ----
// Each branch is run at ★4 (no ability), and at ★5 and ★8 with the ability and with ABILITIES {} (the same stars, so the growth
// of the extra stars cancels out). A support branch (the fountain's two, whose own damage is not its job) stands beside a Lv5 mortar
// and the number is the mortar's damage. [label, family, branch, [scenarios...], support]: support true measures a mortar A Lv5 beside the
// branch, a tower ({family, branch}, 3.4.0: the scarecrow's sniper) measures that tower at Lv5 instead.
export const AWAKEN_ROWS = [
  ['저격 망루 급소 사격', 'sling', 'A', ['elite', 'beetle']],
  ['연발 새총 솔방울 소나기', 'sling', 'B', ['weasel', 'crow']],
  ['박격포 불씨 포탄', 'cannon', 'A', ['snail', 'beetle']],
  ['가시 폭탄 연쇄 가시', 'cannon', 'B', ['horde', 'brood']],
  ['뒤집기 덫 거대 덫', 'trap', 'A', ['elite', 'beetle']],
  ['줄줄이 덫 지뢰밭', 'trap', 'B', ['mole']],
  ['얼음 샘 빙결 지대', 'fountain', 'A', ['snail', 'beetle'], true],
  ['물대포 해일', 'fountain', 'B', ['beetle', 'snail'], true],
  ['여왕벌 벌떼 군단', 'hive', 'A', ['snail', 'beetle']],
  ['말벌 치명 독', 'hive', 'B', ['pack', 'dash']],
  ['천둥 버섯 낙뢰', 'shroom', 'A', ['hedgehog', 'weasel']],
  ['감전 버섯 과충전', 'shroom', 'B', ['healer']],
  ['돋보기 태양 집광', 'mirror', 'A', ['crown', 'cohort']],
  ['프리즘 무지개 분광', 'mirror', 'B', ['snails', 'band']],
  // 3.4.0: the fluff's seed shower in its own flock and the crows; the seednet's sticky seeds measured as the mortar's damage on the
  // birds the seednet holds down (its job is the others' damage, like the fountains').
  ['솜털 폭죽 홀씨 소나기', 'dandelion', 'A', ['flock', 'crows']],
  ['홀씨 그물 끈끈 홀씨', 'dandelion', 'B', ['crows'], true],
  // 3.4.0 the scarecrow's two rows: their job is the sniper beside them in a leader's standoff (PAIR_SCENARIOS), so the number is the
  // sniper's damage. 짚 분신 takes the first stop of a wave standing and lengthens the fooled leader's taunt; 종소리 응원 hastes a tower
  // the chime woke, which only happens where a stop gets past the chime (the bear's roar and stomp come close together), so its row is
  // the bear's.
  ['큰 허수아비 짚 분신', 'scarecrow', 'A', ['antking', 'crowfall'], SNIPER],
  ['풍경 허수아비 종소리 응원', 'scarecrow', 'B', ['bear'], SNIPER],
];
const AWAKEN_SEEDS = [3, 4, 5];
export function awakenRow([label, family, branch, scenarios, support], seconds = 60, seeds = AWAKEN_SEEDS) {
  const rows = [];
  for (const name of scenarios) {
    // The mean over a few run seeds: a duel is chaotic (which shell lands where), a single seed moves by 10 % or more.
    const measured = support === true ? { family: 'cannon', branch: 'A' } : support;
    const run = (stars, off) => seeds.reduce((sum, seed) => sum + (support
      ? duel(name, measured.family, 5, measured.branch, seconds, { family, level: 5, branch }, { stars: 0, partnerStars: stars, off, seed }).dps
      : duel(name, family, 5, branch, seconds, null, { stars, off, seed }).dps), 0) / seeds.length;
    const base = run(4, true), off5 = run(5, true), on5 = run(5, false), off8 = run(8, true), on8 = run(8, false);
    rows.push({ name, base, off5, on5, off8, on8, gain1: on5 / off5 - 1, gain2: on8 / off8 - 1, second: (on8 / off8) / (on5 / off5) - 1,
      vs4at5: on5 / base - 1, vs4at8: on8 / base - 1 });
  }
  return { label, rows };
}
function awakenReport(seconds) {
  const sign = v => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
  console.log('각성 측정 (' + seconds + '초 · 시드 ' + AWAKEN_SEEDS.join(',') + ' 평균, 초당 실효 피해): 같은 별 수에서 능력을 켠 것 ÷ 끈 것, 각성 II ÷ 각성 I');
  console.log('목표: 각성 I +25~40%, 각성 II는 I보다 +15~25% 더. 받침 초소(얼음 샘·물대포·홀씨 그물)는 옆 박격포가, 허수아비는 곁의 저격 망루가 입힌 피해.');
  console.log('갈래'.padEnd(26) + '표적'.padEnd(10) + '★4'.padStart(8) + '★5끔'.padStart(8) + '★5켬'.padStart(8) + '★8끔'.padStart(8) + '★8켬'.padStart(8) +
    '각성 I'.padStart(9) + '각성 II'.padStart(9) + 'II/I'.padStart(8) + '★5/★4'.padStart(9) + '★8/★4'.padStart(9));
  for (const row of AWAKEN_ROWS) {
    const { label, rows } = awakenRow(row, seconds);
    for (const r of rows) console.log(label.padEnd(26) + r.name.padEnd(10) + [r.base, r.off5, r.on5, r.off8, r.on8].map(v => String(Math.round(v)).padStart(8)).join('') +
      sign(r.gain1).padStart(9) + sign(r.gain2).padStart(9) + sign(r.second).padStart(8) + sign(r.vs4at5).padStart(9) + sign(r.vs4at8).padStart(9));
  }
  const used = [...new Set(AWAKEN_ROWS.flatMap(row => row[3]))];
  console.log('\n표적: ' + used.map(n => n + ' = ' + scenarioOf(n).note).join('\n      '));
}
function main() {
  const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  if ('awaken' in args) return awakenReport(Number(args.seconds ?? 60));
  // 3.7.0: --standoff=eagle runs the eagle's fight alone; --standoff runs the scarecrow's table and then the eagle's.
  if (args.standoff === 'eagle') return eagleReport();
  // 3.8.0: --standoff=otterking runs the 수달 대장's walk (gate 7) and the act-1 leaders' clocks; --standoff ends with both.
  if (args.standoff === 'otterking') { otterReport(); console.log(''); return clockReport(); }
  if (args.standoff === 'boots') return bootsReport();
  // 3.9.0: --standoff=mantis runs the 꽃사마귀 여왕's fight with and without two scarecrows (G10); --standoff ends with it.
  if (args.standoff === 'mantis') return mantisReport();
  // 4.0.0: --standoff=stag and --standoff=turtle run act 4's two duels (G10).
  if (args.standoff === 'stag') return stagReport();
  if (args.standoff === 'turtle') return turtleReport();
  if ('standoff' in args) { standoffReport(Number(args.seconds ?? 20)); console.log(''); eagleReport(); console.log(''); otterReport(); console.log(''); clockReport(); console.log(''); bootsReport(); console.log(''); return mantisReport(); }
  const level = Number(args.level ?? 5), seconds = Number(args.seconds ?? 60);
  const names = (args.scenarios ?? Object.keys(SCENARIOS).filter(n=>n!=='single').join(',')).split(',');
  const stars = args.stars === undefined ? undefined : Number(args.stars);
  const rows = matrix(level, { scenarios: names, seconds, stars });
  console.log('Lv' + level + (level === 5 ? ' ★' + (stars ?? 0) : '') + ' 실측 초당 피해(넘친 피해 제외) · 도토리 100개당 · 같은 Lv 대포(가장 센 갈래) 대비');
  console.log('갈래'.padEnd(18) + names.map(n => n.padStart(20)).join(''));
  const cannons = Object.fromEntries(names.map(n => [n,
    Math.max(...rows.filter(r => r.family === 'cannon').map(r => r.cells[n].dps ?? 0))]));
  for (const r of rows) {
    const cells = names.map(n => {
      const cell = r.cells[n], cannon = cannons[n];
      if (n==='single') return (cell.panel.toFixed(1)+' / '+cell.dps.toFixed(1)).padStart(20);
      const rel = cannon > 0 ? (cell.dps / cannon).toFixed(2) : '-';
      return (Math.round(cell.dps) + ' ' + cell.per100.toFixed(1) + ' ×' + rel).padStart(20);
    });
    console.log((r.label + ' ' + r.cost).padEnd(18) + cells.join(''));
  }
  for (const n of names) console.log(n + ': ' + SCENARIOS[n].note);
  if (names.includes('single') && names.length === 1) return;
  const report = roleReport(rows);
  console.log('\n유형별 도토리 100당 1등(2·3등) — 1등이 2등의 몇 배인지');
  for (const n of report.names) {
    const c = report.columns[n];
    console.log(n.padEnd(9) + c.top.map(t => t.label + ' ' + t.per100.toFixed(1)).join(' > ') + '  (×' + c.margin.toFixed(2) + ')');
  }
  console.log('\n1등 한 유형 / 약한 유형(1등의 30% 이하)');
  for (const r of rows) console.log(r.label.padEnd(16) + ('1등: ' + (report.wins[r.label].join(',') || '-')).padEnd(32) + '약함: ' + (report.weakAt[r.label].join(',') || '-'));
  if (args.pairs !== 'no') {
    console.log('\n짝 시너지: 옆에 짝이 있을 때 앞 초소가 입히는 피해 ÷ 혼자일 때');
    for (const [what, scenario, tower, partner] of PAIRS) {
      const r = pairGain(scenario, tower, partner, Math.min(seconds, 40));
      const label = o => o.family + (o.branch ? '/' + TOWERS[o.family].branches[o.branch].id : '') + ' Lv' + o.level;
      console.log((what + ' (' + label(tower) + ' + ' + label(partner) + ', ' + scenario + ')').padEnd(78) + '×' + r.gain.toFixed(2) + '  (' + Math.round(r.alone) + ' → ' + Math.round(r.paired) + ')');
    }
  }
  console.log('\n초소별 1등: ' + Object.entries(report.familyWins).map(([f, w]) => f + ' ' + (w.join(',') || '-')).join(' · '));
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) main();
