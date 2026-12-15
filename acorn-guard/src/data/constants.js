import { waveGrowth } from './tuning.js';
import { WAVES } from './waves.js';
import { AUTHORED_STAGES } from './late.js';

export const DT = 1 / 60;
export const NOMINAL_ENEMY_RADIUS = 0.5; // Representative body for lane coverage and panel DPS estimates.
// v1.2: the hero controls the field. Throws stagger (slow) every target; damage grows
// mildly per chapter; evolutions at evolveAt levels widen the controller kit.
// Playtest 3.0.5 ("대장 데미지가 너무 약하다 스테이지에 걸맞게 레벨에 맞게 그래도 유의미하게 해줘"): a throw is
// (dmg + levelDmg per level) times how much tougher the current wave's animals are than stage 1's first wave.
export const HERO = { speed: 7.2, dmg: 6, levelDmg: 1, levelAura: 0.1,
  range: 5.5, magnet: 3.6,
  reveal: 4.5, revealLinger: 1, auraR: 4.5, cheer: 0.25, wakeR: 2.2, wakeTime: 0.3,
  stagger: 0.15, staggerEvolved: 0.25, staggerTime: 1.5, bossStagger: 0.5,
  // 3.2.0: Lv25 and Lv29 join the four evolutions of 3.1.3 (a winter fur cloak, a golden acorn crown). Every evolution is a pure function
  // of the hero level (sim/perks.js stageFor), so a save made before 3.2.0 with a Lv26 hero loads as stage 5. The throw's damage stops
  // growing at damageCap (the old last evolution): the new ones widen the controller kit (LOGROLL.evolvedWidth, ULT.evolvedBurst), never the damage.
  evolveAt: Object.freeze([5, 10, 15, 20, 25, 29]), damageCap: 20, flinch: 0.4, flinchCooldown: 4 };
// (3.2.3: `HERO.rate` 2.2 pinecones a second is gone: BOOMERANG.rate is the hero's throw.)
// 3.2.3 도토리 부메랑 (owner: "대장이 쓰는 무기도 일반적이라서 별론거같고"): the hero no longer lobs a pinecone at one animal. An acorn boomerang flies out
// `reach` m from the hero along the line to the nearest animal (it follows that animal while it lives), turns and comes back along the same
// line bowed `bend` m to one side, so it strikes the animals on both passes (each body once per pass, at most `maxHits` a pass; `back` of the outward hit on the way home) and
// flies through every one it meets. `flight` s there and back. Each hit is `dmg[stage]` of what the pinecone did (a pass strikes several
// bodies, a pinecone one): the share of the damage the hero deals stays where it was (about 12% in stage 1, 1% after). Evolution 2 throws
// a second boomerang at a second animal (as it threw a second pinecone), and the stagger and flinch ride on every hit as before.
// First-pass numbers measured with the bot (stage 1: hero 11-13% of the damage before).
export const BOOMERANG = Object.freeze({ rate: 1.8, flight: 0.8, reach: 7.5, bend: 1.3, width: 0.45, maxHits: 5, back: 0.85,
  dmg: Object.freeze([0.32, 0.34, 0.36, 0.38, 0.40, 0.42, 0.44]) });
// Honey pot skill (§20.D D11). The puddle lives `time` s (evolved: evolvedTime); animals inside
// are slowed `slow` while inside and `linger` s after leaving; bosses take half. Cooldown cards
// never take it below minCooldown. Damage is light phys (hero damage × dmg).
export const HONEY = { reach: 6, radius: 3.5, slow: 0.5, time: 4, linger: 1, cooldown: 10, minCooldown: 8, bossSlow: 0.5,
  dmg: 1, evolvedRadius: 4.5, evolvedTime: 6 };
// v2.1 rally horn (응원 나팔, playtest: "응원 같은 스킬로 전체 타워 버프"): every tower attacks `rate` faster for `time` s (evolved at hero stage 3:
// evolvedTime) and stunned or disabled towers wake at once. 3.2.3 (owner: "응원 나팔은 피버 처럼 그냥 시간되면 자동으로 발동되는 구조로"): there
// is no button. The horn's gauge fills for `cooldown` s (cards shorten it, never below minCooldown); once it is full the horn sounds by itself
// the moment a wave is running and `minFoes` animals (or a leader) are within `reach` m of the hero, and the gauge starts to fill again.
export const RALLY = { time: 8, evolvedTime: 10, cooldown: 40, minCooldown: 28, rate: 0.35, reach: 12, minFoes: 3 };
// v2.1 log roll (통나무 굴리기), 3.2.3 불 통나무, 3.6.0 one throw: the log is the whole of the skill on the old bombardment's button (ULT below), it
// has no cooldown of its own (cooldown is only the largest wait a 3.2.x save may hold, kept so such a save loads). The hero throws it at a spot the
// sim picks (combat.js logTarget): the leader nearest him within `throwReach` m, else the body whose spot lets the log meet the most walking animals; it
// lands `lead` m ahead of that body, bursts there (ULT) and rolls `length` m at `speed` m/s back up the road toward the burrow (toward the barn
// when it lands within `turn` m of the mouth). Every walking animal it meets (within `width` along the road) takes (dmg + waveDmg × wave) × the
// wave's HP scale as crush damage (bosses bossDamage of it, at least pctHp of its health) and is knocked `knock` m back. Flyers and animals still
// underground are not touched. It stops at the end of its run or after `maxHits` animals. 3.6.0 throwReach 14 (was 12): an audit at 14 m counted far
// fewer presses refused for nothing in reach ('noTarget') than at 10-12 m.
export const LOGROLL = { throwReach: 14, lead: 0.8, turn: 3, length: 14, evolutionLength: 1, lengthStages: 4, speed: 10, width: 1.3, dmg: 9, waveDmg: 0.6,
  bossDamage: 0.35, bossCap: 0.05, hitCap: 0.35, maxHits: 12,
  // 3.2.0 Lv25 (hero stage 5): a thicker log that crushes more animals in one roll; the hit itself stays what it was.
  evolvedStage: 5, evolvedWidth: 1.8, evolvedHits: 16,
  // Playtest 3.0.3: percent of each crushed animal's maximum HP (bosses bossPct), never below the flat hit. 3.2.3: 30% (the fire and the
  // bombardment come on top of it; the two skills together stay near what they did apart).
  pctHp: 0.3, bossPct: 0.05, knock: 1.5, cooldown: 40 };
// 3.2.3 바닥에 불 (owner: "바닥에 불지르기 같은 기능도 있으면 괜찮을거같고"): the burning log sets the road alight. Every `spacing` m it rolls it leaves a
// patch of fire of radius `radius` on the road (a ground field of kind 'fire', the ember patch's list and look in a warmer colour) that burns
// ground animals standing in it for `time` s: every `period` s, `pct` of a body's maximum health a second (a leader `bossPct`), never below
// `flat` of the log's flat hit a second. Lv29 (hero stage 6) lays a longer-lasting, wider fire. The fire neither slows nor stops anything.
export const FIRE = Object.freeze({ spacing: 2, radius: 1.2, time: 4.5, period: 0.5, pct: 0.045, bossPct: 0.002, flat: 0.25,
  evolvedStage: 6, evolvedRadius: 1.6, evolvedTime: 6.5, evolvedLength: 4 });
// nearRadius (v2.1.1, playtest: "초소 발판 말고 초소 옆에 붙으면 뜨게"): in the game the hero is at a plot when its
// centre is this close. A tower blocks the hero at tower + hero = 1.35, leaving room to stand beside it.
export const FOOTPRINT = { hero: 0.35, tower: 1, padRadius: 0.9, barn: 3.2, nearRadius: 1.75 };
// v2.1 high ground (언덕 터, playtest: "사거리 높은 타워로 다른 방향 몬스터들도 커버하는 재미"): a plot between two
// roads. Whatever stands on it reaches `range` times as far (attack range, trap reach, pulse radius), so a
// long-range tower there watches two roads at once.
export const HIGH_GROUND = { range: 1.35 };
// nearSlow / passDwell (v2.1.1, nearTowers): beside a plot the sheet opens after `dwell` once the hero moves slower
// than nearSlow m/s (stopped, or held up by the tower); at full speed it takes passDwell, longer than the 0.49 s a
// running hero (7.2 m/s) spends crossing the 1.75 m ring, so walking past a tower does not flash the sheet.
export const PAD = { dwell: 0.12, arm: 0.35, buildGrace: 2, still: 0.3, rate: 1.8, minRate: 120, refund: 0.7,
  boostCap: 30, nearSlow: 3, passDwell: 0.6 };
// CONTRACT-GAP: chapter-specific lifetime needs economy.js to select the age and the view to use its blink time.
// v2.1 (playtest: "떨어진 도토리가 사라져 버린다"): acorns stay on the ground until the hero, a thief or the
// chapter-end sweep takes them. A piece that comes to rest within pileR of a resting pile joins it.
export const COIN = { pieces: 6, compact: 400, goldChance: 0.015, goldMul: 5, pileR: 0.75,
  magnetTime: 1.5, streak: 0.6, theftR: 2.2, pouch: 12, recovery: 1.5, growth: 0.035,
  // v2: calling the next wave while animals are still on the field pays overlapMul× (risk premium).
  waveBase: 28, waveStep: 0.8, callBase: 2, callStep: 0.2, overlapMul: 1.5, magnetSpeed: 6, magnetAccel: 36,
  gravity: 12, bounces: 2, restitution: 0.46, friction: 0.55 };
export const DAMAGE = {
  phys: { floor: 0.2, armor: 1, rolling: 0.2 }, frost: { floor: 0.2, armor: 1, rolling: 0.2 },
  blast: { floor: 0.4, armor: 0.5, rolling: 0.5 }, pierce: { floor: 1, armor: 0, rolling: 0.5 },
  // v3.0.7: a rolled-up hedgehog conducts: lightning hits it harder while it rolls (the thunder mushroom's prey).
  elec: { floor: 1, armor: 0, rolling: 1.8 }, poison: { floor: 1, armor: 0, rolling: 1 }, beam: { floor: 1, armor: 0, rolling: 1 },
  // v2.1: a rolling log crushes whatever walks: no armour, no matchup.
  crush: { floor: 1, armor: 0, rolling: 1 },
  // 3.2.3 the fire the burning log leaves on the road burns whatever stands in it, armoured or quick: no matchup.
  fire: { floor: 1, armor: 0, rolling: 1 },
  // v2.1 leaf trap: flat armour counts, but a rolling hedgehog takes the pop in full (the trap's edge on the west road).
  spring: { floor: 0.5, armor: 1, rolling: 1 },
};
// v2.1 낙엽 덫. arm: s before a new trap can pop; spacing: m between trap spots (global lattice d = k × spacing); trigger: m
// added to a body to touch a trap; lead: m ahead of the newest arrival; heavyLead: m ahead of the flip's heavy target;
// look: m beyond reach the tower watches; bossReveal: s a burrowed boss stays revealed after a pop; bossBare: share of bare a
// boss gets.
export const TRAP = { arm: 0.35, spacing: 0.9, trigger: 0.35, lead: 1.8, heavyLead: 0.9, look: 3, bossReveal: 1.5, bossBare: 0.5 };
// Control recovery (§20.D D3): when a freeze or stun ends, the animal ignores new freezes and
// stuns for controlImmune s. Bosses take bossSlow× of every slow (the freeze substitute
// bossFreeze excepted) and at most bossKnockCap m of knockback per bossKnockWindow s.
// healNeighbours bounds each ladybug's healing scan (D24).
export const STATUS = { maxSlow: 0.7, bossFreeze: 0.6, bossControl: 0.2, knockImmune: 0.5, controlImmune: 0.75,
  bossSlow: 0.5, bossKnockCap: 3, bossKnockWindow: 10, healNeighbours: 8,
  poisonTime: 4, dotPeriod: 0.25, chainFalloff: 0.8, hiddenAreaDamage: 0.5, baseCrit: 0.06, critMul: 2,
  // A matchup that leaves this share or less marks the damage number (⊘) / is said once per tower and animal. 3.2.0: armour marks the number
  // (the shield) only when it took this share or more of the hit (it was any amount before, so 0.1% of a crit wore it).
  resistMark: 0.5, resistNote: 0.25, blockMark: 0.15 };
// 3.2.0 keystone (결단) cards, the epics of data/perks.js with `keystone: true`: from stage keystoneFrom on they join the draw as a group of
// their own (weights.keystone, shared among the keystones still unowned), so the five older epics keep their weight in every stage.
// minBarnDamage: the 곳간지기 card cannot take the barn's damage below this share.
export const PERK_RULE = { weights: { common: 60, rare: 30, epic: 10, keystone: 14 }, ownedWeight: 3, cards: 3, rerolls: 1,
  maxCrit: 0.6, maxGold: 0.5, minPrice: 0.6, maxDouble: 0.5, wetShock: 0.5, shatter: 0.3,
  plagueStacks: 2, plagueR: 2, shards: 3, shardDmg: 0.3, mark: 0.15, markTime: 3, popChance: 0.08, popDmg: 40,
  popR: 1.6, bossHunter: 0.25, doubleShot: 0.15, fallbackMoney: 100, keystoneFrom: 9, minBarnDamage: 0.5 };
// 3.2.0 겨울 보급 (winter supply): every late story stage (9-20, isLate) opens with `picks` free card picks through the saved pending-pick
// flow (perks.pending): chapter() grants them before the stage's opening checkpoint, so no new save field is needed, and the offer shows at once
// after the briefing. keystones: how many of the offer's cards are a keystone (while one is left to offer), so a supply is a real choice.
// The supply's own draws (the guaranteed keystone, the shuffle) never touch the run's random stream: they hash (seed, chapter*stride + rerolls
// used, salt + position) through world.js mix(), so a reroll still shows a different offer and the rest of the stage's crits and drops stay put.
export const SUPPLY = { picks: 1, keystones: 1, stride: 4, saltKeystone: 0x5e1100, saltShuffle: 0x5e1200 };
// v2.1 어려움 (hp 1.35 -> 1.05, speed 1.08 -> 1): the good bot lost chapters 3-5 outright. Faster runners and barn rushes
// were the wall more than HP. At hp 1.1 it still lost chapter 5 in 3 of seeds 1-20 (and 1 of 20 with coin 1); at 1.05 it
// clears all five chapters in seeds 1-20, keeping about half its barn in chapters 3-5 (70-90 on 보통).
export const DIFFICULTY = { easy: { rank: 0, hp: 0.7, speed: 1, coin: 1.15, barn: 150 },
  normal: { rank: 1, hp: 1, speed: 1, coin: 1, barn: 100 }, hard: { rank: 2, hp: 1.05, speed: 1, coin: 0.95, barn: 100 } };
// Champions (§20.D D6): from global wave champFrom on, an ordinary story wave (no lesson, no boss)
// rolls champChance[chapter] at preview for one crowned elite and champTwo[chapter] for a second.
// A lesson may author `champions: n`. The plan picks spawn slots after count expansion and is saved.
export const WAVE = { growth: waveGrowth, eliteHp: 4, eliteSize: 1.35, eliteCoin: 3, eliteBite: 1.5, intro: 6, build: 25, retry: 3,
  fieldLimit: 300, autoNext: 5, speedMul: 1.15, modChance: 0.30, mods: ['gold','swarm','rush'],
  // v2 surge (chapter surgeFrom on, lateModChance per ordinary wave, drawn from lateMods): one ground lane
  // of the wave, chosen from the run seed and wave index, brings surgeMul× its fodder while the other
  // ground lanes bring surgeRest× theirs (endless scales all ordinary groups); kills pay surgeCoin×. The preview names the lane.
  lateModChance: 0.4, lateMods: ['gold','swarm','rush','surge'], surgeFrom: 4, surgeMul: 1.8, surgeRest: 0.75, surgeCoin: 1.2,
  // v2.1: every wave retry of a story run brings supply acorns (retryGift[chapter-1]), on top of the barn
  // refill, so a wave lost three times is not a wall: each attempt can afford a little more. The n-th
  // retry of the same wave brings n times as much, up to retryGiftSteps (the first loss still costs a
  // replay; the fifth no longer finds the same empty wallet).
  retryGift: Object.freeze([40, 70, 110, 170, 240, 300, 360, 420]), retryGiftSteps: 3,
  openingMoney: 300, barnLow: 30, toadChance: 0.45, toadFrom: 1, toadMinDelay: 2, toadMaxDelay: 10,
  champFrom: 5, champChance: Object.freeze([0.45, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85]), champTwo: Object.freeze([0.15, 0.25, 0.35, 0.45, 0.55, 0.6, 0.65, 0.7]),
  maxChamps: 2,
  retryBarnFloor: 0.5, multiKillTime: 0.35, multiKillMin: 4, comboTime: 1.5, milestones: [10,25,50,100,200] };
// Threat rules (§20.5 with D5). From global wave rushFrom on, an animal whose road has rushDistance m
// left runs rushSpeed× (bosses exempt), flagged `rushWarn` from warnDistance m. It does not stack with
// a `rush` wave modifier (the larger wins). Non-boss speed is capped at maxSpeed after all multipliers.
export const THREAT = { rushDistance: 10, warnDistance: 14, rushSpeed: 1.25, modRushSpeed: 1.3, rushFrom: 3, maxSpeed: 5 };
// v3.2.0 마지막 질주 (last stand): the first time a leader's health falls to `at` of its maximum it braces `brace` s (it stops; the view marks the road
// ahead and puts a '!' over its head), then runs `mult` times its own pace for `run` s (never together with its own ability's speed-up: the larger wins).
// The bear has its own (the enrage below 30%) and is `except`. A slow, a freeze, a stun, honey and the log roll act on it as ever. Bosses are not under
// THREAT.maxSpeed, so the multiplier is real, up to `cap` (3.2.2). First-pass numbers: the final balance pass tunes them.
export const LAST_STAND = Object.freeze({ at: 0.3, brace: 1, mult: 2.2, run: 6, except: Object.freeze(['bear']),
  // 3.2.2 (audit D5): the sprint never takes a leader above `cap` m/s (mult x the animals' own cap, THREAT.maxSpeed: 11), or above its own pace when that is
  // already faster. The stage 19 mole king walks 12.6 m/s and ran 27.8, across a 106 m road in 3.8 s: no honey pot or log could be thrown in time. A leader
  // that already walks `cap` or more has nothing to speed up: no brace, no telegraph. `warn`: the telegraph's road dots reach as far as the leader runs in
  // this many seconds of the run (the brace itself stands still).
  cap: 2.2 * THREAT.maxSpeed, warn: 1 });
// v3.2.0 대장의 함성 (the commander's roar): while a leader of a wave is alive, the ordinary animals of that same wave (the same wave index: its escorts and
// what its summons and flank add, not another wave's animals, not a fox's look-alikes) walk `mult` times as fast, under THREAT.maxSpeed like every animal.
// It ends when the last leader of the wave dies or leaks. First-pass number.
export const ROAR = Object.freeze({ mult: 1.12 });
// Mechanical matchups (§20.D D1), applied in hit() before armor: damage-type multipliers by archetype.
// v2: ants are too small and too many for pinecones (swarm takes phys ×0.5), so every sling,
// branch included, needs a splash or chain partner on an ant lane.
export const MATCHUP = Object.freeze({
  armored: Object.freeze({ phys: 0.5, pierce: 0.8, poison: 1.2 }),
  // v3.0.7 roles: venom needs time to work, so runners, flyers and moles that dig away shake most of it off.
  fast: Object.freeze({ blast: 0.08, poison: 0.6 }),
  flying: Object.freeze({ poison: 0.6 }),
  hidden: Object.freeze({ poison: 0.6 }),
  // v2.1: ants are too light to spring a leaf trap fully (v3.0.7: 0.5 -> 0.4, so the burst owns the swarm).
  swarm: Object.freeze({ phys: 0.5, spring: 0.4 }),
  // v2: crowned elites and bosses wilt under a long sunbeam and a sniper's dart.
  // v2.1: beams ×2 (was ×1.5) on crowned elites and bosses, the mirror's own targets (a new mirror aims at '강한').
  tank: Object.freeze({ beam: 2, pierce: 1.25 }),
});
// v3.0.7 tower pairings (src/data/synergies.js tells them to the player from these numbers; the sim applies them in
// combat.hit and lightning). The owner: "옹달샘이랑 전기랑 시너지내고 벌은 방어력을 낮추고".
//   shock (감전): an animal the fountain wet takes `elec` more lightning damage (the 찌릿한 물 card adds PERK_RULE.wetShock on
//     top), and a bolt that passes through wet bodies jumps `extraJumps` more times (one per wet body, jumps `jumpMul`
//     times as far from a wet body). Only chains of 2+ targets; a single big bolt (감전 버섯) keeps its one target.
//   sting (벌 독침): each poison stack takes `shred` armour (the hive's own number) off, and the armoured animal's
//     physical/pierce penalty (MATCHUP.armored) eases in the same proportion: fully shredded it is gone.
//   flip (뒤집기): a flipped animal counts as fully shredded (armour 0 and no armoured penalty) for every tower.
//   shatter (깨짐): a frozen animal takes `blast` more cannon damage (the 얼음 깨기 card adds to every kind).
export const SYNERGY = Object.freeze({
  shock: Object.freeze({ elec: 0.5, extraJumps: 2, jumpMul: 1.4 }),
  shatter: Object.freeze({ blast: 0.5 }),
});
// 3.2.3 the bombardment was the second half of the burning log, coming down where the log stopped; 3.6.0 it is the burst where the thrown log lands
// (combat.js logBurst): one blast of radius `burst` (Lv29, hero stage 6: `evolvedBurst`) that shares `count` times the old acorn's hit among the bodies
// in it, nearest first. The acorn's hit is (dmg + waveDmg × wave) × the wave's HP scale, +evolutionDmg a hero stage up to evolutionStages (the Lv20
// evolution). A body takes at most targetCap of its health from one throw's burst, a leader bossCap (and bossDamage of each hit), so the
// skill as a whole stays what the log and the bombardment did together. The acorns scattered and many fell on empty road; the burst lands where it is
// thrown, so its hit is 22 + 4.2 a wave (the acorn's was 27 + 5.2; at 27 + 5.2 the normal bot finished stage 3's mole king, which should bite the
// barn, on one seed of two). throwTime: the seconds the hero is in the throw (a crate's 'ult' prize waits for its end). No hit, his or a
// post's, fills the gauge while he throws or while the log is still rolling (combat.js hit).
export const ULT = { throwTime: 0.45, count: 12, dmg: 22, waveDmg: 4.2, evolutionDmg: 0.12, evolutionStages: 4,
  evolvedStage: 6, burst: 2.6, evolvedBurst: 3.2,
  bossDamage: 0.35, bossCap: 0.12, targetCap: 0.3, knock: 0.8 };
// kills[chapter-1] kill steps fill the gauge (endless uses the last entry). No refill while active.
export const FEVER = { kills: Object.freeze([104, 98, 98, 110, 120, 125, 130, 135]), grace: 4, decay: 0.03, duration: 6, rate: 1.25, speed: 1.2, coins: 1 };
// 3.0.6 (playtest: "강화시 보너스 강화 확율을 지금보다 2배"): starChance 0.1 -> 0.2, and the Lv5 roulette's jackpot 0.03 -> 0.06 (STAR).
export const LUCK = { megaChance: 0.004, megaCoins: 40, goldCoins: 3, starChance: 0.35, starDamage: 0.15, maxStars: 5 };
// 3.2.3 the log joined the bombardment (ult: 불 통나무) and the horn sounds by itself: honey 1, rally 2 (automatic), ult 3 are the three skills.
export const SKILL_CHAPTER = Object.freeze({ honey: 1, rally: 2, ult: 3 });
// The family trait occupies the 24% between ordinary rolls and jackpots (3.0.6: jackpots 3% -> 6%).
// 3.4.3 (owner: "난이도 증가에 비해서 초소 업그레이드 속도가 더 빠른느낌"): in the story a star past ★lateFrom costs latePrice times the one before
// (★6-★10 keep laterPrice). Only a board that piles stars on a few towers gets there before stage 18; the endless forest prices its stars by
// ENDLESS_PAY.starPrice.
export const STAR = Object.freeze({ max: 5, saveMax: 256, growth: 1.12, laterPrice: 1.25, lateFrom: 10, latePrice: 1.5,
  ordinaryLimit: 4, firstJackpotBy: 6, jackpotStrength: 3,
  normalChance: 0.70, jackpotChance: 0.06, priceMul: Object.freeze([1.1, 1.3, 1.55, 1.85, 2.2]),
  traits: Object.freeze({ sling: 'preyDamage', cannon: 'blastRadius', trap: 'trapStock',
    fountain: 'wetTime', hive: 'swarmSize', shroom: 'chainTargets', mirror: 'beamHeat',
    // 3.4.0: the dandelion's puff bursts fluffRadius m wider, the scarecrow shelters strawCover more towers. 3.4.0 review: the spec's
    // strawSpeed (stands up sooner) did nothing at Lv5, where the stars are: WARD.minStraw already holds a Lv5 scarecrow's restraw.
    dandelion: 'fluffRadius', scarecrow: 'strawCover' }),
  bonus: Object.freeze({ dmg: 0.2, rate: 0.15, range: 0.1, crit: 0.1, slow: 0.06, refund: 0.6,
    preyDamage: 0.4, blastRadius: 0.4, trapStock: 2, wetTime: 0.8, swarmSize: 1, chainTargets: 1, beamHeat: 0.4,
    fluffRadius: 0.3, strawCover: 1 }),
  weights: Object.freeze({ dmg: 3, rate: 3, range: 2, crit: 2, slow: 3, refund: 1 }),
  pools: Object.freeze({ attack: Object.freeze(['dmg', 'rate', 'range', 'crit', 'refund']),
    support: Object.freeze(['slow', 'rate', 'range', 'dmg', 'refund']),
    // 3.4.0: the scarecrow slows nothing, so a 'guard' support never rolls 'slow' (luck.js picks this pool by f.support).
    guard: Object.freeze(['rate', 'range', 'dmg', 'refund']) }) });
// 3.4.0 scarecrow: a darkness the owl aims at a sheltered tower lands on the scarecrow with radius darkR m instead, and a
// leader a decoy fooled takes the decoy's taunt for tauntTime s (짚 분신 lengthens it). minStraw (3.4.0 review): the fewest seconds a
// fallen scarecrow lies, whatever the 빠른 짚단 card does to restraw (sim/towers.js model). The lead's gate (tools/tower-duel.mjs
// --standoff): beside one scarecrow every leader still lands a stop in each 30 s, and that needs the scarecrow to lie longer than the
// 10.5 s between the ant king's and the hedgehog king's marks and the boar's 9 s roars. 10.7 s is the decoy Lv5's value the gate was
// tuned on; before the floor, star growth and the old strawSpeed trait took it lower and ★2 already locked the boar out.
export const WARD = Object.freeze({ darkR: 1.2, tauntTime: 4, minStraw: 10.7 });
// 3.4.0 dandelion seednet: a grounded bird glides down to y m and, once it is up again, cannot be grounded for immune s.
export const GROUNDED = Object.freeze({ y: 0.35, immune: 2 });
// 3.0.6 supply crates (playtest: "보급 도토리는 빈도는 절반으로 줄이고 더 티나서 줏을수있게", "보상은 크게해서 도파민 터지도록"):
// half as often (the first one of a run comes sooner), lying longer, and each one opens the slot machine (SLOT below).
// purse: the acorns of a normal acorn prize = purse × the latest wave's number × the stage's coin scale (TUNING.coinMul).
// A wave pays about 240 × wave × coinMul in the 3.0.5 snapshots, so a normal prize is 50-80% of one wave's kill income and
// 7-13% of a stage's (a big prize bigMul× that); two crates a stage, a quarter of them acorns, add about 7% to a stage's income.
// No per-stage table: stages 9+ follow the same two numbers.
export const CRATE = { minTime: 90, maxTime: 140, firstMin: 45, firstMax: 70, ttl: 24, range: 18, openR: 1.25,
  purse: 120, bigMul: 2, rainTime: 5, rainInterval: 0.5, shower: 12, rate: 0.5, fall: 1 };
// 3.0.6 supply slot machine (보급 슬롯머신). Opening a crate draws a tier, then a symbol; the three reels stop on it.
//   tier normal / big (×2 sizes) / jackpot (777: every buff once, fever and a big acorn rain).
//   symbols: acorns (normal: a 12-piece shower, big: a rain of bigMul× the purse), dmg / rate (all towers, run-wide, add up to
//   cap), range (metres on every tower's reach), cheap (the next N paid upgrades cost cheapOff less), fever (feverTime s, ×mul), ult (the barrage
//   fills; a big one also readies every hero skill). A symbol whose cap is reached leaves the table (no dead draws); 'ult' joins
//   from SKILL_CHAPTER.ult. Buffs are a percentage or metres, never per stage, so they read the same in a twenty-stage run.
// 3.6.0 진짜 보급 슬롯 (owner: "게임도 더 재밌게 해봐 재밌게"; the most asked-for '도파민'): from story stage storyFrom (the barrage's stage,
//   SKILL_CHAPTER.ult) and endless wave endlessFrom (sim/luck.js slotRule) the tiers are 65/25/10, the first crate opened there starts a pity
//   (s.slotPity, saved in the checkpoints) that makes the firstJackpotBy-th crate a 777 if none came before, and a 777 turns each buff at its cap into
//   cappedPurse more purses of acorns. Before that (stages 1-2, endless waves 1-24) and on a jackpot-free board (data.jackpots false)
//   the slot is 3.6.0's: legacyTiers, no pity, no capped purse. Measured (stage-check --snap): a new table from stage 1 moved stage 2 out of its
//   window; from stage 3 every gate passed. The sizes and caps are unchanged (the 3.0.12 reason below stands).
export const SLOT = Object.freeze({
  symbols: Object.freeze(['acorns','dmg','rate','range','cheap','fever','ult']),
  weights: Object.freeze({ acorns: 30, dmg: 12, rate: 12, range: 12, cheap: 14, fever: 10, ult: 10 }),
  tiers: Object.freeze([{ id: 'normal', weight: 65, mul: 1 }, { id: 'big', weight: 25, mul: 2 }, { id: 'jackpot', weight: 10, mul: 1 }]),
  legacyTiers: Object.freeze([{ id: 'normal', weight: 70, mul: 1 }, { id: 'big', weight: 25, mul: 2 }, { id: 'jackpot', weight: 5, mul: 1 }]),
  firstJackpotBy: 3, cappedPurse: 0.5, storyFrom: 3, endlessFrom: 25,
  size: Object.freeze({ dmg: 0.05, rate: 0.05, range: 0.5, cheap: 3 }),
  // 3.0.12 halved the caps (3.0.6-3.0.11: dmg 0.5, rate 0.3, range 3): the simulation pass found a full set of buffs, which a run reaches
  // by stage 12-16, turning every late stage into barn 100 for every bot while the same campaign without crates was tense. The
  // size of one draw (the owner's +5%, +0.5 m) stays. legacyCap is what an older save may still carry; a load trims it to cap.
  cap: Object.freeze({ dmg: 0.25, rate: 0.15, range: 1.5, cheap: 12 }),
  legacyCap: Object.freeze({ dmg: 0.5, rate: 0.3, range: 3, cheap: 12 }),
  cheapOff: 0.2, jackpotPurse: 2, feverTime: 10 });
// 3.6.0 겨울 황금 두꺼비 (the 3.6.0 fun package): from story stage `storyFrom` and endless wave `endlessFrom` (counted past ENDLESS.offset) the
// golden toad is slick: no tower, trap, pool, burst or fire finds it (it never joins the sim's spatial grid) and only the hero catches it, by
// coming within `catchR` m plus its size. A catch pays `catchMul` times the toad's bounty (a king `king` times that again), poured at the hero's
// feet. `kingShare` of the waves send a king (a hash of the run's seed and the wave: no random draw), `kingSize` times as big. The hero within
// `startle` m startles it: it leaps `leap` m ahead along its road in `leapTime` s (an arc `hop` m high), at most `leaps` times, `leapGap` s apart.
// It never walks the trunk every open road shares to the barn (the trunk starts where the leader waits between stages: world.js startPoint): it
// turns home `homeGap` m before it. 3.6.0 review, measured: when it walked on to the door, a leader who never left the stage's start caught 17 of
// 17 slick toads on stages 9, 12 and 15 (seeds 1-2); with the turn he catches none, and the leader runs out along its road to catch it.
// Stages 1-8 and endless waves 1-24 keep the old toad that the towers shoot for a jackpot (the measurements: earlier, stages 1-3 and 8 miss).
export const TOAD = Object.freeze({ storyFrom: 9, endlessFrom: 25, catchR: 1.3, catchMul: 2, king: 3, kingShare: 1/6, kingSize: 1.3,
  startle: 3.2, leap: 2.8, leapTime: 0.4, hop: 0.7, leapGap: 1.5, leaps: 2, homeGap: 3.5 });
// offset: the endless forest numbers its waves after the eight authored stages' 48 (as it always has), not after stage 20.
// 3.2.3 (owner: "끝없는 숲 … 몬스터는 기하급수적으로 강해지는데 도토리 나오는 수준은 그대로라 업그레이드가 불가능해져 … 보스몬스터가 일반몬스터보다 약한"):
// a leader of the endless forest grows with the wave exactly as the animals do (WAVE.growth a wave; it was 1.25 every ten waves, so by wave 96
// the animals were 254x and the leaders 8x). What a kill pays and what a star past ★5 costs in the endless forest is data/endless-pay.js
// (3.4.0: the bounty follows the animals' growth to wave 30, then half of it; a star past ★5 costs 1.09 times the one before).
export const ENDLESS = { money: 4000, barn: 100, offset: WAVES.slice(0, AUTHORED_STAGES).reduce((total, stage) => total + stage.length, 0), hpOffset: 8, buildTime: 25, bossEvery: 10,
  lapCount: 0.25, maxLaps: 12,
  bosses: ['boar','moleking','crowking','kingbeetle','bear','antking','frostfox','owl','hedgeking'], heal: 10, maxMultiplier: 1e9, maxRewardIndex: 1e9 };
export const FLIGHT = { retarget: 3, life: 4, height: 1.8,
  shardMinR: 0.35, shardSpread: 1, shrapnelSplash: 1,
  speed: { pinecone: 22.1, rapid: 27.3, sniper: 58.5, chestnut: 16.9, mortar: 20.8, spike: 18.2,
    jet: 31.2, bee: 13, hornet: 18.2, ultCone: 39,
    // 3.4.0 the dandelion's seed puffs (Lv1-3, fluff, seednet): slow floaters, not lobbed.
    puff: 12, fluff: 12, seednet: 13 } };
// The per-stage arrays of WAVE (retryGift, champChance, champTwo) and FEVER.kills hold the eight authored stages; stages
// 9-20 use the last entry.
export const retryGiftOf = stage => WAVE.retryGift[Math.min(WAVE.retryGift.length, Math.max(1, stage)) - 1];
export const feverKills = chapter => FEVER.kills[Math.min(FEVER.kills.length, Math.max(1, chapter)) - 1];
export const HILL = Object.freeze({ top:.7, rim:1.2, foot:1.86 });
// 3.2.1 관리자 모드 (owner: "admin 기능으로 돈 100만 추가 되는 기능넣어줘"): one tap in the admin settings adds `money` acorns to the
// running game (sim command adminMoney). The run counts as helped (run.assisted), like a lowered difficulty.
export const ADMIN = Object.freeze({ money: 1000000 });
