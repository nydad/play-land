// 4.0.0 풍차 언덕 (2부 act 4, stages 13-15) and 봄 잔치 전날 (16): the waves through the shared builder within their bands and the turtle's cap,
// the turtle from stage 13 wave 2, the 큰뿔 사슴's visit at stage 14 and its stage-15 finale that leaves the pinwheel, the 봄곰's three bars and
// howl at 16 with every act's friend, the gathering ground, the turtle's shell and flip and the stag's charge, fall and slip on a hand-made board,
// the bots' orders and the act's words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT4, LEADERS, GARRISONS, SPEC, TURTLE_CAP, THIN, capped, specOf, thin } from '../src/data/spring/acts/act4.js';
import { stageWaves, bandErrors } from '../src/data/spring/acts/build.js';
import { SPRING_CHAPTERS } from '../src/data/spring/chapters.js';
import { SPRING_WAVES } from '../src/data/spring/waves.js';
import { SPRING_TUNING, XP_PINS, XP_PINS_390 } from '../src/data/spring/tuning.js';
import { HEAD_ROAD, SPRING_RESTING, movesOf } from '../src/data/spring/layout.js';
import { BARS, leavesGear } from '../src/data/bars.js';
import { ENEMIES } from '../src/data/enemies.js';
import { GEAR } from '../src/data/gear.js';
import { HERO, DT } from '../src/data/constants.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { BOSS_GIMMICK, ENEMY_COUNTERS, ENEMY_INTRO, GUEST_RULES, STAG_TEXT, SPRING_TEXT, BEAR_HOWL, enemyName } from '../src/data/text.js';
import { GEAR_LOOKS } from '../src/ui/hero-looks.js';
import { STORY_ZONES } from '../src/sim/zones.js';
import { initWorld } from '../src/sim/world.js';
import { refresh, xpNext } from '../src/sim/perks.js';
import { spawn, moveEnemies, abilities } from '../src/sim/enemies.js';
import { hit, payload } from '../src/sim/combat.js';
import { CAMPAIGNS } from '../src/data/campaigns.js';

const STAGES = [13, 14, 15, 16];
const has = (wave, id) => wave.groups.some(g => g.enemy === id);
const ordinary = g => !g.escort && !ENEMIES[g.enemy].boss;
// The 해요체 lines' parts ('·') are 16 syllables at most (hangul and digits).
const short = line => line.split(' · ').every(p => (p.match(/[가-힣0-9]/g) ?? []).length <= 16);

test('4.0.0 풍차 언덕: stages 13-16 are the builder\'s, within their bands, the turtle at most 8% of a wave\'s bodies, and the shipped tables', () => {
  for (const st of STAGES) {
    // 4.0.0 balance: the hedgehogs thinned at 13 and 14 (act4.js THIN) before the cap; the bands and the cap hold on what ships.
    const waves = capped(thin(st, stageWaves(specOf(st), st)));
    assert.deepEqual(bandErrors(specOf(st), st, waves), [], 'stage ' + st);
    assert.equal(JSON.stringify(waves), JSON.stringify(ACT4.waves[st - 13]), 'stage ' + st + ' is ACT4');
    assert.equal(JSON.stringify(SPRING_WAVES[st - 1]), JSON.stringify(ACT4.waves[st - 13]), 'stage ' + st + ' ships');
    assert.equal(SPRING_CHAPTERS[st - 1].zone, st === 16 ? 'gathering' : 'windmill');
    assert.ok(Object.isFrozen(SPRING_WAVES[st - 1]));
    SPRING_WAVES[st - 1].forEach((w, i) => {
      const bodies = w.groups.filter(ordinary).reduce((n, g) => n + g.count, 0);
      const turtles = w.groups.filter(g => ordinary(g) && g.enemy === 'turtle').reduce((n, g) => n + g.count, 0);
      assert.ok(turtles <= TURTLE_CAP * bodies + 1e-9, st + '-' + (i + 1) + ': ' + turtles + ' turtles of ' + bodies);
    });
  }
  const hedgehogs = w => w.groups.filter(g => g.enemy === 'hedgehog' && !g.escort).reduce((n, g) => n + g.count, 0);
  assert.deepEqual(Object.keys(THIN), ['13', '14']);
  assert.ok(SPRING_WAVES[13].every(w => hedgehogs(w) === 0), 'no hedgehogs at 14');
  assert.ok(hedgehogs(SPRING_WAVES[12][0]) > 0 && SPRING_WAVES[12].slice(3).every(w => hedgehogs(w) === 0), 'stage 13: wave 1 keeps its hedgehogs, none from wave 4');
  // The turtle comes in at stage 13's second wave (SPEC.friendFrom) and is told there.
  const thirteen = SPRING_WAVES[12];
  assert.ok(!has(thirteen[0], 'turtle') && has(thirteen[1], 'turtle'));
  assert.deepEqual([...SPRING_CHAPTERS[12].newEnemies], ['turtle']);
  assert.ok(SPRING_WAVES[13].every(w => has(w, 'turtle')) && SPRING_WAVES[14].every(w => has(w, 'turtle')));
  // Guests: none at 13, the badger from 14's second wave, the badger and the 고라니 at 15 and 16.
  assert.ok(!thirteen.some(w => has(w, 'badger') || has(w, 'waterDeer')));
  assert.ok(!has(SPRING_WAVES[13][0], 'badger') && SPRING_WAVES[13].slice(1).every(w => has(w, 'badger')));
  for (const st of [15, 16]) assert.ok(SPRING_WAVES[st - 1].every(w => has(w, 'badger') && has(w, 'waterDeer')), 'stage ' + st);
  // Every row carries its burrow moves (layout.js MOVES).
  assert.deepEqual(STAGES.map(st => [...SPRING_CHAPTERS[st - 1].moves]), [[4], [3, 5], [3, 5], [3]]);
});

test('4.0.0 봄 잔치 전날: stage 16 brings every act\'s friend, one species a wave (friendBy)', () => {
  assert.deepEqual([...SPEC.friendBy[16]], ['otter', 'swallow', 'salamander', 'turtle', 'otter', 'turtle']);
  const friends = ['otter', 'swallow', 'salamander', 'turtle'];
  SPRING_WAVES[15].forEach((w, i) => {
    const here = friends.filter(id => w.groups.some(g => ordinary(g) && g.enemy === id));
    assert.deepEqual(here, [SPEC.friendBy[16][i]], 'wave ' + (i + 1));
  });
});

test('4.0.0 풍차 언덕: the leaders, the 큰뿔 사슴\'s visit at stage 14 wave 4 (breaks at 2/3), its stage-15 finale that leaves the pinwheel, and the 봄곰', () => {
  const leaders = st => SPRING_WAVES[st - 1].at(-1).groups.filter(g => ENEMIES[g.enemy].boss && !g.escort).map(g => g.enemy).sort();
  assert.deepEqual(leaders(13), ['antking', 'hedgeking']);
  assert.deepEqual(leaders(14), ['crowking', 'moleking']);
  assert.deepEqual(leaders(15), ['stag']);
  assert.deepEqual(leaders(16), ['bear']);
  assert.deepEqual(BARS.stag, { lines: [2 / 3, 1 / 3], crate: true, story: { visitLines: [2 / 3] } });
  const fourteen = SPRING_WAVES[13], visit = fourteen[3].groups.filter(g => g.enemy === 'stag');
  assert.equal(visit.length, 1, 'one stag in stage 14 wave 4');
  assert.ok(!fourteen.some((w, i) => i !== 3 && has(w, 'stag')), 'a visit, not a finale');
  assert.equal(SPRING_CHAPTERS[13].visit, 4);
  assert.equal(SPRING_TUNING.returnBossHp[13], LEADERS.visit.hp);
  const fifteen = SPRING_CHAPTERS[14];
  assert.equal(fifteen.boss, 'stag');
  assert.equal(fifteen.gear, 'pinwheel');
  assert.ok(leavesGear(fifteen, { boss: true, enemy: 'stag' }));
  assert.ok(!leavesGear(SPRING_CHAPTERS[13], { boss: true, enemy: 'stag' }), 'the visit leaves nothing');
  assert.equal(GEAR.pinwheel.storyAfter, 15);
  // The 봄곰: three bars (two lines), no visit, and its howl's numbers.
  assert.equal(SPRING_CHAPTERS[15].boss, 'bear');
  assert.equal(BARS.bear.lines.length, 2);
  assert.deepEqual([...BARS.bear.story.visitLines], []);
  assert.deepEqual({ ...BARS.bear.story.howl }, { time: 6, pace: 1.2 });
  for (const st of STAGES) {
    assert.equal(SPRING_TUNING.bossHpMul[st - 1], LEADERS.bossHpMul[st]);
    assert.deepEqual({ ...SPRING_TUNING.finaleBossSpeed[st] }, { ...LEADERS.finaleBossSpeed[st] });
  }
  assert.equal(SPRING_TUNING.finaleHpByBoss[13].antking, LEADERS.finaleHpByBoss[13].antking);
});

test('4.0.0 풍차 언덕: the hero\'s prices are 3.9.0\'s (act 4\'s rows price no level a stage-12 hero can hold)', () => {
  const c = { data: CAMPAIGNS.spring.data };
  assert.deepEqual(Array.from({ length: 30 }, (_, i) => xpNext(c, i + 1)), [425, 493, 572, 663, 3232, 3749, 4349, 5045, 5852, 5679, 6588, 7642, 8864,
    15315, 9863, 11441, 13272, 15395, 17858, 6389, 7412, 8598, 9973, 11569, 7599, 8815, 10225, 11861, 13759, 15960]);
  assert.equal(XP_PINS.length + XP_PINS_390.length, HERO.evolveAt.at(-1) - 1, 'through Lv29');
});

test('4.0.0 풍차 언덕: the bots\' orders stand on sites that never rest in act 4, the same on both boards', () => {
  for (const order of ['ew', 'we']) for (const st of STAGES) {
    const orders = GARRISONS[order][st];
    assert.ok(orders.length >= 1, order + ' ' + st);
    for (const [id] of orders) assert.ok(!SPRING_RESTING[order][st].includes(id), order + ' ' + st + ' ' + id + ' can rest');
  }
});

test('4.0.0 봄 잔치 전날: the gathering ground, one part a kind on its road (the flower on the road that does not move), memoised', () => {
  for (const seed of [1, 2, 3, 4, 5, 13, 77]) {
    const g = STORY_ZONES.gathering(seed, 16);
    assert.equal(g.kind, 'gathering');
    assert.ok(Object.isFrozen(g));
    assert.equal(STORY_ZONES.gathering(seed, 16), g, 'memoised');
    assert.deepEqual(g.parts.map(p => p.kind), ['shallows', 'resin', 'flower']);
    const roads = g.parts.map(p => [...new Set(p.spots.map(s => HEAD_ROAD[s.road]))]);
    assert.ok(g.parts.every(p => p.spots.length >= 1), seed + ': a spot a part');
    const moved = movesOf(seed, 16).map(m => m.road);
    assert.deepEqual(roads[0], ['N'], seed + ' shallows');
    assert.deepEqual(roads[1], ['W'], seed + ' resin');
    assert.equal(roads[2].length, 1);
    assert.ok(['E', 'S'].includes(roads[2][0]) && !moved.includes(roads[2][0]), seed + ' flower on ' + roads[2][0] + ', moves ' + moved);
  }
});

// ---- The rules on a hand-made board (tests/natives.test.mjs's arena): a turtle and a stag on road N, a bear for the howl. ----
const ones = Array(CHAPTERS.length).fill(1);
function arena() {
  const c = { data: { MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); }, phase() {} };
  c.s = { t: 0, chapter: 9, mode: 'story', difficulty: 'normal', run: { seenElite: false, seed: 1 }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    barn: { hp: 100, maxHp: 100, x: 0, z: 0 },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null, globalIndex: 1 });
  return c;
}
const tick = (c, n = 1) => { for (let i = 0; i < n; i++) { c.tick++; moveEnemies(c); abilities(c); c.s.t += DT; } };
// Ticks until `done` holds (true), or `seconds` pass (false).
const until = (c, done, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) { tick(c); if (done()) return true; } return false; };
const SHELL = ENEMIES.turtle.ability.shell, FLIP = ENEMIES.turtle.ability.flip, CHARGE = ENEMIES.stag.ability.charge;
const shot = (c, e, amount, dtype = 'phys', by = 'tower') => { const p = payload(c, by, by === 'tower' ? 'sling' : by, null, amount, dtype, false); p.by = by; hit(c, e, p, e.x, e.z); };

test('4.0.0 거북: a quick loss hides it in its shell (hits × guard, poison passes); a leaf trap flips it on its back, bare, taking more', () => {
  const c = arena(), e = spawn(c, 'turtle', 'N', 1, false, 20);
  tick(c, 2);
  e.armor = 0;
  // 12% of its health inside the loss window: into the shell (status 'shell', the guest rule told once), and it stands still.
  shot(c, e, SHELL.lose * e.maxHp * 1.05);
  tick(c);
  assert.equal(e.shelled, true);
  assert.ok(c.events.some(v => v.type === 'status' && v.status === 'shell' && v.on));
  const d = e.d;
  tick(c, 10);
  assert.equal(e.d, d, 'still in its shell');
  const before = e.hp;
  shot(c, e, 100);
  assert.ok(Math.abs((before - e.hp) - 100 * SHELL.guard) < 1e-6, 'a sling hit × guard');
  const poisoned = e.hp;
  shot(c, e, 100, 'poison');
  assert.ok(Math.abs((poisoned - e.hp) - 100) < 1e-6, 'poison passes the shell');
  // A trap's pop flips it: shell gone, on its back for flip.time, every hit × flip.take.
  const flipped = e.hp;
  shot(c, e, 10, 'spring', 'trap');
  assert.equal(e.shelled, false);
  assert.equal(e.flipped, true);
  assert.ok(e.bare > 0);
  assert.ok(Math.abs((flipped - e.hp) - 10 * FLIP.take) < 1e-6, 'the flipping hit takes × flip.take');
  tick(c, Math.round(FLIP.time / DT) + 2);
  assert.equal(e.flipped, false, 'up again after flip.time');
});

test('4.0.0 큰뿔 사슴: horns low (warning and cue), then a run at × pace; a log in the warning fells it (콰당), and honey makes it slip', () => {
  const c = arena(), e = spawn(c, 'stag', 'N', 1, false, 10), m = c.mob.get(e);
  c.events.length = 0;
  tick(c, Math.round(CHARGE.every[0] / DT) + 2);
  assert.equal(e.horns, true, 'warning after every[0] s');
  assert.ok(c.events.some(v => v.type === 'bossAbility' && v.ability === 'horns'));
  const cue = c.events.find(v => v.type === 'bossCue');
  assert.equal(cue.kind, 'charge');
  assert.ok(Math.abs(cue.d1 - cue.d0 - CHARGE.run) < 1e-6);
  tick(c, Math.round(CHARGE.warn / DT) + 1);
  assert.equal(e.charging, true, 'then it runs');
  const from = e.d;
  tick(c, 10);
  assert.ok(e.d - from > 10 * DT * ENEMIES.stag.speed * 2, 'faster than a walk');
  // The next warning (every[0] s after the run ends): a log puts it down.
  assert.ok(until(c, () => !e.charging, 5), 'the run ends');
  const ended = c.s.t;
  assert.ok(until(c, () => e.horns, CHARGE.every[0] + 1));
  assert.ok(Math.abs(c.s.t - ended - CHARGE.every[0]) < 2 * DT, 'every[0] s from the run\'s end');
  c.events.length = 0;
  shot(c, e, 1, 'phys', 'log');
  assert.equal(e.down, true);
  assert.equal(e.horns, false);
  assert.ok(c.events.some(v => v.type === 'bossAbility' && v.ability === 'down'));
  const d = e.d;
  tick(c, 10);
  assert.equal(e.d, d, 'it lies still');
  // A log outside a charge does nothing of the kind.
  tick(c, Math.round(ENEMIES.stag.ability.down.time / DT) + 2);
  assert.equal(e.down, false);
  shot(c, e, 1, 'phys', 'log');
  assert.equal(e.down, false);
  // Honey under it when the run is due: it slips instead.
  m.timer = CHARGE.every[0];
  tick(c);
  assert.equal(e.horns, true);
  c.s.pools.push({ id: 99, x: e.x, z: e.z, r: 3, t: 10, dur: 10 });
  c.events.length = 0;
  tick(c, Math.round(CHARGE.warn / DT) + 1);
  assert.ok(c.events.some(v => v.type === 'bossAbility' && v.ability === 'slip'), 'it slips');
  assert.equal(e.charging, false);
  assert.equal(e.down, true, 'and lies slip.time');
});

test('4.0.0 봄곰: at its first 2부 break it howls once, and every other animal walks × pace for the howl\'s time', () => {
  const howl = BARS.bear.story.howl;
  const c = arena();
  c.rules = { bars: true, deal: true };
  const bear = spawn(c, 'bear', 'S', 1, false, 5), mouse = spawn(c, 'mouse', 'N', 1, false, 5);
  tick(c, 3);
  const d0 = mouse.d;
  tick(c, 30);
  const walk = mouse.d - d0;
  assert.ok(!c.events.some(v => v.type === 'bossAbility' && v.ability === 'howl'), 'no howl before a break');
  bear.phase = 1;
  tick(c);
  assert.equal(c.events.filter(v => v.type === 'bossAbility' && v.ability === 'howl').length, 1);
  const d1 = mouse.d;
  tick(c, 30);
  assert.ok(Math.abs((mouse.d - d1) / walk - howl.pace) < 0.02, 'x' + ((mouse.d - d1) / walk).toFixed(3));
  tick(c, Math.round(howl.time / DT));
  const d2 = mouse.d;
  tick(c, 30);
  assert.ok(Math.abs((mouse.d - d2) / walk - 1) < 0.02, 'back to its walk');
  assert.equal(c.events.filter(v => v.type === 'bossAbility' && v.ability === 'howl').length, 1, 'once a fight');
});

test('4.0.0 풍차 언덕: the act\'s words (cards, advice, tips, the stag\'s lines, the pinwheel, the 봄곰, the festival) are short 해요체', () => {
  assert.equal(SPRING_TEXT.act4, '풍차 언덕엔 바람이 세요 · 굴이 자꾸 이사를 가요');
  assert.equal(SPRING_TEXT.final16, '봄곰이 깼어요 · 숲에서 제일 배고파요!');
  assert.equal(GEAR_LOOKS.pinwheel.toast, '바람개비를 꽂았어요! · 수비대장이 더 빨리 달려요');
  assert.equal(SPRING_TEXT.gear.pinwheel, '이번에 얻은 것 · 바람개비');
  assert.equal(SPRING_TEXT.gearNext.pinwheel, '봄 잔치 전날에 처음 꽂아 봐요');
  assert.equal(GEAR.pinwheel.walk > HERO.speed, true, 'the pinwheel makes him faster');
  const s = { mode: 'story', run: { campaign: 'spring' } };
  assert.equal(enemyName('bear', s, '대왕 곰'), '봄곰');
  assert.equal(enemyName('bear', { mode: 'story', run: {} }, '대왕 곰'), '대왕 곰', '1부 keeps its bear');
  const lines = [SPRING_TEXT.act4, SPRING_TEXT.final16, SPRING_TEXT.gathering, ...SPRING_TEXT.finale, SPRING_TEXT.endlessOpened,
    ...STAGES.map(st => SPRING_TEXT.advice[st]()), ...STAG_TEXT.charge, ...STAG_TEXT.visit, ...STAG_TEXT.slip(ENEMIES.stag.ability), ...STAG_TEXT.firstBreak,
    STAG_TEXT.exit, ...BEAR_HOWL(BARS.bear.story.howl), ...GUEST_RULES.turtle, ENEMY_INTRO.turtle, ENEMY_INTRO.stag, BOSS_GIMMICK.stag(ENEMIES.stag.ability),
    GEAR_LOOKS.pinwheel.toast];
  for (const line of lines) {
    assert.ok(short(line), line);
    assert.ok(!/습니다|합니다|한다\b/.test(line), line);
  }
  for (const st of STAGES) for (const key of ['intro', 'clear']) assert.ok(SPRING_CHAPTERS[st - 1][key].split('. ').length <= 2, st + ' ' + key);
  assert.deepEqual(ENEMY_COUNTERS.turtle, ['hive', 'mirror', 'trap']);
  for (const tip of Object.values(SPRING_WAVES.slice(12).flat().map(w => w.tip).filter(Boolean))) assert.ok(tip.split('. ').length <= 2, tip);
});
