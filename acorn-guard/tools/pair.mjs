// Pair duel (v2.1): two towers beside one straight road, one stream of one animal type, real combat. Q stands
// upstream of P (animals walk +x), so a leaf trap at Q throws moles up before they walk into P's circle.
// Prints the damage both towers dealt, per 100 acorns invested, and the share of the stream's HP that got through.
//   node tools/pair.mjs [--cases=moles,elites,beetles]
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { DT } from '../src/data/constants.js';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
// A sparse mole column as in chapters 2-3 (12 moles 2.5 s apart, tough enough to pass a pair of Lv3 towers),
// crowned beetles and an armoured file.
const SCENES = {
  moles: { enemy: 'mole', count: 12, interval: 2.5, hp: 30 },
  elites: { enemy: 'beetle', count: 8, interval: 4, hp: 40, elite: true },
  beetles: { enemy: 'beetle', count: 16, interval: 2, hp: 30 },
};
// [scene, label, [[plot, family, level, branch]]]
const CASES = [
  ['moles', 'sling Lv3 + sling Lv3', [['P', 'sling', 3], ['Q', 'sling', 3]]],
  ['moles', 'sling Lv3 + trap Lv3 (upstream)', [['P', 'sling', 3], ['Q', 'trap', 3]]],
  ['moles', 'cannon Lv3 + trap Lv3 (upstream)', [['P', 'cannon', 3], ['Q', 'trap', 3]]],
  ['elites', 'sniper Lv5 + sniper Lv5', [['P', 'sling', 5, 'A'], ['Q', 'sling', 5, 'A']]],
  ['elites', 'sniper Lv5 + flip Lv5', [['P', 'sling', 5, 'A'], ['Q', 'trap', 5, 'A']]],
  ['elites', 'coil Lv5 + flip Lv5', [['P', 'shroom', 5, 'B'], ['Q', 'trap', 5, 'A']]],
  ['elites', 'coil Lv5 + coil Lv5', [['P', 'shroom', 5, 'B'], ['Q', 'shroom', 5, 'B']]],
  ['beetles', 'mortar Lv5 + mortar Lv5', [['P', 'cannon', 5, 'A'], ['Q', 'cannon', 5, 'A']]],
  ['beetles', 'mortar Lv5 + flip Lv5', [['P', 'cannon', 5, 'A'], ['Q', 'trap', 5, 'A']]],
  ['beetles', 'queen Lv5 + queen Lv5', [['P', 'hive', 5, 'A'], ['Q', 'hive', 5, 'A']]],
  ['beetles', 'queen Lv5 + flip Lv5', [['P', 'hive', 5, 'A'], ['Q', 'trap', 5, 'A']]],
];
const ROAD = 90;
function field(sc) {
  const plots = [{ id: 'P', chapter: 1, x: 2, z: -22, pad: [2, -19.75] }, { id: 'Q', chapter: 1, x: -5, z: -22, pad: [-5, -19.75] }];
  const road = { id: 'N', chapter: 1, air: false, points: [[-30, -25], [ROAD - 30, -25]] };
  return {
    MAP: { ...MAP, plots, paths: [road], heroStart: plots[0].pad },
    CHAPTERS: [{ ...CHAPTERS[0], unlock: [...TOWER_ORDER], newPaths: ['N'], startMoney: 1e7 }],
    WAVES: [[{ groups: [{ enemy: sc.enemy, count: sc.count, path: 'N', delay: 0, interval: sc.interval, elite: !!sc.elite }] }]],
    TUNING: { ...TUNING, countMul: [1, 1, 1, 1, 1], intervalMul: [1, 1, 1, 1, 1], tempo: [1, 1, 1, 1, 1], chapterHpMul: [sc.hp, 1, 1, 1, 1],
      speedMul: [TUNING.speedMul[1], 1, 1, 1, 1], xpBase: 1e9 }, // chapter 2 walking speed
  };
}
function run(sc, builds) {
  const sim = createSim({ data: field(sc), seed: 3, manualUpgrade: true }), s = sim.state;
  const step = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  ok({ type: 'skipIntro' }); step(30);
  let cost = 0;
  for (const [plotId, family, lv, branch] of builds) {
    const p = s.plots.find(q => q.id === plotId);
    Object.assign(s.hero, { x: p.padX, z: p.padZ }); step(30);
    ok({ type: 'build', plotId, family }); step(1);
    for (let l = 2; l <= lv; l++) { ok(l === 4 ? { type: 'branch', plotId, branch } : { type: 'upgrade', plotId }); step(1); }
    const t = s.towers.find(q => q.plotId === plotId); t.stars = 0; cost += t.invested;
  }
  // The hero stays far from the road: no throws, no cheering, no startled moles.
  Object.assign(s.hero, { x: 0, z: 25 });
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  s.barn.hp = s.barn.maxHp = 1e12;
  let spawned = 0, through = 0, peak = 0;
  const counted = new Set();
  for (let i = 0; i < 400 / DT; i++) {
    sim.step(DT);
    for (const e of sim.drainEvents()) if (e.type === 'spawn') spawned++;
    for (const e of s.enemies) {
      peak = Math.max(peak, e.maxHp);
      // Animals that reach the end of the road leave with their HP: count what they still had.
      if (e.d >= ROAD - 0.5 && !counted.has(e.id)) { counted.add(e.id); through += e.hp; }
    }
    if (spawned >= sc.count && !s.enemies.length) break;
  }
  const total = s.towers.reduce((n, t) => n + t.dmgDealt, 0);
  return { total, cost, through: through / (peak * sc.count) };
}
const only = args.cases ? new Set(args.cases.split(',')) : null;
for (const [scene, label, builds] of CASES) {
  if (only && !only.has(scene)) continue;
  const r = run(SCENES[scene], builds);
  console.log(scene.padEnd(8), label.padEnd(34), 'damage', String(Math.round(r.total)).padStart(7),
    ' per 100 acorns', (r.total / r.cost * 100).toFixed(0).padStart(6), ' HP that got through', (r.through * 100).toFixed(0) + '%');
}
