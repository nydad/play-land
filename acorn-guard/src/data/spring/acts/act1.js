// 3.8.0 봄숲 1막 '눈 녹는 개울', stages 1-4. P's stand-in: the stand-in generator's rows (standin.js) with act 1's own fields (the shallows zone,
// the gear stage), no otter, no guests and no visit yet. Track (a) replaces this file with act 1 itself (M2-build §3.a.1).
import { STANDIN } from '../standin.js';

const ACT1_FIELDS = { 4: { gear: 'boots' } };
export const ACT1 = {
  chapters: STANDIN.chapters.slice(0, 4).map(row => ({ ...structuredClone(row), zone: 'shallows', ...ACT1_FIELDS[row.id] })),
  waves: STANDIN.waves.slice(0, 4).map(rows => structuredClone(rows)),
};
