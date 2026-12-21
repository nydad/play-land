// Does what a player does change the night?   node tools/worth.mjs [nights=12] [heat=0] [players=a,b]
import { createNight } from '../src/sim/sim.js'; import { createBot, PLAYERS } from '../src/sim/bot.js';
import * as D from '../src/sim/data.js';
for (const kv of (process.env.SET || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='), [a, b] = k.split('.'); D[a][b] = +v; }
const [n = 12, heat = 0, only] = process.argv.slice(2), mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const k of only && only !== '-' ? only.split(',') : Object.keys(PLAYERS)) {
  const t = [], best = [], merit = [], lv = [], lost = Array(6).fill(0), gates = []; let won = 0, peak = 0, perB = 0, nB = 0, nBack = 0; const by = {}, t0 = performance.now(), ends = {};
  for (let seed = 1; seed <= +n; seed++) { const sim = createNight({ seed, heat: +heat }), s = sim.state; for (const c of (process.env.CARD || '').split('+').filter(Boolean)) s.cards[c] = (s.cards[c] || 0) + 1; const bot = createBot(sim, k, seed); let g = 0; const gw = []; let w = 1; while (s.phase !== 'lost' && s.phase !== 'dawn' && g++ < 30 * 60 * 14) { bot.tick(); sim.step(); sim.drain(); if (s.n > peak) peak = s.n; if (s.watch !== w) { gw.push(Math.round(s.gate)); w = s.watch; } }
    t.push(s.t); best.push(s.stats.best); perB += s.stats.thrown; nB += s.stats.throws; nBack += s.stats.backs; merit.push(s.merit); lv.push(s.level); if (s.phase === 'dawn') won++; else { lost[s.watch]++; ends[s.killer || 'timeout'] = (ends[s.killer || 'timeout'] || 0) + 1; } gates.push(gw.concat(Math.round(s.gate)).join('>')); for (const [a, b] of Object.entries(s.stats.by)) if (a !== 'bomb') by[a] = (by[a] || 0) + b; for (const [a, b] of Object.entries(s.stats.src)) by['~' + a] = (by['~' + a] || 0) + b; }
  const tot = Object.values(by).reduce((a, b) => a + b, 0) || 1;
  console.log(`${k.padEnd(15)} dawn ${String(Math.round(won / n * 100)).padStart(3)}%  sec ${String(Math.round(mid(t))).padStart(3)}  best ${String(mid(best)).padStart(3)} (max ${Math.max(...best)})  throws ${(nB / n).toFixed(0)}×${(perB / Math.max(1, nB)).toFixed(0)} back ${(nBack / n).toFixed(0)}  merit ${String(Math.round(mid(merit))).padStart(5)}  cards ${mid(lv)}  lost at ${lost.slice(1).join('/')}  peak ${peak}  ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([a, b]) => a + ' ' + Math.round(b / tot * 100)).join(' ')}  ${JSON.stringify(ends)}  [${((performance.now() - t0) / n / 1000).toFixed(1)}s/night]`);
  if (process.env.G) console.log('   gate', gates.join('  '));
}
