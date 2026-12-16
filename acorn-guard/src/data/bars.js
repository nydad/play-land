// 3.7.0 숲의 우두머리 (docs/SEQUEL.md F6): a leader's three-segment bar in the endless forest. sim/phase.js runs it, ui/boss-hud.js draws its
// lines (breakLines), and the view pongs over a break. Nothing here is saved: a segment is read from health, and a load clears the field.
//
//   BARS     the leaders that carry a bar, by species: lines are where it breaks, as a share of health from the full end (in order); crate: the
//            second break pulls the next scheduled supply crate to the leader (sim/economy.js pullCrate). A winter leader in a king beetle's
//            seat carries the king beetle's bar; a species' own row wins (a seated eagle uses the eagle's).
//     eagle       the pine zone's master (the swallow and eagle rows come with the 솔숲 track); 3.9.0 2부 act 2's leader as the 수달 대장 is act
//                 1's: the stage-8 finale breaks at `lines`, the stage-7 visit at `story.visitLines` and flies home
//     bear        the new 2/3 line and its rage (enrageAt 0.3), so the HUD's rage notch is a break line too
//     kingbeetle  two of its three shell thresholds (0.75, 0.5, 0.25); the beetle's seat has no crate, only the rain
//     otterking   3.8.0 버섯 개울's master, and 2부 act 1's leader: in the story (sim/phase.js, c.rules.bars) the stage-4 finale breaks at `lines`
//                 and a visit (stage 3) at `story.visitLines` only, then retreats; the endless seats play `lines` as the eagle's
//   BREAK    endlessFrom  the first endless wave whose leaders carry a bar (FOREST.from: waves 1-24 play as recorded)
//            rain, drops  a paying break rains rain× the leader's bounty (before luck and fever) in `drops` handfuls around it
//            minPhase     a break pays only when its segment lasted this long (s): a quick hunt (ENDLESS_PAY.mark.quick) takes no segment's pay
//            cue          the leader's next move is shown this long before it lands (e.phaseCue: the masters' movers read it)
//            floor        the pulled crate's slot tier is at least this (sim/luck.js rollSlot)
//            salt         the rain's own stream (mix, never c.rng), distinct from every other salt (tests/phase.test.mjs)
// A leaf of the data layer: 1부 never reads it (2부 reads the `story` rows), and tools/freeze-check.mjs leaves it out of the 1부 hash.
export const BARS = Object.freeze({
  eagle:      Object.freeze({ lines: Object.freeze([2/3, 1/3]), crate: true, story: Object.freeze({ visitLines: Object.freeze([2/3]) }) }),
  // 4.0.0 봄 잔치: in 2부 the stage-16 봄곰 breaks at `lines` (three bars) and howls at its first break (sim/enemies.js howl: every other animal
  // walks × `howl.pace` for `howl.time` s); `story` has no visit lines (the bear never visits). Only 2부 reads `story` (sim/phase.js storyPhases,
  // and the howl under the same test): 1부 has no bar, endless reads `lines` alone.
  bear:       Object.freeze({ lines: Object.freeze([2/3, 0.3]), crate: true,  // 0.3 is its enrageAt
    story: Object.freeze({ visitLines: Object.freeze([]), howl: Object.freeze({ time: 6, pace: 1.2 }) }) }),
  kingbeetle: Object.freeze({ lines: Object.freeze([0.5, 0.25]), crate: false }),      // two of its shell thresholds
  otterking:  Object.freeze({ lines: Object.freeze([2/3, 1/3]), crate: true, story: Object.freeze({ visitLines: Object.freeze([2/3]) }) }),
  // 3.9.0 꽃밭's master (2부 act 3: the stage-11 visit, the stage-12 finale; the endless 꽃밭 seats): its breaks are where it leaps (sim/enemies.js).
  mantis:     Object.freeze({ lines: Object.freeze([2/3, 1/3]), crate: true, story: Object.freeze({ visitLines: Object.freeze([2/3]) }) }),
  // 4.0.0 풍차 언덕's master (2부 act 4: the stage-14 visit, the stage-15 finale): its charge every 10 / 8 / 6 s by segment (sim/enemies.js stag).
  stag:       Object.freeze({ lines: Object.freeze([2/3, 1/3]), crate: true, story: Object.freeze({ visitLines: Object.freeze([2/3]) }) }),
});
// 3.8.0 2부: a stage's finale leader whose row has `gear` (act 1's stage 4) does not fall when felled: it takes six acorns and swims off, leaving
// the gear on its spot (view/enemies.js exit, ui/index.js). `e` is a kill event (enemy, boss, decoy); `row` the stage's row.
export const leavesGear = (row, e) => !!row?.gear && !!e.boss && !e.decoy && e.enemy === row.boss;
export const BREAK = Object.freeze({ endlessFrom: 25, rain: 0.05, drops: 12, minPhase: 6, cue: 1.5, floor: 'big', salt: 0xd4b7 });
