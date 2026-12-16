// 3.4.0 자라는 끝없는 숲 (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고", "끝없는숲 모드에서는 숲모양 변형을 좀 주고
// 주기적으로 구멍 위치도"): the endless forest's board follows its layout, a pure function of the run seed and the endless wave
// (data/endless-forest.js). Nothing here is saved: a checkpoint's wave names the layout, and a load or a retry derives it again.
//
//   c.forestK      the endless wave whose layout the board shows (s.openPaths, every site's `open`, c.openRegions)
//   c.openRegions  the regions the hero may walk (the story's, the open clearings and any clearing that holds a tower; world.js walkable reads it)
//   c.forestHoldAt the tick the change of the next wave started waiting for the field to clear (the hold), or null
//   c.springWave   4.0.0 풍차 언덕: on a 2부 board, a local wave (1-based) whose board is on the field (layout.js dealAt: the stage's deal with every
//                  burrow move up to that wave made). 1 at a stage's start; a move sets the move's wave; a load finds it from the save's open
//                  heads (checkpoint.js boardWaveOf). Never saved.
//
// Only the endless forest on its own board grows (a test's injected map keeps the 3.3.0 rules), and only from wave FOREST.from: waves 1-24
// play exactly as in 3.3.0.
import { ENDLESS, DT } from '../data/constants.js';
import { ENEMIES } from '../data/enemies.js';
import { BURROW_GROWTH, escortRow, escortPair } from '../data/burrows.js';
import { ENDLESS_MAP, FOREST, LOGICAL, CLEARINGS, NEIGHBOURS, SITE_BASE, forestLayout, forestChange, changesAt, changeKind, plotFrom, seedK, clearingAt, RESTING } from '../data/endless-forest.js';
import { COVERED, mix, lengthInRange } from './world.js';
import { HEAD_ROAD, ACT_MEDIAN, SPRING_RESTING, MOVES, actOfStage, dealAt, dealtWave, movesOf } from '../data/spring/layout.js';

export const growing = c => c.s.mode === 'endless' && c.data.MAP === ENDLESS_MAP;
// 3.8.0 봄숲: a board whose heads move (the growing endless forest, or a 2부 board, whose heads each stage deals: data/spring/layout.js). The rest
// of this file's moving-board rules (a resting tower, a road's live site) read it.
export const movingBoard = c => growing(c) || !!c.rules?.deal;
// The board 2부 stage `stage` plays in its local wave `wave` (1-based; layout.js dealAt: {order, heads, openPaths, resting}): by default the one on
// the field (c.springWave). The seed is explicit: validation runs before c.s.run is replaced, so it deals with the save's own seed (c.validatingSeed).
export function springBoard(c, stage, wave = c.springWave ?? 1, runSeed = c.validatingSeed ?? c.s.run.seed) {
  return dealAt(runSeed, stage, wave);
}
// A wave's groups on the board of its local wave `at` (1-based; 4.0.0: a wave after a burrow move walks the moved head). The same frozen object for
// the same wave and board: waves.js scheduledGroups matches by identity.
export function springGroups(c, stage, wave, at, runSeed = c.validatingSeed ?? c.s.run.seed) {
  return dealtWave(wave, springBoard(c, stage, at, runSeed).heads);
}
// The local wave (1-based) of global wave `index` of the stage on show (waves.js firstGlobal, read here without importing waves.js).
function localWave(c, index) {
  let first = 1;
  for (let i = 1; i < c.s.chapter; i++) first += c.data.WAVES[i - 1].length;
  return index - first + 1;
}
// The board of global wave `index` in boardAt's shape (paths, s.openPaths, plotById), on a moving board: the endless forest's layout of its wave, or
// the 2부 stage's board of that wave (4.0.0: after the moves up to it).
export function liveBoard(c, index) {
  if (growing(c)) return boardAt(c, forestWave(index));
  return { paths: c.paths, s: { openPaths: springBoard(c, c.s.chapter, localWave(c, index)).openPaths }, plotById: c.plotById };
}
// 3.8.0: a 2부 animal's health and bounty follow its head's length against the act's median head of its road (SEQUEL F3), within 0.85-1.15;
// 1 off 2부 (1부 keeps its roadFactor) and on a road no act names.
export function headScale(c, pathId) {
  if (!c.rules?.deal) return 1;
  const median = ACT_MEDIAN[actOfStage(c.s.chapter)]?.[HEAD_ROAD[pathId]], length = c.paths.get(pathId)?.length;
  return median && length ? Math.min(1.15, Math.max(0.85, length / median)) : 1;
}
// The endless wave of global wave `index`.
export const forestWave = index => index - ENDLESS.offset;

// The site rows' opening waves, by id (the state's plot rows carry no `from`: their shape is the story's).
const FROM = new Map(ENDLESS_MAP.plots.map(p => [p.id, plotFrom(p)]));
const plotOpens = id => FROM.get(id) ?? 1;

// Show the layout of endless wave k. Idempotent: nothing happens when the board already shows k. A site opens with its clearing and never
// closes under a tower (a tower on a site that loses its road keeps standing: it rests, idleAt). The revision moves only when the board did.
// 3.4.0 review: a clearing that holds a tower is ground before its wave too, and stays ground for as long as this board is shown (k only grows
// between two resetForest calls). settleBoard copies every bought tower into both retry points, so a retry (the chapter point is wave 1) or a
// load can put a tower in a clearing that has not opened yet; without this the hero could not reach its pad to sell or upgrade it, and once
// open, a clearing never shuts under the hero's feet (a tower sold there leaves its ground open).
export function applyForest(c, k) {
  if (!growing(c) || c.forestK === k) return false;
  const s = c.s, layout = forestLayout(s.run.seed, k);
  let changed = s.openPaths.length !== layout.open.length || s.openPaths.some((id, i) => id !== layout.open[i]);
  if (changed) s.openPaths = layout.open;
  for (const p of s.plots) {
    const open = plotOpens(p.id) <= k || p.towerId != null;
    if (p.open !== open) { p.open = open; changed = true; }
  }
  const held = new Set(c.openRegions ?? []);
  for (const p of s.plots) if (p.towerId != null) for (const [x, z] of [[p.x, p.z], [p.padX, p.padZ]]) held.add(clearingAt(x, z));
  const regions = ENDLESS_MAP.regions.filter(r => (r.from ?? 1) <= k || held.has(r));
  if (c.openRegions?.length !== regions.length || regions.some((r, i) => r !== c.openRegions[i])) { c.openRegions = regions; changed = true; }
  if (changed) c.revision++;
  c.forestK = k;
  return changed;
}
// 3.5.0 오소리 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the board of endless wave k as sim/guests.js digSpot reads it (paths, s.openPaths,
// plotById), without showing it: the roads and sites applyForest would open. The forecast of a wave that changes the forest (it is made before the
// change) pins a badger squad's dig spot where the badger will dig. The board on show when it already is k (or outside the growing forest).
export function boardAt(c, k) {
  if (!growing(c) || c.forestK === k) return c;
  const plots = c.s.plots.map(p => ({ x: p.x, z: p.z, open: plotOpens(p.id) <= k || p.towerId != null }));
  return { paths: c.paths, s: { openPaths: forestLayout(c.s.run.seed, k).open }, plotById: { values: () => plots } };
}
// Show the layout of endless wave k afresh (a new run, a load, a retry): nothing of the board shown before carries over.
export function resetForest(c, k) {
  c.forestK = null;
  c.openRegions = null;
  applyForest(c, k);
}
// The change of endless wave k happens: the board shows its layout, and `forestShift` tells the view and the HUD what changed.
//   kind 'open' | 'move'; opened / closed the burrow sites dug and filled in; moved the logical roads whose burrow moved; road the logical road that
//   opened (null for a move); clearing the clearing that opened (or null); plots the sites that opened.
export function shiftForest(c, k) {
  if (!growing(c)) { moveBurrow(c, k); return; }
  const s = c.s, change = forestChange(s.run.seed, k), before = new Set(s.plots.filter(p => p.open).map(p => p.id));
  c.forestHoldAt = null;
  applyForest(c, k);
  if (!change) return;
  // 3.4.0 review: after the hold's fallback a leader may still walk a site that just closed. Its queued reinforcements leave from its road's
  // new site, appended to whatever that site has queued (enemies.js queueReinforcements maps the ones it calls later the same way).
  remapReinforcements(c, change.from);
  c.emit('forestShift', { k, kind: change.kind, opened: [...change.to], closed: [...change.from],
    moved: change.moved.map(ri => LOGICAL[ri].id), road: change.opened === null ? null : LOGICAL[change.opened].id,
    clearing: CLEARINGS.find(r => r.from === k)?.id ?? null, plots: s.plots.filter(p => p.open && !before.has(p.id)).map(p => p.id) });
}
// The queued reinforcements of a leader at a site that closed leave from its road's open site.
function remapReinforcements(c, closed) {
  for (const row of c.s.wave.running) {
    const mouths = row.reinforcements;
    if (!mouths) continue;
    for (const id of closed) {
      const queue = mouths.get(id), to = liveSite(c, id);
      if (!queue || to === id) continue;
      mouths.delete(id);
      const there = mouths.get(to);
      if (there) { there.tail.next = queue.head; there.tail = queue.tail; } else mouths.set(to, queue);
    }
  }
}
// 4.0.0 풍차 언덕: a 2부 burrow move (layout.js movesOf) happens before local wave `wave`: the board shows the move's heads (c.springWave), a leader's
// queued reinforcements at the closed site leave from the new one, and `forestShift` tells the view and the HUD, in the endless move's shape
// (`spring`, `road` the logical road that moved, `from`/`to` its old and new head). Idempotent: the same wave again does nothing.
function moveBurrow(c, wave) {
  const s = c.s;
  c.forestHoldAt = null;
  if ((c.springWave ?? 1) >= wave) return;
  const before = springBoard(c, s.chapter), after = springBoard(c, s.chapter, wave);
  c.springWave = wave;
  if (before === after) return;
  s.openPaths = [...after.openPaths];
  c.revision++;
  const closed = before.openPaths.filter(id => !after.openPaths.includes(id)), opened = after.openPaths.filter(id => !before.openPaths.includes(id));
  remapReinforcements(c, closed);
  const move = movesOf(s.run.seed, s.chapter).findLast(m => m.wave <= wave);
  c.emit('forestShift', { k: wave, kind: 'move', spring: true, opened, closed, moved: [move.road], road: move.road, from: move.from, to: move.to,
    clearing: null, plots: [] });
}
// The local wave (1-based) of a 2부 stage's next burrow move still to happen before its next wave (0 when none).
function springPending(c) {
  const w = c.s.wave, moves = MOVES[c.s.chapter];
  if (!moves || w.next === null) return 0;
  const at = localWave(c, w.next);
  return moves.includes(at) && (c.springWave ?? 1) < at ? at : 0;
}
// 4.0.0 풍차 언덕: the forecast's word of a 2부 burrow move (waves.js preview's w.forestNext, display only): the move made before the wave it forecasts,
// in forestAhead's shape (`in` 0: that very wave; `from`/`to` the closed and dug heads, `moved` and `road` the logical road), or null. One wave
// ahead, where the endless forest warns two (the M4 brief §1.5 item 11).
export function springAhead(c) {
  const w = c.s.wave, moves = MOVES[c.s.chapter];
  if (!moves || w.next === null) return null;
  const at = localWave(c, w.next), move = moves.includes(at) ? movesOf(c.s.run.seed, c.s.chapter).find(m => m.wave === at) : null;
  return move ? { k: at, kind: 'move', spring: true, in: 0, road: move.road, from: [move.from], to: [move.to], moved: [move.road] } : null;
}
// The site a road's animals come out of now. The hold's fallback (holdTimedOut) can change the forest with animals on the field; a closed site
// keeps its route, so they walk on, but a leader there calls its summons and flanks out of its road's open site, not the filled-in burrow.
export function liveSite(c, pathId) {
  if (!movingBoard(c) || c.s.openPaths.includes(pathId)) return pathId;
  // 3.8.0: on a 2부 board a road's heads are named by HEAD_ROAD (SITE_BASE is the endless forest's).
  const base = growing(c) ? SITE_BASE : HEAD_ROAD;
  return c.s.openPaths.find(id => base[id] === base[pathId]) ?? pathId;
}
// The endless wave whose change is still to happen before the next wave can start (0 when none): the hold is on while it is. 4.0.0: on a 2부 board,
// the local wave of a burrow move still to happen (springPending).
export function pendingShift(c) {
  if (!growing(c)) return c.rules?.deal ? springPending(c) : 0;
  if (c.s.wave.next === null) return 0;
  const k = forestWave(c.s.wave.next);
  return changesAt(k) && c.forestK !== k ? k : 0;
}
// The latest wave has left its burrows and the next one changes the forest: the change waits for the field to clear (complete() in waves.js), so no
// animal is on a road as it closes. The countdown does not run (nextIn stays null, so the wave cannot be called) and `forestHold` says why.
export function holdForest(c) {
  const k = pendingShift(c);
  if (!k) return false;
  c.forestHoldAt = c.tick;
  c.emit('forestHold', growing(c) ? { k, kind: changeKind(k) } : { k, kind: 'move', spring: true });
  return true;
}
// The hold's fallback (sim/index.js tick): FOREST.maxWait s after the last spawn the change happens with animals on the field. That is safe: a closed
// site keeps its route (c.paths holds all eighteen), so an animal on it walks on to the barn.
export function holdTimedOut(c) {
  return c.forestHoldAt != null && c.tick - c.forestHoldAt >= Math.round(FOREST.maxWait / DT);
}
// A tower that reaches no open road now (3.4.0 쉬는 초소): it sells for its full price. Judged by the tower that stands there, `b` its model
// (towerMemory(c,t).base): no open site comes within its reach (its range plus a nominal body, the measure lengthInRange gives coversThreat and
// the tray's road line), so it has nothing to shoot. 3.4.0 review: the site's nominal 5.5 m circle alone called a Lv1 sling on G4 idle while it
// shot NEb's animals (every family's Lv1 reach is 6.25 m or more), so a working tower sold for every acorn. Any reach at all counts: a cannon on
// G5 that only grazes NE (less than COVERED of it) still hits what passes there. The nominal test comes first: only the endless forest's new
// sites G4, G5, R3 and R5 ever pass it (RESTING; validate-data checks that no story site is in any layout), so a story tower never rests.
// 3.4.0 merge: a guard (the scarecrow, b.guard m) never rests. Its work is sheltering the towers around it from a leader's stop, which
// does not depend on its rattle reaching a road, so it keeps the usual share when sold.
export function idleAt(c, p, b) {
  if (!movingBoard(c) || !p || b.guard) return false;
  const row = c.coverage.get(p.id), open = c.s.openPaths;
  if (open.some(id => (row.get(id) ?? 0) >= COVERED)) return false;
  return !open.some(id => lengthInRange(c.paths.get(id), p, b) > 0);
}
// May a tower of model `b` on site p rest in some layout (the tray's note on a site before anything is built there, IDLE.site)? Each road open
// when p's ground opens has a site that b does not reach (roads that open later only add cover). In fact only G5 does, and only for a short
// reach (a Lv1 trap, fountain, shroom or dandelion; a scarecrow never rests); G4, R3 and R5 are always within some open road's reach of every family.
export function mayRest(c, p, b) {
  if (!movingBoard(c) || !p || b.guard) return false;
  // 3.8.0 봄숲: a 2부 site may rest when some legal deal of this order and stage leaves it out of reach (SPRING_RESTING, written by validate-data).
  if (!growing(c)) {
    const deal = springBoard(c, c.s.chapter);
    return SPRING_RESTING[deal.order][c.s.chapter]?.includes(p.id) === true;
  }
  if (!RESTING.includes(p.id)) return false;
  const from = plotOpens(p.id);
  return LOGICAL.every(r => r.opens > from || r.sites.some(id => !(lengthInRange(c.paths.get(id), p, b) > 0)));
}

const ROAD = Object.fromEntries(LOGICAL.map(r => [r.id, r]));
// Is wave `index` one the grown forest shapes (endless wave FOREST.from on)? Waves before it are 3.3.0's, groups and all.
export const forestShaped = (c, index) => growing(c) && forestWave(index) >= FOREST.from;
// The groups of endless wave k from FOREST.from on (waves.js endlessSpec, before its count scaling): the replayed story wave's own files `own`
// (escorts left out) walk the current site of their road, and once new roads are open an ordinary file may spill onto one of them instead
// (FOREST.spill by how many are open; a road that opens this wave takes none, so its first wave brings only scouts; the two new roads beside the
// file's own side of the barn are twice as likely). Leaders and crowned packs stay on their road. Then each open road that carries a file, or opens
// this wave, sends its escort pair (stage `stage`'s sizes), in LOGICAL order. Pure in (seed, k): mix() with the wave's own seed, never c.rng.
export function forestGroups(c, k, own, local, stage) {
  const L = forestLayout(c.s.run.seed, k), sk = seedK(c.s.run.seed, k);
  const extras = L.bases.filter(id => ROAD[id].opens > 1), usable = extras.filter(id => ROAD[id].opens !== k);
  const chance = FOREST.spill[Math.min(extras.length, FOREST.spill.length - 1)];
  const carried = new Set();
  const groups = own.map((g, gi) => {
    let road = g.path;
    if (!ENEMIES[g.enemy].boss && !g.pack && usable.length && mix(sk, gi, FOREST.salt.spill) < chance) {
      const near = NEIGHBOURS[road] ?? [], weights = usable.map(id => near.includes(id) ? 2 : 1);
      let roll = mix(sk, gi, FOREST.salt.side) * weights.reduce((a, b) => a + b, 0), i = 0;
      while (i < usable.length - 1 && (roll -= weights[i]) >= 0) i++;
      road = usable[i];
    }
    const at = L.bases.indexOf(road);
    if (at < 0) return { ...g };
    carried.add(road);
    return { ...g, path: L.open[at] };
  });
  const sizes = escortRow(stage);
  if (sizes) L.bases.forEach((road, i) => {
    if (carried.has(road) || ROAD[road].opens === k)
      groups.push(...escortPair(L.open[i], BURROW_GROWTH.stage[road] ?? FOREST.escortPhase[road], local, sizes));
  });
  return groups;
}
