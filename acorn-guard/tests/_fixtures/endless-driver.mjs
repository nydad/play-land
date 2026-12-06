// 3.4.0 the endless forest's golden: a scripted player (only the sim's public handle: setMove, cmd, step, state, towerInfo, save) and a state
// hash taken as it plays. tools-free and seed-only, so the same file recorded the 3.3.0 stream (tests/_fixtures/endless-330-golden.json, at
// 276668e) and replays it on the growing forest (tests/endless-forest.test.mjs): waves 1-24 of the endless forest must play exactly as 3.3.0's.
import { createHash } from 'node:crypto';
import { MAP } from '../../src/data/map.js';
import { DT, ENDLESS } from '../../src/data/constants.js';

// The seats the player keeps, walking from pad to pad (no F4 or C3: a board of these alone is also a 3.1.1 21-site board).
// A loop around the barn: [site, family, a point walked to first]. The walk is a straight line, so the one leg that would cross the barn
// goes round it.
const SEATS = [['N3', 'sling'], ['N2', 'cannon'], ['H1', 'shroom'], ['N6', 'cannon'], ['E2', 'hive'], ['E1', 'sling'], ['C1', 'shroom'], ['C2', 'cannon'],
  ['H3', 'hive'], ['S2', 'sling'], ['H4', 'sling'], ['F3', 'cannon', [1, -5.6]], ['A2', 'shroom'], ['W5', 'hive'], ['W1', 'cannon'], ['W3', 'sling'],
  ['B1', 'hive'], ['F1', 'sling'], ['W2', 'hive'], ['A1', 'shroom'], ['N1', 'sling']];
// Stars bought per tower: the first five are priced by STAR.priceMul alone (the endless star step only prices the sixth on).
const STARS = 5;
const STORY_SITES = new Set(MAP.plots.map(p => p.id));

export function driver(sim) {
  const s = sim.state;
  let target = 0, still = 0, lastX = NaN, lastZ = NaN, funded = false, rounds = 0, via = true;
  const advance = () => { target = (target + 1) % SEATS.length; still = 0; via = true; if (!target) rounds++; };
  return function drive() {
    if (s.phase === 'chapterIntro') { sim.cmd({ type: 'skipIntro' }); return; }
    if (s.phase === 'perk') { sim.cmd({ type: 'pickPerk', offerId: s.perks.offer.id, index: 0 }); return; }
    if (s.phase === 'lost' || s.phase === 'victory') return;
    if (!funded && s.phase === 'build') funded = sim.cmd({ type: 'adminMoney' }).ok;
    if (s.phase === 'build' && rounds > 0) sim.cmd({ type: 'ready' });
    if (s.phase === 'countdown' && s.wave.canCall && s.wave.nextIn !== null && s.wave.nextIn < 3) sim.cmd({ type: 'callWave' });
    const [id, family, point] = SEATS[target], p = s.plots.find(q => q.id === id);
    if (point && via && Math.hypot(point[0] - s.hero.x, point[1] - s.hero.z) < 0.3) via = false;
    const [gx, gz] = point && via ? point : [p.padX, p.padZ];
    const dx = gx - s.hero.x, dz = gz - s.hero.z, d = Math.hypot(dx, dz);
    if (s.hero.padPlotId === p.id && d < 0.3) {
      sim.setMove(0, 0);
      if (s.hero.speed > 0) return;
      const t = s.towers.find(q => q.id === p.towerId);
      let result;
      if (!t) result = sim.cmd({ type: 'build', plotId: id, family });
      else if (t.level === 3 && !t.branch) result = sim.cmd({ type: 'branch', plotId: id, branch: 'A' });
      else if (t.level < 5 || sim.towerInfo(t.id).starLevel < STARS) result = sim.cmd({ type: 'upgrade', plotId: id });
      else result = { ok: false };
      if (!result.ok) advance();
      return;
    }
    const v = Math.min(1, d / 0.15);
    sim.setMove(dx / d * v, dz / d * v);
    if (Math.abs(s.hero.x - lastX) + Math.abs(s.hero.z - lastZ) < 1e-4) { if (++still > 30) advance(); } else still = 0;
    lastX = s.hero.x; lastZ = s.hero.z;
  };
}

const r6 = n => typeof n === 'number' ? Math.round(n * 1e6) / 1e6 : n;
// What is hashed: everything a 3.3.0 board and a 3.4.0 board share. The open sites only (the forest's 14 new rows are closed before wave 25), the
// forecast only while it is a wave up to `last` (the forecast of wave 25 is the grown forest's), and never the forest's own display field.
export function projection(sim, last) {
  const s = sim.state, w = s.wave, early = w.next === null || w.next <= ENDLESS.offset + last;
  return JSON.stringify({
    t: r6(s.t), phase: s.phase, phaseT: r6(s.phaseT), money: s.money, barn: r6(s.barn.hp), gen: s.gen,
    hero: [s.hero.x, s.hero.z, s.hero.level, s.hero.xp, s.hero.ult, s.hero.padPlotId].map(r6),
    wave: [w.latest, w.latestIndex, w.next, r6(w.nextIn), w.canCall, w.callBonus, w.mod, w.nextMod, w.running.length, w.hpMul].map(r6),
    ...(early && { preview: w.preview, nextSurge: w.nextSurge, nextChampions: w.nextChampions }),
    enemies: s.enemies.map(e => [e.id, e.type, e.pathId, e.x, e.z, e.hp, e.d, e.slow, e.poison].map(r6)),
    towers: s.towers.map(t => [t.id, t.plotId, t.type, t.level, t.branch, t.stars, t.kills, t.dmgDealt, t.targetId].map(r6)),
    plots: s.plots.filter(p => p.open).map(p => [p.id, p.towerId, p.paid]),
    openPaths: s.openPaths, coins: s.coins.length, crates: s.crates.map(c => [c.x, c.z]), shots: s.projectiles.length,
    stats: [s.stats.kills, s.stats.leaks, s.stats.collected, s.stats.dmgDealt].map(r6), perks: s.perks.owned, endless: s.endless,
  });
}
const sha = text => createHash('sha256').update(text).digest('hex').slice(0, 16);
// The story sites' rows of a save (a 3.4.0 endless save has the forest's 14 more after them).
export function storyRows(save) {
  const out = structuredClone(save);
  for (const cp of Object.values(out.checkpoints)) if (cp) cp.plots = cp.plots.filter(p => STORY_SITES.has(p.id));
  return out;
}

// Play endless seed `seed` until wave `last` has finished spawning (that tick is left out: the growing forest holds there). Every `every` ticks the
// chained hash takes the projection and the ticks' events (the forest's own events left out), and every `mark` ticks it is written down.
export function goldenRun(createSim, seed, { last = 24, every = 10, mark = 600 } = {}) {
  const sim = createSim({ seed, mode: 'endless', manualUpgrade: true }), s = sim.state, drive = driver(sim);
  let chain = '', pending = '', ticks = 0;
  const marks = [];
  for (let guard = 0; guard < 400000; guard++) {
    drive();
    const stepped = sim.step(DT);
    const events = sim.drainEvents().filter(e => !e.type.startsWith('forest'));
    if (events.some(e => e.type === 'waveSpawned' && e.globalIndex === ENDLESS.offset + last)) break;
    if (!stepped) { if (s.phase === 'lost' || s.phase === 'victory') break; continue; }
    ticks++;
    pending += JSON.stringify(events);
    if (events.some(e => e.type === 'checkpoint')) pending += JSON.stringify(storyRows(sim.save()));
    if (ticks % every === 0) {
      chain = sha(chain + pending + projection(sim, last));
      pending = '';
      if (ticks % mark === 0) marks.push(chain);
    }
  }
  return { seed, ticks, phase: s.phase, wave: s.wave.latest - ENDLESS.offset, towers: s.towers.length, money: s.money, chain: sha(chain + pending), marks };
}
