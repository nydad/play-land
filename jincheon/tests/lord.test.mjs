import test from 'node:test'; import assert from 'node:assert/strict';
import { createNight } from '../src/sim/sim.js'; import { GW, GH, GATE, BOSS, KINDS, WATCH_SECONDS, CELL, W } from '../src/sim/data.js';
const lone = (seed = 5) => { const sim = createNight({ seed }), s = sim.state; s.watch = 5; s.wt = WATCH_SECONDS + 1; s.gate = 100; const i = sim.spawn('boss', 5, GATE - 1); return { sim, s, i }; };
const run = (sim, sec) => { const seen = []; for (let k = 0; k < sec * 30 && !['lost', 'dawn'].includes(sim.state.phase); k++) { sim.step(); seen.push(...sim.drain()); } return seen; };

test('두억시니 cannot be let in: it beats the gate down, and no dawn comes while it stands', () => {
  const { sim, s } = lone(), seen = run(sim, 120); assert.equal(s.phase, 'lost'); assert.equal(s.killer, '두억시니'); assert.ok(seen.filter(e => e.type === 'bite' && e.kind === 6).length >= Math.floor(100 / BOSS.blow)); assert.ok(!seen.some(e => e.type === 'dawn'));
});
test('dawn comes once it is down, whatever is left on the road', () => {
  const { sim, s } = lone(); for (let k = 0; k < 40; k++) sim.spawn('yeok', 1 + (k % 8), 2 + k * 0.05); s.hp[0] = 1; sim.throwBomb(5, GATE - 1); const seen = run(sim, 12); assert.ok(seen.some(e => e.type === 'bossdown')); assert.equal(s.phase, 'dawn');
});
test('a big blast beside it puts it on its knees and throws it back; a small one does not', () => {
  for (const [n, want] of [[70, true], [6, false]]) { const sim = createNight({ seed: 5 }), s = sim.state; s.watch = 5; s.wt = 1; const i = sim.spawn('boss', 5, 9), id = s.uid[i]; for (let k = 0; k < n; k++) sim.spawn('yeok', 5 + Math.cos(k * 2.4) * (0.9 + k * 0.012), 9 + Math.sin(k * 2.4) * (0.9 + k * 0.012)); for (let k = 0; k < 6; k++) sim.step(); sim.throwBomb(5, 9.6); const seen = run(sim, 2.6); assert.equal(seen.some(e => e.type === 'kneel'), want, `${n} bodies`); const j = s.uid.indexOf(id); if (want) { const y = s.y[j]; run(sim, 0.5); assert.ok(s.kneel > 0 || s.y[j] <= y + 0.3); } }
});
test('a landslide moves one rock and never shuts the pass, on any ground', () => {
  for (let seed = 1; seed <= 24; seed++) { const sim = createNight({ seed }), s = sim.state, was = JSON.stringify(s.rocks); if (!sim.slide()) continue; assert.notEqual(JSON.stringify(s.rocks), was); for (let cy = 12; cy < GH - 12; cy++) { let open = 0; for (let cx = 0; cx < GW; cx++) if (!s.solid[cy * GW + cx]) open++; assert.ok(open >= 13, `seed ${seed} row ${cy} open ${open}`); } }
  let moved = 0; for (let seed = 1; seed <= 24; seed++) if (createNight({ seed }).slide()) moved++; assert.ok(moved >= 20, `moved on ${moved} of 24`);
});
test('a stroke that stops just short of a rock is carried on to it', () => {
  const sim = createNight({ seed: 9 }), s = sim.state; let row = -1, a = -1; for (let cy = 20; cy < 44 && row < 0; cy++) for (let cx = 6; cx < GW - 8; cx++) if (s.solid[cy * GW + cx] && [1, 2, 3, 4, 5, 6].every(k => !s.solid[cy * GW + cx + k])) { row = cy; a = cx; break; }
  const y = (row + 0.5) * CELL; sim.buildWall([[(a + 3.5) * CELL, y], [(a + 6.5) * CELL, y]]); const gap = () => [1, 2].filter(k => s.wall[row * GW + a + k] <= 0).length; assert.ok(gap() > 0); sim.snap((a + 3.5) * CELL, y, -1); assert.equal(gap(), 0);
});
test('the big one brings shells with it, and a 화차 does not change who comes', () => {
  const list = cart => { const sim = createNight({ seed: 77 }), s = sim.state; if (cart) s.devices.push({ kind: 'hwacha', x: 5, y: 15, t: 0, on: 0, seed: 1 }); const out = []; let last = 0; for (let k = 0; k < 30 * 25; k++) { sim.step(); sim.drain(); for (let i = 0; i < s.n; i++) if (s.uid[i] > last) { last = s.uid[i]; out.push(last + ':' + s.kind[i]); } } return out.join(); }; assert.equal(list(true), list(false));
  const sim = createNight({ seed: 3 }); sim.state.ammo = 0; sim.spawn('boss', 5, 1); assert.equal(sim.state.ammo, BOSS.shells);
});
