// 5.0.0 the v5 campaign's one save: which stages are cleared, their best barn and medals, and the lessons already told. Nothing of an old campaign's
// saves is read or written here. The book has the shape of src/game/v5-progress.js (clear, barn, special, best); the lessons have a key of their own. Blocked or broken storage plays on with an empty book. A stage is one sitting, so no run is kept.
import { STAGE_COUNT } from './text.js';
export const KEY = 'acorn-guard-v5-v1', TOLD_KEY = 'acorn-guard-v5-told';
const clean = raw => {
  const out = { v: 1, stages: {} };
  for (let n = 1; n <= STAGE_COUNT; n++) {
    const r = raw?.stages?.[n];
    if (r && r.clear === true) out.stages[n] = { clear: true, barn: r.barn === true, special: r.special === true, best: Number.isFinite(r.best) ? Math.max(0, Math.min(100, Math.round(r.best))) : 0 };
  }
  return out;
};
const row = r => r ? { best: r.best, medals: [true, r.barn, r.special] } : null;
export function makeProgress({ disabled = false, storage = () => globalThis.localStorage, onFail } = {}) {
  let book = clean(null), seen = [];
  try { if (!disabled) { const raw = JSON.parse(storage().getItem(TOLD_KEY)); if (Array.isArray(raw)) seen = raw.filter(k => typeof k === 'string').slice(0, 40); } } catch { /* told again */ }
  const read = () => { if (disabled) return; try { const raw = storage().getItem(KEY); if (raw !== null) book = clean(JSON.parse(raw)); } catch { /* the book at hand */ } };
  const write = () => { if (disabled) return; try { storage().setItem(KEY, JSON.stringify(book)); } catch { onFail?.(); } };
  read();
  return {
    reload: read,
    stage: n => row(book.stages[n]),
    open: n => n === 1 || !!book.stages[n - 1]?.clear,
    // The stage the big button starts: the first one not cleared yet, else the last.
    get next() { for (let n = 1; n <= STAGE_COUNT; n++) if (!book.stages[n]) return n; return STAGE_COUNT; },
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
    told(key) { if (seen.includes(key)) return true; seen.push(key); if (!disabled) try { storage().setItem(TOLD_KEY, JSON.stringify(seen)); } catch { /* told again next time */ } return false; },
  };
}
