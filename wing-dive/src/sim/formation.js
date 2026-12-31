// A recorded pilot flies the real polar and wind, 0.48 s ahead of the
// viewer. 15 samples per second are enough for the second athlete's rig.
// Rounding error per axis is at most 6.25 cm. No second dynamics solve on a phone.
import { clamp, smooth, lerp } from '../math.js';
export const HZ = 15;
export const LEAD = 0.48;
const fields = [
  'x',
  'y',
  'z',
  'pitch',
  'bank',
  'yaw',
  'tuck',
  'flare',
  'opening',
  'brake',
  'v',
  'clearance',
  'phaseTime',
  'g',
];
const scales = [64, 8, 8, 10000, 10000, 10000, 30000, 30000, 30000, 30000, 256, 16, 250, 1024];
const phases = ['exit', 'flight', 'opening', 'canopy', 'landed'];
export const WIDTH = fields.length + 1;
export function encodePose(f, target, i) {
  const k = i * WIDTH;
  target[k] = phases.indexOf(f.phase);
  for (let j = 0; j < fields.length; j++) {
    const v = Math.round(f[fields[j]] * scales[j]);
    const bound = target.BYTES_PER_ELEMENT === 2 ? 32768 : 2147483648;
    if (!Number.isFinite(v) || v >= bound || v < -bound) throw Error('Out of range ' + fields[j] + ' at ' + f.time);
    target[k + 1 + j] = v;
  }
}

export function at(data, t, out) {
  const k = clamp(t * HZ, 0, data.length / WIDTH - 1);
  const a = Math.floor(k) * WIDTH,
    b = Math.min(data.length - WIDTH, a + WIDTH);
  const s = k - Math.floor(k);
  out.time = t;
  out.phase = phases[data[a]];
  for (let i = 0; i < fields.length; i++) {
    out[fields[i]] =
      fields[i] === 'phaseTime' && data[a] !== data[b]
        ? data[a + 1 + i] / scales[i] + s / HZ
        : lerp(data[a + 1 + i], data[b + 1 + i], s) / scales[i];
  }
  return out;
}

export function guideAt(data, f, enabled, p) {
  if (
    !data ||
    !enabled ||
    f.phase === 'ready' ||
    f.phase === 'crashed' ||
    f.phase === 'landed' ||
    f.time + LEAD >= data.length / (HZ * WIDTH)
  )
    return null;
  at(data, f.time + LEAD, p);
  const x = p.x - f.x,
    y = p.y - f.y,
    z = p.z - f.z;
  const d = Math.sqrt(x * x + y * y + z * z);
  // A ghost has no physical contacts. Yield the view to the player when
  // overtaking or crossing at arm's length. Never obscure the landing spot.
  const gap = p.opening > 0.15 ? 9 : 2.4;
  p.opacity =
    smooth((d - gap) / Math.max(1, gap)) *
    (1 - smooth((d - 140) / 95)) *
    (1 - smooth((p.time - (data.length / (HZ * WIDTH) - 2)) / 1.5));
  return p.opacity > 0.005 ? p : null;
}

export const SMOKE_COUNT = 26;
// Short safety smoke from a boot, blowing downwind and dispersing.
// Use old samples of the course, so streaks bend in banks, replays and
// a rewind. Exclude takeoff, the parachute phase and the final approach.
export function smokePoints(data, lead, output) {
  if (!lead || lead.time < 1.7 || lead.phase !== 'flight') return 0;
  const amount = smooth((lead.time - 1.7) / 1.6) * lead.opacity;
  for (let i = 0; i < SMOKE_COUNT; i++) {
    const t = i / (SMOKE_COUNT - 1),
      phase = lead.time - t * 0.32;
    const k = clamp(phase * HZ, 0, data.length / WIDTH - 1),
      j = k | 0;
    const lo = j * WIDTH,
      hi = Math.min(data.length - WIDTH, lo + WIDTH);
    const frac = k - j,
      a = phase * 4.5 + i * 0.35;
    const wave = Math.sin(a * 0.68 + phase * 5.45) * t;
    const roll = lerp(data[lo + 5], data[hi + 5], frac) / 10000;
    const az = lerp(data[lo + 6], data[hi + 6], frac) / 10000;
    const pitch = lerp(data[lo + 4], data[hi + 4], frac) / 10000;
    const side = 0.49 + 0.05 * Math.sin(a) + 0.62 * wave;
    const h = 0.94 + 0.35 * t;
    const p = output[i];
    p.x = lerp(data[lo + 1], data[hi + 1], frac) / 64 + side * Math.cos(roll) - h * Math.sin(az);
    p.y =
      lerp(data[lo + 2], data[hi + 2], frac) / 8 -
      side * Math.sin(roll) -
      h * Math.sin(pitch) +
      0.61 * t +
      0.38 * Math.sin(1.67 * a) * t;
    p.z = lerp(data[lo + 3], data[hi + 3], frac) / 8 + h * Math.cos(pitch);
    p.size = (0.115 + t * 0.62) * (0.96 + 0.16 * Math.sin(a * 1.94));
    p.alpha = amount * (0.4 + 0.13 * Math.sin(a * 1.1)) * (1 - smooth(t)) * 0.54;
  }
  return SMOKE_COUNT;
}
export const smokeBank = () => Array.from({ length: SMOKE_COUNT }, () => ({}));

// [dive, pitch up, centre] in flight seconds. These windows allow time
// to react and to move a thumb from stop to stop. Tiny bank corrections
// made by the lead pilot are not suitable for full-deflection prompts.
export const approaches = [
  [[23.75, 25.95, 27.45]],
  [[22.45, 25.64, 27.15]],
  [[14.5, 17.28, 18.7]],
  [[27.85, 30.7, 31.95]],
  [[24.35, 27.55, 29.85]],
  [[18.35, 21.45, 23.75]],
  [
    [14.85, 17.75, 19.05],
    [26.8, 28.4, 30.8],
  ],
  [[28.25, 31.42, 33.6]],
];
// These are examples, never inputs to the dynamics. Suppress them when
// the pilot has left the approach or doesn't have the default glide.
export function nextMove(world, time, sample) {
  if (!world.guide) return null;
  const list = approaches[world.theme];
  if (!list) return null;
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (time < t[0] - 1.15 || time >= t[2] + 0.68) continue;
    at(world.guide, time, sample);
    const k = time < t[0] ? -1 : time < t[1] ? 0 : time < t[2] ? 1 : 2;
    sample.action = k === -1 ? 'ready' : k === 0 ? 'up' : k === 1 ? 'down' : 'release';
    sample.remaining = k === 2 ? 0 : (t[k + 1] - time) / (k === -1 ? 1.15 : t[k + 1] - t[k]);
    return sample;
  }
  return null;
}
