import { air, accelerate, STEP, trimSink, canopyTrim } from './aero.js';

const copy = [
  'x',
  'y',
  'z',
  'vx',
  'vy',
  'vz',
  'yaw',
  'tuck',
  'flare',
  'brake',
  'bank',
  'rollRate',
  'time',
  'aoa',
  'suitLift',
  'suitDrag',
];

// Predict the neutral *game* canopy, not an intercept or an autopilot.
// Re-use the live polar for the short transient, then coast at trim in
// the same changing wind. An estimate every ~150 ms is sufficient for
// this instrument. The pilot can still bank, brake and change the result.
export function forecast(f, out) {
  const w = f.world,
    lz = w.lz;
  if (
    f.phase !== 'canopy' ||
    f.clearance < 2.5 ||
    f.y > lz.y + 190 ||
    f.y < lz.y - 10 ||
    (f.x - lz.x) ** 2 + (f.z - lz.z) ** 2 > 530 ** 2
  )
    return false;
  const p = (out.state ??= { phase: 'canopy', opening: 1, wind: {} });
  for (const key of copy) p[key] = f[key];
  let floor = f.y - f.clearance + 1;
  for (let i = 0; i < 270; i++) {
    w.wind(p.x, p.y, p.z, p.time, p.wind);
    air(p);
    accelerate(p, 0, 0);
    p.x += (p.vx + 0.5 * p.ax * STEP) * STEP;
    p.y += (p.vy + 0.5 * p.ay * STEP) * STEP;
    p.z += (p.vz + 0.5 * p.az * STEP) * STEP;
    p.vx += p.ax * STEP;
    p.vy += p.ay * STEP;
    p.vz += p.az * STEP;
    p.time += STEP;
    if (p.y - floor < 3 && i % 8 === 0) floor = w.height(p.x, p.z) + 1;
    if (p.y <= floor) break;
  }
  const sin = Math.sin(p.airYaw),
    cos = Math.cos(p.airYaw);
  const glide = 1 / Math.tan(canopyTrim);
  for (let i = 0; i < 24 && p.y > floor; i++) {
    const sink = trimSink(p.y);
    const h = p.y - floor;
    w.wind(p.x, p.y, p.z, p.time, p.wind);
    const dt = Math.min(2, h / (sink - p.wind.y));
    p.x += (sin * glide * sink + p.wind.x) * dt;
    p.y += (p.wind.y - sink) * dt;
    p.z += (-cos * glide * sink + p.wind.z) * dt;
    p.time += dt;
    floor = w.height(p.x, p.z) + 1;
    if (Math.abs(p.y - floor) < 0.005) break;
  }
  if (Math.abs(floor - 1 - lz.y) > 19 || Math.abs(p.y - floor) > 3 || w.wet(p.x, p.z)) return false;
  out.x = p.x;
  out.z = p.z;
  out.y = floor - 1;
  const dx = lz.x - p.x,
    dz = lz.z - p.z;
  out.error = Math.hypot(dx, dz);
  return true;
}

// The manual pull reminder is only a suggested window for these sites.
// Suppress it on side excursions and abnormal rates of descent.
const windowRange = [297, 254, 304, 272, 292, 256, 310, 269];
export function inWindow(f) {
  const w = f.world,
    lz = w.lz;
  if (
    f.phase !== 'flight' ||
    f.autoDeploy ||
    f.clearance < 80 ||
    f.y - lz.y < 90 ||
    f.y - lz.y > 155 ||
    Math.abs(f.bank) > 0.34 ||
    f.vy <= -24 ||
    f.vy >= 0
  )
    return false;
  const dx = lz.x - f.x,
    dz = lz.z - f.z;
  const r = Math.hypot(dx, dz);
  return r < windowRange[w.theme] && r > 120 && f.horizontal > 0 && dx * f.vx + dz * f.vz > 0.9 * r * f.horizontal;
}
