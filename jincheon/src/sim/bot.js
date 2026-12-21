// Stand-in players, to measure whether a choice changes the night. look = seconds between looks; err = how far off a throw lands (units).
import { W, GATE, CELL, GW, GH, CARDS, BETS } from './data.js';
import { rng } from './sim.js';
export const PLAYERS = Object.freeze({
  idle: { draft: 'random' },
  wallsOnly: { walls: true, look: 0.5, draft: 'random' },
  bombsNow: { bombs: true, look: 0.35, err: 0.35, want: 6, draft: 'plain' },            // no dam, throws at any clump
  bombsWait: { bombs: true, look: 0.35, err: 0.3, want: 45, draft: 'plain' },           // no dam, waits for a big one
  timid: { walls: true, bombs: true, look: 0.5, slow: 1.5, gap: 0.15, err: 0.4, want: 6, draft: 'plain' },  // dams, but throws as soon as it can
  novice: { walls: true, bombs: true, look: 0.9, slow: 2.6, gap: 0.35, err: 0.7, want: 22, draft: 'random' },
  normal: { walls: true, bombs: true, look: 0.5, slow: 1.5, gap: 0.15, err: 0.4, want: 45, draft: 'plain' },
  greedy: { walls: true, bombs: true, look: 0.3, slow: 0.8, err: 0.25, want: 75, draft: 'smart' },
  expert: { walls: true, bombs: true, look: 0.25, slow: 0.8, err: 0.25, want: -1, draft: 'plain' },
  expertRandom: { walls: true, bombs: true, look: 0.25, slow: 0.8, err: 0.25, want: -1, draft: 'random' },
  greedyBets: { walls: true, bombs: true, look: 0.3, slow: 0.8, err: 0.25, want: 75, draft: 'smart', bets: true },
  tooGreedy: { walls: true, bombs: true, look: 0.3, slow: 0.8, err: 0.25, want: 400, draft: 'smart' }, // never lets go until it is at the gate
  greedyBadDraft: { walls: true, bombs: true, look: 0.3, slow: 0.8, err: 0.25, want: 75, draft: 'random' },
});
const TASTE = { hop: 9, powder: 7, pull: 8.5, twin: 8, ammo: 7.5, refund: 7, burn: 5, thick: 6, trap: 6, spike: 5.5, wood: 5, hwacha: 6.5, oil: 5.5, gong: 5, ice: 6, archer: 3.5, mend: 1, merit: 5 };
export function createBot(sim, who = 'normal', seed = 1) {
  const P = typeof who === 'string' ? PLAYERS[who] : who, s = sim.state, r = rng(seed * 31 + 5); let next = 0, lines = null, wallNext = 0;
  // The narrowest rows of the pass: a wall across one of them is a dam.
  function throats() { const rows = []; for (let cy = 14; cy < GH - 14; cy++) { let open = 0; for (let cx = 0; cx < GW; cx++) if (!s.solid[cy * GW + cx]) open++; rows.push([open, cy]); } rows.sort((a, b) => a[0] - b[0]); const out = []; for (const [o, cy] of rows) if (out.every(q => Math.abs(q - cy) > 12)) { out.push(cy); if (out.length >= 3) break; } return out.sort((a, b) => b - a); }
  function target() { let best = null, bv = 0; for (let k = 0; k < 14 && s.n; k++) { const i = Math.floor(r() * s.n); if (s.y[i] < 0.6) continue; const v = sim.forecast(s.x[i], s.y[i]) + r() * 3; if (v > bv) { bv = v; best = [s.x[i], s.y[i]]; } } return best && { at: best, n: bv }; }
  return { tick() {
    if (s.phase === 'card') { const v = s.offer.map(k => P.draft === 'random' ? r() : (P.draft === 'smart' ? TASTE[k] : TASTE[k] * 0.4 + r() * 6) + (k === 'mend' ? (100 - s.gate) / 8 : 0)); if (P.draft === 'smart' && s.rerolls && Math.max(...v) < 6.6) { sim.reroll(); return; } sim.pick(v.indexOf(Math.max(...v))); return; }
    if (s.phase === 'put') { lines ??= throats(); const y = (lines[Math.min(lines.length - 1, 1)] - 5) * CELL; for (let k = 0; k < 40; k++) if (sim.put(P.draft === 'random' ? 0.5 + r() * 9 : 3 + r() * 4, P.draft === 'random' ? 2 + r() * 13 : y - r() * 1.6)) return; sim.put(5, 15.5) || sim.put(5, 2); return; }
    if (s.phase === 'bet') { const good = P.bets && P.draft === 'smart' && s.gate > 45 ? s.bets.map(k => [BETS[k].card || 0, k]).sort((a, b) => b[0] - a[0])[0][1] : null; sim.bet(good); return; }
    if (s.phase !== 'run' || s.t < next || !P.look) return; next = s.t + P.look; lines ??= throats();
    if (P.walls && s.t >= wallNext) {
      // Keep the dam nearest the crowd whole; fall back to the next throat down when bodies are already past it.
      for (const cy of lines.slice().sort((a, b) => a - b)) {
        const y = (cy + 0.5) * CELL; let past = 0, above = 0; for (let i = 0; i < s.n; i++) if (s.y[i] > y - 0.1) past++; else if (s.y[i] > y - 5) above++;
        if (past > 26) continue; let holes = 0; for (let cx = 0; cx < GW; cx++) if (!s.solid[cy * GW + cx] && s.wall[cy * GW + cx] <= 0) holes++;
        if (above > 6 && holes && s.wood > Math.min(5, holes * CELL)) { let run = null; for (let cx = 0; cx <= GW; cx++) { const gap = cx < GW && !s.solid[cy * GW + cx] && s.wall[cy * GW + cx] <= 0; if (gap && run === null) run = cx; if (!gap && run !== null) { { const a = (run + 0.5) * CELL, b = (cx - 0.5) * CELL, miss = r() < (P.gap || 0) ? 0.5 + r() * 0.4 : 0; sim.buildWall([[a, y], [Math.max(a, b - miss), y]]); wallNext = s.t + (P.slow || 0); } run = null; } } } break;
      }
    }
    if (P.bombs && s.ammo >= 1 && !s.bombs.length) {
      const c = target(); if (!c) return; let weak = 1; for (let j = 0; j < s.wall.length; j++) if (s.wall[j] > 0) weak = Math.min(weak, s.wall[j] / s.wallMax[j]); let low = 0; for (let i = 0; i < s.n; i++) if (s.y[i] > GATE - 3) low++;
      const want = P.want < 100 && P.want > 10 ? P.want * (0.6 + 0.2 * s.watch) : P.want, go = c.n >= want || P.want < 100 && P.walls && P.want > 10 && weak < 0.3 && c.n >= want * 0.5 || low > 10 && c.n > 5;
      // The expert never wastes a reload, never throws under the refund bar without need, and lets go as the dam cracks.
      const full = s.ammo >= sim.maxAmmo(), bar = sim.backAt(), sharp = P.want < 0 && (c.n >= bar * 1.15 || full && c.n >= 0.5 * bar || weak < 0.35 && c.n >= 12 || low > 6 && c.n > 4);
      if (P.want < 0 ? sharp : go) sim.throwBomb(c.at[0] + (r() - 0.5) * 2 * P.err, c.at[1] + 0.1 + (r() - 0.5) * 2 * P.err);
    }
  } };
}
