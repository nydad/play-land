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
//   hpRise     how much more than WAVE.growth the forest's animals and leaders grow a wave past the knee (endlessRise), inside
//              ENDLESS.maxMultiplier; waves 1-30 are untouched and the story never reads it. Bands of [first endless wave, rise a wave], each to
//              the wave before the next. 3.4.2: 1.04 from wave 31 (wave 65 ×3.9). 3.4.3 (owner, endless wave 65 with four ★30 towers:
//              "이정도면 그냥 몹들이 나오자마자 다 녹아버려", then "도토리 수급대비 강력한 기준 체크해보고"): on the acorn yardstick a star-piling board
//              (tools/endless-econ.mjs --spend=focus) still killed 90% of a wave in the first 26-28% of the road at wave 65, its animals
//              reached the back half of the road only from about wave 72, and it leaked to its fall in about 33 waves. Now 1.06 over waves
//              31-64 (the forest catches that board by the end of its first lap: wave 65 ×7.25, 1.84 times 3.4.2, and its animals reach the
//              middle of the road), 1 over 65-80 (only WAVE.growth while the board answers, so the pressure lasts instead of a cliff at wave
//              78), and 3.4.2's 1.04 from 81 (from there 1.02 times 3.4.2: wave 100 ×15.9, the board falls where it did, about wave 111-114).
//              Measured against 1.06 then 1.04 (fell at 82) and 1.06 then 1.03 (81-84).
// 3.6.0 the leaders of the endless forest (the measurement: past endless wave 120 a leader was a wall, and a leaking bear ended a run outright):
//   leaderRise an endless leader's health takes endlessRise(wave) to this power instead of the whole rise (sim/enemies.js enemyHp); the animals keep
//              the whole rise. ½ is the square root: endless waves 1-30 are untouched (the rise is 1 there), wave 64 ×2.7 where the rise is ×7.25,
//              wave 100 ×4 where it is ×15.9, wave 120 ×5.9 where it is ×34.8: past the knee a leader's health follows half the rise, as the
//              bounty follows half the growth (follow)
//   leaderHeal the most a heal (a ladybug's, a 치유 후광 elite's) mends an endless leader a second, as a share of the healer's own health: the
//              ladybug's own 4% (data/enemies.js ladybug heal), what it mends a friend its own size: 2.4 ladybugs' worth of health a minute. The
//              story's rule, bossHeal (0.5%) of the leader's own health a second, let one ladybug beside a king beetle mend 17 ladybugs' worth a
//              minute (the bear 57) through endless wave 30, and as much at any wave before leaderRise (sim/enemies.js leaderHeal). From endless
//              wave FOREST.from (25), like every rule of the grown forest. The smaller of the two: with leaderRise the bound binds while a leader is
//              the bigger body, a king beetle to about wave 129 and a bear to about 190; a boar's own share is always under it
//   bearBite   what the bear bites when it reaches the barn in the endless forest, where it no longer ends the run (sim/economy.js leaks); the
//              story keeps "the bear reaches the barn, the stage is lost". Half the endless barn (ENDLESS.barn 100): a board that lets two bears
//              by in a row without a leader kill between them (each heals ENDLESS.heal) falls
//   mark       3.6.0 대장 사냥 표식 (sim/economy.js markLeader, sim/hunt.js): from endless wave `from` (FOREST.from, the forest's first change: waves 1-24
//              play as recorded) every leader that falls, never a frost fox's look-alike, leaves a mark on the run (s.endless.marks, made at the first
//              one), and the leaders the run has felled make the next ones softer: a late leader is the wave's wall (leaderRise slows its growth, the
//              marks are the board's answer that the run earns):
//                boss     what each mark adds to the damage every leader takes from every source: the 보스 사냥꾼 card's own term (sim/combat.js hit,
//                         PERK_RULE.bossHunter 0.25 a stack), so ten marks are 0.8, a little over three stacks of the card. It never resets in a run
//                         (a retry puts back the marks its checkpoint held): about eight leader waves a 48-wave lap, ten to twenty marks a lap
//                fever    seconds of fever a mark starts (the slot machine's own fever prize, SLOT.feverTime; a longer fever running keeps its
//                         time). The mark also fills the hero's whole gauge, as the slot's 'ult' prize does
//                perWave  the most marks a save may hold per endless wave reached (sim/checkpoint.js): the forest sends at most three leaders a wave
//                         (stage 7's finale, replayed), and a quick one leaves `quick` marks: 3 × 2
//                quick    3.6.0 빠른 사냥 (owner: "게임도 더 재밌게 해봐 재밌게"): the marks a leader leaves when it falls with more than `quickRoad` of
//                         its road still ahead of it (its HUD record's road, sim/enemies.js moveEnemies), so a board, or a hero, that meets the leader
//                         early is paid for it; the fever and the gauge still come once. The leader bars carry a gold notch at that share of the
//                         road while the chance is open (ui/boss-hud.js: it goes when the road marker reaches it), the leader's card says the rule
//                         as it comes in, and the notice says "빠른 사냥!"
//                quickRoad the share of its road a leader must still have ahead of it as it falls for the quick marks (more than this: 0.9 is
//                         "in the first tenth of its road"). Built and measured with tools/endless-econ.mjs --spend=focus --openCards=1 --stopAfter=2,
//                         seeds 1-6 (the star-piling human proxy, which falls at waves 117-123 on 3.6.0 without the rule): that board fells its
//                         leaders early, a median of 0.93 of the road still ahead at waves 25-48 and 0.83 at waves 49-120, so the plan's half road
//                         made 99% of the falls of waves 49-120 quick (0.5; 0.6 100% on seeds 1-2), a flat doubling rather than a race. Quick share
//                         of waves 49-120 / of waves 25-72 / where the board fell (3.6.0: 120, 122, 123, 122, 117, 120, mean 120.7):
//                           0.8   67% / 82% / 130, 123, 122, 113, 122, 119 (mean +0.8)
//                           0.85  57% / 74% / 128, 126, 126, 134, 128, 119 (mean +6.2)
//                           0.9   42% / 62% / 117, 117, 117, 113, 121, 120 (mean -3.2, no seed past +5)
//                         0.9 is the one that meets the plan's three marks (30-70% of waves 49-120, no more than 70% of waves 25-72, the fall no
//                         more than five waves later); the board holds 37-47 marks at wave 100 where 3.6.0 held 28. The other bot, --spend=greedy
//                         (stars spread over every seat), is no slower to the leaders: at 0.9 it makes 37% / 78%, a median of 0.95 of the road
//                         still ahead at waves 25-48
//   milestone  3.6.0 이정표 · 숲의 선물 (sim/perks.js grantGift): endless waves `every`, 2×`every` ... hand out `picks` free card picks through the
//              saved pending-pick flow the moment they start (the first time the run reaches them), and the gift's offer always shows a keystone
//              (결단) card while one is left, as the winter supply's does (SUPPLY.keystones)
//   keystoneFrom 3.6.0 the endless wave from which the keystone cards join the endless forest's ordinary draw too. The forest is stage 8's,
//              under PERK_RULE.keystoneFrom (9), so they never came in an endless run before
// Kept out of constants.js on purpose: tools/stage-digest.mjs binds the whole constants module into every story stage's digest, and the story
// never reads these numbers, so a table of its own leaves every recorded stage digest as it was (3.2.5's ENDLESS.coinFollow and
// ENDLESS.starPrice were removed from constants.js with the 3.4.0 digest re-record).
export const ENDLESS_PAY = Object.freeze({ knee: 30, follow: 0.5, starPrice: 1.12, hpRise: Object.freeze([[31, 1.06], [65, 1], [81, 1.04]].map(Object.freeze)),
  leaderRise: 0.5, leaderHeal: 0.04, bearBite: 50,
  mark: Object.freeze({ from: 25, boss: 0.08, fever: 10, perWave: 6, quick: 2, quickRoad: 0.9 }), milestone: Object.freeze({ every: 25, picks: 1 }), keystoneFrom: 25 });
