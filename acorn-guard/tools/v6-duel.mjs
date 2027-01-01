// 6.0.0 the duel table of the new rules (docs/V6.md): every branch at Lv5 ★0, ★1 (각성 I) and ★4 (각성 II), one tower beside a straight road against one
// stream at a time (tools/tower-duel.mjs duel), damage a second for every 100 acorns at the new rules' own prices. A star's price is not counted in the
// ★1 and ★4 rows' acorns when --flat is given (the same for every branch then).
//   --team: what a branch does for the tower beside it. --hold: how long it holds a stream on the road.
//   node tools/v6-duel.mjs [--stars=0,1,4] [--level=5] [--seconds=15] [--scenarios=a,b] [--tables=/abs/file.mjs] [--v4] [--workers=2] [--json=file]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { duel } from './tower-duel.mjs';
import { TOWERS, TOWER_ORDER, levelCost } from '../src/data/towers.js';
import { V6, priceOf } from '../src/data/v6/index.js';
import { STAR } from '../src/data/constants.js';

export const COLUMNS = ['elite', 'boss', 'beetle', 'snail', 'weasel', 'hedgehog', 'crow', 'bats', 'mole', 'healer', 'swarm', 'horde'];
const starRow = (v6, family, n) => { let sum = 0, last = priceOf(v6, family, 5); for (let i = 0; i < n; i++) sum += Math.round(last * (STAR.priceMul[i] ?? 2.2) * (v6?.curve.starCost[Math.min(i, v6.curve.starCost.length - 1)] ?? 1)); return sum; };
// What a branch does for the tower beside it: that tower's damage with the branch 4 m upstream over its damage alone.
export const TEAMS = { 'elite+저격': ['elite', 'sling', 'A'], 'beetle+연발': ['beetle', 'sling', 'B'], 'crow+천둥': ['crow', 'shroom', 'A'], 'snail+박격': ['snail', 'cannon', 'A'], 'weasel+퀸': ['weasel', 'hive', 'A'], '포효+저격': ['roar', 'sling', 'A'] };
function teamGain(job, tables) {
  const [scenario, family, key] = TEAMS[job.scenario], opts = { stars: 0, partnerStars: job.stars, v6: !job.v4, tables };
  return duel(scenario, family, 5, key, job.seconds, { family: job.family, level: job.level, branch: job.key }, opts).dps / Math.max(1, duel(scenario, family, 5, key, job.seconds, null, opts).dps);
}
// How long it holds the road: the time the stream needs for the 24 m past the tower, over the time an empty road takes.
export const HOLDS = ['pack', 'beetle', 'crown', 'weasel'];
function holdTime(job, tables) {
  const walk = family => { const log = { hold: [] }; duel(job.scenario, family ?? 'sling', family ? job.level : 1, family ? job.key : undefined, job.seconds, null, { stars: job.stars, v6: !job.v4, tables, hold: log.hold, weak: !family }); return log.hold.reduce((a, b) => a + b, 0) / Math.max(1, log.hold.length); };
  return walk(job.family) / walk(null);
}
if (!isMainThread) parentPort.on('message', async job => {
  const tables = job.tables ? (await import(pathToFileURL(job.tables).href)).default : undefined, v6 = job.v4 ? null : { ...V6, threat: { ...V6.threat, tail: null }, ...tables };
  if (job.team) { parentPort.postMessage({ i: job.i, value: teamGain(job, tables) }); return; }
  if (job.hold) { parentPort.postMessage({ i: job.i, value: holdTime(job, tables) }); return; }
  let cost = 0;
  for (let l = 1; l <= job.level; l++) cost += v6 ? priceOf(v6, job.family, l) : levelCost(job.family, l);
  if (!job.flat) cost += starRow(v6, job.family, job.stars);
  const dps = duel(job.scenario, job.family, job.level, job.key, job.seconds, null, { stars: job.stars, v6: !job.v4, tables, off: job.off }).dps;
  parentPort.postMessage({ i: job.i, value: dps / cost * 100 });
});
else if (process.argv[1]?.endsWith('v6-duel.mjs')) {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
  const team = !!opts.team, hold = !!opts.hold, columns = opts.scenarios ? opts.scenarios.split(',') : team ? Object.keys(TEAMS) : hold ? HOLDS : COLUMNS, level = Number(opts.level ?? 5), rows = [];
  for (const stars of String(opts.stars ?? '0,1,4').split(',').map(Number)) for (const family of TOWER_ORDER) for (const key of level >= 4 ? ['A', 'B'] : [null])
    rows.push({ stars, family, key, id: key ? TOWERS[family].branches[key].id : family });
  const jobs = rows.flatMap((row, r) => columns.map(scenario => ({ ...row, r, scenario, level, team, hold, seconds: Number(opts.seconds ?? 15), tables: opts.tables, v4: !!opts.v4, flat: !!opts.flat, off: !!opts.off })));
  const values = new Array(jobs.length); let next = 0, left = jobs.length;
  await new Promise((resolve, reject) => { for (let w = 0; w < Number(opts.workers ?? 2); w++) {
    const worker = new Worker(new URL(import.meta.url)), feed = () => next < jobs.length ? worker.postMessage({ ...jobs[next], i: next++ }) : worker.terminate();
    worker.on('message', m => { values[m.i] = m.value; if (!--left) resolve(); feed(); }); worker.on('error', reject); feed();
  } });
  const out = {};
  for (const stars of new Set(rows.map(r => r.stars))) {
    console.log(`\n★${stars} Lv${level}`.padEnd(13) + columns.map(c => c.padStart(9)).join(''));
    const mine = rows.map((row, r) => ({ ...row, cells: columns.map((_, k) => values[r * columns.length + k]) })).filter(r => r.stars === stars);
    const best = columns.map((_, k) => mine.map(r => r.cells[k]).sort((a, b) => b - a));
    for (const r of mine) console.log(r.id.padEnd(12) + r.cells.map((v, k) => ((team || hold ? v.toFixed(2) : v >= 99.5 ? v.toFixed(0) : v.toFixed(1)) + (v === best[k][0] ? '*' : v >= best[k][0] * 0.9 ? '+' : ' ')).padStart(9)).join('') +
      '   best of: ' + (columns.filter((_, k) => r.cells[k] === best[k][0]).join(' ') || '-'));
    const basic = ['elite', 'beetle', 'weasel', 'hedgehog', 'crow', 'bats', 'healer'].map(c => columns.indexOf(c));
    if (!team && !hold && basic.every(k => k >= 0)) console.log('worst everyday column, share of the best there: ' + mine.map(r => [r.id, Math.min(...basic.map(k => r.cells[k] / best[k][0]))]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, v]) => `${id} ${(100 * v).toFixed(0)}%`).join('  '));
    out[stars] = Object.fromEntries(mine.map(r => [r.id, Object.fromEntries(columns.map((c, k) => [c, +r.cells[k].toFixed(1)]))]));
  }
  if (opts.json) writeFileSync(opts.json, JSON.stringify(out, null, 1));
}
