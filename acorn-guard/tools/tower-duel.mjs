// Tower duel: one tower beside a straight road, a saturating stream of one animal type, real combat.
// Prints the effective damage per second (capped at the HP each hit removes) per family, level and
// branch, per 100 acorns invested, and relative to the cannon at the same level.
//   node tools/tower-duel.mjs [--level=5] [--scenarios=ants,mice,swarm] [--families=sling,cannon,fountain] [--seconds=60]
import { createSim } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { TUNING } from '../src/data/tuning.js';
import { TOWERS, levelCost } from '../src/data/towers.js';
import { DT, WAVE } from '../src/data/constants.js';

// Spacing follows the real chapter 4-5 groups; the HP scale keeps every stream ahead of the strongest
// tower (about 6000 HP/s of supply), so the number is the tower's sustained damage, not the supply.
const SCENARIOS = {
  beetle: { enemy: 'beetle', hp: 46, interval: 2, note: '갑옷 행렬(갑옷 12, 2초 간격)' },
  hedgehog: { enemy: 'hedgehog', hp: 67, interval: 1, note: '구르는 무리(굴 때 물리 ×0.2·폭발 ×0.5, 1초)' },
  ants: { enemy: 'ant', hp: 67, interval: 0.1, note: '개미 떼(물리 ×0.5, 0.1초)' },
  mice: { enemy: 'mouse', hp: 12, interval: 0.5, file: true, note: '들쥐 한 몸 길이 간격(1.1m, 관통 거리 안)' },
  weasel: { enemy: 'weasel', hp: 177, interval: 0.65, note: '빠른 족제비(0.65초)' },
  elite: { enemy: 'beetle', hp: 23, interval: 4, elite: true, note: '왕관 정예 딱정벌레(tank, 체력 ×4, 4초)' },
  crow: { enemy: 'crow', hp: 75, interval: 0.5, air: true, note: '하늘길 까마귀(0.5초)' },
  swarm: { enemy: 'ant', hp: 2.35, interval: 0.02, note: '체력 21인 작은 개미 떼(0.02초): 초당 처리한 체력' },
  boss: { enemy: 'beetle', hp: 3000, interval: 1000, count: 1, elite: true, note: '혼자 지나가는 거대 정예: 한 번 지나가는 동안의 총 피해 ÷ 100(사거리도 실력)' },
};
const ATTACKERS = ['sling', 'cannon', 'fountain', 'hive', 'shroom', 'mirror'];
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const level = Number(args.level ?? 5), seconds = Number(args.seconds ?? 60);
const names = (args.scenarios ?? Object.keys(SCENARIOS).join(',')).split(',');

function field(sc) {
  const plot = { id: 'P', chapter: 1, x: 0, z: -22, pad: [0, -19.75] };
  const road = { id: 'N', chapter: 1, air: !!sc.air, points: [[-16, -25], [60, -25]] };
  const groups=sc.groups ?? [{enemy:sc.enemy,count:sc.count??Math.ceil((seconds+40)/sc.interval),
    pack:!sc.file,path:'N',delay:0,interval:sc.interval,elite:!!sc.elite}];
  const chapter = { ...CHAPTERS[0], unlock: [...ATTACKERS], newPaths: ['N'], startMoney: 1e7 };
  return {
    MAP: { ...MAP, plots: [plot], paths: [road], heroStart: plot.pad, crateSpots: [],
      burrows: sc.file ? [] : [{chapter:1,pathId:'N',entryPointIndex:0,spawnD:0,x:-16,z:-25,yaw:Math.PI/2}] },
    CHAPTERS: [chapter],
    WAVES: [[{ groups }]],
    TUNING: { ...TUNING, countMul: sc.groups?TUNING.countMul:[1], intervalMul: sc.groups?TUNING.intervalMul:[1],
      chapterHpMul:[sc.hp], tempo:sc.groups?TUNING.tempo:[1], fieldLimit:null, speedMul:sc.groups?TUNING.speedMul:[1.29], xpBase:1e9 },
  };
}
function duel(sc, family, lv, branch) {
  // A bare branch on every run, including after the introduction of upgrade roulette.
  const data=field(sc), save=createSim({data,seed:3}).save(), cp=save.checkpoints.wave;
  const id=cp.nextId++, key=lv>=4?branch:null;
  cp.towers=[{id,plotId:'P',type:family,level:lv,branch:key,branchId:key?TOWERS[family].branches[key].id:null,
    invested:cost(family),targetMode:'first',dmgDealt:0,chapterDamage:0,kills:0,cooldown:0,pulses:0}];
  cp.plots[0].towerId=id; save.checkpoints.chapter=cp;
  const sim=createSim({data,save,manualUpgrade:true}), s=sim.state;
  const run = n => { for (let i = 0; i < n; i++) sim.step(DT); };
  const runUntil = (seconds, done) => { for (let i = 0; i < seconds / DT && !done(); i++) sim.step(DT); };
  const ok = cmd => { const r = sim.cmd(cmd); if (r && r.ok === false) throw Error(JSON.stringify(cmd) + ' ' + r.reason); };
  if (s.phase==='chapterIntro') ok({ type: 'skipIntro' });
  const t = s.towers[0];
  // The hero stays far from the road: no throws, no cheering.
  Object.assign(s.hero, { x: 0, z: 25 });
  // Call the wave at once if the phase allows it; otherwise its countdown runs out on its own.
  if (s.wave.canCall) sim.cmd({ type: 'ready' });
  // The barn never falls in a duel; measure from the tower's first hit plus a short warm-up.
  s.barn.hp = s.barn.maxHp = 1e12;
  if (sc.groups) {
    runUntil(180,()=>s.phase==='chapterClear' || s.phase==='victory');
    if (s.enemies.length || s.wave.running.length) throw Error('Ant packs still on the road');
    return {kills:t.kills};
  }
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

const variants = [];
for (const f of args.families?.split(',') ?? ATTACKERS) {
  if (level <= 3) variants.push({ family: f, branch: null, label: f });
  else for (const [key, b] of Object.entries(TOWERS[f].branches)) variants.push({ family: f, branch: key, label: f + '/' + b.id });
}
const table = {};
const cost = f => Array.from({length:level},(_,i)=>levelCost(f,i+1)).reduce((a,b)=>a+b,0);
for (const name of names) {
  const sc = SCENARIOS[name];
  table[name] = {};
  for (const v of variants) {
    try { table[name][v.label] = duel(sc, v.family, level, v.branch); }
    catch (error) { throw new Error(name+' '+v.label,{cause:error}); }
  }
}
console.log('Lv' + level + ' 실측 초당 피해(넘친 피해 제외) · 도토리 100개당 · 같은 Lv 대포(가장 센 갈래) 대비');
console.log('갈래'.padEnd(18) + names.map(n => n.padStart(20)).join(''));
const cannons = Object.fromEntries(names.map(n => [n,
  Math.max(...Object.entries(table[n]).filter(([k]) => k.startsWith('cannon')).map(([, x]) => x.dps ?? 0))]));
for (const v of variants) {
  const cells = names.map(n => {
    const r = table[n][v.label], cannon = cannons[n];
    const rel = cannon > 0 ? (r.dps / cannon).toFixed(2) : '-';
    return (Math.round(r.dps) + ' ' + (100 * r.dps / cost(v.family)).toFixed(1) + ' ×' + rel).padStart(20);
  });
  console.log((v.label + ' ' + cost(v.family)).padEnd(18) + cells.join(''));
}
for (const n of names) console.log(n + ': ' + SCENARIOS[n].note);

// A sustained stream hides the value of range before and after each pack. Also measure
// captures in the two real ant groups from chapter one's first horde lesson.
if (names.includes('swarm')) {
  const groups=WAVES[0][1].groups.filter(g=>g.enemy==='ant');
  const pack={groups,hp:TUNING.chapterHpMul[0]*WAVE.growth};
  const total=groups.reduce((n,g)=>n+Math.round(g.count*TUNING.countMul[0]),0);
  console.log('1장 2웨이브 개미 '+total+'마리 · 막은 수 / 도토리 100개당 막은 수');
  for (const v of variants.filter(v=>['sling','cannon','fountain'].includes(v.family))) {
    const {kills}=duel(pack,v.family,level,v.branch);
    console.log(v.label.padEnd(18)+kills+' / '+(kills*100/cost(v.family)).toFixed(2));
  }
}
