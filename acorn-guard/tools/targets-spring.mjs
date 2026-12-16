// 3.8.0 봄숲: the gate windows of 2부 stages (M2-build §3.7 item 1, SEQUEL §5 and §8). A 2부 stage plays the strength of a 1부 stage
// (data/spring/standin.js SPRING_STRENGTH: stage 2 wears stage 3's tiers and health), so each window is read from 1부's targets.mjs at that
// stage, with the reason it moved, when it did. tools/stage-check.mjs --campaign=spring judges the normal samples by them and
// tools/fun-metrics.mjs --campaign=spring prints them beside the continuous run's barn.

// barn: the normal bot's median barn at clear [low, high] (high null: no ceiling); killsMin: ant-equivalents a minute (targets.mjs killWeight).
export const TARGETS_SPRING = Object.freeze([
  // 1부 stage 1 (strength 1): the learning stage, a road and a stream.
  Object.freeze({ stage: 1, barn: [80, 95], killsMin: 270, source: '1부 stage 1 (strength 1)' }),
  // The hero is about five levels behind 1부 stage 3 (the 2부 XP curve starts over), so the barn is held to 1부 stage 2's window; the kills
  // are stage 3's.
  Object.freeze({ stage: 2, barn: [45, 75], killsMin: 275, source: 'barn from 1부 stage 2 (the hero ~5 levels behind stage 3); kills from 1부 stage 3' }),
  Object.freeze({ stage: 3, barn: [30, 65], killsMin: 280, source: '1부 stage 4 (strength 4)' }),
  // The held climax: 1부 stage 5's 30-65 assumed a leaking leader; stage 4's finale is judged by gate 6's held lines, so only a floor stays.
  Object.freeze({ stage: 4, barn: [30, null], killsMin: 285, source: '1부 stage 5 floor only (the held climax: gate 6 judges the finale)' }),
]);
export const springTarget = stage => TARGETS_SPRING[stage - 1] ?? null;
export const springBarnPass = (stage, barn) => {
  const [lo, hi] = springTarget(stage).barn;
  return barn >= lo && (hi === null || barn <= hi);
};
export const springKillsPass = (stage, killsMin) => killsMin >= springTarget(stage).killsMin;
export const windowText = stage => {
  const [lo, hi] = springTarget(stage).barn;
  return hi === null ? '≥' + lo : lo + '–' + hi;
};

// The six gate seeds: the smallest seeds >= 1 that give three a board order and, on each order, at least two different deals on each of stages
// 2-4 (every deal when the order has fewer). Found by `node tools/spring-boards.mjs --pick`, which checks this list against a fresh search.
export const GATE_SEEDS = Object.freeze([1, 2, 3, 4, 5, 13]); // ew 1, 2, 5; we 3, 4, 13
