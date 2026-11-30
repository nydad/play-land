// What the supply slot machine hands out and how much of the damage the four pairings (synergies) add, stage by stage.
// Each sample plays one stage from its practice checkpoint (the same board stage-check --snap uses) with the normal bot:
//   crates dropped / opened / expired, the tier (normal, big, jackpot) and symbol of each roll, the acorns the prizes paid
//   (against what the stage earned), the run-wide buffs at the end, and the share of tower damage dealt by hits a pairing
//   strengthened (shock 감전, shatter 깨짐, sting 벌 독침, flip 뒤집기; combat.js tags each hit with `syn`).
// node tools/slot-report.mjs [--chapters=1-20] [--profile=normal|good|lazy] [--seeds=2] [--json=file]
import { isMainThread, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { DT, SYNERGY } from '../src/data/constants.js';
import { TARGETS } from './targets.mjs';
import { median, runJobs, serveJobs } from './fun-metrics.mjs';

const SYMBOLS = ['acorns', 'dmg', 'rate', 'range', 'cheap', 'fever', 'ult', 'jackpot'], TIERS = ['normal', 'big', 'jackpot'];
const PAIRS = ['shock', 'shatter', 'sting', 'flip'];

function sample({ stage, seed, profile }) {
  const sim = practiceSim(stage, { seed, skill: profile, manualUpgrade: true, nearTowers: true, holdIntro: true, data: { jackpots: profile !== 'good' } });
  const s = sim.state, bot = createBot(sim, { seed, skill: profile });
  const opening = sim.save().checkpoints.wave.income;
  sim.cmd({ type: 'skipIntro' });
  const start = s.t, row = { stage, seed, profile, dropped: 0, opened: 0, expired: 0, symbols: {}, tiers: {}, acorns: 0, damage: 0, syn: {} };
  for (const k of PAIRS) row.syn[k] = 0;
  for (let decision = 0; decision < 6000; decision++) {
    bot.tick(0.1);
    for (let tick = 0; tick < 6; tick++) {
      sim.step(DT);
      for (const e of sim.drainEvents()) {
        if (e.type === 'crateDrop') row.dropped++;
        else if (e.type === 'crateExpire') row.expired++;
        else if (e.type === 'crateRoll') {
          row.opened++;
          row.symbols[e.result] = (row.symbols[e.result] ?? 0) + 1;
          row.tiers[e.tier] = (row.tiers[e.tier] ?? 0) + 1;
          for (const p of e.prizes) if (p.kind === 'acorns') row.acorns += p.amount;
        } else if (e.type === 'hit' || e.type === 'dot') {
          row.damage += e.dmg;
          if (e.syn) row.syn[e.syn] = (row.syn[e.syn] ?? 0) + e.dmg;
        }
      }
      if (['perk', 'chapterClear', 'victory', 'lost'].includes(s.phase)) break;
    }
    if (['chapterClear', 'victory', 'lost'].includes(s.phase)) break;
  }
  row.minutes = (s.t - start) / 60;
  row.cleared = ['chapterClear', 'victory'].includes(s.phase);
  row.barn = s.barn.hp;
  row.income = (sim.checkpoints.wave.income ?? opening) - opening;
  row.buffs = { ...(s.buffs ?? {}) };
  return row;
}

if (!isMainThread && workerData?.slot) serveJobs(sample);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const m = /^(\d+)(?:-(\d+))?$/.exec(opts.chapters ?? '1-' + TARGETS.length);
  const from = Number(m[1]), end = Number(m[2] ?? m[1]), profile = opts.profile ?? 'normal', seeds = Number(opts.seeds ?? 2);
  process.env.AG_WORKERS = String(Math.min(4, Number(process.env.AG_WORKERS) || 4));
  const jobs = [];
  for (let seed = 1; seed <= seeds; seed++) for (let stage = from; stage <= end; stage++) jobs.push({ stage, seed, profile });
  const rows = await runJobs(new URL(import.meta.url), jobs, { slot: true });
  if (opts.json) writeFileSync(opts.json, JSON.stringify(rows, null, 2));
  const f = (n, d = 1) => Number(n.toFixed(d));
  console.log('stage  clr  min   crates(drop/open/lost)  tiers n/b/j   symbols ' + SYMBOLS.join('/') + '   acorns%inc   buffs dmg/rate/range/cheap   syn% of damage ' + PAIRS.join('/') + '  any');
  for (let stage = from; stage <= end; stage++) {
    const r = rows.filter(x => x.stage === stage);
    const sum = (key, k) => r.reduce((n, x) => n + (k ? x[key][k] ?? 0 : x[key]), 0) / r.length;
    const dmg = sum('damage');
    const syn = PAIRS.map(k => dmg ? 100 * sum('syn', k) / dmg : 0);
    console.log(String(stage).padStart(3), String(r.filter(x => x.cleared).length + '/' + r.length).padStart(5), String(f(median(r.map(x => x.minutes)), 2)).padStart(5),
      [sum('dropped'), sum('opened'), sum('expired')].map(n => f(n)).join('/').padStart(14),
      TIERS.map(k => f(sum('tiers', k))).join('/').padStart(10),
      SYMBOLS.map(k => f(sum('symbols', k))).join('/').padStart(26),
      (f(100 * sum('acorns') / Math.max(1, sum('income'))) + '%').padStart(8),
      ['dmg', 'rate', 'range', 'cheap'].map(k => f(sum('buffs', k), 2)).join('/').padStart(18),
      syn.map(n => f(n)).join('/').padStart(20), f(syn.reduce((a, b) => a + b, 0)).toString().padStart(6));
  }
  console.log('extra damage a pairing adds on its flagged hits: shock +' + SYNERGY.shock.elec * 100 + '% (the card adds more), shatter +' + SYNERGY.shatter.blast * 100 + '%; sting and flip depend on the armour that was there.');
}
