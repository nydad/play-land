import test from 'node:test'; import assert from 'node:assert/strict';
import { createNight } from '../src/sim/sim.js'; import { createBot } from '../src/sim/bot.js'; import { CARDS, BETS, KINDS, GROUNDS, GW, GH, CELL, GATE, W, STEP, BOMB, WATCHES } from '../src/sim/data.js';
const run = (seed, who, { heat = 0, max = 26000 } = {}) => { const sim = createNight({ seed, heat }), bot = createBot(sim, who, seed), s = sim.state; let g = 0; while (s.phase !== 'lost' && s.phase !== 'dawn' && g++ < max) { bot.tick(); sim.step(); sim.drain(); } return sim; };

test('no night hangs: every kind of player reaches an end', () => { for (const [seed, who] of [[1, 'normal'], [2, 'expert'], [3, 'tooGreedy'], [4, 'bombsWait'], [5, 'novice']]) { const s = run(seed, who).state; assert.ok(s.phase === 'lost' || s.phase === 'dawn', `${who} ${s.phase} at ${s.t}`); assert.ok(s.t < 560, `${who} ${s.t}`); } });
test('damming matters: the same thrower without walls falls far sooner', () => { let a = 0, b = 0; for (let seed = 1; seed <= 5; seed++) { a += run(seed, 'bombsNow').state.t; b += run(seed, 'timid').state.t; } assert.ok(b > a * 2.5, `no walls ${a | 0}s, walls ${b | 0}s`); });
