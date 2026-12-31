// 5.0.0 본편의 진행: 판마다 메달 셋과 가장 잘 지킨 곳간. 저장 칸은 'acorn-guard-v5-v1' 하나이고 판 중간은 저장하지 않는다 (docs/V5.md §3).
// 저장이 막혀 있어도 던지지 않는다: 읽으면 빈 진행, 쓰면 false.
import { V5_STAGES } from '../data/v5/stages.js';

export const V5_KEY = 'acorn-guard-v5-v1';
const MEDALS = ['clear', 'barn', 'special'];
const clean = raw => {
  const stages = {};
  for (const { id } of V5_STAGES) {
    const row = raw?.stages?.[id];
    if (!row || row.clear !== true) continue;
    stages[id] = { clear: true, barn: row.barn === true, special: row.special === true, best: Number.isFinite(row.best) ? Math.max(0, Math.min(100, Math.round(row.best))) : 0 };
  }
  return { v: 1, stages };
};
const shop = storage => storage ?? globalThis.localStorage;
export function readProgress(storage) {
  try { return clean(JSON.parse(shop(storage).getItem(V5_KEY))); } catch { return clean(null); }
}
// 다음 판은 앞 판을 깨야 열린다.
export const unlocked = (progress, stage) => stage === 1 || !!progress.stages[stage - 1]?.clear;
export const medalCount = progress => Object.values(progress.stages).reduce((n, row) => n + MEDALS.filter(m => row[m]).length, 0);
// 'chapterClear' 이벤트의 { stage, medals, barn }을 그대로 받는다. 이미 딴 메달은 잃지 않는다. 돌려주는 것: { progress, fresh: 새로 딴 메달들, saved }.
export function recordClear({ stage, medals, barn }, storage) {
  const progress = readProgress(storage), old = progress.stages[stage] ?? {}, fresh = MEDALS.filter(m => medals[m] && !old[m]);
  progress.stages[stage] = { ...Object.fromEntries(MEDALS.map(m => [m, !!(old[m] || medals[m])])), best: Math.max(old.best ?? 0, Math.round(barn)) };
  let saved = true;
  try { shop(storage).setItem(V5_KEY, JSON.stringify(progress)); } catch { saved = false; }
  return { progress, fresh, saved };
}
