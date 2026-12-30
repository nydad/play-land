import { Village } from './village.js';
import { plans } from './village-math-plans.js';
import { Journey } from './village-physics.js';
import { VillageLens, angleDelta } from './village-lens.js';
import { damp, clamp, smooth } from './course.js';

export const pictures = ['lanterns', 'paris', 'coast', 'moscow', 'london', 'newyork', 'sydney', 'himalaya'].map(
  (name) => name + '.webp',
);
export const scarves = [0xffb12b, 0xf46686, 0x24ddc2];
// These pitched roofs sit off the direct rescue paths. The clues live
// on the optional paper map; nothing marks them on the regular HUD.
export const craneRoofs = [
  [29, 17, 68],
  [16, 28, 46],
  [12, 35, 55],
  [3, 4, 5],
  [3, 4, 5],
  [3, 4, 5],
  [3, 4, 5],
  [3, 4, 5],
];
export function loadAlbum(src) {
  const theme = Number.isInteger(src?.theme) && pictures[src.theme] ? src.theme : 0;
  const keeps = pictures.map((_, i) => {
    const o = src?.keeps?.[i];
    const valid = Number.isInteger(o?.roof) && o.roof >= 0 && o.roof < plans[i].length;
    const saved = valid && Number.isInteger(o?.saved) && o.saved > 0 && o.saved <= 7 ? o.saved : 0;
    return {
      cranes: Number.isInteger(o?.cranes) && o.cranes >= 0 && o.cranes <= 7 ? o.cranes : 0,
      saved,
      roof: saved ? o.roof : null,
      complete: o?.complete === true,
    };
  });
  return { theme, keeps };
}
export function nearest(j) {
  const p = j.me;
  let best = Infinity,
    target = 3;
  for (let i = 0; i < j.found.length; i++) {
    if (j.found[i]) continue;
    const f = j.village.friends[i];
    const d = (f.x - p.x) ** 2 + (f.z - p.z) ** 2;
    if (d < best) {
      best = d;
      target = i;
    }
  }
  return target;
}
export function aimAt(j, index = nearest(j)) {
  if (index < 3 && j.found[index]) index = nearest(j);
  j.tracking = index;
  const point = index === 3 ? j.village.goal : j.village.friends[index];
  j.lens.face(point);
  j.highlight = 2;
}
// Record a trail by *distance*, so followers don't simply pile up when the
// player stops or shrink the party at low frame rates. Each young penguin
// takes the exact path over the lip and across the gap the player chose.
class Footprints {
  constructor(p) {
    this.path = Array.from({ length: 98 }, () => ({ x: p.x, y: p.y, z: p.z, v: p.v, air: false, yaw: p.yaw, step: 0 }));
    this.head = 0;
    this.walked = 0;
    // Extend the path a few metres behind the restored rider. The first
    // few steps tween from these samples instead of flipping the flock.
    for (let i = 1; i <= 48; i++) {
      const q = this.path[this.path.length - i];
      q.step = -0.1 * i;
      q.x += Math.sin(p.yaw) * q.step;
      q.z -= Math.cos(p.yaw) * q.step;
    }
  }
  trace(p) {
    const prev = this.path[this.head];
    const step = Math.hypot(p.x - prev.x, p.z - prev.z, (p.y - prev.y) * 0.65);
    if (step < 0.099) return;
    this.head = (this.head + 1) % this.path.length;
    this.walked += step;
    const o = this.path[this.head];
    o.x = p.x;
    o.y = p.y;
    o.z = p.z;
    o.yaw = p.yaw;
    o.step = this.walked;
    o.air = !!p.air;
    o.v = p.v;
  }
  where(back, b) {
    let i = this.head;
    const end = this.walked - back;
    while (this.path[i].step > end) {
      const k = i === 0 ? this.path.length - 1 : i - 1;
      if (this.path[k].step >= this.path[i].step) break;
      i = k;
    }
    const p = this.path[i];
    const next = this.path[(i + 1) % this.path.length];
    const t = clamp((end - p.step) / Math.max(0.001, next.step - p.step));
    b.x = p.x + (next.x - p.x) * t;
    b.z = p.z + (next.z - p.z) * t;
    b.y = p.y + (next.y - p.y) * t;
    b.yaw = p.yaw + angleDelta(p.yaw, next.yaw) * t;
    b.air = p.air;
  }
}
export function createJourney(album, { kit, trail, settings }, fresh = false) {
  const v = new Village(album.theme),
    resume = album.keeps[album.theme];
  const j = new Journey(v);
  j.kit = kit;
  j.trail = trail;
  j.tracking = 0;
  j.highlight = 0;
  j.idle = 0;
  j.regroup = 0;
  j.seconds = 0;
  j.celebrate = 0;
  j.warp = 0;
  j.order = [];
  const roof = v.houses[resume.roof];
  if (!fresh && resume.saved && roof) {
    j.release(0, 0);
    const p = j.me;
    p.x = roof.x;
    p.z = roof.z;
    p.y = roof.eave + roof.h;
    p.houseId = roof.id;
    j.found = j.found.map((_, i) => !!(resume.saved & (1 << i)));
    j.tracking = nearest(j);
    const dest = j.tracking === 3 ? v.goal : v.friends[j.tracking];
    p.yaw = Math.atan2(dest.x - p.x, p.z - dest.z);
    j.tilt(true);
    j.idle = j.regroup = 1;
    j.found.forEach((saved, i) => {
      if (saved) j.order.push(i);
    });
  }
  j.treasures = craneRoofs[v.theme].map((id, i) => {
    const h = v.houses[id],
      found = !!(resume.cranes & (1 << i));
    return { x: h.x, y: h.eave + h.h, z: h.z, houseId: id, found, age: found ? 1 : 0 };
  });
  j.companions = v.friends.map(({ x, y, z }, i) => ({
    x,
    y,
    z,
    yaw: Math.PI,
    free: j.found[i],
    air: false,
    age: j.found[i] ? 1 : 0,
    scarf: scarves[i],
  }));
  j.lens = new VillageLens(j, globalThis.innerWidth || 960, globalThis.innerHeight || 540, settings.motion);
  j.lens.yaw = j.lens.facing = j.me.yaw;
  j.lens.tick(j, 0);
  j.footprints = new Footprints(j.me);
  follow(j, 0, []);
  return j;
}
// A distance trail stops as soon as the bowl does. When the player rests,
// let the chicks finish their leap and perch beside them. Pick spots on
// the same roof (or alley), including on corners of narrow sheds.
function perch(j, b, n) {
  const p = j.me,
    v = j.village;
  let best = Infinity;
  const side = n === 0 ? 1 : n === 1 ? -1 : 0;
  const bearing = p.yaw + Math.PI - side * 1.18;
  for (let k = 0; k < 32; k++) {
    const turn = (Math.ceil(k / 2) * (k % 2 ? -1 : 1) * Math.PI) / 16;
    const a = bearing + turn,
      d = 1.61 + (n === 2 ? 0.32 : 0);
    const x = p.x + d * Math.sin(a),
      z = p.z - d * Math.cos(a);
    const house = v.houseAt(x, z);
    if ((house?.id ?? null) !== p.houseId) continue;
    let score = Math.abs(turn);
    if (house && (Math.abs(x - house.x) > house.w / 2 - 0.35 || Math.abs(z - house.z) > house.d / 2 - 0.35)) score += 4;
    for (let m = 0; m < n; m++) {
      const q = j.companions[j.order[m]];
      const r2 = (q.restX - x) ** 2 + (q.restZ - z) ** 2;
      if (r2 < 1.1) score += 10 * (1.1 - r2);
    }
    if (score < best) {
      best = score;
      b.restX = x;
      b.restZ = z;
      if (!score) break;
    }
  }
  if (!Number.isFinite(best)) {
    b.restX = p.x;
    b.restZ = p.z;
  }
  b.restY = v.surface(b.restX, b.restZ);
  b.restYaw = Math.atan2(p.x - b.restX, b.restZ - p.z);
}
export function follow(j, dt, events) {
  const p = j.me,
    v = j.village;
  j.seconds += dt;
  j.warp = damp(j.warp, 0, 6, dt);
  j.celebrate = Math.max(0, j.celebrate - dt);
  j.highlight = Math.max(0, j.highlight - dt);
  for (const e of events) {
    if (e.type === 'rescue') {
      j.order.push(e.index);
      j.companions[e.index].free = true;
      j.tracking = nearest(j);
      j.lens.guide(j.tracking === 3 ? v.goal : v.friends[j.tracking]);
      j.celebrate = 1;
      j.highlight = 1.6;
    }
    if (e.type === 'finish') j.celebrate = 1.7;
    if (e.type === 'go' || e.type === 'boost') j.warp = 0.32;
  }
  if (j.aiming) return;
  j.footprints.trace(p);
  const wasResting = j.idle >= 0.25;
  j.idle = !p.air && !j.done && p.v < 0.45 ? j.idle + dt : 0;
  const resting = j.idle >= 0.25;
  j.regroup = clamp(j.regroup + dt * (resting ? 1.85 : -3.7));
  if (resting && (!wasResting || j.companions[j.order.at(-1)]?.restX == null)) {
    for (let n = 0; n < j.order.length; n++) perch(j, j.companions[j.order[n]], n);
  }
  for (let i = 0; i < j.treasures.length; i++) {
    const q = j.treasures[i];
    if (q.found) {
      q.age += dt;
      continue;
    }
    if (!j.done && p.houseId === q.houseId && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 6.25) {
      q.found = true;
      j.charge = 1;
      events.push({ type: 'crane', index: i });
    }
  }
  for (let i = 0; i < j.companions.length; i++) {
    const b = j.companions[i];
    if (!b.free) {
      b.yaw += angleDelta(b.yaw, Math.atan2(p.x - b.x, b.z - p.z)) * (1 - Math.exp(-2.5 * dt));
      continue;
    }
    b.age += dt;
    const n = j.order.indexOf(i);
    const side = n % 2 ? -1 : 1;
    const dist = 1.49 + n * 1.18;
    const ox = b.x,
      oy = b.y,
      oz = b.z;
    j.footprints.where(dist, b);
    const shift = side * (0.45 + 0.36 * smooth((7 - p.v) / 7));
    if (j.done) {
      const a = p.yaw + (n - 1) * 1.17;
      b.x = p.x + Math.sin(a) * 1.87;
      b.z = p.z - Math.cos(a) * 1.87;
      b.air = false;
      b.y = v.surface(b.x, b.z);
      b.yaw = p.yaw;
      // The reunion is framed from the front. Ease each chick into the
      // little fan beside the bowl instead of teleporting on the last step.
      const blend = clamp(dt / Math.max(0.02, 0.59 - j.finishTime));
      b.x = ox + (b.x - ox) * blend;
      b.z = oz + (b.z - oz) * blend;
      b.y = oy + (b.y - oy) * blend;
    } else {
      if (j.footprints.walked < dist) b.y = v.surface(b.x, b.z);
      const tx = b.x + Math.cos(b.yaw) * shift,
        tz = b.z + Math.sin(b.yaw) * shift;
      const h = v.surface(tx, tz);
      if ((b.air && h <= b.y) || Math.abs(h - b.y) < 0.6) {
        b.x = tx;
        b.z = tz;
        if (!b.air) b.y = h;
      }
      if (j.regroup > 0 && b.restX != null) {
        const t = smooth(j.regroup);
        b.x += (b.restX - b.x) * t;
        b.z += (b.restZ - b.z) * t;
        b.y += (b.restY - b.y) * t;
        b.yaw += angleDelta(b.yaw, b.restYaw) * t;
        if (t === 1) b.air = false;
      }
    }
    if (b.age < 0.42) {
      const k = clamp(dt / Math.max(0.01, 0.42 - b.age));
      b.x = ox + (b.x - ox) * k;
      b.z = oz + (b.z - oz) * k;
      b.y = oy + (b.y - oy) * k;
    }
  }
}
