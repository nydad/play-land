// 3.4.3 도토리 수급 대비 체력 (owner: "난이도 증가에 비해서 초소 업그레이드 속도가 더 빠른느낌", then "도토리 수급대비 강력한 기준 체크해보고").
// A story stage is tuned on its practice board (src/game/practice.js), the board a steady player brings to it. A run that keeps playing from
// stage 1 brings more: luck acorns (kill jackpots, crates, wanted bounties, wave twists) add about 38% to the base income, and the supply buffs
// come early. Then every late stage is a knife edge that a tenth more board walks over (r4/story-combo: the continuous bot ended stages 6-20
// with a full barn in 12 of 15).
//
// So each story wave from stage `from` on measures the acorns the player holds when it starts (every tower's price, the pads' part payments and
// the wallet) against `expected`, the median of the stage-check normal practice boards at that stage's opening (r3/story-levers board.mjs),
// moved linearly toward the next stage's opening over the stage's six waves. A richer board meets tougher animals and leaders:
// health × min(cap, max(1, held/expected) ^ alpha). Never below 1: a poorer board meets the stage as it was tuned.
// - The wallet and the acorns lying on the ground count, so holding or leaving acorns until the wave starts does not dodge it. A replay's
//   debt (c.owed) and the admin mode's acorns (s.run.granted) do not (sim/waves.js adaptOf).
// - It is fixed as the wave starts and rides in the wave's checkpoint (waveStart.adapt): a retry or a reload replays it. Bodies take it when
//   they spawn; the hero's throw, the ult, the log and the chain pop follow it (sim/enemies.js waveAdapt).
// - alpha 0.8 leaves a richer board a small edge ((held/expected)^0.2): a lucky run still feels lucky.
// - Stages a run opened from a practice board (s.run.practiceStart: stage-check, ?chapter=N, the admin jump) play exactly as tuned, and so does
//   a sim built with data.adapt === false (tools/practice-receipts.mjs, whose recording run makes the practice boards this table came from).
// This module is not one of the stage digest's inputs (tools/stage-digest.mjs): no practice sample ever reads it.
export const STORY_ADAPT = Object.freeze({
  from: 6, alpha: 0.8, cap: 3,
  // expected[stage]: the board at the stage's opening; [21] closes stage 20.
  expected: Object.freeze([0, 0, 5649, 10387, 17599, 24501, 35199, 49971, 66653, 86309, 108194, 129736, 153871, 177474, 210496, 243364,
    273466, 309369, 350611, 393224, 451070, 517426]),
});
