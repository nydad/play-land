// 5.0.0 본편의 진행: 판마다 메달 셋과 가장 잘 지킨 곳간, 밤의 달, 도감. 저장 칸은 'acorn-guard-v5-v1' 하나이고 판 중간은 저장하지 않는다 (docs/V5.md §3, docs/V5-DIRECTION.md D3-D5).
// 저장이 막혀 있어도 던지지 않는다: 읽으면 빈 진행, 쓰면 false. night와 seen이 없는 옛 줄은 빈 것으로 읽는다. ui/v5/progress.js도 같은 꼴로 읽고 쓴다.
import { V5_STAGES } from '../data/v5/stages.js';
import { V5_FINALES } from '../data/v5/towers.js';

export const V5_KEY = 'acorn-guard-v5-v1';
const MEDALS = ['clear', 'barn', 'special'];
const clean = raw => {
  const stages = {}, night = {}, seen = {};
  for (const { id } of V5_STAGES) {
    const row = raw?.stages?.[id];
    if (raw?.night?.[id] === true) night[id] = true;
    if (!row || row.clear !== true) continue;
    stages[id] = { clear: true, barn: row.barn === true, special: row.special === true, best: Number.isFinite(row.best) ? Math.max(0, Math.min(100, Math.round(row.best))) : 0 };
  }
  for (const id of V5_FINALES) if (raw?.seen?.[id] === 1 || raw?.seen?.[id] === 2) seen[id] = raw.seen[id];
  return { v: 1, stages, night, seen };
};
const shop = storage => storage ?? globalThis.localStorage;
export function readProgress(storage) {
  try { return clean(JSON.parse(shop(storage).getItem(V5_KEY))); } catch { return clean(null); }
}
function write(progress, storage) {
  try { shop(storage).setItem(V5_KEY, JSON.stringify(progress)); return true; } catch { return false; }
}
// 다음 판은 앞 판을, 밤은 그 판을 깨야 열린다.
export const unlocked = (progress, stage) => stage === 1 || !!progress.stages[stage - 1]?.clear;
export const nightOpen = (progress, stage) => !!progress.stages[stage]?.clear;
export const medalCount = progress => Object.values(progress.stages).reduce((n, row) => n + MEDALS.filter(m => row[m]).length, 0);
export const moonCount = progress => Object.keys(progress.night).length;
// 'chapterClear' 이벤트의 { stage, medals, barn, night }을 그대로 받는다. 이미 딴 메달은 잃지 않는다. 돌려주는 것: { progress, fresh: 새로 딴 메달들, saved }.
// 밤에 깬 판은 달 하나만 남기고 메달은 안 건드린다 (fresh는 ['night'] 또는 []). 이어서 깬 판(resumed)은 달도 가장 좋은 곳간도 안 남긴다.
export function recordClear({ stage, medals, barn, night = false, resumed = false }, storage) {
  const progress = readProgress(storage);
  if (night) {
    const fresh = progress.night[stage] || resumed ? [] : ['night'];
    if (!resumed) progress.night[stage] = true;
    return { progress, fresh, saved: write(progress, storage) };
  }
  const old = progress.stages[stage] ?? {}, fresh = MEDALS.filter(m => medals[m] && !old[m]);
  progress.stages[stage] = { ...Object.fromEntries(MEDALS.map(m => [m, !!(old[m] || medals[m])])), best: Math.max(old.best ?? 0, resumed ? 0 : Math.round(barn)) };
  return { progress, fresh, saved: write(progress, storage) };
}
// 도감 (D5): 완성형을 세웠다(1), 짝을 이었다(2). 더 큰 쪽만 남는다. 바뀌었으면 true.
export function recordSeen(form, how, storage) {
  const progress = readProgress(storage);
  if (!V5_FINALES.includes(form) || (how !== 1 && how !== 2) || (progress.seen[form] ?? 0) >= how) return false;
  progress.seen[form] = how;
  return write(progress, storage);
}
