// 6.0.0 흉내쟁이 여우: a tower too many, with a tail; it throws tufts of its own fur at whatever is nearest (data/v6/wild/fox.js; ANIMALS.md section 4). The species is mimicFox.
// Row (s.wild.fox): { id, pathId, x, z, yaw (its road's heading there), side (1 or -1: on which side of it), state 'road'|'hop'|'fake'|'dizzy', t, left 1..0 (until it is bored),
//   next (s to its next shot), aim { x, z } or null (whom it looks at), copy: { type, level, branch, stars, id } (the tower it copies), shots, hit (animals it has shot) }.
// trick: 'hop', 'fake', 'dizzy', 'run', null.
// Events: foxFake { id, x, z, copy, level }, foxShot { id, copy (the kind it copies), tower (true: at one of his), towerId, also (the towers that caught the sneeze), n (animals hit), x, z, fx, fz },
//   foxOut { id, why: 'pop' (he ran into it)|'hit' (a blow of the forest's)|'bored', x, z, hit, shots }.
import { DT } from '../../data/constants.js';
import { dist2, nearestOnRoute, position, sampleRoute } from '../world.js';
import { T, blow, down, isSmall, pays } from './common.js';
import { rows, rule } from './index.js';

const FIGHT = new Set(['cannon', 'sling', 'shroom', 'hive', 'dandelion', 'mirror', 'trap', 'fountain']);
const leave = (c, row) => { const list = c.s.wild.fox, i = list.indexOf(row); if (i >= 0) list.splice(i, 1); };
// Beside its road, at the metre where most of his towers stand near: off every road, every site and every pad, and with no site right in front of it, where the camera could not see its tail (the
// camera looks from +z). null: no such place, and it runs on for the door.
function seat(c, route) {
  const R = rule(c, 'fox'), roads = c.s.openPaths.map(id => c.paths.get(id)).filter(r => r && !r.air);
  let best = null, top = -1;
  for (let d = R.from * route.length; d <= R.to * route.length; d += 1) for (const side of [1, -1]) {
    const o = sampleRoute(route, d, {}), x = o.x + side * R.side * Math.cos(o.yaw), z = o.z - side * R.side * Math.sin(o.yaw);
    if (!c.s.plots.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 >= R.site ** 2 && (p.padX === undefined || (p.padX - x) ** 2 + (p.padZ - z) ** 2 >= 1))) continue;
    if (!roads.every(r => nearestOnRoute(r, x, z).dist >= R.road)) continue;
    if (c.s.plots.some(p => p.z - z > 0.6 && p.z - z < R.front.z && Math.abs(p.x - x) < R.front.x)) continue;
    let n = 0;
    for (const t of c.s.towers) { const q = Math.sqrt((t.x - x) ** 2 + (t.z - z) ** 2); if (q < R.reach) n += R.reach - q; }
    if (n > top) { top = n; best = { d, x, z, yaw: o.yaw, side }; }
  }
  return best;
}
// The tower it turns into: the best fighting one, the nearer of two equals; a small sling where there is none.
function copyOf(c, e) {
  let best = null, top = -Infinity;
  for (const t of c.s.towers) if (FIGHT.has(t.type)) {
    const v = t.level * 10 + t.starUps.length * 3 - Math.sqrt(dist2(t, e)) * 0.5;
    if (v > top) { top = v; best = t; }
  }
  return best ? { type: best.type, level: best.level, branch: best.branch, stars: best.starUps.length, id: best.id } : { type: 'sling', level: 1, branch: null, stars: 0, id: null };
}
function change(c, e, w, R) {
  const { row, seat: s } = w;
  row.copy = copyOf(c, e);
  row.state = 'fake'; row.t = 0; row.next = R.settle;
  Object.assign(row, { x: s.x, z: s.z, yaw: s.yaw, side: s.side });
  e.hidden = true; e.trick = 'fake';
  c.emit('foxFake', { id: e.id, x: row.x, z: row.z, copy: row.copy.type, level: row.copy.level });
}
// It is a fox again, on its road.
function out(c, e, m, why, R) {
  const { row, seat: s } = m.w, pop = why !== 'bored';
  e.hidden = false; e.trick = pop ? 'dizzy' : 'run'; e.d = s.d;
  position(e, m.route, m);
  // (Popped, it tumbles out where the tower stood and crawls back to the road once it has come round.)
  m.w.off = false; m.w.ox = pop ? row.x - e.x : 0; m.w.oz = pop ? row.z - e.z : 0;
  e.x += m.w.ox; e.z += m.w.oz;
  c.emit('foxOut', { id: e.id, why, x: row.x, z: row.z, hit: row.hit, shots: row.shots });
  if (!pop) { leave(c, row); return; }
  // Found out, it has lost its joke: every tower it made sneeze is awake again at once.
  for (const t of c.s.towers) if (t.stunned > 0 && m.w.sneezed.has(t.id)) { t.stunned = 0; c.emit('wake', { towerId: t.id, what: 'fox' }); }
  for (const o of c.grid.near(row.x, row.z, R.smoke.r, [])) {
    if (o === e || o.hp <= 0 || o.boss || o.flying || o.hidden) continue;
    const om = c.mob.get(o);
    if (!om.firm && om.wild === undefined) o.d = Math.max(0, o.d - R.smoke.back);
    down(c, o, om, R.smoke.down);
  }
  down(c, e, m, R.dizzy);
  m.w.take = c.tick + T(R.dizzy);
  row.state = 'dizzy'; row.t = 0;
}
// What rolls or flies into it knocks it over as well as he does: a ball, a spider on her rope's end.
const rammed = (c, row) => c.s.wild.ball?.some(b => b.state === 'roll' && dist2(b, row) < 1.9 ** 2) || c.s.wild.spider?.some(q => q.state === 'sling' && (q.mx - row.x) ** 2 + (q.mz - row.z) ** 2 < 1.9 ** 2);
// Whatever is nearest: a body (one that stands still draws its eye, one that walks by hardly), or a tower of his that is awake.
const stands = (c, o) => o.stunned > 0 || o.frozen > 0 || o.slow >= 0.4 || c.mob.get(o).held === 1;
function aim(c, e, row, R) {
  let best = null, near = R.reach, tower = false;
  for (const o of c.grid.near(row.x, row.z, R.reach, [])) {
    if (o === e || o.hp <= 0 || o.flying || o.slick || (o.hidden && !o.dusty)) continue;
    const q = Math.sqrt(dist2(o, row)) + (stands(c, o) ? -R.stands : R.passes);
    if (q < near) { near = q; best = o; }
  }
  for (const t of c.s.towers) {
    const q = Math.sqrt(dist2(t, row));
    if (!(t.stunned > 0.3) && !t.disabled && q < near) { near = q; best = t; tower = true; }
  }
  return best && { best, tower };
}
function shoot(c, e, row, R) {
  const at = aim(c, e, row, R);
  if (!at) return;
  const { best, tower } = at;
  row.shots++;
  let n = 0;
  const also = [];
  if (tower) {
    best.stunned = Math.max(best.stunned ?? 0, R.knock);
    for (const t of c.s.towers) if (t !== best && !t.disabled && t.stunned < R.sneeze.time && dist2(t, best) <= R.sneeze.r ** 2) { t.stunned = R.sneeze.time; also.push(t.id); }
    for (const id of [best.id, ...also]) c.mob.get(e).w.sneezed.add(id);
  } else {
    const list = c.grid.near(best.x, best.z, R.splash, []).filter(o => o !== e && o.hp > 0 && !o.flying && !o.slick).sort((a, b) => dist2(a, best) - dist2(b, best) || a.id - b.id).slice(0, R.most);
    // (Whoever he holds stays held: the shot is his, not a way past him.)
    for (const o of list) { const om = c.mob.get(o), held = om.held === 1; if (!o.boss) pays(c, om, 1.5); if (held) om.held = 1; blow(c, o, o.boss ? R.boss : isSmall(o) ? R.small : R.other, best.x, best.z); n++; }
    row.hit += n;
  }
  c.emit('foxShot', { id: e.id, copy: row.copy.type, tower, ...(tower && { towerId: best.id, also }), n, x: best.x, z: best.z, fx: row.x, fz: row.z });
}

export const fox = {
  born(c, e, m) {
    const row = { id: e.id, pathId: e.pathId, x: e.x, z: e.z, yaw: 0, side: 1, state: 'road', t: 0, left: 1, next: 0, aim: null, copy: null, shots: 0, hit: 0 };
    rows(c, 'fox').push(row);
    m.w = { row, seat: seat(c, m.route), take: 0, off: false, struck: false, sneezed: new Set(), x: 0, y: 0, z: 0, ox: 0, oz: 0 };
  },
  tick(c) {
    const R = rule(c, 'fox'), h = c.s.hero;
    for (const row of [...(c.s.wild.fox ?? [])]) {
      const e = c.enemyById.get(row.id), m = e && c.mob.get(e), w = m?.w;
      if (!w || e.hp <= 0) { leave(c, row); continue; }
      row.t += DT;
      if (row.state === 'road') {
        row.x = e.x; row.z = e.z;
        if (w.seat && e.d >= w.seat.d - 0.5) { row.state = 'hop'; row.t = 0; w.off = true; w.fx = e.x; w.fz = e.z; e.trick = 'hop'; }
      } else if (row.state === 'hop') {
        const k = Math.min(1, row.t / R.hop);
        w.x = w.fx + (w.seat.x - w.fx) * k; w.z = w.fz + (w.seat.z - w.fz) * k; w.y = 1.6 * Math.sin(Math.PI * k);
        row.x = w.x; row.z = w.z;
        if (k >= 1) change(c, e, w, R);
      } else if (row.state === 'dizzy') {
        if (w.take <= c.tick) { e.trick = 'run'; leave(c, row); }
      } else {
        row.left = Math.max(0, 1 - row.t / R.stay);
        if (h.speed >= R.bump.v && row.t > 0.3 && dist2(h, row) < R.bump.r ** 2) out(c, e, m, 'pop', R);
        else if (w.struck || rammed(c, row)) out(c, e, m, 'hit', R);
        else if (!row.left) out(c, e, m, 'bored', R);
        else if ((row.next -= DT) <= 0) { row.next = R.every; shoot(c, e, row, R); row.aim = null; }
        else if (row.next < R.twitch && !row.aim) { const at = aim(c, e, row, R); row.aim = at ? { x: at.best.x, z: at.best.z } : null; }
      }
    }
  },
  pace: (c, e, m, route, n) => m.w.off ? 0 : n,
  place(c, e, m) {
    const w = m.w;
    if (!w.off) {
      // (Nobody walks a dizzy body, so its place is the last tick's: first its road, then what it lies beside it.)
      if (w.ox || w.oz) { position(e, m.route, m); e.x += w.ox; e.z += w.oz; if (e.trick !== 'dizzy') { const k = Math.max(0, 1 - DT * 5 / Math.sqrt(w.ox * w.ox + w.oz * w.oz)); w.ox *= k; w.oz *= k; } }
      return;
    }
    const fake = w.row.state === 'fake';
    e.x = fake ? w.row.x : w.x; e.z = fake ? w.row.z : w.z; e.y = fake ? 0 : w.y;
  },
  // On its way it is quick and hard to hit; as a tower nothing hurts it, but a blow of the forest's knocks it out of its shape; dizzy it takes more.
  take(c, e, m, p) {
    const R = rule(c, 'fox'), w = m.w;
    if (w.take > c.tick) return R.take;
    if (w.row.state === 'fake') { if (p?.by === 'wild' || p?.by === 'log' || p?.by === 'ult') w.struck = true; return 0; }
    return w.row.state === 'road' || w.row.state === 'hop' ? R.guard : 1;
  },
  log(c, log) { for (const row of c.s.wild.fox ?? []) if (row.state === 'fake' && dist2(log, row) < 2.2 ** 2) c.mob.get(c.enemyById.get(row.id)).w.struck = true; },
};
