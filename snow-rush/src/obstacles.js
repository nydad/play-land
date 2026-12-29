import { clamp } from './course.js';

// Collision shapes use the same dimensions as the meshes in furniture.js.
// Radius of the rolled lip and the smaller base of the circular sled.
export const RIM = 0.89;
export const AC_HEIGHT = 2.55,
  AC_DEPTH = 1.32;
export function obstacle(o, city) {
  const rock = o.type === 'rock';
  return {
    s: o.s,
    x: o.x,
    width: o.width,
    type: o.type,
    radius: o.width / 2,
    depth: rock ? (city ? AC_DEPTH : 0.358 * o.width) : 0.205,
    height: rock ? (city ? AC_HEIGHT : 3.04) : 1.23,
    round: rock && !city,
    source: o,
  };
}

// Swept ellipse in the moving sled frame. Inside an expanded ellipse the
// quadratic gives the entry time. Test the crown and both low shoulder rocks.
function ellipse(x, z, dx, dz, w, d) {
  const u = x / w,
    v = z / d,
    du = dx / w,
    dv = dz / d;
  const C = u * u + v * v - 1;
  if (C <= 0) return 0;
  const A = du * du + dv * dv,
    B = u * du + v * dv;
  if (B >= 0 || !A) return 2;
  const discriminant = B * B - A * C;
  return discriminant < 0 ? 2 : (-B - Math.sqrt(discriminant)) / A;
}
// Slab test with circular corners. This keeps a glancing hit from being
// reported at the empty corners of an expanded bounding box.
function slab(x, z, dx, dz, w, d) {
  let lo = 0,
    hi = 1;
  if (Math.abs(dx) < 1e-9) {
    if (Math.abs(x) > w) return 2;
  } else {
    let a = (-w - x) / dx,
      b = (w - x) / dx;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  if (Math.abs(dz) < 1e-9) {
    if (Math.abs(z) > d) return 2;
  } else {
    let a = (-d - z) / dz,
      b = (d - z) / dz;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  return hi >= lo ? lo : 2;
}
export function sweep(o, x, z, dx, dz, y) {
  if (y >= o.height) return 2;
  if (o.round) {
    const q = clamp((y - 1.2) / 1.9),
      scale = 1 - 0.42 * q * q;
    let t = ellipse(x, z, dx, dz, o.radius * scale + RIM, o.depth * scale + RIM);
    if (y < 1.74)
      t = Math.min(t, ellipse(x + o.width * 0.33, z + 0.61, dx, dz, o.width * 0.2 + RIM, o.width * 0.23 + RIM));
    if (y < 1.42)
      t = Math.min(t, ellipse(x - o.width * 0.28, z + 0.8, dx, dz, o.width * 0.226 + RIM, o.width * 0.23 + RIM));
    return t;
  }
  const w = o.radius,
    d = o.depth;
  let t = Math.min(slab(x, z, dx, dz, w + RIM, d), slab(x, z, dx, dz, w, d + RIM));
  if (t > 0)
    for (let i = -1; i <= 1; i += 2)
      for (let j = -1; j <= 1; j += 2) t = Math.min(t, ellipse(x + i * w, z + j * d, dx, dz, RIM, RIM));
  return t;
}

// Cross-section of the same expanded collision volume used by the sweep.
// At a given depth, find the furthest edge in the desired direction, including
// the two smaller rocks. Sliding against only the main boulder clips them.
function chord(z, w, d) {
  return Math.abs(z) <= d ? w * Math.sqrt(Math.max(0, 1 - (z / d) ** 2)) : -Infinity;
}
function edge(o, z, y, side) {
  if (y >= o.height || y < -0.67) return -Infinity;
  if (!o.round) {
    const end = Math.max(0, Math.abs(z) - o.depth);
    return end <= RIM ? o.radius + Math.sqrt(Math.max(0, RIM * RIM - end * end)) : -Infinity;
  }
  const scale = 1 - 0.42 * clamp((y - 1.2) / 1.9) ** 2;
  let radius = chord(z, o.radius * scale + RIM, o.depth * scale + RIM);
  if (y < 1.74)
    radius = Math.max(radius, chord(z + 0.61, o.width * 0.2 + RIM, o.width * 0.23 + RIM) - side * o.width * 0.33);
  if (y < 1.42)
    radius = Math.max(radius, chord(z + 0.8, o.width * 0.226 + RIM, o.width * 0.23 + RIM) + side * o.width * 0.28);
  return radius;
}

// Use the actual passable width at the obstacle, never the approach width.
// Some rocks and fences are paired. Only commit to a side that admits
// the whole tub, otherwise a rider can be pinned against the snow bank.
function sideLimit(o, dir) {
  return o.radius + RIM + (o.round ? o.width * (dir < 0 ? 0.03 : 0.006) : 0);
}
function freeSide(c, o, dir) {
  let wall = Math.min(c.width(o.s), c.width(o.s - 2), c.width(o.s + 2)) - 0.71;
  // Include narrow, non-rideable parapets in the clearance check. Otherwise
  // the rim gets sent into an alley thinner than the tub and snaps back.
  const roof = c.roof?.(o.s);
  if (roof && c.deck(o.s, o.x) > 0.35) {
    const side = dir < 0 ? -roof.lo : roof.hi;
    if (side > wall - 1.1) wall = Math.min(wall, side - 0.03);
  }
  return wall - o.x * dir - sideLimit(o, dir) > 0.12;
}
// The lowest part of the rock is a cluster of overlapping lobes. A front
// contact must leave enough room to slide past the next lobe. Fill just
// the shallow hollows between shoulder crowns. In a dead-end gap with a
// wall, reserve the full leading face so the tub can only slide inward.
function leadingFace(c, o, x, z, dx, dz, y) {
  if (dz <= 0 || y >= o.height || y < -0.67) return 2;
  const left = !freeSide(c, o, -1);
  const right = !freeSide(c, o, 1);
  if (!left && !right && (!o.round || y >= 1.74)) return 2;
  const w = o.width;
  const lo = left ? -sideLimit(o, -1) : o.round && y < 1.74 ? -w * 0.33 : 0;
  const hi = right ? sideLimit(o, 1) : o.round && y < 1.42 ? w * 0.28 : 0;
  let front = o.depth;
  if (o.round) {
    front *= 1 - 0.42 * clamp((y - 1.2) / 1.9) ** 2;
    if (y < 1.74) front = Math.max(front, w * 0.23 + (y < 1.42 ? 0.8 : 0.61));
  }
  const face = -front - RIM - 0.003;
  if (z > face) return 2;
  const t = (face - z) / dz;
  const hit = x + dx * t;
  return t <= 1 && hit >= lo && hit <= hi ? t : 2;
}
function slideDirection(c, p, o, x) {
  const dir = Math.abs(x) > 0.24 ? Math.sign(x) : Math.abs(p.vx) > 0.5 ? Math.sign(p.vx) : o.x > 0 ? -1 : 1;
  return freeSide(c, o, dir) ? dir : -dir;
}
const pad = 0.008;

// The rider-vs-rider solver runs after scenery. A sideways nudge cannot
// force either tub back through an obstacle it has just slid off.
export function pushRoom(c, p, dir, amount, yielding = false) {
  // If two tubs meet right on a parapet, transfer the remaining impulse
  // to the other tub. Cross the ledge on the next clean integration step,
  // so the drop retains its actual take-off altitude.
  const roof = c.roof?.(p.s);
  if (roof && !p.air && p.deck > 0.35) {
    const room = dir < 0 ? p.x - roof.lo : roof.hi - p.x;
    amount = Math.min(amount, Math.max(0, room - 0.001));
  } else if (roof && c.deck(p.s, (roof.lo + roof.hi) * 0.5) > p.y + 0.35) {
    const room = dir > 0 ? roof.lo - p.x : p.x - roof.hi;
    if (room >= 0) amount = Math.min(amount, Math.max(0, room - 0.01));
  }
  const obs = c.obstacles;
  if (!obs?.length || !c.items.length || amount <= 0) return amount;
  for (let i = p.hazard || 0; i < obs.length; i++) {
    const o = obs[i],
      z = p.s - o.s;
    if (z < -4.5) break;
    if (z > o.depth + RIM + 0.05 || Math.abs(p.x - o.x) > o.radius + 1.5) continue;
    // A trailing sled at a narrow gate may wait on its own contour.
    // The obstacle cross-section still blocks any actual penetration.
    if (!yielding && p.slideAt === i && dir !== p.slideDir) return 0;
    const y = p.deck + p.y + p.onRamp - c.deck(o.s, o.x);
    const extent = edge(o, z, y, -dir);
    if (extent === -Infinity) continue;
    const gap = (o.x - p.x) * dir - extent;
    if (gap >= -0.03) amount = Math.min(amount, Math.max(0, gap - pad));
  }
  return amount;
}

function bounce(p, level, height) {
  // Airborne y is always measured from the street. Deck belongs to ground
  // contact only. Otherwise the next flight tick would subtract the roof.
  p.deck = 0;
  p.y = level + height + 0.045;
  p.onRamp = 0;
  p.air = 0.0001;
  p.vy = 4.2;
  p.hang = (p.vy + Math.sqrt(p.vy * p.vy + 52 * (p.y - level))) / 26;
  p.failedTrick = true;
  p.trickReady = false;
  p.trick = p.spin = p.tilt = 0;
}

// During descent, the lip can meet a low shoulder (or the widening slope
// of the crown) under the old x/s even before the next forward step. In
// that case, lift to the local contact height, never the full rock height.
// Only these rare landings require a height search.
function landOnRock(p, o, level, y0, y1, oldS, oldX) {
  if (!o.round || !p.air || y1 < 0.65) return;
  const x = p.x - o.x,
    z = p.s - o.s;
  if (sweep(o, x, z, 0, 0, y1) !== 0) return;
  let lo = y1,
    hi = o.height;
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) * 0.5;
    if (sweep(o, x, z, 0, 0, mid) === 0) lo = mid;
    else hi = mid;
  }
  if (hi > y0 + 0.12) {
    // A shoulder can also obstruct the sideways slide. Stop at its side
    // instead of teleporting the tub vertically up onto the rock.
    hi = y0 + 0.12;
    const dx = p.x - oldX,
      ds = p.s - oldS;
    const t = clamp(sweep(o, oldX - o.x, oldS - o.s, dx, ds, hi) - 0.002);
    p.x = oldX + t * dx;
    p.s = oldS + t * ds;
  }
  bounce(p, level, hi);
}

// Clip the movement to the vertical interval of the obstacle before sweeping
// the footprint. A landing after the far edge is an ordinary clean landing.
function entry(c, o, x, z, dx, ds, y0, y1) {
  if (Math.min(y0, y1) >= o.height || Math.max(y0, y1) < -0.67) return 2;
  const dy = y1 - y0;
  const lo = y0 >= o.height ? (o.height - y0) / dy : y0 < -0.67 ? (-0.67 - y0) / dy : 0;
  const hi = y1 >= o.height ? (o.height - y0) / dy : y1 < -0.67 ? (-0.67 - y0) / dy : 1;
  if (hi < lo) return 2;
  const startX = x + dx * lo,
    startZ = z + ds * lo,
    vx = dx * (hi - lo),
    vz = ds * (hi - lo);
  const y = Math.max(-0.67, Math.min(y0, y1));
  const t = Math.min(sweep(o, startX, startZ, vx, vz, y), leadingFace(c, o, startX, startZ, vx, vz, y));
  return t <= 1 ? lo + (hi - lo) * t : 2;
}

export function resolveObstacles(r, p, oldS, oldX, oldH, dt) {
  const c = r.course,
    obs = c.obstacles;
  if (!c.items.length || !obs.length) return;
  // A cursor per rider keeps the cost independent of course length. It is
  // checkpointed with the rider so replay seeks take exactly the same path.
  while (p.hazard < obs.length && obs[p.hazard].s < oldS - 5) p.hazard++;
  const dx = p.x - oldX,
    ds = p.s - oldS;
  for (let i = p.hazard; i < obs.length; i++) {
    const o = obs[i];
    if (o.s > p.s + 4.5) break;
    if (o.s + o.depth + 1.3 < oldS || Math.abs(o.x - p.x) > o.radius + 2.6) continue;
    const x = oldX - o.x,
      z = oldS - o.s,
      level = c.deck(o.s, o.x);
    const y0 = oldH - level,
      y1 = p.deck + p.onRamp + p.y - level;
    const active = p.slideAt === i;
    const ry = Math.min(y0, y1);
    const t = entry(c, o, x, z, dx, ds, y0, y1);
    if (t > 1 && !active) continue;
    if (ry >= o.height || Math.max(y0, y1) < -0.67) continue;
    const rx = x + dx * Math.min(t, 1);
    const dir = active ? p.slideDir : slideDirection(c, p, o, rx);
    const top = t <= 1 && y0 >= o.height - 0.035 && y1 < o.height && p.vy < 0;
    if (!active) {
      p.slideAt = i;
      p.slideDir = dir;
      p.lastObstacle = i;
      r.impact(p, o, Math.abs(rx) > o.radius - 0.02 || top);
    }
    if (top) {
      bounce(p, level, o.height);
      break;
    }
    if (y1 < -0.67 || y1 >= o.height) continue;
    // Apply the side impulse while preserving downhill distance. A flat
    // fence holds the sled at its leading face. Curved rocks allow a
    // continuous slide around the actual silhouette of the compound shape.
    const outside = dir * x > sideLimit(o, dir) + 0.07;
    if (outside && t > 1) continue;
    const speed = clamp(13 + o.radius * 1.45, 15, 21);
    const advance = Math.max(dir * dx, speed * dt);
    const wall = c.width(p.s) - 0.71;
    p.x = clamp(oldX + dir * advance, -wall, wall);
    const separation = (p.x - o.x) * dir;
    const remaining = edge(o, p.s - o.s, y1, dir) - separation + pad;
    const stop = leadingFace(c, o, p.x - o.x, z, 0, ds, y1);
    if (stop <= 1) {
      p.s = oldS + ds * clamp(stop - 0.001);
      if (active) p.v = Math.min(p.v, 20);
    } else if (remaining > 0) {
      if (remaining < 0.105 && wall - dir * p.x >= remaining) {
        p.x += dir * remaining;
      } else if (z < 0) {
        // Test the *new* x against the whole longitudinal sweep. This avoids
        // jumping through the leading edge at high speed or moving backwards
        // to escape a wall when the tub has already made contact.
        const safe = sweep(o, p.x - o.x, z, 0, ds, y1);
        p.s = oldS + ds * clamp(safe - 0.001);
        if (active) p.v = Math.min(p.v, 20);
      } else if (remaining < 0.35) {
        p.x += dir * Math.min(remaining, wall - dir * p.x);
      }
    }
    if (!active && t < 1) p.s = oldS + Math.min(p.s - oldS, Math.max(0, t - 0.001) * ds);
    // Keep enough speed to slide clear without catapulting the rider into
    // the bank. Lateral velocity normally damps at 9.6/s on the ground.
    const room = Math.max(0, wall - dir * p.x - 0.05);
    p.vx = dir * Math.min(Math.max(speed, dir * p.vx), room * (p.air ? 4.5 : 8));
    landOnRock(p, o, level, y0, y1, oldS, oldX);
    break;
  }
  if (p.slideAt >= 0) {
    const o = obs[p.slideAt];
    if (p.s > o.s + o.depth + RIM + 0.14) p.slideAt = -1;
  }
}
// A near miss is awarded only after the back rim clears the far face. No
// pickup can be awarded for a prior crash or a landing on top of the rock.
export function checkMiss(r, p, oldS) {
  const obs = r.course.obstacles;
  if (!r.course.items.length) return;
  for (let i = p.hazard; i < obs.length; i++) {
    const o = obs[i];
    if (o.s > p.s) break;
    const mark = o.s + o.depth + RIM + 0.03;
    if (oldS >= mark || p.s < mark || p.lastObstacle === i || p.hit > 0) continue;
    const dx = Math.abs(p.x - o.x) - o.radius;
    const height = p.deck + p.y + p.onRamp - r.course.deck(o.s, o.x);
    if (dx >= 1.78 || height < -0.67 || height > o.height + 2.9) continue;
    r.points(0.125);
    r.stats.near++;
    r.burst(p, 0.45, 1.8);
    r.event('near', { jump: dx < RIM });
  }
}
