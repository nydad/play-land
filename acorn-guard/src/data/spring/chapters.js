// 3.8.0 봄숲: 2부's stage rows (act 1, then the stand-ins) and its acts. Each row is its own deep-frozen copy (E24); `gift` comes from the gift tool.
// 3.9.0: acts 2 (솔숲) and 3 (꽃밭) take stages 5-12. 4.0.0: act 4 (풍차 언덕) and the last stage take 13-16.
import { ACT1 } from './acts/act1.js';
import { ACT2 } from './acts/act2.js';
import { ACT3 } from './acts/act3.js';
import { ACT4 } from './acts/act4.js';
import { deepFreeze } from './standin.js';

// The acts of 2부 (SEQUEL §5): the stages each holds and its title. Stage 16 is the last.
export const SPRING_ACTS = Object.freeze([
  Object.freeze({ id: 1, title: '눈 녹는 개울', from: 1, to: 4 }),
  Object.freeze({ id: 2, title: '솔숲', from: 5, to: 8 }),
  Object.freeze({ id: 3, title: '꽃밭', from: 9, to: 12 }),
  Object.freeze({ id: 4, title: '풍차 언덕', from: 13, to: 15 }),
  Object.freeze({ id: 5, title: '마지막', from: 16, to: 16 }),
]);
export const springAct = stage => SPRING_ACTS.find(a => stage >= a.from && stage <= a.to) ?? SPRING_ACTS.at(-1);
// '2부 · 1막 · 눈 녹는 개울' (the last stage: '2부 · 마지막').
export const springActTitle = stage => {
  const act = springAct(stage);
  return act.id > 4 ? '2부 · ' + act.title : '2부 · ' + act.id + '막 · ' + act.title;
};

// ---- Written by tools/validate-data.mjs --gifts --write (do not edit by hand): the acorns a stage's opening hands out, so the planned purse at
// each stage's start matches its strength stage's in 1부 (M2-build §3.a.1). ----
export const SPRING_GIFTS = Object.freeze({ 2: 5714, 3: 1807, 4: 1283, 5: 939, 6: 1843, 7: 956, 8: 18096, 9: 3335, 10: 4054, 11: 4468, 12: 29610, 13: 5005, 14: 5412, 15: 12004, 16: 49786 });

export const SPRING_CHAPTERS = deepFreeze(structuredClone([...ACT1.chapters, ...ACT2.chapters, ...ACT3.chapters, ...ACT4.chapters])
  .map(row => SPRING_GIFTS[row.id] === undefined ? row : { ...row, gift: SPRING_GIFTS[row.id] }));
