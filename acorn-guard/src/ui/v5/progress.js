// 5.0.0 the v5 campaign's one save: which stages are cleared, their best barn and medals, and the lessons already told. Nothing of an old campaign's
// saves is read or written here. The book has the shape of src/game/v5-progress.js (clear, barn, special, best) with `night` (the brass moons) and `seen` (the finales of 도감) beside it: an older line without them reads as none; the lessons have a key of their own. Blocked or broken storage plays on with an empty book. A page that was thrown away comes back to the last breather (RUN_KEY); a run saved by another version is not picked up.
import { STAGE_COUNT, STAGES } from './text.js';
import { FORMS } from './recipes.js';
export const KEY = 'acorn-guard-v5-v1', TOLD_KEY = 'acorn-guard-v5-told', RUN_KEY = 'acorn-guard-v5-run';
// The run that waits: the last breather of the stage that was being played, the very point '다시' goes back to after a loss (sim.retryPoint()).
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';
// Runs of these versions are read as they are (tests/v5-growth.test.mjs reads one of each). Such a run has no kit and no key of its own.
export const READS = Object.freeze(['5.1.0', '5.2.0']);
const aRun = r => r && (r.v === VERSION || READS.includes(r.v)) && STAGES[r.stage - 1] && r.wave > 1 && r.data?.v5?.stage === r.stage ? r : null;
const clean = raw => {
  const out = { v: 1, stages: {}, night: {}, seen: {} };
  for (let n = 1; n <= STAGE_COUNT; n++) {
    const r = raw?.stages?.[n];
    if (r && r.clear === true) out.stages[n] = { clear: true, barn: r.barn === true, special: r.special === true, best: Number.isFinite(r.best) ? Math.max(0, Math.min(100, Math.round(r.best))) : 0 };
    if (raw?.night?.[n] === true) out.night[n] = true;
  }
  // 도감 (D5): 1 built, 2 built with its partner beside it.
  for (const id in FORMS) if (FORMS[id].stage === 3 && [1, 2].includes(raw?.seen?.[id])) out.seen[id] = raw.seen[id];
  return out;
};
const row = r => r ? { best: r.best, medals: [true, r.barn, r.special] } : null;
export function makeProgress({ disabled = false, storage = () => globalThis.localStorage, onFail } = {}) {
  let book = clean(null), seen = [];
  try { if (!disabled) { const raw = JSON.parse(storage().getItem(TOLD_KEY)); if (Array.isArray(raw)) seen = raw.filter(k => typeof k === 'string').slice(0, 80); } } catch { /* told again */ }
  const read = () => { if (disabled) return; try { const raw = storage().getItem(KEY); if (raw !== null) book = clean(JSON.parse(raw)); } catch { /* the book at hand */ } };
  const write = () => { if (disabled) return; try { storage().setItem(KEY, JSON.stringify(book)); } catch { onFail?.(); } };
  read();
  return {
    reload: read,
    stage: n => row(book.stages[n]),
    open: n => n === 1 || !!book.stages[n - 1]?.clear,
    // The stage the big button starts: the first one not cleared yet, else the last.
    get next() { for (let n = 1; n <= STAGE_COUNT; n++) if (!book.stages[n]) return n; return STAGE_COUNT; },
    night: n => !!book.night[n],
    seen: id => book.seen[id] ?? 0,
    get finales() { return Object.keys(book.seen).length; },
    get moons() { return Object.keys(book.night).length; },
    get started() { return Object.keys(book.stages).length > 0; },
    get medals() { return Object.values(book.stages).reduce((n, r) => n + row(r).medals.filter(Boolean).length, 0); },
    // Returns which medals are new. A medal once won stays.
    win(n, barn, medals) {
      read();
      const old = row(book.stages[n]), now = medals.map((m, i) => !!m || !!old?.medals[i]);
      book.stages[n] = { clear: true, barn: now[1], special: now[2], best: Math.max(old?.best ?? 0, Math.round(barn)) };
      write();
      return now.map((m, i) => m && !old?.medals[i]);
    },
    // The night of a stage is one brass moon; its medals are the day's. True when the moon is new.
    winNight(n) { read(); const fresh = !book.night[n]; book.night[n] = true; write(); return fresh; },
    // A finale stood (1), or stood with its partner (2). Written only when it says more than before.
    meet(id, how) { if (FORMS[id]?.stage !== 3 || (book.seen[id] ?? 0) >= how) return; read(); book.seen[id] = Math.max(book.seen[id] ?? 0, how); write(); },
    // { stage, vary, night, wave, data } or null.
    get run() { if (disabled) return null; try { return aRun(JSON.parse(storage().getItem(RUN_KEY))); } catch { return null; } },
    keepRun(r) { if (disabled) return; try { storage().setItem(RUN_KEY, JSON.stringify({ v: VERSION, ...r })); } catch { /* the run goes on without it */ } },
    dropRun() { if (disabled) return; try { storage().removeItem(RUN_KEY); } catch { /* nothing was kept */ } },
    wasTold: key => seen.includes(key),
    told(key) { if (seen.includes(key)) return true; seen.push(key); if (!disabled) try { storage().setItem(TOLD_KEY, JSON.stringify(seen)); } catch { /* told again next time */ } return false; },
  };
}
// Writes the sim's own point to go back to (sim.retryPoint()) whenever it is another one. The sim takes it once the field is empty, which may be long after the breather was announced,
// so no event says when: whoever plays asks again and again.
export function makeKeeper(progress) {
  let point = null;
  return { reset() { point = null; }, see(sim, { night = 0, run = null } = {}) {
    const p = sim.retryPoint?.(); if (!p || p.data === point) return false;
    point = p.data; const s = sim.state; progress.keepRun({ stage: s.stage5, vary: s.vary ?? 0, night, wave: p.wave, run, data: p.data }); return true;
  } };
}
