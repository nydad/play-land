// 3.1.8 의외성 (docs/CONTENT-3.2.md section 7): four things that make the late stages (9-20) play differently from their
// wave-set repeats. All of them are named, shown before they land and derived from (run seed, wave index, salt) with
// sim/world.js mix(), never from the run's random stream, so a retry or a reloaded save replays the same stage.
//
//   겨울 징조 (OMENS, STAGE_OMEN): one authored rule per stage, in the briefing and as a HUD chip.
//   눈보라 (TWIST, STAGE_TWIST): 3.2.0, a second authored rule that joins the first at wave TWIST.wave, after a longer breather.
//   정예 특성 (AFFIXES, AFFIX): a coloured aura and icon on about one crowned elite in two.
//   매복 (AMBUSH): a telegraphed burst from the quietest road's burrow, taken from the wave's own schedule.
//   현상수배 (WANTED): one planned crown in waves 3 and 5 pays an acorn rain when it falls early on its road.
//
// Numbers here are the first pass; the 3.1.9 balance pass tunes them. Player text is Korean, the rest is English.
import { ENEMIES, FODDER, SQUADS, TRANSFORMS, flies } from './enemies.js';
import { AUTHORED_STAGES } from './late.js';
import { percent } from './units.js';

// The first stage that has any of it (the late stages 9-20); endless and stages 1-8 stay as they were.
export const SURPRISE_FROM = AUTHORED_STAGES + 1;

// 3.2.0 눈보라 (docs/GAME.md, "a late stage in four beats"): waves 1-3 of a late stage play under its opening omen, a breather (the countdown
// before wave `wave` is `breather` s longer; an early call still pays its bonus for the seconds it skips) announces the twist, and waves
// `wave`-6 play under the opening plus the twist. The twist is one of the omens below, picked per stage by STAGE_TWIST. It is a pure
// function of the stage and the wave index (sim/omen.js), so a save needs nothing new. `blend` is the view's: seconds a rule's look takes to
// come in or go out. First pass: the full balance pass tunes the numbers.
export const TWIST = Object.freeze({ wave: 4, breather: 12, blend: 2 });
// The twist's wave as a zero-based index inside its stage, and whether it rules the wave at zero-based index `local` of the stage.
export const TWIST_AT = TWIST.wave - 1;
export const twistRules = local => local >= TWIST_AT;
// 3.2.0 the four new rules (first pass). They are numbers on the animals, never on a leader.
//   skyHp     하늘 안개: every animal that takes to the air (data/enemies.js flies(): crows, butterflies, gliders, a caterpillar and its
//             butterflies) has this much of its health.
//   ironArmor 철갑 눈: every animal that already has armour (its species', an armoured variant's plates, a burrow guard's) has this many
//             points more.
//   swarmHp / bigHp 떼 지은 밤: the swarm animals (SWARM_KIN) have `swarmHp` of their health, the big ones (a species of bigFrom health or
//             more: snail, beetle, hedgehog) `bigHp` (1: unchanged).
//   meltRate / meltAfter 녹는 길: an animal not hit for `meltAfter` s heals `meltRate` of its health a second (the red-tier path, enemies.js).
// 3.2.2 (audit D8): bigHp was 0.9 and swarmHp 1.35, and the big bodies hold more health than the small ones, so 떼 지은 밤 took about 7% of the health off waves
// 4-6 overall while its words said the small ones get harder. The big ones now keep theirs (1): the rule only hardens the swarm, as it says.
export const TILT = Object.freeze({ skyHp: 1.4, ironArmor: 4, swarmHp: 1.35, bigHp: 1, bigFrom: 90, meltRate: 0.01, meltAfter: 2 });
// The small bodies of 떼 지은 밤: the fodder and the soldier ants that replace part of the ant files (data/waves.js SQUADS).
export const SWARM_KIN = Object.freeze([...FODDER, SQUADS.species]);

// 3.3.0 박쥐 (data/enemies.js bat, trait 'nocturnal'): under a night rule (밤, 떼 지은 밤) the animals that fly by night run this much faster. It is the
// only thing the two rules do to them; nothing else reads it.
export const DUSK = 1.3;
// A rule is a bundle of multipliers (1 = no change). armor: extra armour by species. hpBy: health multipliers by class (fly, swarm,
// big), read after the story health cap so the small bodies feel them; armorBy: extra armour by class (armored); regen: the share of its
// health an animal not hit for TILT.meltAfter s heals each second. All of them apply to the animals, never to a boss (a leader keeps
// its own pace, bite and bounty).
const RULES = Object.freeze({
  gale: Object.freeze({ speed: 1.1 }),
  hoarfrost: Object.freeze({ armor: Object.freeze({ mouse: 3, ant: 3 }) }),
  famine: Object.freeze({ bite: 1.2, coin: 1.15 }),
  iceroad: Object.freeze({ frost: 0.8 }),
  night: Object.freeze({ range: 0.9, reveal: 2, dusk: DUSK }),
  harvest: Object.freeze({ coin: 1.25, hp: 1.1 }),
  skyfog: Object.freeze({ hpBy: Object.freeze({ fly: TILT.skyHp }) }),
  ironsnow: Object.freeze({ armorBy: Object.freeze({ armored: TILT.ironArmor }) }),
  swarmnight: Object.freeze({ hpBy: Object.freeze({ swarm: TILT.swarmHp, big: TILT.bigHp }), dusk: DUSK }),
  meltroad: Object.freeze({ regen: TILT.meltRate }),
});
// id → { name, icon, line, rules: [rule ids] }. `icon` names an art in ui/icons.js; `line` is the one-line rule the briefing
// and the HUD chip say.
export const OMENS = Object.freeze({
  gale: Object.freeze({ name: '질풍', icon: 'omenGale', line: '동물이 10% 빨라요', rules: Object.freeze(['gale']) }),
  hoarfrost: Object.freeze({ name: '서릿발', icon: 'omenFrost', line: '들쥐와 개미가 서리 갑옷을 입어요 (갑옷 +3)', rules: Object.freeze(['hoarfrost']) }),
  famine: Object.freeze({ name: '굶주림', icon: 'omenFamine', line: '샌 동물이 곳간을 1.2배 물어요 · 처치 도토리 +15%', rules: Object.freeze(['famine']) }),
  iceroad: Object.freeze({ name: '얼음 길', icon: 'omenIce', line: '느려짐과 얼음이 20% 덜 들어요', rules: Object.freeze(['iceroad']) }),
  night: Object.freeze({ name: '밤', icon: 'omenNight', line: '초소 사거리 −10% · 대장이 드러내는 반경 2배', rules: Object.freeze(['night']) }),
  harvest: Object.freeze({ name: '풍년', icon: 'omenHarvest', line: '처치 도토리 +25% · 동물 체력 +10%', rules: Object.freeze(['harvest']) }),
  // 3.2.0 the four role-tilting rules (TILT): they open no stage; they are the twists (STAGE_TWIST) that change which tower shines.
  skyfog: Object.freeze({ name: '하늘 안개', icon: 'omenSky', line: '날짐승 체력 +' + percent(TILT.skyHp - 1) + '%', rules: Object.freeze(['skyfog']) }),
  ironsnow: Object.freeze({ name: '철갑 눈', icon: 'omenIron', line: '갑옷 동물 갑옷 +' + TILT.ironArmor + ' · 약한 공격은 더 막혀요', rules: Object.freeze(['ironsnow']) }),
  swarmnight: Object.freeze({ name: '떼 지은 밤', icon: 'omenSwarm', line: '작은 무리 체력 +' + percent(TILT.swarmHp - 1) + '% · 범위 공격으로', rules: Object.freeze(['swarmnight']) }),
  meltroad: Object.freeze({ name: '녹는 길', icon: 'omenMelt', line: '가만두면 체력이 차요 · 쉬지 말고 때려요', rules: Object.freeze(['meltroad']) }),
  lastwinter: Object.freeze({ name: '마지막 겨울', icon: 'omenLast', line: '질풍과 굶주림이 함께 와요 · 동물이 10% 빠르고 샌 동물이 1.2배 물어요', rules: Object.freeze(['gale', 'famine']) }),
});
// The omens 3.2.0 added (the digest of stages 1-8 does not bind them: nothing there reads them).
export const TILT_OMENS = Object.freeze(['skyfog', 'ironsnow', 'swarmnight', 'meltroad']);
// Which omen each late stage opens with, authored so the repeats of a wave set differ: stages 9/12/15/18 replay set 5, 10/13/16/19
// set 6 and 11/14/17 set 7, and no two stages of a set (or next to each other) share one. 얼음 길 stays out of the silver stages
// (13-16: silver already halves the slows) and 풍년 opens stage 9, the gentlest. Stage 20 is the last winter.
export const STAGE_OMEN = Object.freeze({
  9: 'harvest', 10: 'gale', 11: 'iceroad', 12: 'hoarfrost', 13: 'night', 14: 'famine',
  15: 'gale', 16: 'hoarfrost', 17: 'night', 18: 'iceroad', 19: 'harvest', 20: 'lastwinter',
});
// 3.2.0 눈보라: which omen joins each late stage at wave TWIST.wave. Authored to tilt the stage against its opening (the twist swaps which
// tower shines) and to fit what waves 4-6 of its wave set bring (data/waves.js: set 5 = stages 9/12/15/18 is swarm-heavy, set 6 =
// 10/13/16/19 has the crows, set 7 = 11/14/17 is armour and big bodies). Rules: no stage's twist is its own omen (nor the last winter, which only
// stage 20 opens with), neighbours differ, and so do the stages of one wave set; 얼음 길 stays out of the silver stages 13-16, as it does
// as an opening. Every one of the ten omens that can twist is used at least once.
//    9 풍년 → 떼 지은 밤   fat singles that pay well, then the small ones harden: area fire over the single hitter (set 5 is 26% swarm)
//   10 질풍 → 녹는 길     fast animals that also mend when left alone: slows and traps hold them in the fire, which must not pause
//   11 얼음 길 → 서릿발   slows weak, then the small ones armoured: shred and area over the sling
//   12 서릿발 → 얼음 길   armour on the small ones, then no help from ice: raw damage carries the board
//   13 밤 → 풍년          the silver re-tint, a dim map, then a richer and tougher second half: more acorns to rebuild with
//   14 굶주림 → 철갑 눈   leaks cost more and the armoured ones are plated again: shred (set 7 is 75% armour)
//   15 질풍 → 밤          fast animals, then a dim map: reach matters, the hero's reveal circle doubles
//   16 서릿발 → 하늘 안개 armour on the ground, then the crows toughen (set 6 is 22% fliers): anti-air
//   17 밤 → 녹는 길       a dim map, then the red-eyed healing: burst and focus fire
//   18 얼음 길 → 굶주림   no slows to lean on, and a leak bites 20% harder
//   19 풍년 → 질풍        the richest stage, then the fastest
//   20 마지막 겨울 → 떼 지은 밤  the bear's twenty ants a call are swarm animals: the last stage ends on area fire
export const STAGE_TWIST = Object.freeze({
  9: 'swarmnight', 10: 'meltroad', 11: 'hoarfrost', 12: 'iceroad', 13: 'harvest', 14: 'ironsnow',
  15: 'night', 16: 'skyfog', 17: 'meltroad', 18: 'famine', 19: 'gale', 20: 'swarmnight',
});
const NEUTRAL = Object.freeze({ speed: 1, bite: 1, coin: 1, frost: 1, range: 1, reveal: 1, hp: 1, dusk: 1, armor: null, hpBy: null, armorBy: null, regen: 0 });
// The merged rows of a list of rules (two rules multiply or add), precomputed so the sim reads one frozen row.
function merge(id, rules) {
  const fx = { ...NEUTRAL };
  for (const rule of rules) {
    for (const [key, value] of Object.entries(RULES[rule])) {
      if (key === 'armor' || key === 'armorBy' || key === 'hpBy') {
        const into = fx[key] = { ...(fx[key] ?? {}) };
        for (const [name, n] of Object.entries(value)) into[name] = key === 'hpBy' ? (into[name] ?? 1) * n : (into[name] ?? 0) + n;
      } else if (key === 'regen') fx.regen = Math.max(fx.regen, value);
      else fx[key] *= value;
    }
  }
  for (const key of ['armor', 'armorBy', 'hpBy']) if (fx[key]) Object.freeze(fx[key]);
  return Object.freeze({ id, ...fx });
}
export const OMEN_FX = Object.freeze(Object.fromEntries(Object.entries(OMENS).map(([id, omen]) => [id, merge(id, omen.rules)])));
// The rows of a stage's opening omen with its twist joined in ("harvest+swarmnight"), made once per pair.
// Keyed by the two ids in turn: omenFx asks every tick, and a joined key string would be built each time.
const JOINED = new Map();
export function joinedFx(omenId, twistId) {
  if (!twistId || !OMENS[twistId]) return OMEN_FX[omenId] ?? null;
  if (!OMENS[omenId]) return null;
  let by = JOINED.get(omenId);
  if (!by) JOINED.set(omenId, by = new Map());
  let fx = by.get(twistId);
  if (!fx) by.set(twistId, fx = merge(omenId + '+' + twistId, [...OMENS[omenId].rules, ...OMENS[twistId].rules]));
  return fx;
}
// An omen's row with its id, or null for an id the table does not hold.
export const omenRule = id => OMENS[id] ? { id, ...OMENS[id] } : null;
export const omenOfStage = stage => omenRule(STAGE_OMEN[stage]);
export const twistOfStage = stage => omenRule(STAGE_TWIST[stage]);
// Where a stage's twist stands, read from the stage's row and its wave record alone (so a reload, a retry and a save from before 3.2.0 all say the
// same, and the state carries nothing for it): TWIST_NONE before the countdown that precedes its wave, TWIST_NEXT during that countdown (the
// breather: announced, the rules not yet ruling) and TWIST_ON from the moment its wave has started to the end of the stage. `latestIndex` is the
// zero-based index of the latest wave started in the stage (-1 before the first), so the wave to come is `latestIndex + 1`.
export const TWIST_NONE = 0, TWIST_NEXT = 1, TWIST_ON = 2;
export function twistPhase(ch, w) {
  if (!ch?.omen || !ch.twist || !w) return TWIST_NONE;
  const latest = w.latestIndex ?? -1;
  if (twistRules(latest)) return TWIST_ON;
  return w.next != null && w.nextIn != null && latest + 1 === TWIST_AT ? TWIST_NEXT : TWIST_NONE;
}
// The announcement of a twist (the toast, the hint line and the chip's words): "눈보라가 거세져요 · 하늘 안개: 날짐승 체력 +40%".
export const twistTitle = twist => '눈보라가 거세져요 · ' + twist.name;
export const twistWords = twist => twistTitle(twist) + ': ' + twist.line;

// The classes a rule can name. A body of species `type` is: a flier (flies()), swarm kin, big (a non-leader, non-event animal of
// TILT.bigFrom health or more: the golden toad runs past the rules), and armoured when it has armour before any omen: its species',
// its armoured variant's plates and a burrow guard's (`armour`, the sum the caller already holds).
const isBig = type => !ENEMIES[type].boss && !ENEMIES[type].traits.includes('event') && ENEMIES[type].hp >= TILT.bigFrom;
// The health multiplier of a fx row's classes for one species (1 without hpBy). The row's flat `hp` is applied by the caller.
export function classHp(fx, type) {
  const by = fx?.hpBy;
  if (!by) return 1;
  let mul = 1;
  if (by.fly && flies(type)) mul *= by.fly;
  if (by.swarm && SWARM_KIN.includes(type)) mul *= by.swarm;
  if (by.big && isBig(type)) mul *= by.big;
  return mul;
}
// The extra armour a fx row gives a body of species `type` whose armour before any omen is `armour`.
export const omenArmor = (fx, type, armour) => (fx?.armor?.[type] ?? 0) + (fx?.armorBy?.armored && armour > 0 ? fx.armorBy.armored : 0);

// 정예 특성: a crowned elite (a planned champion) of stage SURPRISE_FROM on wears one with probability `share`. `icon` names an art
// in ui/icons.js, `color` the aura ring, the icon's tint and the forecast chip. The rows list their own numbers.
//   heal    치유 후광  heals up to STATUS.healNeighbours wounded friends within `radius` m, `heal` of their health a second (a ladybug's own)
//   dash    질주       `speed` times as fast (before the speed cap)
//   split   분열       when it dies, `children` of `child` come out of it
//   barrier 방벽       the first `hits` hits it takes (not venom ticks) do `take` of their damage
//   burrow  굴파기     digs under and peeks like a mole (the same beat), hidden while under
export const AFFIX = Object.freeze({ share: 0.5, order: Object.freeze(['heal', 'dash', 'split', 'barrier', 'burrow']) });
export const AFFIXES = Object.freeze({
  heal: Object.freeze({ glyph: 'plus', name: '치유 후광', icon: 'affixHeal', color: 0x5fdc6e, radius: 3, heal: 0.04, bossHeal: 0.005,
    line: '3m 안 친구의 체력을 채워요', answer: '가장 먼저 쓰러뜨려요' }),
  dash: Object.freeze({ glyph: 'chevron', name: '질주', icon: 'affixDash', color: 0xffd83a, speed: 1.3,
    line: '1.3배 빨리 달려요', answer: '느려지게 하고 멀리서 맞혀요' }),
  split: Object.freeze({ glyph: 'burst', name: '분열', icon: 'affixSplit', color: 0xff8a2a, children: 3, child: 'mouse',
    line: '쓰러지면 졸개 3마리가 튀어나와요', answer: '범위 공격으로 한꺼번에 쓸어요' }),
  barrier: Object.freeze({ glyph: 'shield', name: '방벽', icon: 'affixBarrier', color: 0xa9bccd, hits: 4, take: 0.5,
    line: '처음 맞는 4번은 절반만 들어가요', answer: '독은 그대로 들어가요 · 센 한 방은 아껴요' }),
  burrow: Object.freeze({ glyph: 'mound', name: '굴파기', icon: 'affixBurrow', color: 0xa5703a, dig: 2.4, peek: 1.2,
    line: '땅속으로 숨었다가 나와요', answer: '대장이 곁에 가거나 낙엽 덫으로 드러내요' }),
});
// Which affixes a species may wear, in AFFIX.order (the pick is by hash): a flier has no ground to dig or to leave a litter on, a
// caterpillar already turns into butterflies, a mole already digs, a ladybug already heals. A boss, a swarm animal and an event
// animal are never crowned (enemies.js crownable), so they never ask.
export function affixesFor(type) {
  const a = ENEMIES[type];
  if (!a || a.boss) return [];
  const air = flies(type);
  return AFFIX.order.filter(id => {
    if (id === 'heal') return !a.traits.includes('healer');
    if (id === 'split') return !air && !(type in TRANSFORMS);
    if (id === 'burrow') return !air && !a.traits.includes('hidden');
    return true;
  });
}

// 매복: from stage SURPRISE_FROM, an ordinary wave (not the first of its stage, not a boss or crunch wave, not right after another ambush)
// is ambushed with probability `chance`, so about one in three. The burst leaves the burrow of the quietest open ground road
// (the least scheduled health this wave) at `from`..`to` of the schedule's length (no sooner than `min` s), `warn` s after its telegraph;
// it is `hp` of the wave's health in bodies of the wave's own staple species (`minCount`..`maxCount` of them), spaced `gap` s, all taken out of the schedule.
export const AMBUSH = Object.freeze({ chance: 0.42, warn: 4, from: 0.4, to: 0.6, min: 7, hp: 0.08, minCount: 3, maxCount: 14, gap: 0.3 });

// 현상수배: in waves 3 and 5 (`waves`, 1-based) of a late stage one planned crown wears the gold ring. Felled before it passes `escape`
// of its road it pays `purse` times a crate's normal acorn purse as a rain (no slot roll) and readies the hero's skills; later it is just a crown.
export const WANTED = Object.freeze({ waves: Object.freeze([3, 5]), escape: 0.75, purse: 0.75, color: 0xffc21f, name: '현상수배' });

// The salts of the derived rolls (any distinct numbers).
// 3.6.0 kingToad: whether a slick golden toad of a wave is a king (sim/enemies.js spawn, constants.js TOAD). Every salt here, in visitors.js,
// roads.js, endless-forest.js and constants.js SUPPLY is distinct (tests/data.test.mjs): 0x6fb3, its first value, was VISIT_SALT.wave.
export const SALT = Object.freeze({ affix: 0x1f3a, kind: 0x2b51, wanted: 0x3c68, ambush: 0x4d85, ambushAt: 0x5ea2, kingToad: 0xc4d7 });
