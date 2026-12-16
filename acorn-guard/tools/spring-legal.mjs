// 3.8.0 봄숲: the fresh count behind src/data/spring/layout.js's written tables (SEQUEL F3). validate-data --spring-legal prints and writes it, and
// tests/spring-deal.test.mjs holds the written tables equal to it. Pure: it reads the boards and the act tables only.
import { SPRING_MAPS, SLOTS, SLOT_ROAD, ACT_HEADS, HEAD_ROAD, actOfStage, headLength, restingOf, unreachedOf } from '../src/data/spring/layout.js';

export const BUILT_STAGES = [1, 2, 3, 4];
const MOUTH_GAP = 6;
const median = list => {
  const v = [...list].sort((a, b) => a - b), m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const round = n => Math.round(n * 100) / 100;
const pathOf = (order, id) => SPRING_MAPS[order].paths.find(p => p.id === id);
// ACT_MEDIAN[act][road]: the median head length of each logical road's candidates.
export function actMedians(act) {
  const heads = ACT_HEADS[act];
  return Object.fromEntries(Object.entries(heads).map(([road, ids]) => [road, round(median(ids.map(id => headLength(pathOf('ew', id).points))))]));
}
function combos(order, stage) {
  const act = actOfStage(stage), slots = SLOTS.slice(0, Math.min(stage, 4));
  let out = [{}];
  for (const slot of slots) out = out.flatMap(c => ACT_HEADS[act][SLOT_ROAD[order][slot]].map(id => ({ ...c, [slot]: id })));
  return out;
}
const mouthOf = (order, id) => SPRING_MAPS[order].burrows.find(b => b.pathId === id);
// Why a combination is not legal (null when it is): SEQUEL F3's five conditions; 1 and 4 are acts 2-4 only.
export function whyNot(order, stage, heads) {
  const ids = Object.values(heads);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (HEAD_ROAD[ids[i]] === HEAD_ROAD[ids[j]]) continue;
    const a = mouthOf(order, ids[i]), b = mouthOf(order, ids[j]);
    if (Math.hypot(a.x - b.x, a.z - b.z) < MOUTH_GAP) return 'mouths ' + ids[i] + '/' + ids[j] + ' closer than ' + MOUTH_GAP + ' m';
  }
  const unreached = unreachedOf(order, stage, heads);
  if (unreached.length) return 'new sites out of reach: ' + unreached.join(',');
  const resting = restingOf(order, stage, heads);
  if (resting.length > 1) return 'sites resting: ' + resting.join(',');
  return null;
}
// The legal lists, the resting sites and the act medians, as the tables in layout.js hold them. Stage 1 keeps 1부's road (N alone) even when Nx
// would pass too: the learning stage.
export function countLegal() {
  const legal = {}, resting = {}, all = {};
  for (const order of ['ew', 'we']) {
    legal[order] = {}; resting[order] = {}; all[order] = {};
    for (const stage of BUILT_STAGES) {
      const list = combos(order, stage);
      all[order][stage] = list.map(heads => ({ heads, why: whyNot(order, stage, heads) }));
      const ok = stage === 1 ? [{ N: 'N' }] : list.filter(heads => !whyNot(order, stage, heads));
      legal[order][stage] = ok;
      resting[order][stage] = [...new Set(ok.flatMap(heads => restingOf(order, stage, heads)))].sort();
    }
  }
  return { legal, resting, all, medians: { 1: actMedians(1) } };
}
