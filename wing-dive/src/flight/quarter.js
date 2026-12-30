import { clamp, damp, lerp } from '../math.js';

// A high chase boom can reach past a wall while the pilot is already
// through a gap. Keep the entire sightline on the pilot's side of every
// surface. The extra margin protects the corners of the near clip plane.
function safeBoom(w, p, c) {
  const dx = c.x - p.x,
    dy = c.y - p.y,
    ds = -c.z - p.s;
  const size = Math.hypot(dx, dy, ds);
  const count = Math.ceil(size / 0.48);
  const first = Math.min(p.s, -c.z),
    last = Math.max(p.s, -c.z);
  const pad = 0.33;
  let limit = 1;
  for (const a of w.spans) {
    const start = a.s - a.d * 0.5 - pad,
      end = a.s + a.d * 0.5 + pad;
    if (start > last) break;
    if (end < first) continue;
    for (let i = 1; i <= count * limit; i++) {
      const k = i / count;
      const s = p.s + ds * k;
      if (s < start || s > end) continue;
      const x = p.x + dx * k,
        y = p.y + dy * k;
      if (y > w.crown(a, x) + pad) continue;
      if (y < w.underside(a, x + Math.sign(x - a.x) * pad) - pad) continue;
      limit = (i - 1) / count;
      break;
    }
  }
  for (const a of w.solids) {
    if (a.s - a.d * 0.5 - pad > last) break;
    if (a.s + a.d * 0.5 + pad < first || Math.min(p.y, c.y) > a.y + pad) continue;
    if (Math.abs(p.x - a.x) > Math.abs(dx) + a.w * 0.5 + pad) continue;
    for (let i = 1; i <= count * limit; i++) {
      const k = i / count,
        y = p.y + dy * k;
      if (y > a.y + pad) continue;
      const x = (2 * Math.max(0, Math.abs(p.x + dx * k - a.x) - pad)) / a.w;
      const s = (2 * Math.max(0, Math.abs(p.s + ds * k - a.s) - pad)) / a.d;
      if (a.kind === 'spire' ? x * x + s * s > w.spireScale(a, y - pad) ** 2 : Math.max(x, s) > 1) continue;
      limit = (i - 1) / count;
      break;
    }
  }
  // The only terrain higher than the bank is near its outer shoulder.
  if (p.clearance < 13 || Math.abs(p.x - w.center(p.s)) > w.width(p.s) - 25 || c.y <= w.ground(c.x, -c.z) + pad) {
    for (let i = 1; i <= count * limit; i++) {
      const k = i / count,
        s = p.s + ds * k,
        x = p.x + dx * k;
      if (p.y + dy * k > w.ground(x, s) + pad && Math.abs(x - w.center(s)) < w.bound(s) - pad) continue;
      limit = (i - 1) / count;
      break;
    }
  }
  return limit;
}

export function setBoom(w, p, c, dt, reset) {
  const limit = safeBoom(w, p, c);
  const k = (c.arm = reset || !Number.isFinite(c.arm) ? limit : Math.min(limit, damp(c.arm, limit, 11, dt)));
  if (k < 1) {
    const d = clamp(k, 0.015, 1);
    c.x = lerp(p.x, c.x, d);
    c.y = lerp(p.y, c.y, d);
    c.z = lerp(-p.s, c.z, d);
    c.distance *= d;
  }
  c.hide = c.distance < 2.55;
}
