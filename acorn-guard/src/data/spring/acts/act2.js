// 3.9.0 봄숲 2막 '솔숲', stages 5-8 (docs/SEQUEL.md §5 F4-F8; the M3 brief's track (a)). The stand-in waves (1부 strength stages 6, 7, 8 and 10 in
// opening slots), then acts/build.js's steps with act 2's tables:
//   1. the mix by ordinary health (specOf: one spec a stage). The 제비 (34 health, a flyer) is the friend from stage 5's wave 3 (friendFrom; the
//      waves before keep its share in their 1부 files); the guests are SEQUEL's: none at 5, the bat at 6, the worm at 7, both at 8. A bat weighs 12:
//      act 1's 8-15% of health would be 200-800 bats a wave, so where it comes its share is small and the band takes the 1부 files higher (BANDS);
//      stage 5 has no guest, its share stays with the 1부 files;
//   2. the leaders (LEADS): stage 5 멧돼지 대장 + 까마귀 왕, 6 대왕 풍뎅이, 7 두더지 왕 + 까마귀 왕 with the 독수리 대장's visit in wave 4, 8 the
//      독수리 대장 alone (it leaves the 깃털 어깨받이);
//   3. the burrows' growth escorts (BURROW_GROWTH by opening slot: level 2 on N, E, W, S at 5, 6, 7, 8) and the tips (TIPS).
// Pure and frozen at load: the same rows every time (tests/spring-act2.test.mjs).
import { stageWaves, stageRow } from './build.js';

//   keep / friend / guests  the shares of a wave's ordinary health (build.js mixWave; guests by species); file, interval  a swallow file's bodies
//                           and spacing (the endless 솔숲's season guest: data/forest-guests.js SEASON_GUESTS.pine)
const MIX = { keep: 0.675, friend: 0.17, guests: 0.145, file: 8, interval: 0.6, squad: [5, 6], squadGap: 0.6, tries: 3 };
const MIXES = {
  5: { ...MIX, keep: 0.84, friend: 0.16, guests: 0 },
  6: { ...MIX, keep: 0.85, friend: 0.13, guests: { bat: 0.02 } },
  7: { ...MIX, keep: 0.66, friend: 0.15, guests: { worm: 0.175 } },
  8: { ...MIX, keep: 0.70, friend: 0.14, guests: { bat: 0.02, worm: 0.12 } },
};
// SEQUEL §8 '무리 구성' (act 1's BANDS: 1부 ≤ 70%, the friend 10-18% of health and ≥ 6% of bodies, guests 8-15%), except: stage 5 has no guest (the
// 1부 files keep its share: ≤ 90%), and a bat stage keeps the bats at 2% and up (≤ 82% 1부 at 6).
const BANDS = { keep: 0.70, friend: [0.10, 0.18], friendBodies: 0.06, guests: [0.08, 0.15] };
const BANDSET = { 5: { ...BANDS, keep: 0.90, guests: [0, 0] }, 6: { ...BANDS, keep: 0.87, guests: [0.015, 0.15] }, 7: BANDS, 8: { ...BANDS, keep: 0.72 } };
// The guests of each stage by wave (1-based): a returning guest first comes in wave 2 (SEQUEL F8: the event avoids that wave).
const GUESTS = { 5: () => [], 6: w => w >= 2 ? ['bat'] : [], 7: w => w >= 2 ? ['worm'] : [], 8: () => ['bat', 'worm'] };
//   finale  the stage's own leaders: species, slot, delay (s), first listed first. visit  the 독수리 대장 comes and goes (sim/phase.js): wave, species,
//   slot, delay. Leaders walk the slots the new wood's heads are dealt on (N, E) where they can.
const LEADS = {
  5: { finale: [['boar', 'E', 6], ['crowking', 'N', 19]] },
  6: { finale: [['kingbeetle', 'E', 12]] },
  7: { finale: [['moleking', 'W', 6], ['crowking', 'N', 23]], visit: [4, 'eagle', 'N', 20] },
  8: { finale: [['eagle', 'E', 6]] },
};
// '{stage}-{wave}': the briefing's tip of that wave (none names a road).
const TIPS = {
  '5-3': '제비가 날아와요. 제비가 내려올 땐 대포도 닿아요.',
  '5-6': '멧돼지 대장과 까마귀 왕이 함께 와요. 송진 위에 불 통나무를 던지면 오래 타요.',
  '6-2': '박쥐 떼가 돌아왔어요. 연발 새총과 벌집이 따라 맞혀요.',
  '6-6': '대왕 풍뎅이는 갑옷이 단단해요. 송진에서 느려질 때 모아 맞혀요.',
  '7-2': '지렁이는 센 한 방에 둘로 갈라져요. 대포나 번개 버섯으로 한꺼번에 맞혀요.',
  '7-4': '독수리 대장이 둘러보러 왔어요. 홀씨 그물에 걸리면 땅으로 내려와요.',
  '8-6': '독수리 대장이 날개 바람으로 뒤의 동물을 밀어요. 홀씨 그물 민들레로 떨어뜨려요.',
};
// One spec a stage (build.js): the act's friend, guests, leaders, tips and escorts with the stage's mix and bands.
export const SPEC = Object.freeze({ friend: 'swallow', guests: (stage, w) => GUESTS[stage](w), squads: [], leaders: LEADS, tips: TIPS, escorts: true,
  friendFrom: Object.freeze({ 5: 3 }) });
export const specOf = stage => ({ ...SPEC, mix: MIXES[stage], bands: BANDSET[stage] });
//   name, intro, clear  the stage's words; newEnemies  what the briefing meets; debut  the waves its new species first come in; visit  the leader's
//   visit wave; zone  the ground's rule (송진: sim/zones.js storyResin); gear  what the finale leaves (data/gear.js)
const ROWS = {
  5: { name: '솔숲 입구', intro: '솔숲 가는 길에 굴이 새로 생겼어요. 숲 선물 카드도 한 장 골라요.', clear: '솔숲 입구가 조용해졌어요. 제비가 솔가지 위에서 쉬어요.',
    newEnemies: ['swallow'], debut: [3] },
  6: { name: '송진 냄새', intro: '길 위로 송진이 흘러요. 송진 위에선 느려지고 불이 오래 타요.', clear: '대왕 풍뎅이가 솔방울 더미로 돌아갔어요.',
    newEnemies: ['bat'], debut: [2] },
  7: { name: '높은 소나무', intro: '높은 소나무 위로 독수리 대장이 맴돌아요. 하늘도 함께 살펴요.', clear: '독수리 대장이 둥지로 날아갔어요. 둥지에서 다시 만나요.',
    newEnemies: ['worm', 'soldierAnt'], debut: [2], visit: 4 },
  8: { name: '독수리 둥지', intro: '독수리 둥지 아래 네 굴이 모두 들썩여요. 독수리 대장이 내려와요.', clear: '독수리 대장이 큰 깃털 하나를 두고 날아갔어요.',
    newEnemies: ['eagle'], debut: [], gear: 'feather' },
};
// The bots' build orders per board and stage ([plotId, family, branch], spring/garrisons.js aggregates them): two a stage, as 1부's bot holds by
// the strength stage, never on a wood site that can rest (G1, G4, G5). The flyers' act: the seed net (민들레 홀씨 그물) at the trunk and on the
// wood, the rapid sling, the prism and the hornet by the barn.
const ORDERS = {
  5: [['F4', 'dandelion', 'B'], ['G3', 'sling', 'B']],
  6: [['F3', 'mirror', 'B'], ['H4', 'hive', 'B']],
  7: [['G2', 'dandelion', 'B'], ['C3', 'cannon', 'A']],
  8: [['N2', 'mirror', 'A'], ['E2', 'shroom', 'A']],
};
export const GARRISONS = Object.freeze({ ew: Object.freeze({ ...ORDERS }), we: Object.freeze({ ...ORDERS }) });
// The leaders' numbers over the stand-in copies (spring/tuning.js applies them). First values (M3 brief §3.a.1): 1부's own finales swing 6× from
// one strength stage to the next (172k, 2.0M, 240k, 1.5M at 6, 7, 8, 10), so act 2 climbs from stage 4's 수달 대장 (634,500 at the median head) to
// stage 8's SEQUEL F6 value, 0.6 × 1부 stage 10's finale (1,491,654 → 895,000): stage 6 620,000, 7 680,000 (mole king 330,000, crow king
// 350,000), 8 895,000. Stage 5 opens the act (a new wood, a new friend, the forest gift) with a dip to 210,000 (boar 90,000, crow king 120,000),
// under 1부 stage 6's own rule value (its finale and 0.3 of its visit, 281,000): at 500,000 the good bot let both into the barn on four of six gate
// seeds. The paces: act 1's (1.15 the crow king and the boar, 1.165 the mole king, 1 the king beetle) and the 독수리 대장's 0.7 (the 수달 대장's
// 0.6, a flyer's straight lane). The visit: 204,000 (its 2/3 line breaks at 68,000) at pace 1.
export const LEADERS = Object.freeze({
  bossHpMul: Object.freeze({ 5: 10, 6: 13.78, 7: 29.17, 8: 74.6 }),
  finaleHpByBoss: Object.freeze({ 5: Object.freeze({ boar: 3.75, crowking: 1 }), 7: Object.freeze({ moleking: 1.616, crowking: 1 }) }),
  finaleBossSpeed: Object.freeze({ 5: Object.freeze({ boar: 1.15, crowking: 1.15 }), 6: Object.freeze({ kingbeetle: 1 }),
    7: Object.freeze({ moleking: 1.165, crowking: 1.15 }), 8: Object.freeze({ eagle: 0.7 }) }),
  visit: Object.freeze({ stage: 7, hp: 17, speed: 1 }),
});

const STAGES = [5, 6, 7, 8];
export const ACT2 = {
  chapters: STAGES.map(st => stageRow(specOf(st), st, { zone: 'resin', ...ROWS[st] })),
  waves: STAGES.map(st => stageWaves(specOf(st), st)),
};
