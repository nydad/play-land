// 3.9.0 봄숲 3막 '꽃밭', stages 9-12 (docs/SEQUEL.md §5 F4-F8; the M3 brief's track (b)). The stand-in waves (1부 strength stages 11, 12, 13 and 15
// in opening slots), then acts/build.js's steps with act 3's tables:
//   1. the mix by ordinary health (specOf: one spec a stage). The 도롱뇽 (140 health, a ground body that leaves slime) is the friend from stage 9's
//      wave 3 (friendFrom; the waves before keep its share in their 1부 files); the guests are SEQUEL's: none at 9, the 쇠똥구리 at 10, the 스컹크 at
//      11, both at 12 (a returning guest first comes in wave 2, as act 2's). Stage 9 has no guest: its share stays with the 1부 files (BANDSET);
//   2. the leaders (LEADS): stage 9 멧돼지 대장 + 개미왕, 10 고슴도치 대왕, 11 까마귀 왕 + 대왕 풍뎅이 with the 꽃사마귀 여왕's visit in wave 4,
//      12 the 꽃사마귀 여왕 alone (it leaves the 꽃 바구니);
//   3. the burrows' growth escorts (BURROW_GROWTH by opening slot: level 3 from stage 9) and the tips (TIPS).
// Pure and frozen at load: the same rows every time (tests/spring-act3.test.mjs).
import { stageWaves, stageRow } from './build.js';

//   keep / friend / guests  the shares of a wave's ordinary health (build.js mixWave; a number is split equally among the wave's guests); file,
//                           interval  a salamander file's bodies and spacing (s)
const MIX = { keep: 0.675, friend: 0.17, guests: 0.145, file: 6, interval: 1.0, squad: [5, 6], squadGap: 0.6, tries: 3 };
const MIXES = { 9: { ...MIX, keep: 0.84, friend: 0.16, guests: 0 }, 10: MIX, 11: MIX, 12: MIX };
// SEQUEL §8 '무리 구성' (act 1's BANDS: 1부 ≤ 70%, the friend 10-18% of health and ≥ 6% of bodies, guests 8-15%), except stage 9: no guest (the 1부
// files keep its share, ≤ 90%), and 10-11, whose first wave has no guest yet (its share stays empty, the 1부 files read a little higher: ≤ 72%).
const BANDS = { keep: 0.70, friend: [0.10, 0.18], friendBodies: 0.06, guests: [0.08, 0.15] };
const BANDSET = { 9: { ...BANDS, keep: 0.90, guests: [0, 0] }, 10: { ...BANDS, keep: 0.72 }, 11: { ...BANDS, keep: 0.72 }, 12: BANDS };
// The guests of each stage by wave (1-based).
const GUESTS = { 9: () => [], 10: w => w >= 2 ? ['dungBeetle'] : [], 11: w => w >= 2 ? ['skunk'] : [], 12: () => ['dungBeetle', 'skunk'] };
//   finale  the stage's own leaders: species, slot, delay (s), first listed first (each copies a delay of its strength stage's finale). visit  the
//   꽃사마귀 여왕 comes and goes (sim/phase.js): wave, species, slot, delay. The queen walks slot W, the slot act 3's new wood is dealt on most.
const LEADS = {
  9: { finale: [['boar', 'E', 0], ['antking', 'S', 12.5]] },
  10: { finale: [['hedgeking', 'N', 3.5]] },
  11: { finale: [['crowking', 'N', 6], ['kingbeetle', 'S', 19]], visit: [4, 'mantis', 'W', 20] },
  12: { finale: [['mantis', 'W', 3.5]] },
};
// '{stage}-{wave}': the briefing's tip of that wave (none names a road).
const TIPS = {
  '9-1': '꽃 앞에서 친구들이 줄을 서요. 한꺼번에 나올 때 대포로 맞혀요.',
  '9-3': '도롱뇽이 미끌미끌한 자국을 남겨요 · 분수로 씻어요',
  '9-6': '멧돼지 대장과 개미왕이 함께 와요. 꽃 앞에 줄 선 개미를 대포로 한꺼번에 맞혀요.',
  '10-2': '쇠똥구리 눈덩이가 먼저 맞아요. 불 통나무를 던지면 눈덩이가 녹아요.',
  '10-6': '고슴도치 대왕이 몸을 말면 번개만 잘 들어요. 번개 버섯을 길가에 세워요.',
  '11-2': '스컹크가 냄새 구름을 뿜어요. 멀리서 한 번에 잡아요.',
  '11-4': '꽃사마귀 여왕이 둘러보러 왔어요. 허수아비가 멈춤을 대신 맞아요.',
  '12-1': '꽃사마귀 여왕 곁의 초소 둘이 멈춰요. 허수아비를 초소 곁에 세워요.',
  '12-6': '꽃사마귀 여왕이 칸이 깨질 때 앞으로 뛰어요. 꿀 웅덩이 안에서는 뛰지 못해요.',
};
// One spec a stage (build.js): the act's friend, guests, leaders, tips and escorts with the stage's mix and bands.
export const SPEC = Object.freeze({ friend: 'salamander', guests: (stage, w) => GUESTS[stage](w), squads: [], leaders: LEADS, tips: TIPS, escorts: true,
  friendFrom: Object.freeze({ 9: 3 }) });
export const specOf = stage => ({ ...SPEC, mix: MIXES[stage], bands: BANDSET[stage] });
//   name, intro, clear  the stage's words; newEnemies  what the briefing meets; debut  the waves its new species first come in; visit  the leader's
//   visit wave; zone  the ground's rule (꽃: sim/zones.js storyFlowers); gear  what the finale leaves (data/gear.js)
const ROWS = {
  9: { name: '꽃밭 길', intro: '꽃밭에 꽃이 피었어요. 배고픈 친구들이 꽃 앞에서 줄을 서요.', clear: '꽃밭 길이 조용해졌어요. 도롱뇽이 꽃그늘에서 쉬어요.',
    newEnemies: ['salamander'], debut: [3] },
  10: { name: '나비 언덕', intro: '나비 언덕에 현상수배 쪽지가 붙었어요. 고슴도치 대왕이 굴러와요.', clear: '고슴도치 대왕이 가시를 접고 돌아갔어요.',
    newEnemies: ['dungBeetle'], debut: [2] },
  11: { name: '꽃잎 바람', intro: '꽃잎 바람이 불어요. 꽃사마귀 여왕이 정원을 둘러보러 온대요.', clear: '꽃사마귀 여왕이 꽃잎 사이로 사라졌어요. 정원에서 다시 만나요.',
    newEnemies: ['skunk'], debut: [2], visit: 4 },
  12: { name: '사마귀 정원', intro: '사마귀 정원 아래 네 굴이 모두 들썩여요. 허수아비를 곁에 세워요.', clear: '꽃사마귀 여왕이 꽃 바구니를 건네줬어요.',
    newEnemies: ['mantis'], debut: [], gear: 'basket' },
};
// The bots' build orders per board and stage ([plotId, family, branch], spring/garrisons.js aggregates them): as 1부's bot holds by the strength
// stage (one more a stage, two at 9 for the new wood), never on a site that can rest (G5, R2-R5). The flowers' act: the cannon where the queues
// leave a bush (R1 in the flower wood), the fountain that washes the slime, the thunder mushroom for the curled 고슴도치 대왕, and scarecrows
// for the 꽃사마귀 여왕's stop.
const ORDERS = {
  9: [['R1', 'cannon', 'A'], ['E1', 'fountain', 'A']],
  10: [['C1', 'shroom', 'A']],
  11: [['W1', 'scarecrow', 'A'], ['A2', 'cannon', 'A']],
  12: [['G1', 'scarecrow', 'A'], ['N1', 'hive', 'A']],
};
export const GARRISONS = Object.freeze({ ew: Object.freeze({ ...ORDERS }), we: Object.freeze({ ...ORDERS }) });
// The leaders' numbers over the stand-in copies (spring/tuning.js applies them). First values (SEQUEL F6, M3 brief §3.a.1): 0.6 × the strength
// stage's 1부 finale leaders' health: stage 9 0.6 × 6,540,660 = 3,924,000 (the boar 550,000, the 개미왕 3,374,000), 10 0.6 × 10,457,450 =
// 6,274,000, 11 0.6 × 1,094,781 = 657,000 (the crow king 250,000, the king beetle 407,000), 12 0.6 × 16,881,298 = 10,129,000. Then the fight
// length (good bot, gate seeds 1 and 3 over act 2 eased to reach act 3): 9 and 11 kept. The 고슴도치 대왕 alone at 6.27M reached the barn with
// 4M left (it curls, and only the mushroom bites then; 1부 stage 12's own was 1.26M beside the ant king): 650,000 (25 ×) at pace 0.8 dies in
// 54-78 s. The queen at 10.1M (pace 0.9) died in 130 s on a long head and walked in with 2M on a short one: 6,000,000 (500 ×) at pace 0.75
// dies in 98-112 s. The paces: the strength stage's first finale's (1.5 at 9 and 11; the king beetle 1.2). The visit: 360,000 (its 2/3 line
// breaks at 120,000) at pace 1. 3.9.0 balance (merged tree): the queen at pace 0.6, not 0.75: at 0.75 she reached the barn with her wave 6 on
// gate seeds 1, 5 and 13 (from their stage-12 saves at 0.6 all six clear, barn 31-100, and she dies in 100-161 s).
export const LEADERS = Object.freeze({
  bossHpMul: Object.freeze({ 9: 112.47, 10: 25, 11: 9.04, 12: 500 }),
  finaleHpByBoss: Object.freeze({ 9: Object.freeze({ boar: 2.0376, antking: 1 }), 11: Object.freeze({ crowking: 2.3046, kingbeetle: 1 }) }),
  finaleBossSpeed: Object.freeze({ 9: Object.freeze({ boar: 1.5, antking: 1.5 }), 10: Object.freeze({ hedgeking: 0.8 }),
    11: Object.freeze({ crowking: 1.5, kingbeetle: 1.2 }), 12: Object.freeze({ mantis: 0.6 }) }),
  visit: Object.freeze({ stage: 11, hp: 30, speed: 1 }),
});

const STAGES = [9, 10, 11, 12];
export const ACT3 = {
  chapters: STAGES.map(st => stageRow(specOf(st), st, { zone: 'flower', ...ROWS[st] })),
  waves: STAGES.map(st => stageWaves(specOf(st), st)),
};
