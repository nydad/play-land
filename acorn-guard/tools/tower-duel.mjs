// Tower duel: one tower beside a straight road, a saturating stream of one animal type, real combat.
// Prints the effective damage per second (capped at the HP each hit removes) per family, level and
// branch, per 100 acorns invested, and relative to the cannon at the same level.
// Then, per animal type, the best branch per 100 acorns (top three and the winner's margin), which rows win or are weak
// (<= 30 % of the column's best) and each family's wins, and the pair gains: a tower's damage with a partner beside it over
// its damage alone (the pairings of SYNERGY, plus what the hornet's melt and the jet's push give). tests/roles.test.mjs pins
// the structure: every type has its own best branch, no branch wins three types, every family wins one.
//   node tools/tower-duel.mjs [--level=5] [--scenarios=beetle,hedgehog,...] [--seconds=60] [--pairs=no]
import { pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWERS, levelCost } from '../src/data/towers.js';
import { DT } from '../src/data/constants.js';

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
};
const ATTACKERS = ['sling', 'cannon', 'fountain', 'hive', 'shroom', 'mirror', 'trap'];
function field(sc,seconds,partner=null) {
  const plot = { id: 'P', chapter: 1, x: 0, z: -22, pad: [0, -19.75] };
  // A pairing partner (v3.0.7) stands 4 m upstream: the same stream passes it first.
  const plots = partner ? [plot, { id: 'Q', chapter: 1, x: -4, z: -22, pad: [-4, -19.75] }] : [plot];
  const road = { id: 'N', chapter: 1, air: false, points: sc.stationary ? [[0,-25],[0.5,-25]] : [[-16, -25], [60, -25]] };
  const count = sc.count ?? Math.ceil((seconds + 40) / sc.interval);
  const chapter = { ...CHAPTERS[0], unlock: [...ATTACKERS], newPaths: ['N'], startMoney: 1e7 };
  return {
    ...(sc.stationary && {jackpots:false}),
    MAP: { ...MAP, plots, paths: [road], heroStart: plot.pad },
    CHAPTERS: [chapter],
    WAVES: [[{ groups: [{ enemy: sc.enemy, count, path: 'N', delay: 0, interval: sc.interval, elite: !!sc.elite }] }]],
    TUNING: { ...TUNING, countMul: [1, 1, 1, 1, 1], intervalMul: [1, 1, 1, 1, 1], chapterHpMul: [sc.hp, 1, 1, 1, 1],
      ...((sc.stationary || sc.uncapped) && {roadFactor:undefined}),
      speedMul: [sc.stationary ? 0 : TUNING.speedMul[4], 1, 1, 1, 1], xpBase: 1e9 }, // chapter 5 walking speed
  };
}
export function duel(name, family, lv, branch, seconds=60, partner=null) {
  const sc=SCENARIOS[name];
  const sim = createSim({ data: field(sc,seconds,partner), seed: 3, manualUpgrade: true }), s = sim.state;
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
  const before = t.dmgDealt;
  run(Math.round(seconds / DT));
  return { panel, expected, dps: (t.dmgDealt - before) / seconds };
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
];
export function pairGain(name, tower, partner, seconds = 60) {
  const alone = duel(name, tower.family, tower.level, tower.branch, seconds).dps;
  const paired = duel(name, tower.family, tower.level, tower.branch, seconds, partner).dps;
  return { alone, paired, gain: alone > 0 ? paired / alone : Infinity };
}

// The table behind the printout: one row per family (Lv1-3) or branch (Lv4-5), one cell per scenario.
export function matrix(level, { scenarios = Object.keys(SCENARIOS).filter(n => n !== 'single'), seconds = 60 } = {}) {
  const rows = [];
  const cost = f => [1, 2, 3, 4, 5].slice(0, level).reduce((n, l) => n + levelCost(f, l), 0);
  for (const family of ATTACKERS) {
    const found = level <= 3 ? [[null, family]] : Object.entries(TOWERS[family].branches).map(([key, b]) => [key, family + '/' + b.id]);
    for (const [branch, label] of found) {
      const cells = {};
      for (const name of scenarios) {
        const r = duel(name, family, level, branch, seconds);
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

function main() {
  const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const level = Number(args.level ?? 5), seconds = Number(args.seconds ?? 60);
  const names = (args.scenarios ?? Object.keys(SCENARIOS).filter(n=>n!=='single').join(',')).split(',');
  const rows = matrix(level, { scenarios: names, seconds });
  console.log('Lv' + level + ' 실측 초당 피해(넘친 피해 제외) · 도토리 100개당 · 같은 Lv 대포(가장 센 갈래) 대비');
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
