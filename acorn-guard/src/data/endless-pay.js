// 3.4.0 끝없는 숲 도토리 (owner: "지금 도토리 나오는양이 말도안되게 많이나와 몇억씩나와 120탄넘어가니까"): since 3.2.5 an endless kill paid the
// forest's whole growth (1.06 a wave, compounding), and a star past ★5 at ×1.12 bought board power faster than the forest grew, so the board ran
// away and the wallet compounded: about 374만 a wave at endless wave 120 and 억s a wave from about 170 (the scripted-bot measurement in
// tools/endless-econ.mjs). Now a kill pays the growth in full for the first `knee` endless waves, then only `follow` of it:
//   knee       endless waves (after the first) whose growth a kill still pays in full: waves 1-31 pay exactly as in 3.3.0, so the opening,
//              where 4,000 acorns meet a 14.8만-HP first wave, is untouched
//   follow     the share of the growth paid after the knee: ½ is the square root of the forest's growth, +2.96% a wave instead of +6%
//              (wave 120 about 27만 a wave, wave 250 about 1,200만; a two-wave wallet first reaches 1억 at about wave 270)
//   starPrice  each star past ★5 costs this much more than the one before in the endless forest (3.2.5: 1.12; the story keeps STAR.laterPrice
//              1.25, and 3.4.3 STAR.latePrice 1.5 past ★10). 3.4.2: 1.12 again, a star's own damage step (STAR.growth): at 1.09 every further star on the same tower bought more
//              damage per acorn than the last, so a board that piled its stars on a few towers ran away (owner, endless wave 65: four ★30
//              towers, "몹들이 나오자마자 다 녹아버려")
//   hpRise     3.4.2: from the knee on, the forest's animals and leaders grow this much more a wave on top of WAVE.growth (endless wave 31 is
//              ×1.04, wave 65 ×3.9, wave 100 ×15.6), inside ENDLESS.maxMultiplier; waves 1-30 are untouched. The story never reads it.
// Kept out of constants.js on purpose: tools/stage-digest.mjs binds the whole constants module into every story stage's digest, and the story
// never reads these numbers, so a table of its own leaves every recorded stage digest as it was (3.2.5's ENDLESS.coinFollow and
// ENDLESS.starPrice were removed from constants.js with the 3.4.0 digest re-record).
export const ENDLESS_PAY = Object.freeze({ knee: 30, follow: 0.5, starPrice: 1.12, hpRise: 1.04 });
