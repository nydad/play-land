// 3.1.7 the four late leaders (docs/CONTENT-3.2.md section 6): 개미왕 antking, 서리 여우 frostfox, 수리부엉이 owl, 고슴도치 대왕 hedgeking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { ENEMIES } from '../src/data/enemies.js';
import { BOSS_GIMMICK, BOSS_PHASE, ENEMY_COUNTERS, ENEMY_INTRO, LEADER_RULES } from '../src/data/text.js';
import { DT, FLIGHT, HERO, WAVE, THREAT, STATUS, LAST_STAND, ROAR, WARD } from '../src/data/constants.js';
import { initWorld, sampleRoute } from '../src/sim/world.js';
import { spawn, moveEnemies, abilities, darkened, addSlow, sprintOf } from '../src/sim/enemies.js';
import { hit, payload, act, select, areaHit, startRally, markFor } from '../src/sim/combat.js';
import { deaths, leaks } from '../src/sim/economy.js';
import { refresh } from '../src/sim/perks.js';
import { towerMemory, wake } from '../src/sim/towers.js';
import { DISABLE_LOOK, leaderLook, lookOf } from '../src/view/disable-looks.js';
import { roadDots, ROAD_GAP, ROAD_MAX } from '../src/view/disable-marks.js';
import { SHAKING_ABILITIES } from '../src/view/feel.js';
import { makeBoss } from '../src/art/index.js';
import { icon } from '../src/ui/icons.js';
import { stunBoss, stunLine, towerWarning, towerDark } from '../src/ui/boss-hud.js';
import { todo } from '../src/sim/todo.js';

const ones = Array(CHAPTERS.length).fill(1);
function arena(chapter = 9) {
  const c = { data: { MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0,
    emit(type, fields) { this.events.push({ type, ...fields }); }, phase() {} };
  c.s = { t: 0, chapter, mode: 'story', difficulty: 'normal', run: { seenElite: false }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 12, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0 }, perks: { owned: [] }, bosses: [],
    barn: { hp: 100, maxHp: 100, x: 0, z: 0 },
    towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null, globalIndex: 1 });
  return c;
}
function tower(c, type, x, z) {
  const t = { id: c.nextId++, plotId: 'unit', type, level: 1, stars: 0, branch: null, x, z, range: 12, targetMode: 'first', cheered: false,
    fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0, overdrive: 0, wakeDwell: 0, beams: [] };
  c.s.towers.push(t); c.towerById.set(t.id, t); return t;
}
const tick = (c, n = 1) => { for (let i = 0; i < n; i++) { c.tick++; moveEnemies(c); abilities(c); } };
const seconds = (c, s) => tick(c, Math.round(s / DT));
const until = (c, test, limit = 40) => { for (let i = 0; i < limit / DT; i++) { if (test()) return i * DT; tick(c); } return -1; };
function leader(type, chapter = 9, d = 20, path = 'N') {
  const c = arena(chapter), e = spawn(c, type, path, 1, false, d), m = c.mob.get(e);
  return { c, e, m, hud: c.s.bosses[0] };
}
const strike = (c, e, dmg, dtype = 'phys') => {
  const hp = e.hp;
  hit(c, e, payload(c, 'hero', 'hero', null, dmg, dtype, true, 'hero'), e.x, e.z);
  return hp - e.hp;
};
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
const events = (c, type) => c.events.filter(e => e.type === type);
// The leader cast each of `names` (its bossAbility events; the sound and the view key on these names).
const casts = (c, ...names) => { const cast = new Set(events(c, 'bossAbility').map(x => x.ability)); for (const name of names) assert.ok(cast.has(name), 'it casts ' + name); };
const queued = (c, path, type) => { let n = 0; for (let g = c.waveById.get(1).reinforcements?.get(path)?.head; g; g = g.next) if (g.type === type) n += g.count; return n; };

test('개미왕: squads of four every 7 s, ants near it run 25% faster and take 20% less, acid on the two nearest towers, a call at half health', () => {
  const { c, e, hud } = leader('antking');
  const a = ENEMIES.antking.ability;
  assert.deepEqual([e.armor, e.flying, e.boss, hud.phase], [10, false, true, 0]);
  const close = spawn(c, 'ant', 'N', 1, false, 22), far = spawn(c, 'ant', 'N', 1, false, 60);
  close.hp = close.maxHp = far.hp = far.maxHp = 1e9; close.shield = far.shield = false;
  tick(c);
  assert.ok(c.mob.get(close).pher > 0 && !(c.mob.get(far).pher > 0), 'only the ants within ' + a.aura + ' m are boosted');
  const d = [close.d, far.d]; tick(c, 12);
  near((close.d - d[0]) / (far.d - d[1]), a.auraSpeed, 0.02);
  near(strike(c, close, 1e5) / strike(c, far, 1e5), a.auraGuard, 0.01);
  // Squads: soldier ants, a queue of four at its own burrow every 7 s.
  seconds(c, a.summonEvery - c.tick * DT + 0.1);
  assert.equal(queued(c, 'N', 'soldierAnt'), a.count);
  // Acid: the two nearest towers (within acidRadius) are marked acidEvery-warn into the cycle and stop for `stun` s at acidEvery.
  const t1 = tower(c, 'sling', e.x + 3, e.z), t2 = tower(c, 'sling', e.x + 6, e.z), t3 = tower(c, 'sling', e.x + 9, e.z), t4 = tower(c, 'sling', e.x + 40, e.z);
  const at = until(c, () => hud.burial, 20);
  assert.ok(at > 0, 'a warning comes');
  assert.deepEqual(new Set(hud.burial.towerIds), new Set([t1.id, t2.id]));
  near(hud.burial.remaining, a.warn, 2 * DT);
  assert.ok([t1, t2, t3, t4].every(t => !t.stunned));
  assert.ok(until(c, () => !hud.burial, 5) >= 0);
  assert.deepEqual([t1.stunned, t2.stunned, t3.stunned, t4.stunned], [a.stun, a.stun, 0, 0]);
  const stuns = events(c, 'stun');
  assert.deepEqual([stuns.length, stuns[0].by, stuns[0].dur], [1, e.id, a.stun]);
  assert.equal(events(c, 'bossAbility').at(-1).ability, 'acid');
  // Half health: every open burrow sends callCount ants (once).
  e.hp = e.maxHp * a.callAt + 1;
  strike(c, e, 1000, 'blast');
  assert.equal(hud.phase, 1);
  for (const path of ['N', 'E', 'W', 'S']) assert.equal(queued(c, path, 'ant'), a.callCount, path);
  assert.equal(events(c, 'queenCall').length, 1);
  strike(c, e, 1000, 'blast');
  assert.equal(queued(c, 'E', 'ant'), a.callCount, 'the call comes once');
  casts(c, 'summon', 'acid', 'call');
});

test('서리 여우: it crouches on a frost mark and leaps 6 m, freezes the three nearest towers, and at half health two look-alikes join it', () => {
  const { c, e, m, hud } = leader('frostfox', 11, 12, 'E');
  const a = ENEMIES.frostfox.ability;
  assert.equal(until(c, () => hud.blink, 20) > 9, true, 'the first crouch comes blinkEvery s in');
  const from = e.d, mark = { ...hud.blink };
  near(hud.blink.remaining, a.blinkWarn, 2 * DT);
  const target = sampleRoute(c.paths.get('E'), from + a.blinkDist, {});
  near(mark.x, target.x, 1e-6); near(mark.z, target.z, 1e-6);
  seconds(c, a.blinkWarn - 3 * DT);
  assert.equal(e.d, from, 'it stands still while it crouches');
  assert.ok(until(c, () => !hud.blink, 3) >= 0);
  near(e.d - from, a.blinkDist, 1e-6);
  const blink = events(c, 'blink')[0];
  assert.ok(blink && Math.hypot(blink.x - mark.x, blink.z - mark.z) < 1e-6 && Math.hypot(blink.fromX - blink.x, blink.fromZ - blink.z) > 4);
  // Freeze: the three nearest within `radius` (the fourth is out of reach of the burial rule and of the fox), disabled `disable` s.
  const near_ = [tower(c, 'sling', e.x + 3, e.z), tower(c, 'sling', e.x + 5, e.z), tower(c, 'sling', e.x - 5, e.z), tower(c, 'sling', e.x + 7, e.z), tower(c, 'sling', e.x + 40, e.z)];
  assert.ok(until(c, () => hud.burial, 30) >= 0);
  assert.deepEqual(new Set(hud.burial.towerIds), new Set(near_.slice(0, 3).map(t => t.id)));
  assert.ok(until(c, () => !hud.burial, 5) >= 0);
  assert.deepEqual(near_.map(t => t.disabled), [a.disable, a.disable, a.disable, 0, 0]);
  const disables = events(c, 'disable');
  assert.deepEqual([disables.length, disables[0].by, disables[0].dur], [3, e.id, a.disable]);
  // Half health: two look-alikes with 15% of its health that do not bite, pay nothing and carry no HUD.
  e.hp = e.maxHp * a.cloneAt + 1;
  strike(c, e, 1000, 'blast');
  const twins = c.s.enemies.filter(x => x.decoy);
  assert.equal(twins.length, a.clones);
  assert.equal(hud.phase, 1);
  assert.equal(c.s.bosses.length, 1, 'the HUD names the real one only');
  // The twins stand clear of the fox (its rig is about 4 m long, so closer ones would read as one smeared fox): one behind, one ahead.
  const gaps = twins.map(x => x.d - e.d).sort((p, q) => p - q);
  assert.ok(gaps[0] <= -3.5 && gaps.at(-1) >= 3.5, 'the look-alikes are at least 3.5 m from the fox: ' + gaps);
  for (const twin of twins) {
    near(twin.maxHp / e.maxHp, a.cloneHp, 1e-9);
    assert.ok(twin.boss && twin.type === 'frostfox' && twin.decoy === true && c.mob.get(twin).hud === null);
    assert.equal(Object.hasOwn(e, 'decoy'), false, 'the real fox carries no flag');
  }
  assert.ok(events(c, 'spawn').filter(x => x.decoy).every(x => x.boss === false && x.origin === 'decoy'));
  const before = { money: c.s.money, kills: c.s.stats.kills, rng: c.rng };
  twins[0].hp = 0; c.deaths.push(twins[0]); deaths(c);
  assert.equal(c.s.bosses.length, 1, 'a look-alike dying does not take the real fox off the HUD');
  assert.deepEqual({ money: c.s.money, kills: c.s.stats.kills, rng: c.rng }, before);
  assert.ok(events(c, 'kill').at(-1).decoy && events(c, 'kill').at(-1).value === 0);
  twins[1].d = c.paths.get('E').length; c.s.enemies = c.s.enemies.filter(x => x !== twins[0]);
  const barn = c.s.barn.hp, leaksBefore = c.s.stats.leaks;
  assert.equal(leaks(c), false);
  assert.deepEqual([c.s.barn.hp, c.s.stats.leaks, events(c, 'decoyGone').length, c.s.bosses.length], [barn, leaksBefore, 1, 1]);
  assert.ok(!c.s.enemies.includes(twins[1]));
  casts(c, 'crouch', 'blink', 'freeze', 'clone');
});

test('수리부엉이: a dark circle halves the reach of the towers inside it, it calls crows, and its night hunt takes it out of reach of everything that does not aim at the sky', () => {
  const { c, e, m, hud } = leader('owl', 10, 20, 'W');
  const a = ENEMIES.owl.ability;
  assert.deepEqual([e.flying, e.y, hud.phase], [true, FLIGHT.height, 0]);
  e.frozen = 1e9;   // it hovers where it is: the circle falls on the tower nearest its place
  // Cannons see no flier, so what they aim at is the mouse and not the owl.
  const t1 = tower(c, 'cannon', e.x + 3, e.z), t2 = tower(c, 'cannon', e.x + 16, e.z), pad = tower(c, 'trap', e.x + 4, e.z);
  const mouse = spawn(c, 'mouse', 'W', 1, false, 5);
  mouse.hp = mouse.maxHp = 1e9; mouse.frozen = 1e9; mouse.shield = false;
  Object.assign(mouse, { x: t1.x + t1.range * 0.7, z: t1.z });
  c.grid.add(mouse);
  const reach = t1.range;
  assert.ok(until(c, () => hud.darkness?.length, 30) >= a.darkEvery - 1, 'the first circle after darkEvery s');
  const zone = hud.darkness[0];
  assert.deepEqual([zone.x, zone.z, zone.r], [t1.x, t1.z, a.darkRadius], 'it falls on the tower nearest the owl');
  near(zone.remaining, a.warn, 2 * DT);
  assert.ok(!darkened(c, t1), 'not before it falls');
  assert.equal(towerWarning(c.s.bosses, t1), zone, 'the UI warns the tower inside');
  assert.ok(until(c, () => zone.remaining <= 0, 3) >= 0);
  assert.deepEqual([darkened(c, t1), darkened(c, t2), darkened(c, pad)], [true, false, true]);
  assert.equal(towerDark(c.s.bosses, t1), zone);
  // Inside, the sling's reach is cut to darkReach of its range for the tick only; the mouse at 0.7 of it is out of the dark tower's reach.
  towerMemory(c, t1).cooldown = 0; act(c);
  assert.equal(t1.targetId, null, 'a dark tower does not see what stands at 70% of its reach');
  assert.equal(t1.range, reach, 'and its reach is back after the tick');
  towerMemory(c, t2).cooldown = 0; t2.x = mouse.x + 2; t2.z = mouse.z; act(c);
  assert.equal(t2.targetId, mouse.id, 'a tower outside sees it');
  // The circle lifts by itself after darkDur s (and the owl alone casts it: it goes when the owl goes).
  assert.ok(until(c, () => !hud.darkness.length, 9) >= 0);
  near(c.tick * DT >= a.darkEvery + a.warn + a.darkDur - 0.2 ? 1 : 0, 1);
  assert.ok(!darkened(c, t1));
  towerMemory(c, t1).cooldown = 0; act(c);
  assert.equal(t1.targetId, mouse.id, 'full reach again');
  assert.ok(queued(c, 'W', 'crow') >= a.count, 'crows were called');
  // Night hunt: from half health, huntDur s, fast, up high, only the towers that aim at the sky.
  e.frozen = 0;
  const walked = e.d; tick(c, 30);
  const pace = (e.d - walked) / 30;
  e.hp = e.maxHp * a.huntAt + 1;
  strike(c, e, 1000, 'blast');
  assert.equal(hud.phase, 1);
  tick(c, 1);
  assert.equal(e.high, true);
  const plain = e.d; tick(c, 30);
  assert.ok(e.y > FLIGHT.height * 1.5, 'it climbs: ' + e.y);
  near((e.d - plain) / 30 / pace, a.speedMul, 0.05);
  Object.assign(c.s.hero, { x: e.x, z: e.z });
  const only = x => x === e;
  assert.equal(select(c, c.s.hero, HERO.range, 'first', true, 0, only), null, 'the hero cannot throw at it');
  Object.assign(t1, { x: e.x + 2, z: e.z });
  assert.equal(select(c, t1, 12, 'first', true, 0, only), e, 'a tower that aims at the sky still finds it');
  const hp = e.hp;
  areaHit(c, e.x, e.z, { ...payload(c, 'hero', 'hero', null, 1e4, 'blast', true, 'ult'), splash: 6 }, 'ultCone', true);
  assert.equal(e.hp, hp, 'the ultimate does not reach it either');
  assert.ok(until(c, () => e.high === false, 8) >= 0, 'the hunt ends');
  Object.assign(c.s.hero, { x: e.x, z: e.z });
  assert.equal(select(c, c.s.hero, HERO.range, 'first', true, 0, only), e, 'and the hero can again');
  assert.ok(until(c, () => e.high === true, 25) >= 0, 'and comes round again');
  near(e.y <= FLIGHT.height * 1.9 + 1e-9 ? 1 : 0, 1);
  casts(c, 'summon', 'dark', 'hunt');
});

test('고슴도치 대왕: it curls for 3 s at double pace (only lightning gets through), then thorns stop the three nearest towers 4 s; at half health 5 s and five towers', () => {
  const { c, e, m, hud } = leader('hedgeking', 12, 15);
  const a = ENEMIES.hedgeking.ability;
  const towers = [3, 4.5, 6, 7.5, 9, 10.5, 40].map(dx => tower(c, 'sling', e.x + dx, e.z));
  e.hp = e.maxHp = 1e12;
  const walk = n => { const d = e.d; tick(c, n); return e.d - d; };
  const normal = walk(30);
  assert.ok(until(c, () => m.curl, 20) >= 0);
  assert.equal(e.ability, 'curl');
  const curled = walk(30);
  near(curled / normal, a.speedMul, 0.03);
  const phys = strike(c, e, 1e6, 'phys'), elec = strike(c, e, 1e6, 'elec');
  e.frozen = 1e9;   // the thorns mark the towers nearest where it stands
  assert.ok(phys / elec < 0.3 && phys / elec > 0.15, 'a curled hedgehog king takes ~20% of everything but lightning: ' + phys / elec);
  // The thorns: marked warn s before the unrolling, stun at it.
  assert.ok(until(c, () => hud.burial, 5) >= 0);
  assert.equal(hud.burial.towerIds.length, a.thorns);
  const nearest = towers.slice().sort((p, q) => (p.x - e.x) ** 2 + (p.z - e.z) ** 2 - (q.x - e.x) ** 2 - (q.z - e.z) ** 2).slice(0, 3);
  assert.deepEqual(new Set(hud.burial.towerIds), new Set(nearest.map(t => t.id)));
  assert.ok(until(c, () => !m.curl, 5) >= 0);
  assert.deepEqual(towers.map(t => t.stunned > 0), towers.map(t => nearest.includes(t)));
  assert.ok(nearest.every(t => t.stunned === a.stun));
  assert.equal(events(c, 'stun').at(-1).by, e.id);
  near(c.tick * DT, a.curlEvery + a.curl, 0.2);
  const uncurled = strike(c, e, 1e6, 'phys');
  assert.ok(uncurled / elec > 0.9, 'unrolled it takes full damage');
  // Thorn rain.
  e.hp = e.maxHp * a.rainAt + 1;
  strike(c, e, 1000, 'blast');
  assert.equal(hud.phase, 1);
  for (const t of towers) t.stunned = 0;
  e.frozen = 1e9;
  assert.ok(until(c, () => m.curl, 30) >= 0);
  const start = c.tick;
  assert.ok(until(c, () => hud.burial, 8) >= 0);
  assert.equal(hud.burial.towerIds.length, a.thorns2);
  assert.ok(until(c, () => !m.curl, 8) >= 0);
  near((c.tick - start) * DT, a.curl2, 0.2);
  assert.equal(towers.filter(t => t.stunned > 0).length, a.thorns2);
  casts(c, 'curl', 'thorns', 'rain');
});

test('a rig, an icon, the words and the disable colours exist for every new leader, and every ability they cast is something the view and the sound know', () => {
  const casts = ['', 'roar', 'acid', 'call', 'summon', 'thorns', 'rain', 'freeze', 'clone', 'dark', 'hunt', 'curl', 'crouch', 'blink'];
  for (const id of ['antking', 'frostfox', 'owl', 'hedgeking']) {
    const rig = makeBoss(id);
    assert.ok(rig.parts.head && rig.parts.body, id);
    let meshes = 0; rig.root.traverse(n => { if (n.isMesh) meshes++; });
    assert.ok(meshes >= 1 && meshes <= 5, id + ' budget');
    for (const ability of casts) rig.update(DT, { speed: 1, ability, abilityT: 1, flying: id === 'owl', t: 3 });
    assert.notEqual(icon(id), icon('acorn'), id + ' icon');
    assert.ok(ENEMY_INTRO[id] && ENEMY_COUNTERS[id]?.length && BOSS_GIMMICK[id](ENEMIES[id].ability).length > 20, id + ' words');
    assert.ok(lookOf(id, 'stun'), id + ' colour');
  }
  // Each ability they cast (the four tests above see the sim cast every one) has a sound (the audio's BOSS table is not exported: read as text,
  // the one guard of it), the shaking ones a ring, and every phase line names one of them.
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8'), sounds = audio.slice(audio.indexOf('const BOSS'), audio.indexOf('const STATUS'));
  const names = ['acid', 'thorns', 'call', 'rain', 'clone', 'crouch', 'blink', 'freeze', 'dark', 'hunt', 'curl'];
  for (const name of names) assert.ok(new RegExp('\\b' + name + ': ').test(sounds), 'sound for ' + name);
  for (const name of ['acid', 'thorns', 'call', 'rain', 'blink', 'freeze', 'hunt']) assert.ok(SHAKING_ABILITIES.has(name), 'shake for ' + name);
  assert.ok(Object.keys(BOSS_PHASE).every(k => names.includes(k)));
  // The toast of acid and thorns names what lands on which towers; the owl's circle warns before it falls.
  assert.ok(stunBoss('antking') && stunBoss('hedgeking') && !stunBoss('owl') && !stunBoss('frostfox'));
  assert.ok(stunLine('antking', 9)[1].includes('부식') && stunLine('hedgeking', 12)[1].includes('찔려'));
  assert.deepEqual(Object.keys(DISABLE_LOOK).filter(k => ['antking', 'frostfox', 'owl', 'hedgeking'].includes(k)), ['antking', 'frostfox', 'owl', 'hedgeking']);
});

test('the hint for a stopped tower names its boss, and names neither while a mole king and a frost fox are both alive', () => {
  const c = arena(11);
  Object.assign(c.s, { phase: 'wave', unlocked: ['sling'] }); c.s.wave.preview = [];
  tower(c, 'sling', 10, 10).disabled = 3;
  const mole = spawn(c, 'moleking', 'E', 1, false, 20), fox = spawn(c, 'frostfox', 'N', 1, false, 20);
  const hint = bosses => { c.s.bosses = bosses; c.todoLines = []; return todo(c).join(' / '); };
  assert.ok(hint([c.mob.get(mole).hud]).includes('두더지 왕이 초소를'));
  assert.ok(hint([c.mob.get(fox).hud]).includes('서리 여우가 초소를'));
  const both = hint([c.mob.get(mole).hud, c.mob.get(fox).hud]);
  assert.ok(both.includes('초소가 멈췄어요! 곁에 가서 깨워요') && !both.includes('두더지') && !both.includes('서리 여우'), both);
});

// 3.1.9 balance: a finale's leader walks at TUNING.finaleBossSpeed[stage][species] times its species' pace (late.js LIFT.pace), a visiting one at
// returnBossSpeed; the factor lives on the private record (m.bossPace), so nothing is saved.
test('a finale leader walks at the pace the balance lifts give its species, a visiting leader at returnBossSpeed, and an empty table changes nothing', () => {
  const finale = WAVES.slice(0, 9).reduce((n, stage) => n + stage.length, 0);
  const walk = (wave, tuning) => {
    const c = arena(9);
    Object.assign(c.data.TUNING, tuning);
    c.waveById.set(finale, { alive: 0, mod: null, globalIndex: finale });
    const e = spawn(c, 'antking', 'N', wave, false, 20), before = e.d;
    moveEnemies(c);
    return { step: e.d - before, pace: c.mob.get(e).bossPace };
  };
  const plain = walk(finale, { finaleBossSpeed: {}, returnBossSpeed: ones.map(() => 1) });
  assert.equal(plain.pace, 1); assert.ok(plain.step > 0);
  const quick = walk(finale, { finaleBossSpeed: { 9: { antking: 2 } }, returnBossSpeed: ones.map(() => 1) });
  assert.equal(quick.pace, 2); near(quick.step / plain.step, 2);
  assert.equal(walk(finale, { finaleBossSpeed: { 9: { frostfox: 3 } }, returnBossSpeed: ones.map(() => 1) }).pace, 1, 'another species');
  assert.equal(walk(finale, { finaleBossSpeed: { 10: { antking: 3 } }, returnBossSpeed: ones.map(() => 1) }).pace, 1, 'another stage');
  const visiting = walk(1, { finaleBossSpeed: { 9: { antking: 2 } }, returnBossSpeed: ones.map(() => 1.5) });
  assert.equal(visiting.pace, 1.5);
  // The live table is the lift table: every entry names a leader of that stage's lineup.
  for (const [stage, row] of Object.entries(TUNING.finaleBossSpeed)) for (const id of Object.keys(row)) assert.ok(CHAPTERS[stage - 1].bosses.includes(id), stage + ' ' + id);
});

// 3.1.9: the field limit is a ceiling for the fox's look-alikes too (a crowded stage 11 or 17 read 301 and 302 animals at its half health).
test('the frost fox\'s look-alikes need room on the field: with 299 bodies out only one fits, with 300 none', () => {
  for (const bodies of [10, WAVE.fieldLimit - 2, WAVE.fieldLimit - 1, WAVE.fieldLimit]) {
    const { c, e, hud } = leader('frostfox', 11);
    for (let i = 0; i < bodies - 1; i++) spawn(c, 'mouse', 'N', 1, false, 2);
    e.hp = e.maxHp * ENEMIES.frostfox.ability.cloneAt + 1;
    strike(c, e, 1000, 'blast');
    const made = c.s.enemies.filter(x => x.decoy).length;
    assert.equal(made, Math.min(ENEMIES.frostfox.ability.clones, Math.max(0, WAVE.fieldLimit - bodies)), 'with ' + bodies + ' bodies out: ' + made);
    assert.ok(c.s.enemies.length <= WAVE.fieldLimit);
    assert.equal(hud.phase, 1, 'the half-health phase begins anyway');
  }
});


// 3.2.0 마지막 질주 (constants.js LAST_STAND): the first time a leader's health is at or below 30% it braces 1 s (it stops), then runs 6 s at 2.2 times its
// pace; once per leader, every leader but the bear (its enrage is its own), a visiting one too; a slow, a freeze and a stun still act on it.
function plain(c) { Object.assign(c.data.TUNING, { finaleBossSpeed: {}, returnBossSpeed: ones, speedMul: ones.map(() => 1) }); return c; }
const stepOf = (c, e) => { const before = e.d; tick(c); return e.d - before; };
test('마지막 질주: at 30% a leader braces 1 s, then runs 6 s at 2.2 times its pace, once, and the bar says so', () => {
  assert.deepEqual([LAST_STAND.at, LAST_STAND.brace, LAST_STAND.run, LAST_STAND.mult, [...LAST_STAND.except]], [0.3, 1, 6, 2.2, ['bear']]);
  for (const type of ['boar', 'antking', 'kingbeetle']) {
    const { c, e, m, hud } = leader(type, 9, 10); plain(c);
    const walk = stepOf(c, e);
    assert.ok(walk > 0 && m.stand === 0 && hud.stand === 0, type);
    e.hp = e.maxHp * 0.31 + 1; tick(c, 30);
    assert.equal(m.stand, 0, type + ' above 30% it walks as ever');
    e.hp = e.maxHp * LAST_STAND.at; tick(c);
    assert.deepEqual([m.stand, hud.stand, events(c, 'bossAbility').filter(x => x.ability === 'brace').length], [1, 1, 1], type + ' braces');
    // 1.0 s of standing still (the trigger tick is the first), then 6.0 s of 2.2 times the pace, then the pace again.
    let still = 1, before = e.d;
    while (c.mob.get(e).stand === 1) { tick(c); if (e.d === before && m.stand === 1) still++; }
    assert.equal(still, Math.round(LAST_STAND.brace / DT), type + ' stands ' + still + ' ticks');
    assert.equal(hud.stand, 2);
    assert.equal(events(c, 'bossAbility').filter(x => x.ability === 'sprint').length, 1);
    const ran = [];
    while (m.stand === 2) { ran.push(stepOf(c, e)); }
    assert.equal(ran.length, Math.round(LAST_STAND.run / DT) , type + ' runs ' + ran.length + ' ticks');
    ran.slice(0, -1).forEach(x => near(x / walk, LAST_STAND.mult, 1e-6));
    assert.deepEqual([m.stand, hud.stand], [3, 0]);
    near(stepOf(c, e) / walk, 1, 1e-6);
    // Once: healed above 30% and wounded again, it does not brace a second time.
    e.hp = e.maxHp; tick(c); e.hp = e.maxHp * 0.1; tick(c, 30);
    assert.deepEqual([m.stand, events(c, 'bossAbility').filter(x => x.ability === 'brace').length], [3, 1], type + ' once');
  }
});

test('마지막 질주: not the bear, not a look-alike, not a body that is already dead; a visiting leader sprints too', () => {
  const bear = leader('bear', 20, 10); plain(bear.c);
  bear.e.hp = bear.e.maxHp * 0.2; tick(bear.c, 5);
  assert.deepEqual([bear.m.stand, bear.hud.stand, events(bear.c, 'bossAbility').some(x => x.ability === 'brace')], [0, 0, false]);
  const { c, e, m } = leader('frostfox', 11, 10); plain(c);
  const twin = spawn(c, 'frostfox', 'N', 1, false, 14, 0, 'decoy', null, 0.15, false, 0, 1, true), twinM = c.mob.get(twin);
  twin.hp = twin.maxHp * 0.1; tick(c, 5);
  assert.equal(twinM.stand, 0, 'a look-alike has no last stand');
  e.hp = 0; tick(c);
  assert.equal(m.stand, 0, 'a body at 0 health is dying, not sprinting');
  // A leader that visits (a wave that is not the stage's last) has the same last stand.
  const v = leader('moleking', 10, 10); plain(v.c); v.c.waveById.set(2, { alive: 0, mod: null, globalIndex: 2 });
  const visitor = spawn(v.c, 'moleking', 'E', 2, false, 10); visitor.hp = visitor.maxHp * 0.25; tick(v.c);
  assert.equal(v.c.mob.get(visitor).stand, 1);
});

test('마지막 질주: slows, freezes and stuns still act on the sprint, its timers run while it is held, and no animal speed cap holds a leader down', () => {
  const { c, e, m } = leader('boar', 9, 10); plain(c);
  const walk = stepOf(c, e);
  e.hp = e.maxHp * 0.2; tick(c, 61);
  assert.equal(m.stand, 2);
  const free = stepOf(c, e);
  near(free / walk, LAST_STAND.mult, 1e-6);
  // honey and the like: the sprint multiplies its own pace and the slow takes its share of that.
  addSlow(m, 0.5, 100);
  near(stepOf(c, e) / walk, LAST_STAND.mult * 0.5, 1e-6);
  const left = m.hud.standT;
  e.frozen = 1; const held = e.d; tick(c, 30);
  assert.equal(e.d, held, 'a frozen leader does not move');
  near(left - m.hud.standT, 0.5, 1e-6);
  e.stunned = 1; tick(c, 30); assert.equal(e.d, held);
  // Bosses are not under THREAT.maxSpeed (every animal is): at a stage's tripled pace the sprint is far above it, in metres a second.
  const fast = leader('boar', 9, 10); plain(fast.c); fast.c.data.TUNING.speedMul = ones.map(() => 3);
  const base = stepOf(fast.c, fast.e) / DT;
  fast.e.hp = fast.e.maxHp * 0.1; tick(fast.c, 61);
  const sprint = stepOf(fast.c, fast.e) / DT;
  assert.ok(base > 3 && sprint > THREAT.maxSpeed && Math.abs(sprint / base - LAST_STAND.mult) < 1e-6, base + ' -> ' + sprint);
});

// 3.2.2 (audit D5): the sprint stops at LAST_STAND.cap (11 m/s, 2.2 times the animals' own cap), or at the leader's own pace when that is already above it, and a
// leader that walks that fast has no last stand at all: the stage 19 mole king walked 12.6 m/s and ran 27.8, a 106 m road in 3.8 s, too fast for a honey pot or a log.
test('마지막 질주: the sprint never takes a leader above the cap, or above its own pace, and the telegraph reaches as far as it runs', () => {
  assert.equal(LAST_STAND.cap, 2.2 * THREAT.maxSpeed);
  assert.equal(sprintOf(2), 4.4); assert.equal(sprintOf(6), LAST_STAND.cap); assert.equal(sprintOf(LAST_STAND.cap), LAST_STAND.cap);
  assert.equal(sprintOf(12.64), 12.64, 'a quicker walker only keeps its pace');
  const walkOf = (speedMul) => {
    const { c, e, m, hud } = leader('boar', 9, 10); plain(c); c.data.TUNING.speedMul = ones.map(() => speedMul);
    const walk = stepOf(c, e) / DT;
    e.hp = e.maxHp * 0.2; tick(c);
    return { c, e, m, hud, walk };
  };
  // A slow leader runs 2.2 times its pace, a quicker one is held at the cap, one already at the cap never braces.
  const slow = walkOf(1);
  assert.ok(slow.walk * LAST_STAND.mult < LAST_STAND.cap && slow.m.stand === 1);
  near(slow.hud.reach, slow.walk * LAST_STAND.mult * LAST_STAND.warn, 1e-9);
  const quick = walkOf(3.5);
  assert.ok(quick.walk < LAST_STAND.cap && quick.walk * LAST_STAND.mult > LAST_STAND.cap, 'a pace between the two: ' + quick.walk);
  assert.equal(quick.m.stand, 1);
  near(quick.hud.reach, LAST_STAND.cap * LAST_STAND.warn, 1e-9);
  tick(quick.c, Math.round(LAST_STAND.brace / DT));
  assert.equal(quick.m.stand, 2);
  near(stepOf(quick.c, quick.e) / DT, LAST_STAND.cap, 1e-6);
  const fast = walkOf(9);
  assert.ok(fast.walk >= LAST_STAND.cap, 'a pace above the cap: ' + fast.walk);
  tick(fast.c, 30);
  assert.deepEqual([fast.m.stand, fast.hud.stand, events(fast.c, 'bossAbility').some(x => x.ability === 'brace')], [3, 0, false], 'no brace for a leader that cannot speed up');
  near(stepOf(fast.c, fast.e) / DT, fast.walk, 1e-6);
  // A slow still acts on the capped sprint, as on any other.
  addSlow(quick.m, 0.5, 100); quick.m.stand = 2; quick.m.hud.standT = 3;
  near(stepOf(quick.c, quick.e) / DT, LAST_STAND.cap * 0.5, 1e-6);
});

test('마지막 질주: every leader of every stage sprints at most 11 m/s (or keeps its quicker pace), and its telegraph is as long as its first second of running', () => {
  const top = new Map();
  WAVES.forEach((stage, i) => stage.forEach((w, j) => {
    const first = 1 + WAVES.slice(0, i).reduce((n, s) => n + s.length, 0), g = first + j;
    for (const type of new Set(w.groups.map(x => x.enemy).filter(t => ENEMIES[t]?.boss && !LAST_STAND.except.includes(t)))) {
      const c = arena(i + 1); c.data.TUNING = TUNING; c.s.wave.latest = g; c.waveById.set(g, { alive: 0, mod: null, globalIndex: g });
      const e = spawn(c, type, 'E', g, false, 0), m = c.mob.get(e), hud = c.s.bosses[0];
      const walk = stepOf(c, e) / DT;
      e.hp = e.maxHp * 0.29; tick(c, 2);
      const label = 'stage ' + (i + 1) + ' wave ' + (j + 1) + ' ' + type + ' (walk ' + walk.toFixed(2) + ')';
      if (walk >= LAST_STAND.cap) { assert.equal(m.stand, 3, label + ' has no last stand'); continue; }
      assert.equal(m.stand, 1, label + ' braces');
      assert.ok(roadDots(hud.reach) * ROAD_GAP >= hud.reach && hud.reach <= LAST_STAND.cap * LAST_STAND.warn + 1e-9, label + ' reach ' + hud.reach);
      assert.ok(hud.reach >= walk, label);
      let run = 0;
      while (m.stand !== 3 && m.hud.stand !== 0 || m.stand === 1) { const before = e.d; tick(c); run = Math.max(run, (e.d - before) / DT); if (c.tick > 2000) break; }
      assert.ok(run <= LAST_STAND.cap + 1e-6 && run >= Math.min(walk * LAST_STAND.mult, LAST_STAND.cap) - 1e-6, label + ' runs ' + run.toFixed(2));
      top.set(i + 1, Math.max(top.get(i + 1) ?? 0, run));
    }
  }));
  assert.ok(Math.max(...top.values()) <= LAST_STAND.cap + 1e-6 && top.size > 10, [...top].map(([k, v]) => k + ':' + v.toFixed(1)).join(' '));
  assert.ok(roadDots(0) === 10 && roadDots(27.8) === ROAD_MAX, 'a quick leader gets more dots, never more than the bound');
});

test('마지막 질주: it does not stack with the leader\'s own speed-up, the larger of the two wins', () => {
  const { c, e, m } = leader('boar', 9, 10); plain(c);
  const walk = stepOf(c, e);
  m.charge = 2.5; near(stepOf(c, e) / walk, ENEMIES.boar.ability.speedMul, 1e-6);
  m.charge = 0; e.hp = e.maxHp * 0.2; tick(c, 61);
  m.charge = 2.5; near(stepOf(c, e) / walk, Math.max(ENEMIES.boar.ability.speedMul, LAST_STAND.mult), 1e-6);
});

// 3.2.0 대장의 함성 (constants.js ROAR): while a leader of a wave is alive, that wave's ordinary animals walk 1.12 times as fast (the 3.2.0 balance pass).
test('대장의 함성: only the ordinary animals of the leader\'s own wave, only while a leader of that wave is alive and on the road', () => {
  assert.equal(ROAR.mult, 1.12);
  const { c, e } = leader('boar', 1, 10); plain(c);
  c.waveById.set(2, { alive: 0, mod: null, globalIndex: 2 });
  const own = spawn(c, 'mouse', 'N', 1, false, 5), other = spawn(c, 'mouse', 'E', 2, false, 5), mouse = ENEMIES.mouse.speed * DT;
  const steps = () => { const a = own.d, b = other.d; tick(c); return [(own.d - a) / mouse, (other.d - b) / mouse]; };
  let [mine, theirs] = steps();
  near(mine, ROAR.mult); near(theirs, 1);
  // a summon of the leader's wave is one of the wave's animals; a second leader keeps the roar going when the first dies
  const second = spawn(c, 'crowking', 'W', 1, false, 20);
  e.hp = 0; [mine, theirs] = steps();
  near(mine, ROAR.mult); near(theirs, 1);
  // a look-alike is not a leader: with the real ones gone it keeps nothing alive
  second.hp = 0;
  const twin = spawn(c, 'frostfox', 'N', 1, false, 14, 0, 'decoy', null, 0.15, false, 0, 1, true);
  [mine, theirs] = steps();
  near(mine, 1); near(theirs, 1);
  assert.ok(twin.hp > 0);
});

test('대장의 함성: it ends when the leader leaks, it counts the visiting leader\'s wave, and the animals\' speed cap still holds', () => {
  const { c, e } = leader('boar', 1, 10); plain(c);
  const own = spawn(c, 'mouse', 'N', 1, false, 5), mouse = ENEMIES.mouse.speed * DT;
  let before = own.d; tick(c); near((own.d - before) / mouse, ROAR.mult);
  e.d = c.mob.get(e).route.length; before = own.d; tick(c);
  near((own.d - before) / mouse, 1);
  // a visiting leader roars for its own wave only
  const v = { c: plain(arena(1)) }; v.c.waveById.set(2, { alive: 0, mod: null, globalIndex: 2 });
  spawn(v.c, 'moleking', 'E', 2, false, 10);
  const mine = spawn(v.c, 'mouse', 'E', 2, false, 5), others = spawn(v.c, 'mouse', 'N', 1, false, 5);
  const a = mine.d, b = others.d; tick(v.c);
  near((mine.d - a) / mouse, ROAR.mult); near((others.d - b) / mouse, 1);
  // under THREAT.maxSpeed like every animal: a weasel already at the cap is not quickened
  const fast = leader('boar', 1, 10); plain(fast.c); fast.c.data.TUNING.speedMul = ones.map(() => 3);
  const weasel = spawn(fast.c, 'weasel', 'N', 1, false, 5), start = weasel.d;
  tick(fast.c); near((weasel.d - start) / DT, THREAT.maxSpeed);
});

test('마지막 질주 and 대장의 함성 have their words, a sound, a colour that is never red, and the briefing line says the numbers', () => {
  assert.equal(LEADER_RULES.roar, '함성: 같은 무리가 빨라요');
  assert.equal(LEADER_RULES.roarToast, '대장이 살아 있으면 같은 무리가 빨라져요. 대장부터 잡아요!');
  assert.equal(LEADER_RULES.standToast(4), '대장이 마지막 힘으로 달려요! 꿀단지와 불 통나무로 막아요');
  assert.equal(LEADER_RULES.standToast(2), '대장이 마지막 힘으로 달려요! 꿀단지로 막아요', 'the burning log opens at stage 3');
  assert.deepEqual([LEADER_RULES.brace, LEADER_RULES.run], ['준비!', '질주!']);
  assert.match(LEADER_RULES.briefing(), /12% 빨라져요.*30% 아래.*1초 멈췄다가 6초 동안 2\.2배/);
  // The sim casts brace and sprint (the first 마지막 질주 test sees both), and the sound knows them (and the state of the bar follows the HUD record, the one thing not sent as an event).
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8'), sounds = audio.slice(audio.indexOf('const BOSS'), audio.indexOf('const STATUS'));
  for (const name of ['brace', 'sprint']) assert.ok(new RegExp('\\b' + name + ': ').test(sounds), 'sound for ' + name);
  // Every leader draws in its own colour (view/disable-looks.js leaderLook): nothing a leader puts on the field is red or orange-red (hue 345-22 degrees).
  const hue = hex => {
    const [r, g, b] = [16, 8, 0].map(shift => ((hex >> shift) & 255) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!d) return 0;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  for (const id of Object.keys(ENEMIES).filter(id => ENEMIES[id].boss)) {
    const h = hue(leaderLook(id).color);
    assert.ok(h > 22 && h < 345 || leaderLook(id).color === 0xdff1ff, id + ' hue ' + h.toFixed(0));
  }
  assert.equal(leaderLook('bear').color, lookOf('bear', 'bury').color, 'the bear\'s own colour is its slam\'s white, not the roar\'s red');
});

// ---- 3.4.0 짚 허수아비 (owner: "초소 2종류 발굴해봐"; sim/ward.js): a standing scarecrow takes a leader's stop for the towers it shelters ----
// The arena runs no towers.wake, so a fallen scarecrow lies until a test stands it up (t.straw = 0) and a stopped tower stays stopped.
const neutral = n => Array.from({ length: n }, () => ({ result: 'refund', jackpot: false }));
function scarecrow(c, x, z, level = 1, branch = null, stars = 0) {
  return Object.assign(tower(c, 'scarecrow', x, z), { level, branch, straw: 0, ...(stars && { starUps: neutral(stars) }) });
}
// A sling 2 m from the scarecrow (sheltered), the scarecrow, and a sling 9 m from it (outside its guard) but 5 m from the leader, inside every
// stop's reach: the stop still lands on that one.
function warded(c, e, level = 1, branch = null, stars = 0) {
  const kept = tower(c, 'sling', e.x + 2, e.z), s = scarecrow(c, e.x + 4, e.z, level, branch, stars), open = tower(c, 'sling', e.x - 5, e.z);
  return { kept, s, open };
}
const stopped = (c, t) => t.stunned > 0 || t.disabled > 0 || darkened(c, t);
// [leader, stage, road, distance along it, seconds before the towers go up (the frost fox leaps first), its stop]
const STOPS = [['boar', 9, 'N', 20, 0, 'roar'], ['crowking', 9, 'N', 20, 0, 'screech'], ['kingbeetle', 9, 'N', 20, 0, 'shell shock'],
  ['moleking', 9, 'N', 20, 0, 'burial'], ['bear', 20, 'N', 20, 0, 'roar and slam'], ['frostfox', 11, 'E', 12, 11.5, 'freeze'],
  ['antking', 9, 'N', 20, 0, 'acid'], ['hedgeking', 12, 'N', 15, 0, 'thorns'], ['owl', 10, 'W', 20, 0, 'darkness']];
for (const [type, stage, road, d, wait, what] of STOPS) {
  test('짚 허수아비 vs ' + type + ': its ' + what + ' aimed at a sheltered tower leaves that tower running and fells the scarecrow instead', () => {
    const { c, e } = leader(type, stage, d, road);
    e.hp = e.maxHp = 1e12;
    seconds(c, wait);
    e.frozen = 1e9;   // it stands where the towers were put up around it
    const { kept, s, open } = warded(c, e);
    if (type === 'kingbeetle') { e.hp = e.maxHp * 0.74; strike(c, e, 1); }   // the first shell breaks: its shock
    let falls = 0;
    for (let i = 0; i < 40 / DT; i++) {
      tick(c);
      assert.ok(!stopped(c, kept), 'the sheltered tower keeps working (' + (i * DT).toFixed(2) + ' s)');
      assert.ok(!s.stunned && !s.disabled, 'a scarecrow is never stopped itself');
      if (!(s.straw > 0)) continue;
      falls++;
      assert.equal(s.straw, towerMemory(c, s).base.restraw, 'it lies its restraw');
      const fell = events(c, 'decoy').at(-1);
      assert.deepEqual([fell.tower, fell.enemy, fell.spared, fell.straw], [s.id, e.id, [kept.id], s.straw]);
      s.straw = 0;   // stood up again for the next one
    }
    assert.ok(falls >= 1 && falls === events(c, 'decoy').length, falls + ' falls');
    if (type === 'owl') {
      // The circle that would have dimmed the sheltered tower falls on the scarecrow, WARD.darkR m wide, so it dims nothing else.
      const warn = events(c, 'bossDarkWarn')[0];
      assert.deepEqual([warn.x, warn.z, warn.r], [s.x, s.z, WARD.darkR]);
    } else assert.ok(open.stunned > 0 || open.disabled > 0, 'the same stop lands on a tower the scarecrow does not shelter');
    // Every stun and burial cue names the open tower at most, never the sheltered one or the scarecrow.
    for (const ev of [...events(c, 'stun').flatMap(x => x.towerIds), ...events(c, 'disable').map(x => x.towerId)]) assert.equal(ev, open.id);
  });
}

test('짚 허수아비: a burial\'s warning ring is drawn on the scarecrow in place of the tower it shelters, and a scarecrow is never a target itself', () => {
  const { c, e, hud } = leader('moleking');
  e.hp = e.maxHp = 1e12; e.frozen = 1e9;
  const { kept, s, open } = warded(c, e);
  assert.ok(until(c, () => hud.burial, 15) >= 0);
  assert.deepEqual(hud.burial.towerIds, [open.id, s.id]);
  assert.deepEqual(hud.burial.ward, { [s.id]: [kept.id] });
  // It fell meanwhile (another leader, say): the tower it covered is spared all the same, and nothing else is buried in its place.
  s.straw = 3;
  assert.ok(until(c, () => !hud.burial, 5) >= 0);
  assert.deepEqual([kept.disabled, s.disabled, s.straw, events(c, 'decoy').length], [0, 0, 3, 0]);
  assert.ok(open.disabled > 0);
  // With no tower beside it to shelter, a lone scarecrow is passed over: the burial picks the towers it would have picked without it.
  const lone = leader('moleking'), far = scarecrow(lone.c, lone.e.x + 1, lone.e.z);
  lone.e.hp = lone.e.maxHp = 1e12; lone.e.frozen = 1e9;
  const only = tower(lone.c, 'sling', lone.e.x - 6, lone.e.z);
  assert.ok(until(lone.c, () => lone.hud.burial, 15) >= 0);
  assert.deepEqual(lone.hud.burial.towerIds, [only.id]);
  assert.equal(far.straw, 0);
});

test('짚 허수아비: fallen it neither shelters nor rattles; it stands after its restraw, at once when the hero comes within 2.2 m, and at the rally horn', () => {
  const { c, e } = leader('boar');
  e.hp = e.maxHp = 1e12; e.frozen = 1e9;
  const { kept, s } = warded(c, e);
  s.straw = 30;
  assert.ok(until(c, () => kept.stunned > 0, 12) >= 0, 'the roar stuns the tower beside a fallen scarecrow');
  assert.equal(events(c, 'decoy').length, 0);
  // The rattle: nothing while it lies, every body in reach once it stands.
  const mouse = spawn(c, 'mouse', 'N', 1, false, 20);
  Object.assign(mouse, { hp: 1e9, maxHp: 1e9, shield: false, frozen: 1e9 });
  Object.assign(s, { x: mouse.x + 1, z: mouse.z });
  towerMemory(c, s).cooldown = 0; act(c);
  assert.equal(events(c, 'pulse').filter(x => x.towerId === s.id).length, 0, 'a fallen scarecrow does not rattle');
  assert.equal(mouse.hp, 1e9);
  s.straw = 0; act(c);
  assert.deepEqual(events(c, 'pulse').filter(x => x.towerId === s.id).map(x => x.kind), ['scarecrow']);
  assert.ok(mouse.hp < 1e9, 'it rattles every animal in reach');
  near(c.mob.get(mouse).markValue, towerMemory(c, s).base.scare);
  // Standing up: by itself after its restraw, at once when the hero comes within HERO.wakeR m, and at the horn.
  c.s.phase = 'wave'; c.events.length = 0;
  Object.assign(c.s.hero, { x: s.x + HERO.wakeR + 0.5, z: s.z });
  s.straw = 0.5;
  for (let i = 0; i < 0.5 / DT - 1; i++) wake(c);
  assert.ok(s.straw > 0 && s.straw <= DT + 1e-9);
  wake(c);
  assert.equal(s.straw, 0, 'up after its restraw');
  s.straw = 9; wake(c);
  assert.ok(s.straw > 8.9, 'the hero 2.7 m away does not stand it up');
  c.s.hero.x = s.x + HERO.wakeR - 0.1; wake(c);
  assert.equal(s.straw, 0, 'the hero within 2.2 m does');
  assert.deepEqual(events(c, 'wake').filter(x => x.towerId === s.id).map(x => x.what), ['straw']);
  for (const t of c.s.towers) t.stunned = 0;
  s.straw = 9; kept.stunned = 3; c.events.length = 0;
  startRally(c);
  assert.deepEqual([s.straw, kept.stunned], [0, 0]);
  assert.deepEqual(events(c, 'wake').map(x => [x.towerId, x.what]), [[kept.id, 'rally'], [s.id, 'straw']]);
  assert.equal(events(c, 'rally')[0].woke, 1, 'the horn counts the stopped towers it woke, not the scarecrows');
});

test('큰 허수아비: it shelters three towers in 8.5 m, the leader it fooled takes 25% more for 4 s, and awakened it takes the first stop of a wave standing', () => {
  const { c, e } = leader('boar');
  e.hp = e.maxHp = 1e12; e.frozen = 1e9;
  const s = scarecrow(c, e.x, e.z + 3, 5, 'A');
  const b = towerMemory(c, s).base;
  assert.deepEqual([b.cover, b.guard, b.taunt], [3, 8.5, 0.25]);
  const towers = [2, -2, 4, -6].map(dx => tower(c, 'sling', e.x + dx, e.z));
  assert.ok(until(c, () => s.straw > 0, 12) >= 0);
  assert.deepEqual(towers.map(t => t.stunned > 0), [false, false, false, true], 'the three nearest are sheltered, the fourth is not');
  assert.deepEqual(events(c, 'decoy')[0].spared, towers.slice(0, 3).map(t => t.id));
  const m = c.mob.get(e);
  assert.deepEqual([m.markValue, m.mark], [b.taunt, WARD.tauntTime]);
  // A higher mark already on it stays and keeps its longer time (marks never add).
  m.markValue = 0.4; m.mark = 20; s.straw = 0;
  for (const t of towers) t.stunned = 0;
  assert.ok(until(c, () => s.straw > 0, 12) >= 0);
  assert.ok(m.markValue === 0.4 && m.mark > WARD.tauntTime, m.markValue + ' for ' + m.mark + ' s');
  // 짚 분신: from ★5 the first stop of each wave takes it standing (an ability cue, no twin left), and every later one fells it for its
  // whole restraw (WARD.minStraw at the least); the leader it fooled carries the taunt 6 s (★8: 9 s) instead of WARD.tauntTime.
  // 3.4.0 review: the spec's twin took every other stop and ★8 lay 60%, which broke the lead's gate (roles.test).
  for (const [stars, tauntTime] of [[5, 6], [8, 9]]) {
    const { c: c2, e: e2 } = leader('boar');
    e2.hp = e2.maxHp = 1e12; e2.frozen = 1e9;
    const { kept, s: s2 } = warded(c2, e2, 5, 'A', stars);
    const restraw = towerMemory(c2, s2).base.restraw, m2 = c2.mob.get(e2);
    assert.ok(restraw >= WARD.minStraw);
    assert.ok(until(c2, () => events(c2, 'ability').length, 12) >= 0);
    assert.deepEqual(events(c2, 'ability').map(x => [x.id, x.left, x.spared]), [['strawTwin', 0, [kept.id]]]);
    assert.deepEqual([s2.straw, kept.stunned, events(c2, 'decoy').length], [0, 0, 0], '★' + stars + ': the first stop takes it standing');
    assert.ok(m2.markValue === 0.25 && m2.mark > WARD.tauntTime && m2.mark <= tauntTime, '★' + stars + ' taunt ' + m2.mark + ' s');
    assert.ok(until(c2, () => s2.straw > 0, 12) >= 0);
    near(s2.straw, restraw);
    assert.equal(kept.stunned, 0);
    // Stood up again in the same wave: the next stop fells it at once, the twin is spent until the next wave.
    s2.straw = 0; c2.events.length = 0;
    assert.ok(until(c2, () => s2.straw > 0, 12) >= 0);
    assert.equal(events(c2, 'ability').length, 0, '★' + stars + ': one twin a wave');
    assert.equal(kept.stunned, 0);
  }
});

// 3.4.0 review: a weaker mark never lengthens a stronger one. The decoy's taunt (0.25 for WARD.tauntTime) under a rattle every 2 s (0.1 for
// 3 s) holds 0.25 for its own 4 s, then the rattle's 0.1 takes over at once; before, the rattle kept 0.25 alive for as long as it rattled.
test('marks: the stronger counts for its own time, the weaker waits under it and takes over, an equal one refreshes', () => {
  const { c, e } = leader('boar');
  e.hp = e.maxHp = 1e12; e.frozen = 1e9;
  const m = c.mob.get(e), seen = [];
  markFor(m, 0.25, WARD.tauntTime);
  for (let i = 0; i <= Math.round(7 / DT); i++) {
    if (i % Math.round(2 / DT) === 0) markFor(m, 0.1, 3);
    if (i % Math.round(0.5 / DT) === 0) seen.push([Math.round(i * DT * 10) / 10, m.mark > 0 ? m.markValue : 0]);
    tick(c);
  }
  const at = t => seen.find(([s]) => s === t)[1];
  for (const t of [0, 1, 2, 3, 3.5]) assert.equal(at(t), 0.25, t + ' s');
  for (const t of [4.5, 5, 6, 7]) assert.equal(at(t), 0.1, t + ' s: the taunt is over, the rattle is under it');
  // A stronger mark takes over at once; an equal one only lengthens; a weaker one never touches a stronger one's time.
  markFor(m, 0.3, 1); assert.deepEqual([m.markValue, m.mark], [0.3, 1]);
  markFor(m, 0.3, 2); assert.deepEqual([m.markValue, m.mark], [0.3, 2]);
  markFor(m, 0.2, 9); assert.deepEqual([m.markValue, m.mark], [0.3, 2]);
  tick(c, Math.round(2 / DT) + 1);
  assert.equal(m.markValue, 0.2, 'the 0.2 waited under it');
  assert.ok(m.mark > 6 && m.mark < 7);
});

test('풍경 허수아비: its rattle wakes a stunned tower in its ring, digs a buried one out by `dig` s and blows the skunks\' clouds away; awakened, the woken fire faster', () => {
  for (const stars of [0, 5]) {
    const c = arena(9);
    const s = scarecrow(c, 30, 30, 5, 'B', stars), b = towerMemory(c, s).base;
    assert.deepEqual([b.ring, b.dig], [7, 3]);
    const stunned = tower(c, 'sling', 34, 30), buried = tower(c, 'sling', 30, 36), deep = tower(c, 'sling', 26, 30), out = tower(c, 'sling', 30, 38);
    Object.assign(stunned, { stunned: 4 }); Object.assign(buried, { disabled: 2.5 }); Object.assign(deep, { disabled: 8 }); Object.assign(out, { stunned: 4 });
    c.fields.push({ kind: 'musk', owner: 99, x: 32, z: 32, r: 3, t: 6 }, { kind: 'musk', owner: 98, x: 40, z: 40, r: 3, t: 6 });
    towerMemory(c, s).cooldown = 0; act(c);
    assert.equal(events(c, 'pulse').filter(x => x.towerId === s.id && x.kind === 'chime').length, 1, 'it rings with no animal in reach');
    assert.deepEqual([stunned.stunned, buried.disabled, deep.disabled, out.stunned], [0, 0, 8 - b.dig, 4]);
    assert.deepEqual(events(c, 'wake').map(x => [x.towerId, x.what, x.by]), [[stunned.id, 'chime', s.id], [buried.id, 'chime', s.id]]);
    assert.deepEqual(c.fields.map(f => f.owner), [98], 'the cloud inside the ring is gone, the far one stays');
    assert.equal(events(c, 'muskClear').length, 1);
    const haste = [stunned, buried].map(t => towerMemory(c, t)).map(m => m.haste > c.tick ? m.hasteMul : 1);
    assert.deepEqual(haste, stars ? [1.25, 1.25] : [1, 1], '★' + stars);
    // Nothing stopped and nothing in reach: it waits.
    towerMemory(c, s).cooldown = 0; deep.disabled = 0; c.events.length = 0; act(c);
    assert.equal(events(c, 'pulse').length, 0);
  }
});

test('the todo names the scarecrow when the next wave brings a stopping leader and no standing scarecrow shelters a tower on its road', () => {
  const c = arena(9);
  Object.assign(c.s, { phase: 'build', unlocked: ['sling', 'scarecrow'] });
  const line = '허수아비를 세우면 대장이 멈추게 할 초소를 지켜요';
  const on = sampleRoute(c.paths.get('N'), 30, {});
  const sling = tower(c, 'sling', on.x + 2, on.z);
  const row = (pathId, enemies) => ({ pathId, air: false, enemies, traits: [], threats: [] });
  const lines = (...preview) => { c.s.wave.preview = preview; c.todoLines = []; return todo(c); };
  assert.ok(!lines(row('N', ['mouse'])).includes(line), 'no leader, no line');
  assert.ok(lines(row('N', ['mouse', 'boar'])).includes(line));
  assert.ok(!lines(row('W', ['boar'])).includes(line), 'a leader on a road no tower covers');
  const s = scarecrow(c, sling.x + 2, sling.z);
  assert.ok(!lines(row('N', ['boar'])).includes(line), 'a standing scarecrow shelters it');
  s.straw = 5;
  assert.ok(lines(row('N', ['boar'])).includes(line), 'a fallen one does not');
  s.straw = 0; c.s.unlocked = ['sling'];
  assert.ok(!lines(row('N', ['boar'])).includes(line), 'not before the scarecrow can be built');
});
