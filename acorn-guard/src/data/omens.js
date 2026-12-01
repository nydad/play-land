// 3.1.8 의외성 (docs/CONTENT-3.2.md section 7): four things that make the late stages (9-20) play differently from their
// wave-set repeats. All of them are named, shown before they land and derived from (run seed, wave index, salt) with
// sim/world.js mix(), never from the run's random stream, so a retry or a reloaded save replays the same stage.
//
//   겨울 징조 (OMENS, STAGE_OMEN): one authored rule per stage, in the briefing and as a HUD chip.
//   정예 특성 (AFFIXES, AFFIX): a coloured aura and icon on about one crowned elite in two.
//   매복 (AMBUSH): a telegraphed burst from the quietest road's burrow, taken from the wave's own schedule.
//   현상수배 (WANTED): one planned crown in waves 3 and 5 pays an acorn rain when it falls early on its road.
//
// Numbers here are the first pass; the 3.1.9 balance pass tunes them. Player text is Korean, the rest is English.
import { ENEMIES, TRANSFORMS, flies } from './enemies.js';
import { AUTHORED_STAGES, STORY_STAGES } from './late.js';

// The first stage that has any of it (the late stages 9-20); endless and stages 1-8 stay as they were.
export const SURPRISE_FROM = AUTHORED_STAGES + 1;

// A rule is a bundle of multipliers (1 = no change). armor: extra armour by species. All of them apply to the animals, never to a
// boss (a leader keeps its own pace, bite and bounty).
const RULES = Object.freeze({
  gale: Object.freeze({ speed: 1.1 }),
  hoarfrost: Object.freeze({ armor: Object.freeze({ mouse: 3, ant: 3 }) }),
  famine: Object.freeze({ bite: 1.4, coin: 1.15 }),
  iceroad: Object.freeze({ frost: 0.6 }),
  night: Object.freeze({ range: 0.9, reveal: 2 }),
  harvest: Object.freeze({ coin: 1.25, hp: 1.1 }),
});
// id → { name, icon, line, rules: [rule ids] }. `icon` names an art in ui/icons.js; `line` is the one-line rule the briefing
// and the HUD chip say.
export const OMENS = Object.freeze({
  gale: Object.freeze({ name: '질풍', icon: 'omenGale', line: '동물이 10% 빨라요', rules: Object.freeze(['gale']) }),
  hoarfrost: Object.freeze({ name: '서릿발', icon: 'omenFrost', line: '들쥐와 개미가 서리 갑옷을 입어요 (갑옷 +3)', rules: Object.freeze(['hoarfrost']) }),
  famine: Object.freeze({ name: '굶주림', icon: 'omenFamine', line: '샌 동물이 곳간을 1.4배 물어요 · 처치 도토리 +15%', rules: Object.freeze(['famine']) }),
  iceroad: Object.freeze({ name: '얼음 길', icon: 'omenIce', line: '느려짐과 얼음이 40% 덜 들어요', rules: Object.freeze(['iceroad']) }),
  night: Object.freeze({ name: '밤', icon: 'omenNight', line: '초소 사거리 −10% · 대장이 드러내는 반경 2배', rules: Object.freeze(['night']) }),
  harvest: Object.freeze({ name: '풍년', icon: 'omenHarvest', line: '처치 도토리 +25% · 동물 체력 +10%', rules: Object.freeze(['harvest']) }),
  lastwinter: Object.freeze({ name: '마지막 겨울', icon: 'omenLast', line: '질풍과 굶주림이 함께 와요 · 동물이 10% 빠르고 샌 동물이 1.4배 물어요', rules: Object.freeze(['gale', 'famine']) }),
});
// Which omen each late stage opens with, authored so the repeats of a wave set differ: stages 9/12/15/18 replay set 5, 10/13/16/19
// set 6 and 11/14/17 set 7, and no two stages of a set (or next to each other) share one. 얼음 길 stays out of the silver stages
// (13-16: silver already halves the slows) and 풍년 opens stage 9, the gentlest. Stage 20 is the last winter.
export const STAGE_OMEN = Object.freeze({
  9: 'harvest', 10: 'gale', 11: 'iceroad', 12: 'hoarfrost', 13: 'night', 14: 'famine',
  15: 'gale', 16: 'hoarfrost', 17: 'night', 18: 'iceroad', 19: 'harvest', 20: 'lastwinter',
});
const NEUTRAL = Object.freeze({ speed: 1, bite: 1, coin: 1, frost: 1, range: 1, reveal: 1, hp: 1, armor: null });
// The merged multipliers of an omen (two rules multiply), precomputed so the sim reads one frozen row.
export const OMEN_FX = Object.freeze(Object.fromEntries(Object.entries(OMENS).map(([id, omen]) => {
  const fx = { ...NEUTRAL };
  for (const rule of omen.rules) {
    for (const [key, value] of Object.entries(RULES[rule])) fx[key] = key === 'armor' ? { ...(fx.armor ?? {}), ...value } : fx[key] * value;
  }
  return [id, Object.freeze({ id, ...fx })];
})));
export const omenOfStage = stage => OMENS[STAGE_OMEN[stage]] ? { id: STAGE_OMEN[stage], ...OMENS[STAGE_OMEN[stage]] } : null;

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
// it is `hp` of the wave's health in bodies of the wave's own staple species (`min`..`max` of them), spaced `gap` s, all taken out of the schedule.
export const AMBUSH = Object.freeze({ chance: 0.42, warn: 4, from: 0.4, to: 0.6, min: 7, hp: 0.08, minCount: 3, maxCount: 14, gap: 0.3 });

// 현상수배: in waves 3 and 5 (`waves`, 1-based) of a late stage one planned crown wears the gold ring. Felled before it passes `escape`
// of its road it pays `purse` times a crate's normal acorn purse as a rain (no slot roll) and readies the hero's skills; later it is just a crown.
export const WANTED = Object.freeze({ waves: Object.freeze([3, 5]), escape: 0.75, purse: 0.75, color: 0xffc21f, name: '현상수배' });

// The salts of the derived rolls (any distinct numbers).
export const SALT = Object.freeze({ affix: 0x1f3a, kind: 0x2b51, wanted: 0x3c68, ambush: 0x4d85, ambushAt: 0x5ea2 });
export const SURPRISE_STAGES = Object.freeze(Array.from({ length: STORY_STAGES - AUTHORED_STAGES }, (_, i) => AUTHORED_STAGES + 1 + i));
