// Tower duel: one tower beside a straight road, a saturating stream of one animal type, real combat.
// Prints the effective damage per second (capped at the HP each hit removes) per family, level and
// branch, per 100 acorns invested, and relative to the cannon at the same level.
//   node tools/tower-duel.mjs [--level=5] [--scenarios=beetle,hedgehog,...] [--seconds=60]
import { pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWERS, levelCost } from '../src/data/towers.js';
import { DT } from '../src/data/constants.js';

// Spacing follows the real chapter 4-5 groups; the HP scale keeps every stream ahead of the strongest
// tower (about 6000 HP/s of supply), so the number is the tower's sustained damage, not the supply.
export const SCENARIOS = {
  beetle: { enemy: 'beetle', hp: 46, interval: 2, note: '갑옷 행렬(갑옷 12, 2초 간격)' },
  hedgehog: { enemy: 'hedgehog', hp: 67, interval: 1, note: '구르는 무리(굴 때 물리 ×0.2·폭발 ×0.5, 1초)' },
  ants: { enemy: 'ant', hp: 67, interval: 0.1, note: '개미 떼(0.1초 간격)' },
  weasel: { enemy: 'weasel', hp: 177, interval: 0.65, note: '빠른 족제비(0.65초)' },
  elite: { enemy: 'beetle', hp: 23, interval: 4, elite: true, note: '왕관 정예 딱정벌레(tank, 체력 ×4, 4초)' },
  // v2.1: no sky lanes any more. Crows fly above the ground roads, so the crow column uses the same ground road.
  crow: { enemy: 'crow', hp: 75, interval: 0.5, note: '땅길 위로 나는 까마귀(0.5초)' },
  swarm: { enemy: 'ant', hp: 2.35, interval: 0.02, note: '촘촘한 개미 떼(0.02초 간격)' },
  boss: { enemy: 'beetle', hp: 3000, interval: 1000, count: 1, elite: true, note: '혼자 지나가는 거대 정예: 한 번 지나가는 동안의 총 피해 ÷ 100(사거리도 실력)' },
  // v2.1: the leaf trap's road. Moles bob on one beat (2.4 s underground, 1.2 s up), so most towers only hit them half the time.
  mole: { enemy: 'mole', hp: 100, interval: 1, note: '두더지 줄(다 함께 2.4초 땅속·1.2초 위, 1초 간격)' },
  mice: { enemy: 'mouse', hp: 12, elite: true, interval: 0.16, note: '왕관 들쥐가 촘촘히 몰려와요' },
  snail: { enemy: 'snail', hp: 50, interval: 0.55, note: '껍데기를 두른 달팽이 행렬' },
  butterfly: { enemy: 'butterfly', hp: 15, interval: 0.2, note: '체력이 낮은 나비 떼' },
  glider: { enemy: 'glider', hp: 70, interval: 0.65, note: '달리다가 활공하는 날다람쥐' },
  crownCrow: { enemy: 'crow', hp: 900, interval: 1000, count: 1, elite: true, note: '혼자 나는 왕관 까마귀 한 번 통과' },
  molePack: { enemy: 'mole', hp: 25, interval: 0.2, note: '한꺼번에 땅을 파는 두더지 떼' },
  ladybug: { enemy: 'ladybug', hp: 64, interval: 1, note: '서로 치료하는 무당벌레' },
  loneHealer: { enemy: 'ladybug', hp: 900, interval: 1000, count: 1, note: '혼자 오는 무당벌레 한 번 통과' },
  loneRoll: { enemy: 'hedgehog', hp: 900, interval: 1000, count: 1, note: '혼자 구르는 고슴도치 한 번 통과' },
  boar: { enemy: 'boar', hp: 1, interval: 1000, count: 1, note: '포효하고 돌진하는 멧돼지 대장 한 번 통과' },
  bear: { enemy: 'bear', hp: 1, interval: 1000, count: 1, note: '대왕 곰 한 번 통과(소환 포함)' },
};
const ATTACKERS = ['sling', 'cannon', 'fountain', 'hive', 'shroom', 'mirror', 'trap'];
function field(sc, seconds) {
  const plot = { id: 'P', chapter: 1, x: 0, z: -22, pad: [0, -19.75] };
  const road = { id: 'N', chapter: 1, air: false, points: [[-16, -25], [60, -25]] };
  const count = sc.count ?? Math.ceil((seconds + 40) / sc.interval);
  const chapter = { ...CHAPTERS[0], unlock: [...ATTACKERS], newPaths: ['N'], startMoney: 1e7 };
  return {
    MAP: { ...MAP, plots: [plot], paths: [road], heroStart: plot.pad },
    CHAPTERS: [chapter],
    WAVES: [[{ groups: [{ enemy: sc.enemy, count, path: 'N', delay: 0, interval: sc.interval, elite: !!sc.elite }] }]],
    TUNING: { ...TUNING, countMul: [1, 1, 1, 1, 1], intervalMul: [1, 1, 1, 1, 1], chapterHpMul: [sc.hp, 1, 1, 1, 1],
      speedMul: [TUNING.speedMul[4], 1, 1, 1, 1], xpBase: 1e9 }, // chapter 5 walking speed
  };
}
export function duel(sc, family, lv, branch, seconds = 60) {
  const sim = createSim({ data: field(sc, seconds), seed: 3, manualUpgrade: true }), s = sim.state;
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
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
  // The hero stays far from the road: no throws, no cheering.
  Object.assign(s.hero, { x: 0, z: 25 });
  // Call the wave at once if the phase allows it; otherwise its countdown runs out on its own.
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  // The barn never falls in a duel; measure from the tower's first hit plus a short warm-up.
  s.barn.hp = s.barn.maxHp = 1e12;
  // A lone boss: the damage of one whole pass (range counts), in hundreds so it sits beside the DPS columns.
  if (sc.count === 1) {
    runUntil(400, () => t.dmgDealt && !s.enemies.length);
    return { dps: t.dmgDealt / 100 };
  }
  runUntil(120, () => t.dmgDealt);
  run(Math.round(5 / DT));
  const before = t.dmgDealt;
  run(Math.round(seconds / DT));
  return { dps: (t.dmgDealt - before) / seconds };
}

function main() {
  const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const level = Number(args.level ?? 5), seconds = Number(args.seconds ?? 60);
  const names = (args.scenarios ?? Object.keys(SCENARIOS).join(',')).split(',');

  const variants = [];
  for (const f of ATTACKERS) {
    if (level <= 3) variants.push({ family: f, branch: null, label: f });
    else for (const [key, b] of Object.entries(TOWERS[f].branches)) variants.push({ family: f, branch: key, label: f + '/' + b.id });
  }
  const table = {};
  for (const name of names) {
    const sc = SCENARIOS[name];
    table[name] = {};
    for (const v of variants) {
      try { table[name][v.label] = duel(sc, v.family, level, v.branch, seconds); }
      catch (error) { throw new Error(name + "/" + v.label, {cause:error}); }
    }
  }
  const cost = f => [1, 2, 3, 4, 5].slice(0, level).reduce((n, l) => n + levelCost(f, l), 0);
  if ('json' in args) {
    console.log(JSON.stringify(Object.fromEntries(variants.map(v => [v.label, Object.fromEntries(names.map(n =>
      [n, 100 * table[n][v.label].dps / cost(v.family)]))]))));
    return;
  }
  console.log('Lv' + level + ' 실측 초당 피해(넘친 피해 제외) · 도토리 100개당 · 같은 Lv 대포(가장 센 갈래) 대비');
  console.log('갈래'.padEnd(18) + names.map(n => n.padStart(20)).join(''));
  const cannons = Object.fromEntries(names.map(n => [n,
    Math.max(...Object.entries(table[n]).filter(([k]) => k.startsWith('cannon')).map(([, x]) => x.dps ?? 0))]));
  for (const v of variants) {
    const cells = names.map(n => {
      const r = table[n][v.label], cannon = cannons[n];
      if (r.error) return 'err'.padStart(20);
      const rel = cannon > 0 ? (r.dps / cannon).toFixed(2) : '-';
      return (Math.round(r.dps) + ' ' + (100 * r.dps / cost(v.family)).toFixed(1) + ' ×' + rel).padStart(20);
    });
    console.log((v.label + ' ' + cost(v.family)).padEnd(18) + cells.join(''));
  }
  for (const n of names) console.log(n + ': ' + SCENARIOS[n].note);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
