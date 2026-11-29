// One chapter on its practice board (the average defence of the chapters before), bot-played with wave
// retries: a quick read of a chapter's difficulty while tuning. The full run is tools/fun-metrics.mjs.
//   node tools/chapter-check.mjs --chapter=3 [--seeds=3] [--from=1] [--skill=normal|good|lazy]
//   AG_TUNE='{"chapterHpMul":[2.8,5.7,2.5,1.9,1.75]}' overrides TUNING keys for the run.
import { createBot } from '../src/sim/bot.js';
import { practiceSim } from '../src/game/practice.js';
import { TUNING } from '../src/data/tuning.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { DT } from '../src/data/constants.js';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const chapter = Number(args.chapter ?? 1), seeds = Number(args.seeds ?? 3), from = Number(args.from ?? 1), skill = args.skill ?? 'normal';
const tune = process.env.AG_TUNE ? JSON.parse(process.env.AG_TUNE) : null;
const data = tune ? { MAP, CHAPTERS, WAVES, TUNING: { ...TUNING, ...tune } } : undefined;
const rows = [];
for (let seed = from; seed < from + seeds; seed++) {
  const sim = practiceSim(chapter, { seed, manualUpgrade: true, ...(data && { data }) }), s = sim.state;
  const bot = createBot(sim, { skill, seed });
  let losses = 0, peak = 0, damaged = new Set(), ticks = 0;
  const lostAt = [];
  while (s.phase !== 'chapterClear' && s.phase !== 'victory' && losses < 6 && ticks < 3600 * 60) {
    if (s.phase === 'lost') { losses++; lostAt.push(s.wave.latestIndex + 1); if (losses < 6) sim.cmd({ type: 'retry', from: 'wave' }); continue; }
    bot.tick(1 / 30); sim.step(1 / 30); sim.step(0); ticks += 2;
    for (const e of sim.drainEvents()) if (e.type === 'leak') damaged.add(s.wave.latest);
    if (s.enemies.length > peak) peak = s.enemies.length;
  }
  const cleared = s.phase === 'chapterClear' || s.phase === 'victory';
  rows.push({ seed, cleared, barn: cleared ? Math.round(s.barn.hp / s.barn.maxHp * 100) : 0, losses, minutes: +(s.t / 60).toFixed(1), peak,
    damagedWaves: damaged.size, wallet: s.money, lostAt, wave: s.wave.latestIndex + 1 });
}
const mid = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log(`ch${chapter} ${skill}` + (tune ? ' ' + JSON.stringify(tune) : ''));
for (const r of rows) console.log(`  seed ${r.seed}: ${r.cleared ? 'clear' : 'FAIL '} barn ${String(r.barn).padStart(3)} losses ${r.losses} min ${r.minutes} peak ${r.peak} damaged waves ${r.damagedWaves} wallet ${r.wallet}${r.lostAt.length ? ' lost at wave ' + r.lostAt.join(',') : ''}`);
console.log(`  median barn ${mid(rows.map(r => r.barn))} · losses ${rows.map(r => r.losses).join('/')} · peak ${Math.max(...rows.map(r => r.peak))}`);
