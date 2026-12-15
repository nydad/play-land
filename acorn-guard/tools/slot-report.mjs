// What the supply slot machine hands out and how much of the damage the four pairings (synergies) add, stage by stage.
// Each sample plays one stage from its practice checkpoint (the same board stage-check --snap uses) with the normal bot:
//   crates dropped / opened / expired, the tier (normal, big, jackpot) and symbol of each roll, the acorns the prizes paid
//   (against what the stage earned), the run-wide buffs at the end, and the share of tower damage dealt by hits a pairing
//   strengthened (shock 감전, shatter 깨짐, sting 벌 독침, flip 뒤집기; combat.js tags each hit with `syn`).
// 3.6.0 진짜 보급 슬롯: which table each crate was opened under (sim/luck.js slotRule: 65/25/10 with the pity from stage SLOT.storyFrom, 3.6.0's
//   70/25/5 before and on a jackpot-free board), the 777 share under each, and the crate index of the first 777 counted from stage SLOT.storyFrom
//   (the stage samples of a seed in order; the stage-3 board has no pity yet and a later board carries it spent, as game/practice.js rehearses a
//   run that opened its first crates under the new table, so only --run shows the promise kept).
//   --run plays one continuous run per seed instead (from the first stage of --chapters, by default SLOT.storyFrom, to its last: the bot picks the
//   cards and goes on, a lost wave is retried up to three times), so the pity carries from stage to stage as in a real run.
// node tools/slot-report.mjs [--chapters=1-20] [--profile=normal|good|lazy] [--seeds=2] [--json=file] [--run]
import { isMainThread, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { BUFF_KEYS, slotRule } from '../src/sim/luck.js';
import { SLOT, SYNERGY } from '../src/data/constants.js';
import { SYNERGIES } from '../src/data/synergies.js';
import { STORY_STAGES } from '../src/data/late.js';
import { boardOptions } from './stage-check.mjs';
import { STAGE_END, bump, crateAcorns, decide, median, parseRange, runJobs, serveJobs } from './fun-metrics.mjs';

// The tier ids are the same in both tables (SLOT.tiers, SLOT.legacyTiers).
const SYMBOLS = [...SLOT.symbols, 'jackpot'], TIERS = SLOT.tiers.map(t => t.id), PAIRS = SYNERGIES.map(p => p.id);
const WORKERS = 4, usage = 'node tools/slot-report.mjs [--chapters=1-' + STORY_STAGES + '] [--profile=normal|good|lazy] [--seeds=2] [--json=file] [--run]';
// One crate as the report keeps it: its stage, tier, whether the new table was on (slotRule) and how many capped buffs its 777 turned into acorns.
const crateRow = (s, data, e) => ({ stage: s.chapter, tier: e.tier, rule: slotRule({ s, data }), capped: e.capped ?? 0 });

function sample({ stage, seed, profile }) {
  const options = boardOptions(seed, profile), sim = practiceSim(stage, options);
  const s = sim.state, bot = createBot(sim, { seed, skill: profile });
  const opening = sim.checkpoints.wave.income;
  sim.cmd({ type: 'skipIntro' });
  const start = s.t, row = { stage, seed, profile, dropped: 0, opened: 0, expired: 0, symbols: {}, tiers: {}, acorns: 0, damage: 0, syn: {}, crates: [] };
  row.rule = slotRule({ s, data: options.data });
  for (const k of PAIRS) row.syn[k] = 0;
  for (let decision = 0; decision < 6000; decision++) {
    decide(sim, bot, events => {
      for (const e of events) {
        if (e.type === 'crateDrop') row.dropped++;
        else if (e.type === 'crateExpire') row.expired++;
        else if (e.type === 'crateRoll') {
          row.opened++;
          bump(row.symbols, e.result);
          bump(row.tiers, e.tier);
          row.acorns += crateAcorns(e);
          row.crates.push(crateRow(s, options.data, e));
        } else if (e.type === 'hit' || e.type === 'dot') {
          row.damage += e.dmg;
          if (e.syn) bump(row.syn, e.syn, e.dmg);
        }
      }
    });
    if (STAGE_END.has(s.phase)) break;
  }
  row.minutes = (s.t - start) / 60;
  row.cleared = ['chapterClear', 'victory'].includes(s.phase);
  row.barn = s.barn.hp;
  row.income = sim.checkpoints.wave.income - opening;
  row.buffs = { ...s.buffs };
  return row;
}

// --run: one continuous run of a seed from stage `from` through `end`, every crate it opens (the pity is the run's, so it carries).
function run({ seed, profile, from, end }) {
  const options = boardOptions(seed, profile), sim = practiceSim(from, options);
  const s = sim.state, bot = createBot(sim, { seed, skill: profile }), crates = [], retries = new Map();
  sim.cmd({ type: 'skipIntro' });
  for (let decision = 0; decision < 6000 * (end - from + 1); decision++) {
    if (s.phase === 'lost') {
      const wave = s.wave.latest, n = retries.get(wave) ?? 0;
      if (n >= 3 || !sim.cmd({ type: 'retry', from: 'wave' }).ok) break;
      retries.set(wave, n + 1);
    }
    if (s.phase === 'victory' || (s.phase === 'chapterClear' && s.chapter >= end)) break;
    decide(sim, bot, events => { for (const e of events) if (e.type === 'crateRoll') crates.push(crateRow(s, options.data, e)); });
  }
  return { seed, profile, from, end, reached: s.chapter, phase: s.phase, crates, pity: s.slotPity };
}
// The 1-based index of the first 777 among the crates opened from stage SLOT.storyFrom on (0: none came).
const firstJackpot = crates => crates.filter(c => c.stage >= SLOT.storyFrom).findIndex(c => c.tier === 'jackpot') + 1;
function shareLines(crates) {
  const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '0.0') + '%';
  for (const [rule, name] of [[true, 'the new table (65/25/10, stage ' + SLOT.storyFrom + '+ / endless ' + SLOT.endlessFrom + '+)'], [false, "3.6.0's table (70/25/5)"]]) {
    const under = crates.filter(c => c.rule === rule), j = under.filter(c => c.tier === 'jackpot').length;
    const capped = under.filter(c => c.capped > 0).length;
    console.log('777 under ' + name + ': ' + j + ' of ' + under.length + ' crates opened = ' + pct(j, under.length) +
      (rule ? ' (target 8-12%); 777s that turned capped buffs into acorns: ' + capped : ''));
  }
}

if (!isMainThread && workerData?.slot) serveJobs(sample);
else if (!isMainThread && workerData?.slotRun) serveJobs(run);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const continuous = 'run' in opts;
  const range = parseRange(opts.chapters ?? (continuous ? SLOT.storyFrom : 1) + '-' + STORY_STAGES, STORY_STAGES);
  if (!range) throw Error(usage);
  const { from, end } = range, profile = opts.profile ?? 'normal', seeds = Number(opts.seeds ?? 2);
  if (continuous) {
    const jobs = Array.from({ length: seeds }, (_, i) => ({ seed: i + 1, profile, from, end }));
    const runs = await runJobs(new URL(import.meta.url), jobs, { slotRun: true }, WORKERS);
    if (opts.json) writeFileSync(opts.json, JSON.stringify(runs, null, 2));
    console.log('continuous run, stages ' + from + '-' + end + ', ' + profile + ' bot');
    for (const r of runs.sort((a, b) => a.seed - b.seed)) {
      const j = r.crates.filter(c => c.tier === 'jackpot').length;
      console.log('seed ' + r.seed + ': reached stage ' + r.reached + ' (' + r.phase + '), ' + r.crates.length + ' crates opened, ' + j + ' 777s, tiers ' +
        r.crates.map(c => c.tier[0]).join('') + ', first 777 at crate #' + firstJackpot(r.crates) + ' from stage ' + SLOT.storyFrom + ', pity ' + JSON.stringify(r.pity));
    }
    shareLines(runs.flatMap(r => r.crates));
  } else await stages(from, end, profile, seeds, opts.json);
}
async function stages(from, end, profile, seeds, json) {
  // The longest stages first, so the last jobs on the workers are short.
  const jobs = [];
  for (let seed = 1; seed <= seeds; seed++) for (let stage = end; stage >= from; stage--) jobs.push({ stage, seed, profile });
  const rows = await runJobs(new URL(import.meta.url), jobs, { slot: true }, WORKERS);
  if (json) writeFileSync(json, JSON.stringify(rows, null, 2));
  const f = (n, d = 1) => Number(n.toFixed(d));
  console.log('stage  clr  min   table  crates(drop/open/lost)  tiers n/b/j   symbols ' + SYMBOLS.join('/') + '   acorns%inc   buffs ' + BUFF_KEYS.join('/') + '   syn% of damage ' + PAIRS.join('/') + '  any');
  for (let stage = from; stage <= end; stage++) {
    const r = rows.filter(x => x.stage === stage);
    const sum = (key, k) => r.reduce((n, x) => n + (k ? x[key][k] ?? 0 : x[key]), 0) / r.length;
    const dmg = sum('damage');
    const syn = PAIRS.map(k => dmg ? 100 * sum('syn', k) / dmg : 0);
    console.log(String(stage).padStart(3), String(r.filter(x => x.cleared).length + '/' + r.length).padStart(5), String(f(median(r.map(x => x.minutes)), 2)).padStart(5),
      (r.every(x => x.rule) ? 'new' : r.some(x => x.rule) ? 'mixed' : '3.6.0').padStart(6),
      [sum('dropped'), sum('opened'), sum('expired')].map(n => f(n)).join('/').padStart(14),
      TIERS.map(k => f(sum('tiers', k))).join('/').padStart(10),
      SYMBOLS.map(k => f(sum('symbols', k))).join('/').padStart(26),
      (f(100 * sum('acorns') / Math.max(1, sum('income'))) + '%').padStart(8),
      BUFF_KEYS.map(k => f(sum('buffs', k), 2)).join('/').padStart(18),
      syn.map(n => f(n)).join('/').padStart(20), f(syn.reduce((a, b) => a + b, 0)).toString().padStart(6));
  }
  shareLines(rows.flatMap(r => r.crates));
  const firsts = [];
  for (let seed = 1; seed <= seeds; seed++)
    firsts.push('seed ' + seed + ' #' + firstJackpot(rows.filter(r => r.seed === seed).sort((a, b) => a.stage - b.stage).flatMap(r => r.crates)));
  if (end >= SLOT.storyFrom) console.log('first 777 counted from stage ' + SLOT.storyFrom + ' (stage samples in order, crate index; 0 = none): ' + firsts.join(', '));
  console.log('extra damage a pairing adds on its flagged hits: shock +' + SYNERGY.shock.elec * 100 + '% (the card adds more), shatter +' + SYNERGY.shatter.blast * 100 + '%; sting and flip depend on the armour that was there.');
}
