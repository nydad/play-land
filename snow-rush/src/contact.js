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
  const vs = a.v - b.v;
  const closing = dx * vx + ds * vs;
  const horizon = dt * (1 + clamp((Math.abs(vs) - 36) / 100));
  const t = closing > 0 ? Math.min(horizon, closing / (vx * vx + vs * vs)) : 0;
  const px = dx - t * vx;
  const ps = ds - t * vs;
  if (px * px + ps * ps >= DIAMETER * DIAMETER) return;

  // Compare the actual bases, including roofs, ramps and jumping. A rider
  // one storey above the street can pass over another without touching.
  const c = race.course;
  const dy = (b.deck || 0) + (b.y || 0) + (b.onRamp || 0) - ((a.deck || 0) + (a.y || 0) + (a.onRamp || 0));
  const mid = (a.s + b.s) * 0.5;
  const height = dy + c.bank(mid) * px + c.dy(mid) * ps;
  if (Math.abs(height) >= RIM_HEIGHT || Math.abs(dy) >= RIM_HEIGHT + 0.11) {
    if (held) a.rimMask &= ~bit;
    return;
  }
  const dist = Math.sqrt(distance2);
  // At exact centre contact, use the previous lateral order. When both
  // riders follow the exact same groove, split towards a deterministic side.
  const side = Math.sign(dx) || Math.sign(vx) || (a.id < b.id ? 1 : -1);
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

  // A partly elastic normal impulse and sliding friction at the metal /
  // plastic edge. Resting contact has no restitution. Bound the transfer
  // along the track to keep a launch or a boost from stopping instantly.
  const impulse = approach * (1 + (fresh ? (rush ? 0.41 : 0.28) : 0));
  const friction = clamp(ns * vx - nx * vs, -impulse * 0.11, impulse * 0.11);
  const transfer = fresh ? 14 : 4.4;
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

  // Resolve residual overlap on x only. The wall absorbs the unavailable
  // share of an impulse and the free sled takes extra separation instead.
  const extentA = c.width(a.s) - 0.71;
  const extentB = c.width(b.s) - 0.71;
  const roomA = pushRoom(
    c,
    a,
    -side,
    Math.max(0, Math.min(extentA + side * a.x, dt * 30 + side * (a.x - startX[a.id]))),
  );
  const roomB = pushRoom(
    c,
    b,
    side,
    Math.max(0, Math.min(extentB - side * b.x, dt * 30 - side * (b.x - startX[b.id]))),
  );
  const chord = Math.sqrt(Math.max(0, DIAMETER * DIAMETER - Math.min(ps * ps, ds * ds)));
  const gap = Math.max(0, chord - Math.abs(dx));
  const correction = Math.min(gap, dt * 46);
  const pushA = Math.min(roomA, Math.max(correction * wa, correction - roomB));
  const pushB = Math.min(roomB, Math.max(correction * wb, correction - roomA));
  a.x -= side * pushA;
  b.x += side * pushB;
  if (extentA + side * a.x < 0.001 && a.vx * side < 0) {
    b.vx = clamp(b.vx - a.vx * 0.48, -26, 26);
    a.vx = 0;
  }
  if (extentB - side * b.x < 0.001 && b.vx * side > 0) {
    a.vx = clamp(a.vx - b.vx * 0.48, -26, 26);
    b.vx = 0;
  }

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
