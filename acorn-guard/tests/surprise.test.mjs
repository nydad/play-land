// 3.1.8 의외성: the 겨울 징조 (stage omens), the elite affixes, the ambush and the wanted elite (docs/CONTENT-3.2.md section 7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES, crownable, frostResistOf } from '../src/data/enemies.js';
import { AFFIX, AFFIXES, AMBUSH, OMENS, OMEN_FX, SALT, STAGE_OMEN, SURPRISE_FROM, WANTED, affixesFor, omenOfStage } from '../src/data/omens.js';
import { AUTHORED_STAGES, STORY_STAGES, setOf } from '../src/data/late.js';
import { CRATE, DT, STATUS, WAVE } from '../src/data/constants.js';
import { initWorld, mix } from '../src/sim/world.js';
import { spawn, moveEnemies, reveal, enemyHp, addSlow } from '../src/sim/enemies.js';
import { hit, payload } from '../src/sim/combat.js';
import { baseBounty, cratePurse, deaths, leaks } from '../src/sim/economy.js';
import { omenFx } from '../src/sim/omen.js';
import { ambushAt, crownTags, planAmbush } from '../src/sim/surprise.js';
import { firstGlobal, lastIndex, preview, roadHealth, scheduledGroups, waveCount, waveSpec } from '../src/sim/waves.js';
import { refresh } from '../src/sim/perks.js';
import { practiceSim } from '../src/game/practice.js';
import { chapterBrief, surpriseLines } from '../src/ui/briefing.js';
import { icon } from '../src/ui/icons.js';
import { SURPRISE } from '../src/data/text.js';

const ones = Array(CHAPTERS.length).fill(1);
// A one-road arena on the production map and chapter table: `chapter` picks the omen. The tuning is flat (no wave growth, no pace change)
// so a measured ratio is the rule's own.
function arena(chapter = 12, { seed = 7, chapters = CHAPTERS } = {}) {
  const c = { data: { MAP, WAVES, CHAPTERS: chapters, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0, coinCarry: Object.create(null),
    rain: null, comboT: 0, schedules: new WeakMap(),
    emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: false, seed }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0, honeyCd: 0, rallyCd: 0, logCd: 0 }, perks: { owned: [] }, bosses: [],
    barn: { x: 0, z: 0, hp: 100, maxHp: 100, hitT: null },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, leaks: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null });
  c.phase = () => {};
  return c;
}
const mob = (c, type = 'mouse', { d = 0, elite = false, affix = null, wanted = false, path = 'N' } = {}) =>
  spawn(c, type, path, 1, elite, d, 0, 'scheduled', null, 1, false, 0, 1, false, affix, wanted);
const walk = (c, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) { moveEnemies(c); c.s.t += DT; c.tick++; } };
const strike = (c, e, dmg, by = 'hero', extra = {}) => {
  const hp = e.hp;
  hit(c, e, { ...payload(c, 'hero', 'hero', null, dmg, 'phys', true, by), ...extra }, e.x, e.z);
  return hp - e.hp;
};
const plain = stage => CHAPTERS.map(ch => ch.id === stage ? { ...ch, omen: undefined } : ch);
// A late-stage context to ask the derived rolls of (they read the chapter, the seed and the wave table only).
let shared = null;
function late(chapter, seed) {
  if (!shared) createSim({ seed: 1, practice: true }, c => { shared = c; });
  shared.s.chapter = chapter; shared.s.run.seed = seed; shared.s.mode = 'story'; shared.s.openPaths = ['N', 'E', 'W', 'S'];
  return shared;
}
const waves = c => Array.from({ length: waveCount(c) }, (_, local) => ({ local, index: firstGlobal(c) + local, wave: waveSpec(c, firstGlobal(c) + local) }));
const isBossWave = wave => wave.groups.some(g => ENEMIES[g.enemy].boss);

// ---- 겨울 징조 ----

test('every late stage names one omen, authored so the repeats of a wave set (and neighbours) differ', () => {
  assert.equal(SURPRISE_FROM, AUTHORED_STAGES + 1);
  for (let stage = 1; stage <= STORY_STAGES; stage++) {
    const omen = CHAPTERS[stage - 1].omen;
    if (stage <= AUTHORED_STAGES) assert.equal(omen, undefined, 'stage ' + stage + ' has none');
    else {
      assert.equal(omen, STAGE_OMEN[stage]);
      assert.ok(OMENS[omen] && OMEN_FX[omen], 'stage ' + stage + ' omen ' + omen + ' exists');
      assert.equal(omenOfStage(stage).name, OMENS[omen].name);
    }
  }
  assert.equal(omenOfStage(AUTHORED_STAGES), null);
  const bySet = new Map();
  for (let stage = SURPRISE_FROM; stage < STORY_STAGES; stage++) {
    const key = setOf(stage), seen = bySet.get(key) ?? new Set();
    assert.ok(!seen.has(STAGE_OMEN[stage]), 'stage ' + stage + ' repeats an omen of its wave set ' + key);
    seen.add(STAGE_OMEN[stage]); bySet.set(key, seen);
    assert.notEqual(STAGE_OMEN[stage], STAGE_OMEN[stage + 1], 'stages ' + stage + ' and ' + (stage + 1) + ' differ');
  }
  assert.equal(STAGE_OMEN[STORY_STAGES], 'lastwinter');
  assert.deepEqual(OMENS.lastwinter.rules, ['gale', 'famine']);
  // Silver (stages 13-16) already halves the slows, so the icy road stays out of them.
  for (let stage = 13; stage <= 16; stage++) assert.notEqual(STAGE_OMEN[stage], 'iceroad');
  for (const omen of Object.values(OMENS)) assert.ok(omen.name && omen.line && omen.icon !== 'acorn');
});

test('no omen without a late story stage: stages 1-8, endless and a forest that names none read nothing', () => {
  for (const stage of [1, 5, 8]) assert.equal(omenFx(arena(stage)), null);
  const endless = arena(8); endless.s.mode = 'endless';
  assert.equal(omenFx(endless), null);
  // A run outside the story reads nothing even on a chapter that names an omen.
  const offStory = arena(12); offStory.s.mode = 'endless';
  assert.equal(omenFx(offStory), null);
  assert.equal(omenFx(arena(12, { chapters: plain(12) })), null);
  assert.equal(omenFx(arena(12)).id, 'hoarfrost');
  assert.equal(omenFx(arena(20)).id, 'lastwinter');
});

test('질풍: the animals are 10% faster, a boss is not', () => {
  const run = (stage, type, chapters) => { const c = arena(stage, { chapters }); const e = mob(c, type); walk(c, 3); return e.d; };
  // Stage 10 (질풍) against the same stage without an omen: the same species, tier and tuning.
  const gale = run(10, 'mouse', CHAPTERS), calm = run(10, 'mouse', plain(10));
  assert.ok(Math.abs(gale / calm - OMEN_FX.gale.speed) < 0.01, gale / calm + ' ≠ 1.1');
  assert.equal(OMEN_FX.gale.speed, 1.1);
  assert.equal(run(10, 'boar', CHAPTERS), run(10, 'boar', plain(10)), 'a leader keeps its own pace');
});

test('서릿발: 들쥐 and 개미 wear frost armour, nothing else does', () => {
  const c = arena(12), calm = arena(12, { chapters: plain(12) });
  for (const type of ['mouse', 'ant']) assert.equal(mob(c, type).armor, ENEMIES[type].armor + 3, type);
  for (const type of ['weasel', 'soldierAnt', 'snail', 'boar']) assert.equal(mob(c, type).armor, mob(calm, type).armor, type + ' is as it was');
  assert.equal(mob(calm, 'mouse').armor, 0);
  // The frost armour is real: the same blow does less to it (the armour is taken off, with the physical floor under it).
  const a = arena(12), b = arena(12, { chapters: plain(12) }), ea = mob(a, 'mouse'), eb = mob(b, 'mouse');
  ea.shield = eb.shield = false;
  assert.ok(strike(a, ea, 8) < strike(b, eb, 8), 'armour takes some of every hit');
});

test('굶주림: a leaking animal bites 1.2 times as hard and kills pay 15% more; a leader neither', () => {
  const stage = 14, bite = (type, chapters) => {
    const c = arena(stage, { chapters }), e = mob(c, type);
    e.d = c.paths.get('N').length;
    const before = c.s.barn.hp;
    leaks(c);
    return before - c.s.barn.hp;
  };
  const mouse = bite('mouse', CHAPTERS), calm = bite('mouse', plain(stage));
  assert.ok(Math.abs(mouse / calm - 1.2) < 1e-9, mouse + ' vs ' + calm);
  assert.equal(bite('boar', CHAPTERS), bite('boar', plain(stage)), 'a leader bites what it bit');
  const pay = (type, chapters) => baseBounty(arena(stage, { chapters }), type, 1, false, 1, 0);
  assert.ok(Math.abs(pay('mouse', CHAPTERS) / pay('mouse', plain(stage)) - 1.15) < 1e-9);
  assert.equal(pay('boar', CHAPTERS), pay('boar', plain(stage)));
});

test('얼음 길: slows and freezes are 40% weaker on the animals, not on a leader', () => {
  const stage = 11;
  const slowed = chapters => { const c = arena(stage, { chapters }), e = mob(c, 'mouse'), m = c.mob.get(e); addSlow(m, 0.5, 30); walk(c, 3); return e.d; };
  const free = chapters => { const c = arena(stage, { chapters }), e = mob(c, 'mouse'); walk(c, 3); return e.d; };
  const withOmen = slowed(CHAPTERS) / free(CHAPTERS), without = slowed(plain(stage)) / free(plain(stage));
  // The black tier takes the slow in full: 1 - 0.5 = 0.5 of the pace; the icy road leaves 1 - 0.5 × 0.6 = 0.7.
  assert.ok(Math.abs(without - (1 - 0.5 * frostResistOf('shield'))) < 0.02, without);
  assert.ok(Math.abs(withOmen - (1 - 0.5 * 0.6)) < 0.02, withOmen);
  const freeze = chapters => {
    const c = arena(stage, { chapters }), e = mob(c, 'mouse');
    e.shield = false;
    hit(c, e, { ...payload(c, 'hero', 'hero', null, 1, 'phys', true, 'hero'), freeze: 2 }, e.x, e.z);
    return e.frozen;
  };
  assert.ok(Math.abs(freeze(CHAPTERS) / freeze(plain(stage)) - 0.6) < 1e-9);
});

test('밤: a tower sees 10% less and the hero startles hidden animals twice as far', () => {
  const stage = 13;
  const revealed = chapters => {
    const c = arena(stage, { chapters }), e = mob(c, 'mole', { d: 5 });
    e.hidden = true;
    c.s.hero.x = e.x + 7.5; c.s.hero.z = e.z;
    c.grid.clear(); c.grid.add(e);
    reveal(c);
    return e.revealed;
  };
  assert.equal(revealed(CHAPTERS), true, 'seven and a half metres: inside the doubled circle');
  assert.equal(revealed(plain(stage)), false, 'and outside the ordinary one');
  assert.equal(OMEN_FX.night.range, 0.9);
  // The sight line is cut where the tower acts (combat.js multiplies t.range for the tick): said in the source, so the two numbers cannot drift apart.
  const combat = readFileSync(new URL('../src/sim/combat.js', import.meta.url), 'utf8');
  assert.match(combat, /omenFx\(c\)\?\.range/);
});

test('풍년: kills pay 25% more and the animals (not a leader) have 10% more health', () => {
  const stage = 9;
  const hp = (type, chapters) => { const c = arena(stage, { chapters }); return enemyHp(c, type, 'N', 1, false, null); };
  assert.ok(Math.abs(hp('weasel', CHAPTERS) / hp('weasel', plain(stage)) - 1.1) < 1e-9);
  assert.equal(hp('boar', CHAPTERS), hp('boar', plain(stage)));
  const pay = chapters => baseBounty(arena(stage, { chapters }), 'weasel', 1, false, 1, 0);
  assert.ok(Math.abs(pay(CHAPTERS) / pay(plain(stage)) - 1.25) < 1e-9);
  // The forecast prices the same health: roadHealth reads enemyHp.
  const c = arena(stage), calm = arena(stage, { chapters: plain(stage) });
  const groups = [{ enemy: 'weasel', count: 4, path: 'N', interval: 1, delay: 0, elite: false }];
  assert.ok(roadHealth(c, 1, groups).N > roadHealth(calm, 1, groups).N);
});

test('마지막 겨울 is 질풍 and 굶주림 together', () => {
  assert.equal(OMEN_FX.lastwinter.speed, 1.1);
  assert.equal(OMEN_FX.lastwinter.bite, 1.2);
  assert.equal(OMEN_FX.lastwinter.coin, 1.15);
  assert.equal(OMEN_FX.lastwinter.hp, 1);
  const c = arena(20), calm = arena(20, { chapters: plain(20) });
  const e = mob(c, 'mouse'), f = mob(calm, 'mouse');
  walk(c, 2); walk(calm, 2);
  assert.ok(Math.abs(e.d / f.d - 1.1) < 0.01);
});

// ---- 정예 특성 ----

test('an affix is only ever given a species that can wear it', () => {
  assert.deepEqual(AFFIX.order, ['heal', 'dash', 'split', 'barrier', 'burrow']);
  assert.deepEqual(affixesFor('boar'), [], 'a boss wears none');
  assert.ok(!affixesFor('crow').includes('split') && !affixesFor('crow').includes('burrow'), 'a flier does not dig or leave a litter');
  assert.ok(!affixesFor('glider').includes('burrow'));
  assert.ok(!affixesFor('caterpillar').includes('split'), 'a caterpillar already turns into butterflies');
  assert.ok(!affixesFor('mole').includes('burrow'), 'a mole already digs');
  assert.ok(!affixesFor('ladybug').includes('heal'), 'a ladybug already heals');
  assert.deepEqual(affixesFor('weasel'), AFFIX.order);
  for (const row of Object.values(AFFIXES)) {
    assert.ok(row.name && row.line && row.answer && row.glyph && Number.isInteger(row.color), row.name);
    assert.ok(icon(row.icon) !== icon('acorn'), row.name + ' has its own icon');
  }
  assert.equal(new Set(Object.values(AFFIXES).map(a => a.color)).size, 5, 'five colours');
});

test('affixes and the wanted ring are derived: the same wave plan gives the same tags, about half the crowns wear an affix', () => {
  const plan = [[0, 0], [1, 2]];
  let worn = 0, total = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const c = late(12, seed), index = firstGlobal(c) + 1;
    const once = crownTags(c, index, plan), twice = crownTags(c, index, plan);
    assert.deepEqual(once, twice);
    if (ambushAt(c, index)) continue; // an ambushed wave has no affix at all (its own test below)
    for (const tag of once) { total++; if (tag.affix) worn++; assert.ok(!tag.affix || AFFIXES[tag.affix]); }
  }
  assert.ok(worn / total > 0.38 && worn / total < 0.62, 'about one crown in two: ' + (worn / total).toFixed(2));
  // Never in the first wave of a stage: its crowns are plain (the wanted ring is waves 3 and 5 only).
  for (let seed = 1; seed <= 100; seed++) {
    const c = late(12, seed);
    assert.ok(crownTags(c, firstGlobal(c), plan).every(tag => tag.affix === null && !tag.wanted), 'the opening wave of seed ' + seed);
  }
  // Each tag is a pure function of (seed, wave, crown): a different seed or wave changes the picture, and no random draw is made.
  const c = late(12, 5), before = c.rng;
  crownTags(c, firstGlobal(c) + 1, plan); assert.equal(c.rng, before, 'the run stream is untouched');
  const sets = new Set();
  for (let seed = 1; seed <= 40; seed++) sets.add(JSON.stringify(crownTags(late(12, seed), firstGlobal(late(12, seed)) + 1, plan)));
  assert.ok(sets.size > 4);
  assert.equal(crownTags(late(8, 5), 40, plan), null, 'stage 8 has none');
  assert.equal(crownTags(late(12, 5), 70, []), null, 'no crowns, nothing to tag');
  const endless = late(12, 5); endless.s.mode = 'endless';
  assert.equal(crownTags(endless, 70, plan), null);
  late(12, 1);
});

test('a scheduled crown carries its affix and wanted ring, and the forecast rows say so', () => {
  let found = 0;
  for (let seed = 1; seed <= 60 && found < 3; seed++) {
    const c = late(12, seed);
    for (const { local, index, wave } of waves(c)) {
      if (isBossWave(wave) || wave.crunch) continue;
      // Two crowns on groups that may be crowned (not a swarm, an event animal or an elite file) and may wear an affix.
      const eligible = [];
      wave.groups.forEach((g, gi) => { if (!g.elite && crownable(g.enemy) && affixesFor(g.enemy).length) eligible.push([gi, 0]); });
      const plan = eligible.slice(0, 2);
      if (plan.length < 2) continue;
      const tags = crownTags(c, index, plan);
      const { schedule } = scheduledGroups(c, wave.groups, local, null, null, plan);
      plan.forEach(([gi, j], k) => {
        const slot = schedule.find(x => x.g === gi && x.j === j);
        assert.equal(slot.elite, true);
        assert.equal(slot.affix, tags[k].affix ?? undefined);
        assert.equal(slot.wanted, tags[k].wanted || undefined);
      });
      assert.equal(schedule.filter(x => x.affix).length, tags.filter(t => t.affix).length);
      assert.equal(schedule.filter(x => x.wanted).length, tags.filter(t => t.wanted).length);
      // Not a crown: no tag at all (the slot object keeps its shape).
      assert.ok(schedule.filter(x => !x.elite).every(x => !('affix' in x) && !('wanted' in x)));
      // The forecast: the same tags on their road's row, set only when there are some.
      const w = c.s.wave = { latest: 0, next: index, nextMod: null, nextChampions: plan, nextSurge: null, preview: [], running: [] };
      preview(c);
      const affixes = w.preview.flatMap(r => r.affixes ?? []).sort(), told = tags.filter(t => t.affix).map(t => t.affix).sort();
      assert.deepEqual(affixes, told);
      assert.equal(w.preview.filter(r => r.wanted).length, tags.some(t => t.wanted) ? 1 : 0);
      for (const row of w.preview) { if (!row.affixes) assert.ok(!('affixes' in row)); if (!row.wanted) assert.ok(!('wanted' in row)); }
      found++;
    }
  }
  assert.ok(found >= 3);
});

test('a plain body carries no affix field, a crowned one carries exactly its own', () => {
  const c = arena(12);
  const plainOne = mob(c, 'mouse'), crown = mob(c, 'snail', { elite: true, affix: 'barrier' }), bounty = mob(c, 'beetle', { elite: true, wanted: true });
  assert.ok(!('affix' in plainOne) && !('wanted' in plainOne));
  assert.equal(crown.affix, 'barrier'); assert.ok(!('wanted' in crown));
  assert.equal(bounty.wanted, true); assert.ok(!('affix' in bounty));
  const spawns = c.events.filter(e => e.type === 'spawn');
  assert.ok(!('affix' in spawns[0]) && spawns[1].affix === 'barrier' && spawns[2].wanted === true);
});

test('질주 runs 1.3 times as fast', () => {
  const c = arena(10), a = mob(c, 'snail', { elite: true, affix: 'dash' }), b = mob(c, 'snail', { elite: true });
  walk(c, 3);
  assert.ok(Math.abs(a.d / b.d - AFFIXES.dash.speed) < 0.01, a.d / b.d + '');
});

test('치유 후광 mends wounded friends within 3 m, a plain elite does not', () => {
  const heal = affix => {
    const c = arena(10), healer = mob(c, 'weasel', { elite: true, affix, d: 10 }), friend = mob(c, 'snail', { d: 10 });
    friend.hp = friend.maxHp * 0.5;
    const hurt = friend.hp;
    walk(c, 1);
    return { gained: friend.hp - hurt, max: friend.maxHp, healer };
  };
  const mended = heal('heal'), none = heal(null);
  assert.ok(mended.gained > mended.max * AFFIXES.heal.heal * 0.8, 'about 4% of its health a second: ' + mended.gained / mended.max);
  assert.equal(none.gained, 0);
  // Out of reach: nothing.
  const c = arena(10), healer = mob(c, 'weasel', { elite: true, affix: 'heal', d: 10 }), far = mob(c, 'snail', { d: 10 + AFFIXES.heal.radius + 14 });
  far.hp = far.maxHp * 0.5; const hp = far.hp; walk(c, 1);
  assert.equal(far.hp, hp);
});

// 3.1.9: the litter needs room on the field like every other body (stage-check read 302 animals when a crowned split fell in a crowd).
test('분열 in a crowd: the children only fill the room the field has, never above the field limit', () => {
  for (const [others, children] of [[10, AFFIXES.split.children], [WAVE.fieldLimit - 3, 2], [WAVE.fieldLimit - 2, 1], [WAVE.fieldLimit - 1, 0]]) {
    const c = arena(10), e = mob(c, 'snail', { elite: true, affix: 'split', d: 12 });
    for (let i = 0; i < others; i++) mob(c, 'mouse', { d: 2 });
    const before = c.s.enemies.length;
    e.hp = 0; c.deaths.push(e);
    deaths(c);
    const room = Math.max(0, WAVE.fieldLimit - (before - 1));
    assert.equal(c.s.enemies.filter(x => x.hp > 0).length - others, Math.min(children, room), 'with ' + others + ' others out');
    assert.ok(c.s.enemies.length <= WAVE.fieldLimit);
  }
});

test('분열: when it falls three small animals leave it where it stood', () => {
  const c = arena(10), e = mob(c, 'snail', { elite: true, affix: 'split', d: 12 });
  c.events.length = 0;
  e.hp = 0; c.deaths.push(e);
  deaths(c);
  const born = c.s.enemies.filter(x => x.hp > 0);
  assert.equal(born.length, 3);
  assert.equal(AFFIXES.split.child, 'mouse');
  assert.ok(born.every(x => x.type === AFFIXES.split.child && !x.elite && !x.affix && Math.abs(x.d - 12) < 1e-9));
  assert.equal(c.events.filter(x => x.type === 'split').length, 1);
  assert.ok(c.events.filter(x => x.type === 'spawn').every(x => x.origin === 'split'));
  // A plain elite leaves nothing; a bare crown with a different affix neither.
  const other = arena(10), p = mob(other, 'snail', { elite: true, affix: 'dash', d: 12 });
  p.hp = 0; other.deaths.push(p); deaths(other);
  assert.equal(other.s.enemies.filter(x => x.hp > 0).length, 0);
});

test('방벽: the first four hits do half, a venom tick is no hit', () => {
  const c = arena(10), e = mob(c, 'snail', { elite: true, affix: 'barrier' }), p = mob(c, 'snail', { elite: true });
  e.shield = p.shield = false; e.armor = p.armor = 0;
  const first = [0, 1, 2, 3, 4].map(() => strike(c, e, 10)), base = strike(c, p, 10);
  assert.ok(base > 0);
  for (let i = 0; i < AFFIXES.barrier.hits; i++) assert.ok(Math.abs(first[i] / base - AFFIXES.barrier.take) < 1e-9, 'hit ' + (i + 1) + ': ' + first[i] / base);
  assert.ok(Math.abs(first[4] / base - 1) < 1e-9, 'the fifth is whole');
  const d = arena(10), v = mob(d, 'snail', { elite: true, affix: 'barrier' });
  v.shield = false; v.armor = 0;
  const dots = [strike(d, v, 10, 'dot'), strike(d, v, 10, 'dot')];
  assert.equal(dots[0], dots[1]);
  assert.equal(d.mob.get(v).barrier, AFFIXES.barrier.hits, 'a tick leaves the steel whole');
  assert.ok(Math.abs(strike(d, v, 10) / dots[0] - AFFIXES.barrier.take) < 1e-9, 'and the next hit still does half');
});

test('굴파기: it ducks under and peeks on the moles\' beat', () => {
  const c = arena(10), e = mob(c, 'snail', { elite: true, affix: 'burrow' }), still = mob(c, 'snail', { elite: true });
  const cycle = AFFIXES.burrow.dig + AFFIXES.burrow.peek;
  c.s.t = 0.5; moveEnemies(c);
  assert.equal(e.hidden, true); assert.equal(still.hidden, false);
  c.s.t = AFFIXES.burrow.dig + 0.2; moveEnemies(c);
  assert.equal(e.hidden, false, 'peeking');
  c.s.t = cycle + 0.5; moveEnemies(c);
  assert.equal(e.hidden, true, 'and under again');
  assert.ok(c.events.some(x => x.type === 'status' && x.status === 'burrow'));
});

// ---- 매복 ----

test('an ambush never comes in stage 1-8, endless, the first wave or the finale, a boss or crunch wave, or right after another', () => {
  let total = 0, eligible = 0, ambushes = 0;
  for (let stage = 1; stage <= STORY_STAGES; stage++) for (let seed = 1; seed <= 60; seed++) {
    const c = late(stage, seed * 977);
    let previous = false;
    for (const { local, index, wave } of waves(c)) {
      const yes = ambushAt(c, index);
      if (stage < SURPRISE_FROM) assert.equal(yes, false, 'stage ' + stage);
      if (yes) {
        ambushes++;
        assert.ok(local >= 1 && local < lastIndex(c), 'not the first wave or the finale');
        assert.ok(!isBossWave(wave) && !wave.crunch, 'not a boss or crunch wave');
        assert.equal(previous, false, 'never two in a row');
      }
      if (stage >= SURPRISE_FROM && local >= 1 && local < lastIndex(c) && !isBossWave(wave) && !wave.crunch) eligible++;
      previous = yes; total++;
    }
  }
  assert.ok(ambushes > 0);
  const share = ambushes / eligible;
  assert.ok(share > 0.27 && share < 0.4, 'about one ordinary wave in three: ' + share.toFixed(3));
  const endless = late(12, 3); endless.s.mode = 'endless';
  assert.equal(ambushAt(endless, 70), false);
  const c = late(12, 3); assert.equal(ambushAt(c, firstGlobal(c) + 2), ambushAt(c, firstGlobal(c) + 2), 'a pure function');
  late(12, 1);
});

// The first late wave (stage `stage`) of a seed that is ambushed, with the schedule the spawner would play.
function ambushed(stage = 12) {
  for (let seed = 1; seed < 200; seed++) {
    const c = late(stage, seed);
    for (const { local, index, wave } of waves(c)) {
      if (!ambushAt(c, index)) continue;
      const groups = wave.groups, { schedule } = scheduledGroups(c, groups, local, null, null, []);
      const copy = schedule.map(s => ({ ...s })), plan = planAmbush(c, index, groups, null, schedule);
      if (plan) return { c, index, wave, before: copy, after: schedule, plan, seed };
    }
  }
  throw Error('no ambush found');
}

test('the ambush takes its bodies out of the schedule: the same count, one staple species, the quietest road, 40-60% in', () => {
  const { c, index, wave, before, after, plan } = ambushed();
  assert.equal(after.length, before.length, 'the number of bodies does not change');
  const moved = after.filter(s => s.origin === 'ambush');
  assert.equal(moved.length, plan.count);
  assert.ok(plan.count >= AMBUSH.minCount && plan.count <= AMBUSH.maxCount);
  assert.equal(before.length - after.filter(s => s.origin !== 'ambush').length, plan.count, 'those bodies left their old places');
  assert.ok(moved.every(s => s.path === plan.path && s.enemy === plan.enemy && !s.elite && !s.plated));
  assert.ok(!c.paths.get(plan.path).air && c.mouthIds.has(plan.path), 'a ground road with a burrow');
  // The quietest road: the least scheduled health among the open ground roads.
  const price = s => enemyHp(c, s.enemy, s.path, index, s.elite, null, s.hpScale);
  const hp = {};
  for (const s of before) hp[s.path] = (hp[s.path] ?? 0) + price(s);
  const ground = c.s.openPaths.filter(id => !c.paths.get(id).air).sort();
  const quiet = ground.reduce((best, id) => (hp[id] ?? 0) < (hp[best] ?? 0) ? id : best, ground[0]);
  assert.equal(plan.path, quiet);
  // A tenth of the wave or so: about AMBUSH.hp of its health (never more than the staple's late bodies allow).
  const total = before.reduce((n, s) => n + price(s), 0), took = moved.reduce((n, s) => n + price(s), 0);
  assert.ok((took >= AMBUSH.hp * total * 0.9 || plan.count === AMBUSH.minCount) && took < AMBUSH.hp * total * 2.2, 'a modest burst: ' + (took / total).toFixed(3));
  const span = Math.max(...before.map(s => s.at));
  assert.ok(plan.at >= AMBUSH.min - 1e-9, 'no sooner than ' + AMBUSH.min + ' s');
  assert.ok(plan.at <= Math.max(AMBUSH.min, span * AMBUSH.to) + 1e-9 && plan.at >= Math.max(AMBUSH.min, span * AMBUSH.from) - 1e-9, 'between 40% and 60% of the schedule');
  assert.ok(Math.abs(plan.warnAt - (plan.at - AMBUSH.warn)) < 1e-9 && plan.warnAt >= 3 - 1e-9, 'at least three seconds of telegraph');
  const times = moved.map(s => s.at);
  assert.ok(times.every((t, i) => !i || Math.abs(t - times[i - 1] - AMBUSH.gap) < 1e-9), 'spaced AMBUSH.gap apart');
  // A fixed seed and wave give the same plan again.
  const again = ambushed();
  assert.equal(JSON.stringify([plan.path, plan.at, plan.count, plan.enemy]), JSON.stringify([again.plan.path, again.plan.at, again.plan.count, again.plan.enemy]));
});

test('a wave that is not ambushed has its schedule left alone', () => {
  const c = late(12, 1);
  for (const { local, index, wave } of waves(c)) {
    if (ambushAt(c, index)) continue;
    const { schedule } = scheduledGroups(c, wave.groups, local, null, null, []), copy = JSON.stringify(schedule);
    assert.equal(planAmbush(c, index, wave.groups, null, schedule), null);
    assert.equal(JSON.stringify(schedule), copy);
  }
});

// Plays `seconds` of a late wave on a practice board and keeps every event (the sim's drained batches), reading the stage from its first wave.
// `collect` returns true to stop (the batch it is in is still read to its end).
// `chunk` ticks a step: events are stamped at the end of their chunk, so a test that compares two runs' timings to the tick passes 1.
function play(sim, seconds, collect, chunk = 6) {
  for (let i = 0; i < Math.round(seconds / DT); i += chunk) {
    sim.state.barn.hp = sim.state.barn.maxHp;
    if (sim.state.perks.offer) sim.cmd({ type: 'pickPerk', offerId: sim.state.perks.offer.id, index: 0 });
    sim.step(chunk * DT);
    let stop = false;
    for (const e of sim.drainEvents()) stop = collect(e, sim.state) === true || stop;
    if (stop) return;
  }
}
function firstAmbushRun(stage, chunk = 6) {
  for (let seed = 1; seed < 12; seed++) {
    const sim = practiceSim(stage, { seed, skill: 'normal', manualUpgrade: true, nearTowers: true, holdIntro: true, data: { jackpots: true } });
    sim.cmd({ type: 'skipIntro' });
    const log = [];
    let t0 = null, burst = 0;
    // Stops a few seconds into the burst, while the ambushed wave is still the latest wave started (a retry restarts it).
    play(sim, 400, (e, s) => {
      if (e.type === 'waveStart') t0 = s.t;
      if (['ambushWarn', 'ambush', 'waveStart', 'waveSpawned'].includes(e.type) || (e.type === 'spawn' && e.origin === 'ambush')) log.push({ ...e, at: +(s.t - t0).toFixed(2) });
      if (e.type === 'spawn' && e.origin === 'ambush') burst++;
      return burst >= 2;
    }, chunk);
    if (log.some(x => x.type === 'ambushWarn')) return { sim, seed, log };
  }
  throw Error('no ambush played');
}

test('the ambush is telegraphed four seconds ahead and then the burst leaves that burrow', () => {
  const { log } = firstAmbushRun(12);
  const warn = log.find(e => e.type === 'ambushWarn'), burst = log.find(e => e.type === 'ambush'), spawns = log.filter(e => e.type === 'spawn' && e.origin === 'ambush');
  assert.ok(warn && burst && spawns.length >= 2);
  assert.equal(warn.pathId, burst.pathId);
  assert.equal(warn.count, burst.count);
  assert.ok(Math.abs(warn.in - AMBUSH.warn) < 0.05, 'told ' + warn.in + ' s ahead');
  assert.ok(burst.at - warn.at >= AMBUSH.warn - 0.3 && burst.at - warn.at <= AMBUSH.warn + 0.3, 'the burst is ' + (burst.at - warn.at) + ' s after');
  assert.ok(spawns.every(s => s.pathId === warn.pathId && s.at >= burst.at - 0.05), 'out of the named burrow, not before');
  assert.ok(spawns.length <= warn.count, 'the burst is a file of the bodies the warning names');
  assert.ok(warn.at >= 3, 'never in the first seconds of the wave');
});

test('a retry replays the same ambush: the same road, the same count, the same second', () => {
  const stage = 12;
  // One tick a step: with six-tick chunks the two runs' wave starts can sit at different phases of a chunk and read 0.1 s apart (the sim itself replays to the tick).
  const { sim, log } = firstAmbushRun(stage, 1);
  const wave = log.find(e => e.type === 'ambushWarn').wave;
  const strip = rows => rows.filter(e => ['ambushWarn', 'ambush'].includes(e.type)).map(e => ({ type: e.type, wave: e.wave, pathId: e.pathId, count: e.count, enemy: e.enemy, at: e.at }));
  // The run played past the ambushed wave's start; lose it and play the wave again from its checkpoint.
  sim.state.phase = 'lost';
  assert.deepEqual(sim.cmd({ type: 'retry', from: 'wave' }), { ok: true });
  const again = [];
  let t0 = null;
  sim.state.barn.hp = sim.state.barn.maxHp;
  play(sim, 300, (e, s) => {
    if (e.type === 'waveStart') t0 = s.t;
    if (['ambushWarn', 'ambush'].includes(e.type) && t0 !== null) again.push({ ...e, at: +(s.t - t0).toFixed(2) });
  }, 1);
  const first = strip(log).filter(e => e.wave === wave), second = strip(again).filter(e => e.wave === wave);
  assert.ok(first.length === 2 && second.length >= 2, 'both runs saw it');
  assert.deepEqual(second.slice(0, 2), first);
});

test('two sims of one seed play the same late stage event for event (the derived rolls draw nothing from the run stream)', () => {
  const run = () => {
    const sim = practiceSim(10, { seed: 4, skill: 'normal', manualUpgrade: true, nearTowers: true, holdIntro: true, data: { jackpots: true } });
    sim.cmd({ type: 'skipIntro' });
    const rows = [];
    play(sim, 90, e => { if (['spawn', 'ambushWarn', 'ambush', 'kill', 'leak', 'split'].includes(e.type)) rows.push(e.type + (e.affix ?? '') + (e.wanted ? 'w' : '') + (e.id ?? '') + (e.pathId ?? '')); });
    return rows.join(',');
  };
  assert.equal(run(), run());
});

// Never two new events in one wave (docs/CONTENT-3.2.md section 7): the ambush, the wanted ring and an affix crown never share a wave, and
// the wanted crown wears no affix, so every surprise is one clear thing the player can read.
test('an ambushed wave has no affix crown', () => {
  const plan = [[0, 0], [1, 1], [2, 0], [0, 1]];
  let ambushed = 0, quiet = 0;
  for (let stage = SURPRISE_FROM; stage <= STORY_STAGES; stage++) for (let seed = 1; seed <= 25; seed++) {
    const c = late(stage, seed * 17);
    for (const { local, index } of waves(c)) {
      const tags = crownTags(c, index, plan);
      if (ambushAt(c, index)) { ambushed++; assert.ok(tags.every(t => t.affix === null && !t.wanted), 'stage ' + stage + ' wave ' + (local + 1)); }
      else if (tags.some(t => t.affix)) quiet++;
    }
  }
  assert.ok(ambushed > 100, 'there are ambushed waves to look at: ' + ambushed);
  assert.ok(quiet > 100, 'and quiet waves still have affix crowns: ' + quiet);
  late(12, 1);
});

test('a wave with a wanted crown has no affix crown at all (one new event per wave)', () => {
  const plan = [[0, 0], [1, 1], [2, 0], [0, 1], [1, 0]];
  let wantedWaves = 0, wouldWear = 0;
  for (let stage = SURPRISE_FROM; stage <= STORY_STAGES; stage++) for (let seed = 1; seed <= 25; seed++) {
    const c = late(stage, seed * 29);
    for (const { local, index, wave } of waves(c)) {
      const tags = crownTags(c, index, plan), wanted = tags.filter(t => t.wanted);
      if (!wanted.length) continue;
      wantedWaves++;
      assert.equal(wanted.length, 1);
      assert.ok(tags.every(t => t.affix === null), 'stage ' + stage + ' wave ' + (local + 1) + ': no crown of a wanted wave wears an affix');
      // Not vacuous: without the wanted ring the same hash would have dressed some of these crowns (the gate is what keeps them plain).
      plan.forEach(([gi, j]) => {
        if (local > 0 && affixesFor(wave.groups[gi]?.enemy).length && mix(c.s.run.seed, index, SALT.affix + (gi * 512 + j) * 7) < AFFIX.share) wouldWear++;
      });
    }
  }
  assert.ok(wantedWaves > 100, 'wanted waves: ' + wantedWaves);
  assert.ok(wouldWear > 50, 'crowns the affix roll would have taken: ' + wouldWear);
  // And a quiet wave without a wanted crown still has them (the other test above counts those).
  let dressed = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const c = late(12, seed * 29);
    for (const { local, index } of waves(c)) if (local > 0 && !WANTED.waves.includes(local + 1) && !ambushAt(c, index)) dressed += crownTags(c, index, plan).filter(t => t.affix).length;
  }
  assert.ok(dressed > 0, 'quiet waves keep their affix crowns: ' + dressed);
  late(12, 1);
});

// ---- 현상수배 ----

test('a wanted elite is one planned crown of waves 3 and 5 of a late stage, never in an ambushed wave', () => {
  const plan = [[0, 0], [1, 1], [2, 0]];
  let seen = 0;
  for (let stage = SURPRISE_FROM; stage <= STORY_STAGES; stage++) for (let seed = 1; seed <= 25; seed++) {
    const c = late(stage, seed * 31);
    for (const { local, index } of waves(c)) {
      const tags = crownTags(c, index, plan), wanted = tags.filter(t => t.wanted).length;
      if (WANTED.waves.includes(local + 1) && !ambushAt(c, index)) { assert.equal(wanted, 1, 'stage ' + stage + ' wave ' + (local + 1)); seen++; }
      else assert.equal(wanted, 0, 'stage ' + stage + ' wave ' + (local + 1));
      if (ambushAt(c, index)) assert.equal(wanted, 0, 'never two events in one wave');
      assert.deepEqual(tags, crownTags(c, index, plan), 'derived, so the same');
    }
  }
  assert.ok(seen > 100);
  assert.deepEqual([...WANTED.waves], [3, 5]);
  assert.equal(crownTags(late(8, 3), 45, plan), null);
  late(12, 1);
});

test('a wanted elite felled before 75% of its road pays an acorn rain and readies the skills; past it, the ring just goes out', () => {
  const c = arena(12), e = mob(c, 'beetle', { elite: true, wanted: true }), m = c.mob.get(e), length = c.paths.get('N').length;
  c.s.hero.honeyCd = 5; c.s.hero.rallyCd = 12; c.s.hero.logCd = 3;
  assert.equal(m.wanted, WANTED.escape * length);
  e.d = length * 0.5; e.hp = 0; c.deaths.push(e);
  c.events.length = 0;
  deaths(c);
  const payout = c.events.find(x => x.type === 'wantedKill');
  assert.ok(payout, 'paid');
  assert.equal(payout.amount, Math.max(1, Math.round(cratePurse(c, 1) * WANTED.purse)), 'a function of the wave and the stage');
  assert.ok(c.rain && c.rain.remaining + 1 >= 0, 'a rain begins');
  assert.deepEqual([c.s.hero.honeyCd, c.s.hero.rallyCd, c.s.hero.logCd], [0, 0, 0], 'every skill is ready');
  // Past the escape distance: told once, no bounty.
  const d = arena(12), late1 = mob(d, 'beetle', { elite: true, wanted: true });
  late1.d = d.paths.get('N').length * 0.76;
  moveEnemies(d);
  assert.equal(late1.wanted, false);
  assert.equal(d.events.filter(x => x.type === 'wantedLost').length, 1);
  moveEnemies(d);
  assert.equal(d.events.filter(x => x.type === 'wantedLost').length, 1, 'told once');
  late1.hp = 0; d.deaths.push(late1); d.events.length = 0;
  deaths(d);
  assert.equal(d.events.filter(x => x.type === 'wantedKill').length, 0);
  assert.equal(d.rain, null);
  // The payout has no slot roll: the amount is the same whatever the run stream says.
  const a = arena(12), b = arena(12);
  b.rng = 12345;
  for (const x of [a, b]) { const w = mob(x, 'beetle', { elite: true, wanted: true }); w.hp = 0; x.deaths.push(w); x.events.length = 0; deaths(x); }
  assert.equal(a.events.find(x => x.type === 'wantedKill').amount, b.events.find(x => x.type === 'wantedKill').amount);
});

test('a wanted body is a real spawned crown in a real late wave', () => {
  let wanted = null;
  for (let seed = 1; seed < 12 && !wanted; seed++) {
    const sim = practiceSim(10, { seed, skill: 'normal', manualUpgrade: true, nearTowers: true, holdIntro: true, data: { jackpots: true } });
    sim.cmd({ type: 'skipIntro' });
    play(sim, 200, (e, s) => { if (!wanted && e.type === 'spawn' && e.wanted) wanted = { e, wave: s.wave.latest, local: s.wave.latestIndex }; });
  }
  assert.ok(wanted, 'one appears');
  assert.ok(wanted.e.elite && !wanted.e.boss);
  assert.ok(WANTED.waves.includes(wanted.local + 1), 'in wave 3 or 5');
});

// ---- Saves, text and the rest ----

test('nothing new is saved: a late checkpoint has no omen, affix, ambush or wanted field and loads', () => {
  assert.equal(RULES_VERSION, 14);
  const sim = practiceSim(12, { seed: 5 });
  sim.cmd({ type: 'skipIntro' });
  play(sim, 60, () => {});
  const save = JSON.parse(JSON.stringify(sim.save()));
  const text = JSON.stringify(save);
  for (const word of ['ambush', 'affix', 'wanted', 'omen', 'surprise']) assert.ok(!text.includes(word), word + ' in the save');
  assert.equal(save.rules, 14);
  const again = createSim({ save });
  assert.equal(again.state.chapter, 12);
  assert.ok(again.state.wave.preview.length > 0);
  // The omen is read from the chapter table, so a reload applies it again with nothing to restore.
  again.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 60 / DT; i += 6) again.step(6 * DT);
  assert.ok(again.state.enemies.length >= 0);
});

test('the briefing says the stage\'s omen, and the first late stage says what else can surprise', () => {
  for (let stage = 1; stage <= STORY_STAGES; stage++) {
    const brief = chapterBrief(stage);
    if (stage <= AUTHORED_STAGES) assert.equal(brief.omen, null, 'stage ' + stage);
    else {
      assert.equal(brief.omen.id, STAGE_OMEN[stage]);
      assert.ok(brief.omen.line.length > 6);
    }
    assert.equal(brief.surprises.length, stage === SURPRISE_FROM ? 3 : 0, 'stage ' + stage);
  }
  const lines = surpriseLines(SURPRISE_FROM).map(l => l.text);
  assert.ok(lines[0].includes('정예 특성') && AFFIX.order.every(id => lines[0].includes(AFFIXES[id].name)));
  assert.ok(lines[1].includes('매복') && lines[1].includes(String(AMBUSH.warn) + '초'));
  assert.ok(lines[2].includes('현상수배') && lines[2].includes('75%') && lines[2].includes('3·5번째'));
  for (const id of ['omenGale', 'omenFrost', 'omenFamine', 'omenIce', 'omenNight', 'omenHarvest', 'omenLast', 'ambush', 'wanted'])
    assert.ok(icon(id) !== icon('acorn'), id + ' has an icon');
  assert.equal(SURPRISE.affixNotice(AFFIXES.heal)[0], '치유 후광 정예예요!');
  assert.ok(SURPRISE.ambush('동쪽', '검은 달팽이', 7, 4)[0].startsWith('동쪽 굴에서 기습'));
});

test('every salt is distinct and every surprise stays out of the run stream (no c.rng in the derived code)', () => {
  assert.equal(new Set(Object.values(SALT)).size, Object.keys(SALT).length);
  // (comments cut out: they say "never c.rng")
  const source = readFileSync(new URL('../src/sim/surprise.js', import.meta.url), 'utf8').split('\n').map(line => line.replace(/\/\/.*$/, '')).join('\n');
  assert.ok(!/\brandom\(/.test(source) && !/c\.rng/.test(source), 'surprise.js draws nothing from the run');
  assert.ok(mix(1, 2, SALT.affix) !== mix(1, 2, SALT.kind));
});

// The UI says each surprise once per run through one set of keys: an affix's announcement uses the affix id, so the litter toast of a split
// elite needs a key of its own (with 'split' it could never fire, the affix being announced first).
test('the first-time keys of the surprise notices never collide (the split litter toast can fire after the split affix is announced)', () => {
  const ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8');
  const litter = /case 'split':if\(!surprisesSaid\.has\('([^']+)'\)\) \{surprisesSaid\.add\('\1'\)/.exec(ui)?.[1];
  assert.ok(litter, 'the litter toast is guarded by one key');
  assert.ok(!(litter in AFFIXES) && litter !== 'wanted', 'a key apart from every affix id and the wanted notice: ' + litter);
  assert.ok(SURPRISE.split[0] && SURPRISE.split[1]);
});
