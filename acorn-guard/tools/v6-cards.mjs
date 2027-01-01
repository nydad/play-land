// 6.0.0 what one rule card is worth (docs/V6.md section 6), measured in pairs: the same fixed board, the same animals, nobody buys or picks anything, with
// and without the card. Two yardsticks: how far the animals get (the health-weighted share of the road an animal had walked when it fell; a leak counts 1)
// and, to read that as a number a player would know, the whole army's damage that buys the same ("like +12% damage": the board is also played with 1.1,
// 1.2, 1.35 and 1.5 times the damage). Acorns a card pays are printed apart: nobody spends them here.
//   node tools/v6-cards.mjs [--stages=3,4] [--runs=1] [--seed0=101] [--hp=0.8] [--copies=1] [--cards=a,b] [--tables=/abs/file.mjs] [--workers=2] [--json=file]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { routes } from '../src/sim/world.js';
import { V6 } from '../src/data/v6/index.js';
import { PERKS } from '../src/data/perks.js';

const plan = rows => rows.map(r => ({ orders: r.split(' ').map(x => x.split(':')) }));
// Three boards that hold every family between them, two towers and more of the families whose cards need two.
export const BOARDS = {
  blast: plan(['N3:cannon:B F1:sling:B F4:trap:B A1:dandelion:A', 'H1:cannon:A N2:hive:A', 'B1:sling:A W3:cannon:B', 'C1:shroom:A C2:fountain:B']),
  magic: plan(['F1:mirror:B F4:mirror:A N3:hive:A A1:dandelion:B', 'H1:shroom:A N2:fountain:A', 'B1:mirror:A W3:hive:B', 'C1:shroom:B C2:mirror:B']),
  mixed: plan(['N3:sling:B F1:fountain:A F4:cannon:A A1:scarecrow:B', 'H1:trap:A N2:shroom:A', 'B1:dandelion:A W3:mirror:B', 'C1:hive:A C2:scarecrow:A']),
};
function play(job, over) {
  const curve = { ...V6.curve, ...over?.curve }, threat = { ...V6.threat, ...over?.threat }, w = threat.winter;
  const tables = { ...over, curve: { ...curve, garrisons: BOARDS[job.board], levelPower: curve.levelPower.map(k => k * job.power) },
    threat: { ...threat, winter: { ...w, hp: w.hp.map(k => k * job.hp) } } };
  const options = { manualUpgrade: true, nearTowers: true, holdIntro: true, seed: job.seed, skill: 'good' };
  // The rehearsal that buys the board picks by the percentage list, so no board owns a rule card of its own (a card may change what it holds otherwise).
  const save = JSON.parse(JSON.stringify(practiceSim(job.stage, { ...options, data: { V6: { ...tables, cards: PERKS, cardRule: { ownFamily: false } } } }).save()));
  for (const cp of Object.values(save.checkpoints)) if (cp) { cp.perks = { ...cp.perks, owned: job.card ? [{ id: job.card, stacks: job.copies }] : [], pending: 0 }; delete cp.perks.offer; if (cp.stats?.picks) cp.stats.picks = []; }
  const sim = createSim({ ...options, practice: true, save, data: { V6: tables } }), s = sim.state, bot = createBot(sim, { skill: 'good', seed: job.seed }), road = routes(sim.map), last = new Map();
  let walked = 0, all = 0, cues = 0, leaks = 0, rain = 0;
  sim.cmd({ type: 'skipIntro' });
  s.barn.maxHp = s.barn.hp = 1e6;
  for (let i = 0; i < 9000 && s.phase !== 'lost' && s.phase !== 'chapterClear' && s.phase !== 'victory'; i++) {
    s.money = 0; s.perks.pending = 0;
    bot.tick(0.1);
    for (const e of s.enemies) last.set(e.id, [e.maxHp, e.d / (road.get(e.pathId)?.length ?? 100), e.boss]);
    sim.step(0.1);
    for (const e of sim.drainEvents()) {
      if (e.type === 'cardEffect') { cues++; rain += e.value ?? 0; }
      if (e.type !== 'kill' && e.type !== 'leak') continue;
      const row = last.get(e.id);
      if (!row || row[2]) continue;
      if (e.type === 'leak') leaks++;
      all += row[0]; walked += row[0] * (e.type === 'leak' ? 1 : row[1]);
    }
  }
  return { depth: walked / all, leaks, cues, rain, wave: s.wave.latest };
}
if (!isMainThread) parentPort.on('message', async job => {
  const over = job.tables ? (await import(pathToFileURL(job.tables).href)).default : null;
  try { parentPort.postMessage({ i: job.i, row: play(job, over) }); } catch (error) { parentPort.postMessage({ i: job.i, error: error.stack }); }
});
else if (process.argv[1]?.endsWith('v6-cards.mjs')) {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
  const stages = String(opts.stages ?? '3,4').split(',').map(Number), runs = Number(opts.runs ?? 1), seed0 = Number(opts.seed0 ?? 101), copies = Number(opts.copies ?? 1), hp = Number(opts.hp ?? 0.8);
  const ids = opts.cards ? opts.cards.split(',') : V6.cards.filter(c => c.rule).map(c => c.id), POWERS = [1.1, 1.2, 1.35, 1.5], jobs = [];
  const variants = [{ label: 'none', power: 1 }, ...POWERS.map(power => ({ label: 'x' + power, power })), ...ids.map(card => ({ label: card, card, power: 1 }))];
  for (const v of variants) for (const board of Object.keys(BOARDS)) for (const stage of stages) for (let r = 0; r < runs; r++) jobs.push({ ...v, board, stage, seed: seed0 + r, copies, hp, tables: opts.tables });
  const rows = new Array(jobs.length); let next = 0, left = jobs.length;
  await new Promise((done, fail) => { for (let w = 0; w < Number(opts.workers ?? 2); w++) {
    const worker = new Worker(new URL(import.meta.url)), feed = () => next < jobs.length ? worker.postMessage({ ...jobs[next], i: next++ }) : worker.terminate();
    worker.on('message', m => { if (m.error) return fail(Error(m.error)); rows[m.i] = m.row; feed(); if (!--left) done(); }); worker.on('error', fail); feed();
  } });
  const mean = (label, key, board) => { const list = rows.filter((_, i) => jobs[i].label === label && (!board || jobs[i].board === board)); return list.reduce((n, r) => n + r[key], 0) / list.length; };
  const line = [[0, mean('none', 'depth')], ...POWERS.map(p => [(p - 1) * 100, mean('x' + p, 'depth')])];
  const worth = d => { for (let i = 1; i < line.length; i++) if (d >= line[i][1] || i === line.length - 1) { const [a, x] = line[i - 1], [b, y] = line[i]; return a + (b - a) * (x - d) / (x - y); } };
  console.log(`road walked with no card ${(100 * line[0][1]).toFixed(1)}%, with more damage: ${line.slice(1).map(([p, d]) => '+' + p.toFixed(0) + '% ' + (100 * d).toFixed(1)).join('  ')}   (${stages.length * runs * 3} boards a card, leaks a board ${mean('none', 'leaks').toFixed(1)})`);
  const out = ids.map(id => ({ id, like: worth(mean(id, 'depth')), depth: mean(id, 'depth'), leaks: mean(id, 'leaks'), cues: mean(id, 'cues'), rain: mean(id, 'rain'), by: Object.keys(BOARDS).map(b => mean('none', 'depth', b) - mean(id, 'depth', b)) })).sort((a, b) => b.like - a.like);
  for (const r of out) console.log(`${r.id.padEnd(11)} like ${(r.like >= 0 ? '+' : '') + r.like.toFixed(1)}% damage   road ${(100 * r.depth).toFixed(1)}%  (${Object.keys(BOARDS).map((b, i) => b + ' ' + (100 * r.by[i]).toFixed(1)).join(', ')})  leaks ${r.leaks.toFixed(1)}  seen ${r.cues.toFixed(0)} a stage${r.rain ? '  acorns ' + r.rain.toFixed(0) : ''}`);
  if (opts.json) writeFileSync(opts.json, JSON.stringify({ line, out }));
}
