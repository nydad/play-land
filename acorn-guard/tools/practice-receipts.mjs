// Re-records src/data/practice-kills.js: the kills and income that fund a practice board's earlier stages (src/game/practice.js).
// A practice board for stage N rehearses stages 1..N-1 by crediting what a jackpot-free good run kills in each of them
// (practiceKills, per wave and species) and capping the stage's income at a share of what that run earned (practiceEarned; the
// share and the bounty lift are PRACTICE in practice.js). So a board holds what a skilled player who got unlucky would have when
// the stage opens. The tables follow the game: when waves, counts or prices change the old rows credit too little (3.0.12 found
// the boards holding half the acorns a continuous run has by stage 8) or too much.
// The source is a continuous twenty-stage campaign of the good bot with jackpots off (seeds 1 and 2), the run a board stands for,
// not a chain of boards: a board is poorer than the run it replaces, and its clear would credit less each time (a spiral).
//   per species and wave: the smaller of the two seeds' kills (never credit what only one run killed)
//   practiceEarned[stage]: the mean of the two seeds' income in that stage
// node tools/practice-receipts.mjs [--write]      without --write it only prints the new tables
import { isMainThread, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { STORY_STAGES, STAGE_WAVES } from '../src/data/late.js';
import { WAVES } from '../src/data/waves.js';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { CARRIED_BUFFS, allowanceOf } from '../src/game/practice.js';
import { bump, decide, runJobs, serveJobs } from './fun-metrics.mjs';

function campaign({ seed }) {
  const sim = createSim({ seed, mode: 'story', difficulty: 'normal', practice: true, manualUpgrade: true, nearTowers: true, holdIntro: true,
    data: { jackpots: false, adapt: false } });
  const s = sim.state, bot = createBot(sim, { seed, skill: 'good' });
  const rows = [], origins = new Map();
  let stage = 0, first = 0, row = null, ticks = 0;
  const income = () => sim.checkpoints.wave.income;
  while (s.phase !== 'victory') {
    if (s.chapter !== stage) {
      stage = s.chapter;
      first = 1 + STAGE_WAVES * (stage - 1);
      row = rows[stage - 1] = { stage, receipts: WAVES[stage - 1].map(() => ({})), opening: income(), barn: null, retries: 0 };
      origins.clear();
    }
    // stage-check skips each opening notice itself before the bot's first look, so its boards and this run start alike
    if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
    if (s.phase === 'lost') {
      // A good player retries the wave: its kills so far are forgotten with the wave (the sim goes back to its checkpoint).
      if (++row.retries > 2) throw Error('Stage ' + stage + ' lost three times in the recording run (seed ' + seed + '); retune before recording');
      for (let w = s.wave.latest - first; w < row.receipts.length; w++) row.receipts[w] = {};
      origins.clear();
      sim.cmd({ type: 'retry', from: 'wave' });
    }
    decide(sim, bot, events => {
      ticks++;
      for (const e of events) {
        if (e.type === 'spawn' && e.origin === 'scheduled') {
          const owner = s.enemies.find(body => body.id === e.id)?.wave;
          if (owner !== undefined) origins.set(e.id, owner - first);
        } else if (e.type === 'kill') {
          const wave = origins.get(e.id);
          if (wave !== undefined && row.receipts[wave]) bump(row.receipts[wave], e.enemy + (e.elite ? '*' : ''));
        }
        if (e.type === 'kill' || e.type === 'leak') origins.delete(e.id);
      }
    });
    // The stage's income as stage-check counts it (income at the stage's last wave checkpoint, minus the opening's): the next
    // board may credit no more than a board's own clear earns.
    if (['chapterClear', 'victory'].includes(s.phase)) {
      row.earned = income() - row.opening; row.barn = s.barn.hp; row.buffs = { ...s.buffs };
    }
    if (ticks > 40000 * 60) throw Error('recording run did not finish');
  }
  return rows;
}

if (!isMainThread && workerData?.receipts) serveJobs(campaign);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const runs = await runJobs(new URL(import.meta.url), [1, 2].map(seed => ({ seed })), { receipts: true });
  const kills = [], earned = [], buffs = [];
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
    earned.push(basis.reduce((n, r) => n + r.earned, 0) / basis.length);
    buffs.push(Object.fromEntries(CARRIED_BUFFS.map(key => [key, Math.min(...rows.map(r => r.buffs[key] ?? 0))])));
    console.log('stage', stage, 'earned', rows.map(r => r.earned).join('/'), 'barn', rows.map(r => r.barn).join('/'), 'retries', rows.map(r => r.retries).join('/'), 'allowance', allowanceOf(earned.at(-1)));
  }
  const buffsText = '[\n  ' + buffs.map(b => JSON.stringify(b)).join(',\n  ') + '\n]';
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

// What the recorded runs earned in each stage (income at its last wave checkpoint, minus the opening's; the mean of the seeds that needed
// no retry, since a retried stage reads low). practice.js turns it into the income allowance of a jackpot-free board.
export const practiceEarned = ${JSON.stringify(earned)};

// The run-wide supply buffs (SLOT) the same runs carried when each stage was cleared, the smaller of the two seeds. A board for stage N
// starts with the ones of stage N-1 (the discount charges are not carried): without them a board is a no-crate player's and reads
// harder than the run it stands for (3.0.12).
export const practiceBuffs = ${buffsText};
`;
  if ('write' in opts) {
    writeFileSync(new URL('../src/data/practice-kills.js', import.meta.url), text);
    console.log('wrote src/data/practice-kills.js');
  } else console.log(text);
}
