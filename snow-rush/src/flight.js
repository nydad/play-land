import { clamp, damp } from './course.js';
import { elevation } from './rooftops.js';

// Heights are measured above the sloping street, including during flight.
// Both the simulation and the projected landing mark use the same gravity.
export const GRAVITY = 26;
export const BASE_LIMIT = 61.2,
  RUSH_LIMIT = 75;
export const speedLimit = (p) => (p.rush ? RUSH_LIMIT : Math.max(BASE_LIMIT, p.v));

export function airSpeed(p, v, t, dt, grade) {
  const boost = p.boost > t,
    burst = p.burst > t,
    rush = boost && p.rush;
  const target = (p.cruise ?? v) + grade + (boost ? (rush ? 38 : 17) : 0) + (burst ? (boost ? 6 : 13) : 0);
  const rate = v < 19 ? 1.06 : boost || burst ? 2.05 : v < target ? 0.77 : 0.46;
  const limit = rush ? RUSH_LIMIT : Math.max(BASE_LIMIT, v);
  v = damp(v, target, rate, dt);
  if (!rush && v > BASE_LIMIT) v = damp(v, BASE_LIMIT, 2.67, dt);
  return clamp(v, 0, limit);
}

// Choose a reachable part of the next roof. The aim is set only on
// take-off. Steering against the suggestion always wins, even mid-jump.
export function launchGuide(c, p, kicker) {
  if (!c.city || p.v < 12) return null;
  const reach = p.s + (p.v + (kicker ? 4 : 0)) * ((2 * p.vy) / GRAVITY + (p.roofFrom >= 0 ? 0.22 : 0));
  for (const roof of c.roofs) {
    if (roof.a >= reach - 3) break;
    if (roof.b < p.s + p.v * 0.56 || roof.idx === p.roofFrom) continue;
    const mid = (roof.hi + roof.lo) * 0.5;
    const inset = Math.min((roof.hi - roof.lo) * 0.35, 2.1);
    const x = clamp(p.x + p.vx * 0.21, roof.lo + inset, roof.hi - inset);
    if (!kicker && Math.abs(x - p.x) > 7.8) return null;
    return x * 0.64 + mid * 0.36;
  }
  return null;
}

export function airLateral(c, p, x, v, vx, bend, axis, dt) {
  const assist =
    p.guide == null ? 0 : clamp((p.guide - x) * 3.7 - vx * 0.34, -11, 11) * clamp(1 - Math.abs(axis) * 2.5);
  const turn = clamp(axis, -1, 1) * (12.1 + v * 0.123);
  const pull = -bend * v * v * (p.guide == null ? 0.086 : 0.036);
  return damp(vx, turn + pull + assist, c.city ? 6.5 : 5.4, dt);
}

// The eaves block entrances from the side only. Riding up a snowy
// approach and descending onto the tiles must not trigger side guidance.
export function eave(c, roof, s, x, oldX, height) {
  if (!roof || (oldX > roof.lo && oldX < roof.hi)) return x;
  const side = oldX <= roof.lo ? -1 : 1;
  const border = side < 0 ? roof.lo : roof.hi;
  const gap = (x - border) * side;
  if (gap >= 0.71) return x;
  const deficit = elevation(roof, s, border) - height;
  if (deficit <= 0.025) return x;
  const margin = clamp((deficit - 0.025) * 0.9, 0.012, 0.71);
  if (gap >= margin) return x;
  const extent = c.width(s) - 0.71;
  return clamp(border + side * Math.min(margin, Math.max(0.012, (oldX - border) * side + 0.14)), -extent, extent);
}

// Coarse substeps at display time and a refined crossing time keep the
// marker stable without simulating other players or collecting pickups.
// No changes are made to the live rider or to checkpointed course state.
export function predictLanding(c, p, out = {}) {
  if (!p.air) return null;
  let s = p.s,
    x = p.x,
    v = p.v,
    vx = p.vx,
    t = 0,
    y = p.y,
    vy = p.vy;
  const axis = p.axis ?? p.steer ?? 0;
  const dt = 1 / 30;
  for (let i = 0; i < 96; i++) {
    const os = s,
      ox = x,
      oy = y;
    const bend = c.curvature(s);
    v = airSpeed(p, v, t + dt * 0.5, dt, clamp(-c.dy(s) * 28 - 4.6, -3.6, 5));
    vx = airLateral(c, p, x, v, vx, bend, axis, dt);
    x += vx * dt;
    const width = c.width(s) - 0.71;
    if (Math.abs(x) > width) {
      x = clamp(x, -width, width);
      vx *= -0.14;
    }
    s += v * dt;
    y += vy * dt - GRAVITY * dt * dt * 0.5;
    vy -= GRAVITY * dt;
    const roof = c.roof(s);
    const guided = eave(c, roof, s, x, ox, Math.max(oy, y));
    if (guided !== x) {
      vx *= -0.14;
      x = guided;
    }
    const floor = c.deck(s, x) + c.ramp(s, x);
    if (y <= floor && vy <= 0) {
      let lo = 0,
        hi = 1;
      for (let k = 0; k < 5; k++) {
        const u = (lo + hi) * 0.5;
        const ss = os + (s - os) * u,
          xx = ox + (x - ox) * u;
        if (oy + (y - oy) * u > c.deck(ss, xx) + c.ramp(ss, xx)) lo = u;
        else hi = u;
      }
      out.s = os + (s - os) * hi;
      out.x = ox + (x - ox) * hi;
      out.t = t + dt * hi;
      out.deck = c.deck(out.s, out.x);
      out.onRamp = c.ramp(out.s, out.x);
      return out;
    }
    if (y < floor) y = floor;
    t += dt;
  }
  return null;
}
