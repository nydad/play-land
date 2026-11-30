// Finds the busiest ten seconds of a stage for the frame benchmark (tools/bench-player.mjs).
// node tools/bench-peaks.mjs [stages=3,5,8,14,20] [seed=11]
// The shipped good bot plays the practice stage at 30 steps per second, exactly as the benchmark's seek does,
// and the output is the step index (1/30 s each) at which the benchmark hands the run to the scripted player.
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { CHAPTERS } from '../src/data/chapters.js';

export const LEAD = 12, WINDOW = 10;
export function peak(chapter, seed) {
  const sim = practiceSim(chapter, { seed, manualUpgrade:true, nearTowers:true });
  const bot = createBot(sim, { skill:'good' }), s = sim.state;
  const counts = [];
  if (s.phase === 'chapterIntro') sim.cmd({ type:'skipIntro' });
  sim.cmd({ type:'autoBuild', on:false });
  const wave0 = s.wave.latest;
  for (let i = 0; i < 30*60*40; i++) {
    bot.tick(1/30);
    sim.step(1/30);
    sim.drainEvents();
    counts.push(s.enemies.length);
    if (s.phase === 'chapterClear' || s.phase === 'lost' || s.phase === 'victory' || s.chapter !== chapter) break;
  }
  const span = WINDOW*30, lead = LEAD*30;
  let sum = 0, best = -1, at = 0;
  for (let i = 0; i < counts.length; i++) {
    sum += counts[i];
    if (i >= span) sum -= counts[i-span];
    if (i >= span-1 && sum > best && i-span+1 >= lead) { best = sum; at = i-span+1; }
  }
  return { chapter, seed, steps:counts.length, peakAnimals:Math.max(...counts), windowMean:+(best/span).toFixed(1), seek:at-lead,
    end:s.phase, startWave:wave0, towers:s.towers.length };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const stages = (process.argv[2] ?? '3,5,8,14,20').split(',').map(Number), seed = Number(process.argv[3] ?? 11);
  for (const ch of stages) {
    if (!CHAPTERS[ch-1]) throw Error('No stage '+ch);
    const t = performance.now();
    console.log(JSON.stringify({ ...peak(ch, seed), wallS:+((performance.now()-t)/1000).toFixed(1) }));
  }
}
