// 3.8.0 봄숲: the 2부 boards a gate sample starts from (M2-build §3.7 item 2). A 2부 stage's board is the dealt one of its run seed, and what
// the player holds at its start is what a continuous run built, so stage-check --campaign=spring starts each stage from a good bot's own run
// (not practiceSim, which rehearses 1부).
//   node tools/spring-boards.mjs --pick                      the gate seeds (targets-spring.mjs GATE_SEEDS), checked against a fresh search
//   node tools/spring-boards.mjs --write [--seeds=1,3]       the good bot plays each seed from stage 1 to the end of the run (runOver) and
//                                                            writes each stage's opening save to tools/spring-boards/<seed>.json
//   node tools/spring-boards.mjs --wait --seed=S --out=F     the same run, and the save it leaves at runOver (the waiting save) in F (4.0.0: 2부
//                                                            is built to its last stage, so no run waits: it says so and records nothing)
//   node tools/spring-boards.mjs --check [--upto=4] [--seeds=1,3]   3.9.0 (M3 gate G5): the same runs stopped after stage `upto` (default 4),
//                                                            their opening saves and clears held byte for byte to the files' (act 1 unchanged)
//   --jackpots (with --write or --wait)                      the crates' jackpots on, as a player has them (the boards and stage-check's good
//                                                            profile are jackpot-free: a file written so says so, and stage-check refuses it)
// A good-bot loss on any stage is a FAIL (SEQUEL §8: the good bot clears every stage). Every file carries the 2부 data digest
// (stage-digest.mjs springDigest); stage-check refuses a stale one, so rerun --write after every tuning step.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, workerData } from 'node:worker_threads';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { CAMPAIGNS, orderOf, runOver } from '../src/data/campaigns.js';
import { dealOf } from '../src/data/spring/layout.js';
import { GATE_SEEDS } from './targets-spring.mjs';
import { springDigest } from './stage-digest.mjs';
import { decide, runJobs, serveJobs } from './fun-metrics.mjs';

const RULES = CAMPAIGNS.spring, BUILT = RULES.built;
export const BOARD_DIR = new URL('./spring-boards/', import.meta.url);
export const boardFile = seed => new URL(seed + '.json', BOARD_DIR);
// The good profile's board options (stage-check.mjs boardOptions: no jackpots for the good bot) on a 2부 run.
export const springOptions = (seed, jackpots = false) => ({ seed, campaign: 'spring', difficulty: 'normal', manualUpgrade: true, nearTowers: true,
  holdIntro: true, data: { jackpots } });

// ---- --pick ----
const dealKey = (seed, stage) => JSON.stringify(dealOf(seed, stage).heads);
// For one order: the first three of its seeds (smallest largest seed, then smallest middle, then smallest first) whose deals differ on each of
// stages 2..BUILT, at least two of them (or all the order has).
function pickOrder(order, limit = 60) {
  const seeds = [];
  for (let seed = 1; seeds.length < limit; seed++) if (orderOf(seed) === order) seeds.push(seed);
  const want = stage => Math.min(2, new Set(seeds.map(s => dealKey(s, stage))).size);
  const fine = trio => Array.from({ length: BUILT - 1 }, (_, i) => i + 2).every(stage => new Set(trio.map(s => dealKey(s, stage))).size >= want(stage));
  for (let c = 2; c < seeds.length; c++) for (let b = 1; b < c; b++) for (let a = 0; a < b; a++) {
    const trio = [seeds[a], seeds[b], seeds[c]];
    if (fine(trio)) return trio;
  }
  throw Error('no three ' + order + ' seeds deal two boards a stage');
}
export const pickGateSeeds = () => [...pickOrder('ew'), ...pickOrder('we')].sort((a, b) => a - b);

// ---- one continuous good run ----
// Plays seed's 2부 run from stage 1 with the good bot: `boards` holds each stage's opening save (the chapter checkpoint right after chapter(),
// as the game would reload it), `waiting` the save at runOver. A loss ends the run (a FAIL). 3.9.0: `upto` stops it at that stage's clear.
export function goodRun(seed, jackpots = false, upto = Infinity) {
  const sim = createSim(springOptions(seed, jackpots)), s = sim.state, bot = createBot(sim, { seed, skill: 'good' });
  const boards = { 1: sim.save() }, clears = [];
  let decisions = 0;
  while (!runOver(s) && s.phase !== 'lost') {
    if (s.phase === 'chapterClear') {
      clears.push({ stage: s.chapter, barn: Math.round(s.barn.hp), level: s.hero.level, minutes: +(s.stats.chapterTimes.at(-1) / 60).toFixed(2) });
      if (s.chapter >= upto) break;
      const result = sim.cmd({ type: 'nextChapter' });
      if (!result.ok) throw Error('seed ' + seed + ': nextChapter after stage ' + s.chapter + ' refused (' + result.reason + ')');
      boards[s.chapter] = sim.save();
      continue;
    }
    if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
    decide(sim, bot, () => {});
    if (++decisions > 60 * 60 * 10 * BUILT) throw Error('seed ' + seed + ': the run exceeded its time limit');
  }
  if (runOver(s)) clears.push({ stage: s.chapter, barn: Math.round(s.barn.hp), level: s.hero.level, minutes: +(s.stats.chapterTimes.at(-1) / 60).toFixed(2) });
  return { seed, order: orderOf(s.run.seed), lost: s.phase === 'lost' ? { stage: s.chapter, wave: s.wave.latestIndex + 1 } : null, clears, boards,
    waiting: runOver(s) ? sim.save() : null };
}
const line = r => 'seed ' + r.seed + ' (' + r.order + '): ' + r.clears.map(c => 'stage ' + c.stage + ' barn ' + c.barn + ' L' + c.level + ' ' + c.minutes + ' min').join(', ') +
  (r.lost ? ' · LOST stage ' + r.lost.stage + ' wave ' + r.lost.wave + ' FAIL' : r.waiting ? ' · runOver' : ' · stopped');
// The waiting save is the one the game keeps (it saves no practice run, and the board run is not one): cleared BUILT, waitFor BUILT + 1.
export function checkWaiting(save) {
  const cp = save?.checkpoints?.wave;
  return !!cp && cp.cleared === BUILT && save.run?.waitFor === BUILT + 1 && save.run?.campaign === 'spring';
}

// 3.9.0: the differences between a fresh run stopped at `upto` and seed's board file, stages 1..upto (opening saves and clears), as lines.
export function compareBoards(r, file, upto) {
  const out = [];
  for (let st = 1; st <= upto; st++) {
    if (JSON.stringify(r.boards?.[st]) !== JSON.stringify(file.boards[st])) out.push('stage ' + st + ' opening save differs');
    if (JSON.stringify(r.clears[st - 1]) !== JSON.stringify(file.clears[st - 1])) out.push('stage ' + st + ' clear ' + JSON.stringify(r.clears[st - 1]) + ' vs ' + JSON.stringify(file.clears[st - 1]));
  }
  return out;
}
if (!isMainThread && workerData?.springBoards) serveJobs(({ seed, jackpots, upto }) => {
  const r = goodRun(seed, jackpots, upto ?? Infinity);
  return { ...r, boards: r.lost ? null : r.boards };
});
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
  const usage = 'node tools/spring-boards.mjs --pick | --write [--seeds=1,3] [--jackpots] | --check [--upto=4] [--seeds=1,3] | --wait --seed=S --out=F [--jackpots]';
  const jackpots = !!opts.jackpots;
  if (opts.pick) {
    const fresh = pickGateSeeds();
    for (const seed of fresh) console.log('seed', seed, orderOf(seed), Array.from({ length: BUILT }, (_, i) => 'stage ' + (i + 1) + ' ' +
      dealOf(seed, i + 1).openPaths.join('/')).join(' · '));
    console.log('GATE_SEEDS', JSON.stringify(fresh), JSON.stringify(fresh) === JSON.stringify(GATE_SEEDS) ? '(targets-spring.mjs agrees)' : '(targets-spring.mjs has ' + JSON.stringify(GATE_SEEDS) + ': update it)');
    if (JSON.stringify(fresh) !== JSON.stringify(GATE_SEEDS)) process.exitCode = 1;
  } else if (opts.write) {
    const seeds = opts.seeds ? String(opts.seeds).split(',').map(Number) : [...GATE_SEEDS];
    if (seeds.some(n => !Number.isSafeInteger(n) || n < 1)) throw Error(usage);
    const digest = springDigest();
    mkdirSync(BOARD_DIR, { recursive: true });
    const runs = await runJobs(new URL(import.meta.url), seeds.map(seed => ({ seed, jackpots })), { springBoards: true }, 6);
    for (const r of runs) {
      console.log(line(r));
      if (r.lost) { process.exitCode = 1; continue; }
      writeFileSync(boardFile(r.seed), JSON.stringify({ seed: r.seed, order: r.order, digest, jackpots, clears: r.clears, boards: r.boards }) + '\n');
    }
    console.log(process.exitCode ? 'FAIL: the good bot lost a stage; no board file was written for that seed' : 'wrote ' + seeds.length + ' board files (digest ' + digest.slice(0, 12) + ')');
  } else if (opts.check) {
    const seeds = opts.seeds ? String(opts.seeds).split(',').map(Number) : [...GATE_SEEDS], upto = opts.upto ? Number(opts.upto) : 4;
    if (seeds.some(n => !Number.isSafeInteger(n) || n < 1) || !Number.isSafeInteger(upto) || upto < 1) throw Error(usage);
    const runs = await runJobs(new URL(import.meta.url), seeds.map(seed => ({ seed, jackpots: false, upto })), { springBoards: true }, 6);
    for (const r of runs) {
      const diff = compareBoards(r, JSON.parse(readFileSync(boardFile(r.seed), 'utf8')), upto);
      console.log(line(r) + (diff.length ? ' · DIFFERS: ' + diff.join('; ') : ' · stages 1-' + upto + ' identical'));
      if (diff.length || r.lost) process.exitCode = 1;
    }
    console.log(process.exitCode ? 'FAIL' : 'PASS: ' + seeds.length + ' seeds, stages 1-' + upto + ' byte for byte');
  } else if (opts.wait) {
    const seed = Number(opts.seed);
    if (!Number.isSafeInteger(seed) || seed < 1 || typeof opts.out !== 'string') throw Error(usage);
    if (BUILT >= RULES.final) { console.log('nothing to record: 2부 is built to its last stage (' + BUILT + '), so no run waits for an update'); process.exit(); }
    const r = goodRun(seed, jackpots);
    console.log(line(r) + (jackpots ? ' (jackpots on)' : ''));
    if (r.lost) process.exitCode = 1;
    else if (!checkWaiting(r.waiting)) { console.log('FAIL: the run ended without the waiting save (cleared ' + BUILT + ', waitFor ' + (BUILT + 1) + ')'); process.exitCode = 1; }
    else {
      const out = resolve(opts.out);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, JSON.stringify(r.waiting) + '\n');
      console.log('wrote the waiting save (cleared ' + r.waiting.checkpoints.wave.cleared + ', waitFor ' + r.waiting.run.waitFor + ') to ' + out);
    }
  } else { console.error(usage); process.exitCode = 1; }
}
