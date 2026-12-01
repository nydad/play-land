import { OMEN_FX } from '../data/omens.js';

// The 겨울 징조 (data/omens.js) of the stage being played: one frozen row of multipliers, or null (stages 1-8, endless, a test forest whose
// chapters name none). It is read from the chapter table on every call, so nothing is stored or saved and a reload or a retry
// answers the same. A leaf module: enemies, combat, economy and the forecast all ask it.
export function omenFx(c) {
  const s=c.s;
  if (s.mode!=='story') return null;
  const id=c.data.CHAPTERS?.[s.chapter-1]?.omen;
  return id ? OMEN_FX[id] ?? null : null;
}
