// Re-records src/data/practice-kills.js: the kills and income that fund a practice board's earlier stages (practice.js).
// A practice board for stage N rehearses stages 1..N-1 by crediting what a jackpot-free good run kills in each of them
// (practiceKills, per wave and species) and capping the stage's income at what that run earned (noJackpotIncome). So a
// board holds what a skilled player who got unlucky would have when the stage opens. Both tables follow the game: when waves,
// counts or prices change the old rows credit too little (3.0.12 found the boards holding half the acorns a continuous run
// has by stage 8) or too much.
// The source is a continuous twenty-stage campaign of the good bot with jackpots off (seeds 1 and 2), the run a board stands for,
// not a chain of boards: a board is poorer than the run it replaces, and its clear would credit less each time (a spiral).
//   per species and wave: the smaller of the two seeds' kills (never credit what only one run killed)
//   noJackpotIncome[stage]: 75% of the mean of the two seeds' income in that stage, rounded down to 50
// node tools/practice-receipts.mjs [--write]      without --write it only prints the new tables
import { isMainThread, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { STORY_STAGES } from '../src/data/late.js';
import { WAVES } from '../src/data/waves.js';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { runJobs, serveJobs } from './fun-metrics.mjs';

function campaign({ seed }) {
  const sim = createSim({ seed, mode: 'story', difficulty: 'normal', practice: true, manualUpgrade: true, nearTowers: true, holdIntro: true,
    data: { jackpots: false } });
  const s = sim.state, bot = createBot(sim, { seed, skill: 'good' });
  const first = stage => 1 + WAVES.slice(0, stage - 1).reduce((n, w) => n + w.length, 0);
  const rows = [], origins = new Map();
  let stage = 0, losses = 0, ticks = 0;
  const income = () => sim.checkpoints.wave.income;
  while (s.phase !== 'victory') {
    if (s.chapter !== stage) {
      stage = s.chapter;
      rows[stage - 1] = { stage, receipts: WAVES[stage - 1].map(() => ({})), opening: income(), barn: null, retries: 0 };
      origins.clear();
    }
    // stage-check skips each opening notice itself before the bot's first look, so its boards and this run start alike
    if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
    if (s.phase === 'lost') {
      // A good player retries the wave: its kills so far are forgotten with the wave (the sim goes back to its checkpoint).
      const row = rows[stage - 1];
      if (++row.retries > 2) throw Error('Stage ' + stage + ' lost three times in the recording run (seed ' + seed + '); retune before recording');
      for (let w = s.wave.latest - first(stage); w < row.receipts.length; w++) row.receipts[w] = {};
      origins.clear();
      sim.cmd({ type: 'retry', from: 'wave' });
    }
    bot.tick(0.1);
    for (let i = 0; i < 6; i++) {
      sim.step(1 / 60); ticks++;
      for (const e of sim.drainEvents()) {
        if (e.type === 'spawn' && e.origin === 'scheduled') {
          const owner = s.enemies.find(body => body.id === e.id)?.wave;
          if (owner !== undefined) origins.set(e.id, owner - first(stage));
        } else if (e.type === 'kill') {
          const wave = origins.get(e.id);
          if (wave !== undefined && rows[stage - 1].receipts[wave]) {
            const key = e.enemy + (e.elite ? '*' : '');
            rows[stage - 1].receipts[wave][key] = (rows[stage - 1].receipts[wave][key] ?? 0) + 1;
          }
        }
        if (e.type === 'kill' || e.type === 'leak') origins.delete(e.id);
      }
      if (['perk', 'lost', 'victory', 'chapterClear'].includes(s.phase)) break;
    }
    if (['chapterClear', 'victory'].includes(s.phase)) { rows[stage - 1].closed = income(); rows[stage - 1].barn = s.barn.hp; rows[stage - 1].buffs = { ...s.buffs }; }
    if (ticks > 40000 * 60) throw Error('recording run did not finish');
  }
  // The stage's income as stage-check counts it (income at the stage's last wave checkpoint, minus the opening's): the next
  // board may credit no more than a board's own clear earns.
  return rows.map(r => ({ ...r, earned: r.closed - r.opening }));
}

if (!isMainThread && workerData?.receipts) serveJobs(campaign);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  process.env.AG_WORKERS = String(Math.min(2, Number(process.env.AG_WORKERS) || 2));
  const runs = await runJobs(new URL(import.meta.url), [1, 2].map(seed => ({ seed })), { receipts: true });
  const keep = Number(opts.keep ?? 0.75), kills = [], income = [], buffs = [];
  for (let stage = 1; stage <= STORY_STAGES; stage++) {
    const rows = runs.map(run => run[stage - 1]);
    kills.push(WAVES[stage - 1].map((_, w) => {
      const keys = new Set(rows.flatMap(r => Object.keys(r.receipts[w])));
      const merged = {};
      for (const key of [...keys].sort()) {
        const count = Math.min(...rows.map(r => r.receipts[w][key] ?? 0));
        if (count) merged[key] = count;
      }
      return merged;
    }));
    // A stage that needed a retry reads low (the checkpoint it returns to has less income behind it); its twin's clean run speaks for it.
    const clean = rows.filter(r => !r.retries);
    const basis = clean.length ? clean : rows;
    income.push(Math.floor(keep * basis.reduce((n, r) => n + r.earned, 0) / basis.length / 50) * 50);
    buffs.push(Object.fromEntries(['dmg', 'rate', 'range'].map(key => [key, Math.min(...rows.map(r => r.buffs[key] ?? 0))])));
    console.log('stage', stage, 'earned', rows.map(r => r.earned).join('/'), 'barn', rows.map(r => r.barn).join('/'), 'retries', rows.map(r => r.retries).join('/'), 'allowance', income.at(-1));
  }
  const lift = opts.lift ?? '1.15';
  const rowsText = kills.map((waves, i) => '  [ // Stage ' + (i + 1) + '\n' +
    waves.map(w => '    ' + JSON.stringify(w) + ',').join('\n') + '\n  ],').join('\n');
  const text = `// Base receipts of the jackpot-free good run (a continuous campaign, seeds 1 and 2, per wave and species the smaller of the two),
// clipped to the current schedule when a practice board is built. Each row is one wave; * marks a crowned animal. Summons,
// transformations, event animals and bonus drops do not fund the opening. Never extrapolate missing kills.
// Recorded by \`node tools/practice-receipts.mjs --write\` (3.0.12: all twenty stages). Stage checks verify both seeds earn the next
// opening income.
export const practiceKills = [
${rowsText}
];

// Stage income allowances: 75% of the mean jackpot-free run's income in the stage, rounded down to 50. Rehearsal stops adding
// kill proceeds once drops and wave income fill the allowance (jackpot-free boards only).
export const noJackpotIncome = ${JSON.stringify(income)};

// Receipts hold base bounty only; a run also earns call bonuses, loot recoveries and crate acorns. Rehearsal credits the receipts' bounty
// times this (the allowance above still caps a jackpot-free board). Measured: boards then hold 90-95% of the good run's acorns.
export const practiceLift = ${lift};

// The run-wide supply buffs (SLOT) the same runs carried when each stage was cleared, the smaller of the two seeds. A board for stage N
// starts with the ones of stage N-1 (the discount charges are not carried): without them a board is a no-crate player's and reads
// harder than the run it stands for (3.0.12).
export const practiceBuffs = ${JSON.stringify(buffs).replace(/\},\{/g, '},\n  {').replace(/^\[/, '[\n  ').replace(/\]$/, '\n]')};
`;
  if ('write' in opts) {
    writeFileSync(new URL('../src/data/practice-kills.js', import.meta.url), text);
    console.log('wrote src/data/practice-kills.js');
  } else console.log(text);
}
