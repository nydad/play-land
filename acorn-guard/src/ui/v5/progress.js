// 5.0.0 the v5 campaign's one save: which stages are cleared, their best barn and medals, and the lessons already told. Nothing of an old campaign's
// saves is read or written here. Blocked or broken storage plays on with an empty book. A stage is one sitting, so no run is kept.
import { STAGE_COUNT } from './text.js';
export const KEY = 'acorn-guard-v5-v1';
const clean = raw => {
  const out = { v: 1, stages: {}, seen: [] };
  for (let n = 1; n <= STAGE_COUNT; n++) {
    const r = raw?.stages?.[n];
    if (r && r.clear === true) out.stages[n] = { clear: true, barn: Number.isFinite(r.barn) ? Math.max(0, Math.min(100, Math.round(r.barn))) : 0, medals: [0, 1, 2].map(i => i === 0 || r.medals?.[i] === true) };
  }
  if (Array.isArray(raw?.seen)) out.seen = raw.seen.filter(k => typeof k === 'string').slice(0, 40);
  return out;
};
export function makeProgress({ disabled = false, storage = () => globalThis.localStorage, onFail } = {}) {
  let book = clean(null);
  const read = () => { if (disabled) return; try { const raw = storage().getItem(KEY); if (raw !== null) book = clean(JSON.parse(raw)); } catch { /* the book at hand */ } };
  const write = () => { if (disabled) return; try { storage().setItem(KEY, JSON.stringify(book)); } catch { onFail?.(); } };
  read();
  return {
    reload: read,
    stage: n => book.stages[n] ?? null,
    open: n => n === 1 || !!book.stages[n - 1]?.clear,
    // The stage the big button starts: the first one not cleared yet, else the last.
    get next() { for (let n = 1; n <= STAGE_COUNT; n++) if (!book.stages[n]) return n; return STAGE_COUNT; },
    get started() { return Object.keys(book.stages).length > 0; },
    get medals() { return Object.values(book.stages).reduce((n, r) => n + r.medals.filter(Boolean).length, 0); },
    // Returns which medals are new. A medal once won stays.
    win(n, barn, medals) {
      read();
      const old = book.stages[n], now = medals.map((m, i) => !!m || !!old?.medals[i]);
      book.stages[n] = { clear: true, barn: Math.max(old?.barn ?? 0, Math.round(barn)), medals: now };
      write();
      return now.map((m, i) => m && !old?.medals[i]);
    },
    told(key) { if (book.seen.includes(key)) return true; book.seen.push(key); write(); return false; },
  };
}
