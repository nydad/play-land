// What is each card worth?  node tools/cards.mjs [nights=8] [player=expertRandom] : start with one copy, everything else drafted at random.
import { createNight } from '../src/sim/sim.js'; import { createBot } from '../src/sim/bot.js'; import { CARDS, CELL, GW, GH } from '../src/sim/data.js';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
const [n = 8, who = 'expertRandom', lv = 1] = process.argv.slice(2);
if (isMainThread) {
  const keys = process.env.ONLY ? process.env.ONLY.split(',') : ['(none)', ...Object.keys(CARDS).filter(k => k !== 'mend')], out = []; let next = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (next < keys.length) { const k = keys[next++]; out.push(await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { k, n: +n, who, lv: +lv }, argv: process.argv.slice(2) }); w.once('message', ok); w.once('error', no); })); } }));
  out.sort((a, b) => b.sec - a.sec); for (const o of out) console.log(`${o.k.padEnd(9)} mean sec ${o.sec.toFixed(0).padStart(4)}  dawn ${String(o.dawn).padStart(3)}%  merit ${o.merit.toFixed(0)}`);
} else {
  const { k, n, who, lv } = workerData; let sec = 0, dawn = 0, merit = 0;
  for (let seed = 1; seed <= n; seed++) { const sim = createNight({ seed }), s = sim.state; if (k !== '(none)') { s.cards[k] = Math.min(lv, CARDS[k].max); if (CARDS[k].put) { let y = 9; for (let i = 0; i < 40; i++) { const x = 5 + (i % 2 ? 1 : -1) * i * 0.12; if (sim.canPut(x, y)) { for (let q = 0; q < s.cards[k]; q++) s.devices.push({ kind: k, x: x + q * 0.8, y: y - q, cd: 1, lit: 0, on: 0, seed: seed * 7 + q }); break; } } } }
    const bot = createBot(sim, who, seed); let g = 0; while (s.phase !== 'lost' && s.phase !== 'dawn' && g++ < 25000) { bot.tick(); sim.step(); sim.drain(); } sec += Math.min(s.t, 330) / n; if (s.phase === 'dawn') dawn += 100 / n; merit += s.merit / n; }
  parentPort.postMessage({ k, sec, dawn: Math.round(dawn), merit });
}
