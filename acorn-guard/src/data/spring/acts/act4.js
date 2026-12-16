// 4.0.0 풍차 언덕: 2부 4막 '풍차 언덕' (stages 13-15) and the last stage, 16 '봄 잔치 전날' (docs/SEQUEL.md §5; the M4 brief's track (a)). The
// stand-in waves (1부 strength stages 16, 17, 18 and 20 in opening slots), then acts/build.js's steps with act 4's tables:
//   1. the mix by ordinary health (specOf: one spec a stage). The 거북 (220 health, armour 8: it hides in its shell, sim/enemies.js turtleTick) is
//      the friend from stage 13's wave 2 (friendFrom); stage 16 brings every act's friend, one species a wave (friendBy: the 수달, the 제비, the
//      도롱뇽, the 거북). The guests: none at 13, the 오소리 and the 고라니 from 14's wave 2 on. A turtle weighs about one
//      and a half 1부 bodies, so its health share is a small share of bodies: act 4 asks 3% of bodies (not 6%, M4 brief §7 item 7) and caps the
//      turtle at 8% of any wave's bodies (tests/spring-act4.test.mjs);
//   2. the leaders (LEADS): stage 13 개미왕 + 고슴도치 대왕, 14 두더지 왕 + 까마귀 왕 with the 큰뿔 사슴's visit in wave 4, 15 the 큰뿔 사슴 alone
//      (it leaves the 바람개비), 16 the 봄곰 (1부's 대왕 곰 with three bars and a roar, sim/phase.js, sim/enemies.js);
//   3. the burrows' growth escorts (BURROW_GROWTH by opening slot) and the tips (TIPS).
// Every row carries its stage's burrow moves (layout.js MOVES: sim/events.js and the briefing read `moves`). Pure and frozen at load: the same rows
// every time (tests/spring-act4.test.mjs).
import { stageWaves, stageRow } from './build.js';
import { MOVES } from '../layout.js';
import { ENEMIES } from '../../enemies.js';
import { SPEC as ACT2_SPEC } from './act2.js';
import { SPEC as ACT3_SPEC } from './act3.js';

// The earlier acts' friends (act1.js keeps its own module-private: the 수달).
const ACT1_FRIEND = 'otter', ACT2_FRIEND = ACT2_SPEC.friend, ACT3_FRIEND = ACT3_SPEC.friend;
//   keep / friend / guests  the shares of a wave's ordinary health (build.js mixWave; guests by species); file, interval  a friend file's bodies
//                           and spacing (s). The friend's share is act 1's 0.17 cut to 0.105: a turtle weighs less than a strength-16 1부 body (it has
//                           no tier), so at 0.14 it was 10-13% of a wave's bodies, over the cap below. The guests keep 9.5% (GUESTS below)
const MIX = { keep: 0.795, friend: 0.105, guests: Object.freeze({ badger: 0.03, waterDeer: 0.065 }), file: 5, interval: 1.2, squad: [5, 6], squadGap: 0.6, tries: 3 };
const MIXES = {
  13: { ...MIX, keep: 0.895, guests: 0 },
  14: MIX,
  15: MIX,
  16: { ...MIX, guests: { waterDeer: 0.065, badger: 0.03 }, file: 6, interval: 1.0 },
};
// SEQUEL §8 '무리 구성' with act 4's body floor (3%, above): 1부 ≤ 70%, the friend 10-18% of health, guests 8-15%; stage 13 has no guest (its
// share stays with the 1부 files: ≤ 90%) and no turtle in wave 1 (its friend reads 8% and up over the stage); 14's first wave has no guest yet.
// 1부 ≤ 82% at 14-16: the turtle's cap holds the friend near 10% and the guests sit at their floor (GUESTS), so the 1부 files keep the rest.
// The turtle's cap below takes a few bodies off after the mix, so its health share reads 9% and up (13: 7.5%).
const BANDS = { keep: 0.82, friend: [0.09, 0.18], friendBodies: 0.03, guests: [0.08, 0.15] };
const BANDSET = { 13: { ...BANDS, keep: 0.92, friend: [0.075, 0.18], guests: [0, 0] }, 14: BANDS, 15: BANDS, 16: BANDS };
// The turtle's cap (SEQUEL §8): at most this share of a wave's bodies (escorts and leaders apart). The mix rounds by health, so a light wave can
// come out a turtle or two over it: capped() takes the extra off the wave's largest turtle files after the mix (the bands are read after it).
export const TURTLE_CAP = 0.08;
const ordinary = g => !g.escort && !ENEMIES[g.enemy].boss;
export function capped(waves) {
  for (const w of waves) {
    const files = w.groups.filter(g => ordinary(g) && g.enemy === 'turtle');
    let bodies = w.groups.filter(ordinary).reduce((n, g) => n + g.count, 0), turtles = files.reduce((n, g) => n + g.count, 0);
    for (; turtles > TURTLE_CAP * bodies; turtles--, bodies--) files.reduce((a, b) => b.count > a.count ? b : a).count--;
    w.groups = w.groups.filter(g => g.count > 0);
  }
  return waves;
}
// The guests of each stage by wave (1-based): the 오소리's and the 고라니's first wave in 2부 is 14's second. Both at the band's floor (3% and 6.5%
// of a wave's health): each 오소리 that digs through bites `breach` whatever its health (a cheap body) and a running 고라니 takes 30% of a hit, and
// the good bot lost stage 14 to them on every gate seed that reached it at 16% (the 오소리 alone: 76-98 barn), 15.5% (6.5% + 9%) and 15.5% (3% +
// 12.5%: 고라니 28-46 barn).
const GUESTS = { 13: () => [], 14: w => w >= 2 ? ['badger', 'waterDeer'] : [], 15: () => ['badger', 'waterDeer'], 16: () => ['waterDeer', 'badger'] };
//   finale  the stage's own leaders: species, slot, delay (s), first listed first (each takes a delay of its strength stage's finale). visit  the
//   큰뿔 사슴 comes and goes (sim/phase.js): wave, species, slot, delay. The stag walks slot N, whose head (NW, NWb) never moves (layout.js MOVES:
//   only the east and south roads do), on either board.
const LEADS = {
  13: { finale: [['antking', 'N', 6], ['hedgeking', 'W', 19]] },
  14: { finale: [['moleking', 'E', 0], ['crowking', 'N', 12.5]], visit: [4, 'stag', 'N', 20] },
  15: { finale: [['stag', 'N', 3.5]] },
  16: { finale: [['bear', 'S', 23]] },
};
// '{stage}-{wave}': the briefing's tip of that wave (none names a road).
const TIPS = {
  '13-2': '거북은 놀라면 껍데기에 숨어요. 숨은 거북은 낙엽 덫으로 뒤집어요.',
  '13-4': '굴이 이사를 가요. 한 웨이브 앞서 알려 주니 초소를 옮길 틈이 있어요.',
  '14-2': '오소리가 삽 표시에서 곳간까지 땅굴을 파요. 삽 자리에 닿는 초소를 세워요.',
  '14-4': '큰뿔 사슴이 둘러보러 왔어요. 돌진 예고가 뜨면 불 통나무를 던져요.',
  '15-6': '큰뿔 사슴이 고개를 막아요. 꿀 위에서 돌진하면 미끄러져요.',
  '16-2': '친구들이 다 모였어요. 여울에선 수달, 송진 곁엔 제비가 와요.',
  '16-4': '고라니는 달릴 땐 덜 아파요. 분수 물결이나 꿀로 붙잡고 때려요.',
  '16-6': '봄곰이 와요. 곳간에 닿으면 끝이니 모든 초소로 막아요.',
};
// One spec a stage (build.js): the act's friend (16: every act's, by wave), guests, leaders, tips and escorts with the stage's mix and bands.
export const SPEC = Object.freeze({ friend: 'turtle', guests: (stage, w) => GUESTS[stage](w), squads: [], leaders: LEADS, tips: TIPS, escorts: true,
  friendFrom: Object.freeze({ 13: 2 }),
  friendBy: Object.freeze({ 16: Object.freeze([ACT1_FRIEND, ACT2_FRIEND, ACT3_FRIEND, 'turtle', ACT1_FRIEND, 'turtle']) }) });
export const specOf = stage => ({ ...SPEC, mix: MIXES[stage], bands: BANDSET[stage] });
//   name, intro, clear  the stage's words; newEnemies  what the briefing meets; debut  the waves its new species first come in; visit  the leader's
//   visit wave; zone  the ground's rule (풍차 언덕: its burrow moves, no spots; 16 gathers the earlier acts' grounds, sim/zones.js storyGathering);
//   gear  what the finale leaves (data/gear.js); moves  the waves (1-based) before which a burrow moves (layout.js MOVES)
const ROWS = {
  13: { name: '풍차 언덕', intro: '풍차 언덕이 열렸어요. 바람이 세고 굴이 자꾸 이사를 가요.', clear: '풍차 언덕이 조용해졌어요. 거북이 껍데기 밖으로 고개를 내밀어요.',
    newEnemies: ['turtle'], debut: [2] },
  14: { name: '굴 많은 비탈', intro: '비탈 아래에 굴이 많아요. 큰뿔 사슴이 둘러보러 온대요.', clear: '큰뿔 사슴이 뿔을 한 번 흔들고 고개로 돌아갔어요.',
    newEnemies: ['badger', 'waterDeer'], visit: 4, debut: [2] },
  15: { name: '큰뿔 고개', intro: '큰뿔 사슴이 고개를 막고 섰어요. 돌진하기 전에 불 통나무를 던져요.', clear: '큰뿔 사슴이 뿔에 걸린 바람개비를 내려 줬어요.',
    newEnemies: ['stag'], debut: [], gear: 'pinwheel' },
  16: { name: '봄 잔치 전날', intro: '지나온 숲이 모두 모였어요. 봄곰이 깼어요, 숲에서 제일 배고파요!', clear: '봄곰이 도토리 바구니를 안고 웃어요.',
    newEnemies: ['bear'], debut: [] },
};
const ZONES = { 13: 'windmill', 14: 'windmill', 15: 'windmill', 16: 'gathering' };
// The bots' build orders per board and stage ([plotId, family, branch], spring/garrisons.js aggregates them), on sites the moving roads' two
// heads both pass, never on one that can rest (G5, R3). The hill's act: the leaf trap that flips a shelled turtle and the mushroom for the
// rolling hedgehogs on the windmill wood's two sites (P1, P2), the mirror's beam (it passes the shell too), the cannon for the stag's
// slip, and the fountain's water for the 고라니 (it holds a galloping deer still). 4.0.0 balance: P2 was the hive (its poison goes through the
// shell); the mushroom bites the rolling hedgehogs that a stage-12 board's slings and cannons barely touch (THIN, below).
const ORDERS = {
  13: [['P1', 'trap', 'A'], ['P2', 'shroom', 'A']],
  14: [['C2', 'mirror', 'A']],
  15: [['N6', 'cannon', 'A']],
  16: [['W5', 'fountain', 'A']],
};
export const GARRISONS = Object.freeze({ ew: Object.freeze({ ...ORDERS }), we: Object.freeze({ ...ORDERS }) });
// The leaders' numbers over the stand-in copies (spring/tuning.js applies them). First values (SEQUEL §9, M4 brief §3.a.1): 0.6 × the strength
// stage's 1부 finale leaders' health. Track (a)'s first pass, then the good bot from the gate seeds' stage-12 boards: 13's leaders at 25 lived
// 70-110 s (18: 52-84 s); 14's at 1 and 0.6 (the 까마귀 왕 at 1.5, stage 11's pace) let the 까마귀 왕 reach the barn (44 bites) on three of four
// seeds: 0.5 and 0.3 at stage 7's pace (1.15) fall in 42-68 s; the 큰뿔 사슴's visit at 30 stayed up to 36 s of wave 4 (22: 264,000, its 2/3 line
// breaks at 88,000: 1-17 s). 15's stag (750) falls in 93-118 s, 16's 봄곰 in 29-32 s. 4.0.0 balance (the integrator, after the merge): 14's
// leaders 0.35 and 0.12 (they fall in 22-69 s) and the visit 12 (144,000: it leaves in 1-12 s), with 13-15 at 90% of their strength
// stages (spring/tuning.js KEPT_STRENGTH) and the hedgehogs thinned (thin, below).
export const LEADERS = Object.freeze({
  bossHpMul: Object.freeze({ 13: 18, 14: 300, 15: 750, 16: 9.456 }),
  finaleHpByBoss: Object.freeze({ 13: Object.freeze({ antking: 3.4, hedgeking: 1 }), 14: Object.freeze({ moleking: 0.35, crowking: 0.12 }) }),
  finaleBossSpeed: Object.freeze({ 13: Object.freeze({ antking: 1.5, hedgeking: 0.8 }), 14: Object.freeze({ moleking: 1.165, crowking: 1.15 }),
    15: Object.freeze({ stag: 0.6 }), 16: Object.freeze({ bear: 1 }) }),
  visit: Object.freeze({ stage: 14, hp: 12, speed: 1 }),
});

const STAGES = [13, 14, 15, 16];
// 4.0.0 balance: the hedgehogs of 1부 stages 16 and 17's files (sim/enemies.js rolling) on the hill's long winding heads. A rolling hedgehog
// shrugs off the pinecone and the cannon, and a stage-12 board is full of them: at stage 13 every hedgehog of waves 5-6 on the SW head
// walked in (16 of 16 on gate seed 13, about 186,000 health each), with or without the leaders, the turtles or 10% less health. Stage 13
// keeps wave 1's hedgehogs (7) and has none from wave 4 (a third, 7 a wave in 5 and 6, still let the finale through on gate seed 1); stage 14
// has none. Thinned before the turtle's cap (capped), so the cap holds on what ships. The writer solves the stages' health after this
// (tools/spring-data.mjs reads these waves), so the bodies left carry it.
export const THIN = Object.freeze({ 13: { from: 4, keep: 0 }, 14: { from: 1, keep: 0 } });
export function thin(st, waves) {
  const rule = THIN[st];
  if (!rule) return waves;
  for (const w of waves.slice(rule.from - 1)) {
    for (const g of w.groups) if (g.enemy === 'hedgehog' && !g.escort) g.count = Math.ceil(g.count * rule.keep - 1e-9);
    w.groups = w.groups.filter(g => g.count > 0);
  }
  return waves;
}
export const ACT4 = {
  chapters: STAGES.map(st => stageRow(specOf(st), st, { zone: ZONES[st], moves: [...MOVES[st]], ...ROWS[st] })),
  waves: STAGES.map(st => capped(thin(st, stageWaves(specOf(st), st)))),
};
