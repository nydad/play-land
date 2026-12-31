import { CLIMB } from '../data/v5/climb.js';
import { OMEN_FX, TWIST, TWIST_AT, joinedFx, twistRules } from '../data/omens.js';
import { ENDLESS } from '../data/constants.js';
import { ENDLESS_MAP, FOREST, changeKind } from '../data/endless-forest.js';
import { winterOmen } from '../data/forest-year.js';
import { MOVES } from '../data/spring/layout.js';

// The 겨울 징조 (data/omens.js) of the stage being played: one frozen row of multipliers, or null (stages 1-8, endless, a test forest whose
// chapters name none). It is read from the chapter table on every call, so nothing is stored or saved and a reload or a retry
// answers the same. A leaf module: enemies, combat, economy and the forecast all ask it.
//
// 3.2.0 눈보라: from wave TWIST.wave of the stage the row also holds the stage's twist (the chapter's `twist`). `wave` is a global wave index
// (an animal's own wave, the wave a forecast prices); without it the answer is for the wave being played now (the latest one started), which
// is what a tower's sight line and the hero's reveal circle need. So a wave-3 animal still on the road when wave 4 starts keeps the
// opening omen's rules, and the forecast of wave 4 during the breather already prices the twist.
const FIRSTS = new WeakMap();
// The global index of the first wave of `chapter` in a wave table (the sum of the earlier stages' lengths, plus one), by prefix sums made once.
function firstOf(waves, chapter) {
  let prefix = FIRSTS.get(waves);
  if (!prefix) {
    prefix = [1];
    for (let i = 0; i < waves.length; i++) prefix.push(prefix[i] + waves[i].length);
    FIRSTS.set(waves, prefix);
  }
  return prefix[chapter - 1] ?? 1;
}
// The zero-based index of global wave `wave` inside the stage being played (negative before it), or the latest started wave's when omitted.
function localWave(c, wave) {
  if (wave === undefined) return c.s.wave?.latestIndex ?? -1;
  return c.data.WAVES ? wave - firstOf(c.data.WAVES, c.s.chapter) : -1;
}
// 3.7.0 겨울숲: in the endless forest the omen of a built winter zone's epoch (data/forest-year.js winterOmen, a pure function of the seed and k), and
// none anywhere else; endless waves 1-120 answer null as before.
export function omenFx(c, wave) {
  const s = c.s;
  if (s.mode === 'endless') {
    const id = winterOmen(s.run.seed, wave === undefined ? (s.wave?.latestIndex ?? -1) + 1 : wave - ENDLESS.offset);
    return id ? OMEN_FX[id] ?? null : null;
  }
  if (s.mode !== 'story') return null;
  const ch = c.data.CHAPTERS?.[s.chapter - 1], id = ch?.omen;
  if (!id) return null;
  if (ch.twist && twistRules(localWave(c, wave))) return joinedFx(id, ch.twist);
  return OMEN_FX[id] ?? null;
}
// The seconds of countdown before global wave `next` of stage `chapter`: the chapter's own, plus the breather before the twist's wave in a
// story stage that has a twist. A checkpoint's validator asks the same with the stage and the wave it names.
export function countdownBefore(c, chapter, next, mode = c.s.mode) {
  // `rests` (the trial's stage, data/hoard.js): the seconds before each of its waves, in place of one countdown for all.
  const ch = c.data.CHAPTERS[chapter - 1], base = ch.rests?.[next - 1] ?? (c.s.grow?.climb ? CLIMB.count : ch.countdown);   // 5.2.0 더 버티기는 빨리 이어진다
  // 3.4.0: before a wave that changes the endless forest (its own board only), a breather to look at the new map: FOREST.breather.move, or .open
  // when a road opens. The field has cleared by then (sim/forest.js), so the clear-the-field trim leaves it alone like the twist's.
  const forest = mode === 'endless' && c.data.MAP === ENDLESS_MAP && next != null ? changeKind(next - ENDLESS.offset) : null;
  if (forest) return base + FOREST.breather[forest];
  // 4.0.0 풍차 언덕: before a 2부 wave with a burrow move (data/spring/layout.js MOVES, 1-based local waves), the endless move's breather: the field
  // has cleared by then too (sim/forest.js holdForest).
  if (mode === 'story' && c.rules?.deal && c.data.WAVES && next != null && MOVES[chapter]?.includes(next - firstOf(c.data.WAVES, chapter) + 1))
    return base + FOREST.breather.move;
  if (mode !== 'story' || !ch.omen || !ch.twist || !c.data.WAVES || next == null) return base;
  return base + (next - firstOf(c.data.WAVES, chapter) === TWIST_AT ? TWIST.breather : 0);
}
// The breather itself (the seconds the countdown before `next` has beyond the chapter's own), for the clear-the-field trim in waves.js.
export const breatherBefore = (c, chapter, next, mode) => c.data.CHAPTERS[chapter - 1].rests ? 0 : countdownBefore(c, chapter, next, mode) - c.data.CHAPTERS[chapter - 1].countdown;
