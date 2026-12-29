import { clamp } from './course.js';
import { pushRoom, RIM } from './obstacles.js';

// The tub has a round rolled rim, 89 cm from the centre. Work in the
// course's downhill/cross-track frame so a bend cannot manufacture a hit.
const DIAMETER = 2 * RIM;
const RELEASE = DIAMETER + 1.02;
const RIM_HEIGHT = 0.72;
const COOLDOWN = 0.36;
const NEXT = ['rim0', 'rim1', 'rim2', 'rim3', 'rim4', 'rim5'];
// The solver is synchronous. All six entries are overwritten before each
// sweep, so these scratch buffers never become persistent replay state.
const startX = new Float64Array(6);
const startV = new Float64Array(6);
const startVx = new Float64Array(6);

function room(c, p, dir, extent, dt, yieldSlide) {
  // The movement step has already integrated vx. Share one travel budget
  // with that step and all five possible contacts during this tick.
  // A slide may also spend 10.5 cm following a rounded obstacle corner.
  const corner = p.slideAt >= 0 && p.slideDir === dir ? 0.105 : 0;
  const allowance = Math.min(dt * 30, dt * (53 - dir * startVx[p.id]) - corner) - dir * (p.x - startX[p.id]);
  const limit = Math.max(0, Math.min(extent - dir * p.x, allowance));
  return pushRoom(c, p, dir, limit, yieldSlide);
}

function rise(c, p, dt) {
  if (p.air) return p.vy || 0;
  if (!p.onRamp || !c.ramp) return 0;
  // Sample backwards to avoid reading a disappearing lip as a drop.
  return clamp((p.onRamp - c.ramp(p.s - p.v * dt, p.x)) / dt, 0, 21);
}

function narrowing(c, rear, lead, side) {
  if (!(rear.slideAt >= 0) || rear.slideDir !== side || rear.air || lead.air) return false;
  if (lead.slideAt >= 0 && lead.slideDir !== -side) return false;
  // The free rider is about to meet the opposite half of a gate. Start
  // yielding while the trailing rim can still follow its own contour.
  const obs = c.obstacles,
    o = obs?.[rear.slideAt];
  if (!o) return false;
  for (let i = Math.max(0, rear.slideAt - 1); i <= rear.slideAt + 1 && i < obs.length; i++) {
    const other = obs[i];
    if (other.s !== o.s || other === o || lead.s > other.s + other.depth + RIM) continue;
    const opening = (other.x - o.x) * side - o.radius - other.radius;
    if (opening > 0 && opening < DIAMETER * 2 && other.s - lead.s < other.depth + RIM + 1.8) return true;
  }
  return false;
}

function kick(p, side, strength) {
  if (strength >= (p.bump || 0)) {
    p.bump = strength;
    p.bumpSide = side;
  }
}

function mass(p) {
  // A powered sled is harder to knock off its line. It is still deflected.
  return p.rush ? 1.62 : p.boost > 0 ? 1.19 : 1;
}

function wallSlide(blocked, free, ratio) {
  // The wall can redirect part of a shove but cannot add kinetic energy
  // to an already departing tub, especially a heavier boosted one.
  const limit = Math.min(26, Math.sqrt(free.vx * free.vx + ratio * blocked.vx * blocked.vx));
  free.vx = clamp(free.vx - blocked.vx * 0.48, -limit, limit);
  blocked.vx = 0;
}

function respond(race, a, b, dt) {
  const ds = b.s - a.s;
  const dx = b.x - a.x;
  const bit = 1 << b.id;
  const held = a.rimMask & bit;
  const distance2 = dx * dx + ds * ds;
  if (distance2 >= RELEASE * RELEASE) {
    if (held) a.rimMask &= ~bit;
    return;
  }

  // Predict one tick of motion, plus up to 3 ms of cushion at launch speed.
  // Project to the closest approach, so a high-speed glancing pass is not
  // mistaken for a head-on hit just because both riders have the same s.
  const vx = a.vx - b.vx;
  const c = race.course;
  // A tub sliding along a leading face retains speed while its actual
  // downhill travel can be zero. Use that bound for clearance only.
  const lead = ds > 0 ? b : a;
  const rear = lead === a ? b : a;
  // At exact centre contact, use the previous lateral order. When both
  // riders follow the exact same groove, split towards a deterministic side.
  const side = Math.sign(dx) || Math.sign(vx) || (a.id < b.id ? 1 : -1);
  const pinch =
    Math.abs(ds) < 1.4 &&
    Math.abs((a.deck || 0) - (b.deck || 0)) < 0.4 &&
    narrowing(c, rear, lead, rear === a ? side : -side);
  if (pinch) {
    // A gap too narrow for two sleds requires single file. Let the
    // leader clear the gate while the other sled follows the contour.
    rear.v = Math.min(rear.v, Math.max(7, startV[rear.id] - 7));
  }
  const vs = a.v - b.v;
  const face = lead.slideAt >= 0 && c.obstacles?.[lead.slideAt];
  const pinned = face && !lead.air && lead.s < face.s && Math.abs(lead.x - face.x) < face.radius + RIM;
  const projected = pinned ? (ds > 0 ? a.v : -b.v) : vs;
  const closing = dx * vx + ds * projected;
  const horizon = dt * (pinned ? 1.9 : 1 + clamp((Math.abs(vs) - 36) / 100));
  const t = closing > 0 ? Math.min(horizon, closing / (vx * vx + projected * projected)) : 0;
  const px = dx - t * vx;
  const ps = ds - t * projected;
  if (px * px + ps * ps >= DIAMETER * DIAMETER) return;

  // Compare the actual bases, including roofs, ramps and jumping. A rider
  // one storey above the street can pass over another without touching.
  const dy = (b.deck || 0) + (b.y || 0) + (b.onRamp || 0) - ((a.deck || 0) + (a.y || 0) + (a.onRamp || 0));
  const mid = (a.s + b.s) * 0.5;
  const height = dy + c.bank(mid) * px + c.dy(mid) * ps;
  let landing = false;
  if (Math.abs(height) >= RIM_HEIGHT || Math.abs(dy) >= RIM_HEIGHT + 0.11) {
    if (held) a.rimMask &= ~bit;
    // Allow up to three ticks to make room for a deep landing. Only
    // separate centres if the rims will still overlap as the gap closes.
    // Keep vertical motion, impulse and scoring untouched until contact.
    if (distance2 > 1.4 * 1.4 || Math.abs(dy) > 1.25) return;
    const descent = Math.sign(dy) * (rise(c, a, dt) - rise(c, b, dt));
    if (descent <= 0) return;
    const until = (Math.abs(dy) - 0.6) / descent;
    if (until < 0 || until > dt * 3) return;
    const lx = dx - until * vx,
      ls = ds - until * vs;
    if (lx * lx + ls * ls > 1.36 * 1.36) return;
    landing = true;
  }
  const dist = Math.sqrt(distance2);
  const nx = dist > 0.001 ? dx / dist : side;
  const ns = dist > 0.001 ? ds / dist : 0;
  const approach = Math.max(0, nx * vx + ns * vs);
  const fresh = !held && !(a[NEXT[b.id]] > race.time);
  const ma = mass(a),
    mb = mass(b);
  const wa = mb / (ma + mb),
    wb = 1 - wa;
  const rush = !!(a.rush || b.rush);
  const air = a.air || b.air;

  // Resolve residual overlap on x only. The wall absorbs the unavailable
  // share of an impulse and the free sled takes extra separation instead.
  const extentA = c.width(a.s) - 0.71;
  const extentB = c.width(b.s) - 0.71;
  const roomA = room(c, a, -side, extentA, dt, pinch && lead === b);
  const roomB = room(c, b, side, extentB, dt, pinch && lead === a);
  const span = landing ? 1.36 : DIAMETER;
  const chord = Math.sqrt(Math.max(0, span * span - Math.min(ps * ps, ds * ds)));
  const gap = Math.max(0, chord - Math.abs(dx));
  const correction = Math.min(gap, dt * (landing ? 38 : 46));
  const pushA = Math.min(roomA, Math.max(correction * wa, correction - roomB));
  const pushB = Math.min(roomB, Math.max(correction * wb, correction - roomA));
  a.x -= side * pushA;
  b.x += side * pushB;
  if (landing) return;

  // A partly elastic normal impulse and sliding friction at the metal /
  // plastic edge. Resting contact has no restitution. Bound the transfer
  // along the track to keep a launch or a boost from stopping instantly.
  const impulse = approach * (1 + (fresh ? (rush ? 0.41 : 0.28) : 0));
  const friction = clamp(ns * vx - nx * vs, -impulse * 0.11, impulse * 0.11);
  // While queuing, lateral sliding against the gate must not transfer
  // downhill speed from the slower, yielding tub to the escaping one.
  const transfer = pinch && rear.v <= lead.v ? 0 : fresh ? 14 : 4.4;
  const forward = clamp(ns * impulse - nx * friction, -transfer, transfer);
  const shear = nx * impulse + ns * friction;
  // A direct rear impact glances off the rounded rim instead of locking
  // both sleds nose-to-tail. Deflect sideways without ever rewinding s.
  const glance = Math.abs(ns) * Math.max(0, approach - 1) * (rush ? 0.46 : 0.38);
  const deflection = Math.max(0, shear * side, glance - Math.max(0, -vx * side));
  // Do not convert more forward motion into lateral motion than the
  // relative speed permits. This matters when a stationary tub is clipped
  // diagonally at full launch speed and the forward transfer is capped.
  const lateralBudget = Math.max(0, vx * vx + forward * (2 * vs - forward));
  const lateral = side * Math.min(deflection, Math.max(0, vx * side + Math.sqrt(lateralBudget)));
  a.v = clamp(a.v - wa * forward, Math.max(0, startV[a.id] - 10), Math.min(75, startV[a.id] + 10));
  b.v = clamp(b.v + wb * forward, Math.max(0, startV[b.id] - 10), Math.min(75, startV[b.id] + 10));
  a.vx = clamp(a.vx - wa * lateral, -26, 26);
  b.vx = clamp(b.vx + wb * lateral, -26, 26);

  if (extentA + side * a.x < 0.001 && a.vx * side < 0) wallSlide(a, b, ma / mb);
  if (extentB - side * b.x < 0.001 && b.vx * side > 0) wallSlide(b, a, mb / ma);

  // Rider scalars are copied into the replay checkpoints. A shared mutable
  // pair cache would change collision timing after seeking backwards.
  a.rimMask = (a.rimMask || 0) | bit;
  if (!fresh || (approach < 0.6 && dist > DIAMETER - 0.04)) return;
  a[NEXT[b.id]] = race.time + COOLDOWN;
  const strength = clamp((0.21 + approach / 26 + (rush ? 0.18 : 0)) * (air ? 0.78 : 1));
  kick(a, -side, strength);
  kick(b, side, strength);
  if (a === race.me || b === race.me) {
    race.stats.bumps = (race.stats.bumps || 0) + 1;
    race.event('bump', { side: a === race.me ? -side : side, strength, rush });
  }
}

// Called after all six independent movement steps, before ranking and
// recording. Fifteen pairs at most. No geometry, sorting or per-tick arrays.
export function resolveContacts(race, dt) {
  const riders = race.riders;
  const active = !race.done && !(race.time < 0);
  for (const p of riders) {
    if (p.ghost) continue;
    if (p.bump) p.bump = Math.max(0, p.bump - dt * 2.8);
    if (Number.isFinite(p.finish) || !active) continue;
    // A rider can be touched by all five rivals in one tick. Limit total
    // lateral correction against the original pose, not against each push.
    startX[p.id] = p.x;
    startV[p.id] = p.v;
    startVx[p.id] = p.vx;
  }
  if (!active) return;
  for (let i = 0; i < riders.length; i++) {
    const a = riders[i];
    if (a.ghost || Number.isFinite(a.finish)) continue;
    for (let j = i + 1; j < riders.length; j++) {
      const b = riders[j];
      if (!b.ghost && !Number.isFinite(b.finish)) respond(race, a, b, dt);
    }
  }
}
