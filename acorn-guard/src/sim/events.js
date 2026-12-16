// 3.8.0 봄숲 아기 다람쥐 (SEQUEL F8, M2-build §3.b): on its event wave a baby squirrel sits lost at a road's edge for EVENT.squirrel.stay s. The hero
// who reaches it brings it home: the stage-2 squirrel of a 2부 run brings a card (once a run), every other one a pouch of acorns; both mend the
// barn a little. No penalty when it walks home. Every roll is derived (mix): the wave, the spot and the pouch's own stream, so the run's stream
// (c.rng) never moves. s.event exists only while a squirrel waits (never made by createSim, never checkpointed), so a state with no squirrel
// hashes as before: 1부 never has one, nor endless waves 1-27. A retry or a load replays the wave from its start, and its squirrel with it.
import { EVENT } from '../data/events.js';
import { DT, ENDLESS } from '../data/constants.js';
import { ENEMIES, TRANSFORMS } from '../data/enemies.js';
import { zoneAt } from '../data/forest-year.js';
import { mix, bump, dec, dist2, walkable, sampleRoute, clamp } from './world.js';
import { drop, baseBounty } from './economy.js';
import { firstGlobal, waveCount, waveSpec, groupCount } from './waves.js';
import { movingBoard, liveBoard, headScale } from './forest.js';

// ---- When ----
// The event wave (1-based, of the stage) of 2부 stage `stage` (its chapter row `row`, `count` waves), or null. Stage 2's is fixed; from stage
// EVENT.story.from one of EVENT.story.waves is drawn, never the visit, a debut wave or the stage's last; 4.0.0 풍차 언덕: nor a wave with a burrow
// move (row.moves, data/spring/acts/act4.js). Stages 1-12 have no moves, so their draws are 3.9.0's.
export function storyEventWave(runSeed, stage, row, count) {
  const E = EVENT.story;
  if (E.fixed[stage] !== undefined) return E.fixed[stage];
  if (stage < E.from || !row) return null;
  const left = E.waves.filter(w => w < count && w !== row.visit && !(row.debut ?? []).includes(w) && !(row.moves ?? []).includes(w));
  return left.length ? left[Math.floor(mix(runSeed, stage, EVENT.salt.wave) * left.length)] : null;
}
// The endless forest: k = first + every·j (k ≡ 4 mod 6, so never a group move, k ≡ 1, nor a bear, k % 48), never a multiple of skipEvery; the
// pushZone's slots (local pushAt) move one wave on, whether or not that zone is built.
const slot = k => k >= EVENT.endless.first && (k - EVENT.endless.first) % EVENT.endless.every === 0 && k % EVENT.endless.skipEvery !== 0;
const pushed = k => { const zone = zoneAt(k); return zone?.id === EVENT.endless.pushZone && EVENT.endless.pushAt.includes(zone.local); };
export const endlessEventAt = k => slot(k) ? !pushed(k) : slot(k - 1) && pushed(k - 1);
// Whether global wave `index` of this run is an event wave (the toad keeps off it: sim/waves.js startWave).
export function eventWave(c, index) {
  const s = c.s;
  if (s.mode === 'endless') return endlessEventAt(index - ENDLESS.offset);
  if (!c.rules?.events || s.mode !== 'story') return false;
  return index - firstGlobal(c) + 1 === storyEventWave(s.run.seed, s.chapter, c.data.CHAPTERS[s.chapter - 1], waveCount(c));
}
// The index of the derived rolls: stage × 8 + wave in the story, k in the endless forest.
const rollIndex = (c, index) => c.s.mode === 'endless' ? index - ENDLESS.offset : c.s.chapter * 8 + index - firstGlobal(c) + 1;

// ---- Where ----
const at = { x: 0, z: 0, yaw: 0 };
function gap(path, x, z) {
  let best = Infinity;
  for (const g of path.segments) {
    const u = clamp((x - g.x) * g.dx + (z - g.z) * g.dz, 0, g.end - g.start);
    best = Math.min(best, (g.x + g.dx * u - x) ** 2 + (g.z + g.dz * u - z) ** 2);
  }
  return Math.sqrt(best);
}
// Every spot the squirrel of global wave `index` may sit on, in a fixed order: for each open ground head of the wave's board, every whole metre
// `from` along it from the mouth, either side, each `side` offset off its centre line; kept when the hero can stand there, towerGap m from every
// open site and more than roadGap m from every other open road.
export function eventSpots(c, index) {
  const E = EVENT.squirrel, board = movingBoard(c) ? liveBoard(c, index) : c, out = [];
  const roads = board.s.openPaths.map(id => c.paths.get(id)).filter(p => p && !p.air);
  const sites = [...board.plotById.values()].filter(p => p.open);
  for (const road of roads) for (let d = E.from[0]; d <= E.from[1]; d++) {
    sampleRoute(road, d, at);
    const nx = Math.cos(at.yaw), nz = -Math.sin(at.yaw);
    for (const side of [-1, 1]) for (const off of E.side) {
      const x = at.x + nx * off * side, z = at.z + nz * off * side;
      if (!walkable(c, x, z) || sites.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < E.towerGap ** 2)) continue;
      if (roads.some(o => o !== road && gap(o, x, z) <= E.roadGap)) continue;
      out.push({ x, z, path: road.id });
    }
  }
  return out;
}
// The spot of wave `index`, or null when there is none.
export function eventSpot(c, index) {
  const spots = eventSpots(c, index);
  return spots.length ? spots[Math.floor(mix(c.s.run.seed, rollIndex(c, index), EVENT.salt.spot) * spots.length)] : null;
}

// ---- What happens ----
// sim/waves.js startWave, right after the wave's checkpoint.
export function startEvent(c, index) {
  const s = c.s;
  if (!eventWave(c, index)) return;
  const spot = eventSpot(c, index);
  if (!spot) return;
  // Never in play (one a stage, twelve waves apart in the forest): a squirrel still waiting walks home first.
  if (s.event) lose(c);
  const until = EVENT.squirrel.stay;
  s.event = { kind: 'squirrel', x: spot.x, z: spot.z, until, wave: index };
  c.emit('eventStart', { kind: 'squirrel', x: spot.x, z: spot.z, until, wave: index });
}
// The planned income of global wave `index`: its ordinary bodies' bounties (a transforming animal's litter too) at coin value 1, times their
// head's scale (validate-data's number; leaders, toads and guests apart).
export function plannedIncome(c, index) {
  let n = 0;
  for (const g of waveSpec(c, index).groups) {
    const row = ENEMIES[g.enemy];
    if (!row || row.boss) continue;
    const into = TRANSFORMS[g.enemy];
    n += groupCount(c, g, undefined) * headScale(c, g.path) *
      (baseBounty(c, g.enemy, index, !!g.elite, 1) + (into ? row.ability.children * baseBounty(c, into, index, false, 1) : 0));
  }
  return n;
}
// The pouch falls around the hero on its own stream (as phase.js rain): the run's c.rng is put back, so no later draw moves.
function pouch(c, index, amount) {
  const s = c.s, n = EVENT.squirrel.drops, run = c.rng, { x, z } = s.hero;
  c.rng = Math.floor(mix(s.run.seed, rollIndex(c, index), EVENT.salt.pouch) * 4294967296) >>> 0;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n;
    drop(c, x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9, Math.floor(amount / n) + Number(i < amount % n), 0, false, false, 0.6);
  }
  c.rng = run;
}
function rescue(c, ev) {
  const s = c.s, p = s.perks, E = EVENT.squirrel;
  delete s.event;
  let reward = 'pouch', amount;
  // perks.found is the watermark: rememberCards writes it into both retry points with the card, so a replay of this squirrel pays the pouch.
  // c.rules.events: a 2부 run (the endless forest plays by 1부's rules, so its squirrels always bring acorns).
  if (c.rules.events && s.chapter === EVENT.story.card && p.found !== EVENT.story.card) {
    bump(p, 'pending', 1); p.found = EVENT.story.card;
    p.nextBoundary = Math.min(p.nextBoundary ?? 0, s.wave.latest);
    c.cardsChanged = true;
    reward = 'card'; amount = 1;
  } else {
    amount = Math.round(E.pouch * plannedIncome(c, ev.wave));
    pouch(c, ev.wave, amount);
  }
  const barn = s.barn.hp > 0 ? Math.max(0, Math.min(s.barn.maxHp, s.barn.hp + E.barn) - s.barn.hp) : 0;
  s.barn.hp += barn;
  c.emit('eventSaved', { kind: ev.kind, reward, amount, barn, x: ev.x, z: ev.z });
}
function lose(c, quiet = false) {
  const ev = c.s.event;
  delete c.s.event;
  c.emit('eventLost', { kind: ev.kind, x: ev.x, z: ev.z, ...(quiet && { quiet: true }) });
}
// Each tick, right after catchToads: the hero within reach brings it home; else its time runs down and it walks home (the view walks it).
// A stage that clears while one waits (never with the story's waves: its event wave is not the last) lets it go quietly.
export function events(c) {
  const s = c.s, ev = s.event;
  if (!ev) return;
  if (s.phase === 'chapterClear' || s.phase === 'victory') { lose(c, true); return; }
  const r = EVENT.squirrel.catchR + EVENT.squirrel.size;
  if (dist2(ev, s.hero) <= r * r) { rescue(c, ev); return; }
  if (!(ev.until = dec(ev.until, DT))) lose(c);
}
