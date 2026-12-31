import { HZ, WIDTH, encodePose } from './formation.js';
import { read } from './session.js';
import { clamp, lerp } from '../math.js';

// Keep one local reference per site. A player's route can include many
// full turns and cross the entire valley. Wider integers avoid wrapping
// the built-in lead's compact +/-512 m X range or its unwrapped heading.
const key = (id) => 'wing.dive.wingman.v1.' + id;
const stride = WIDTH + 1;
const limit = HZ * 150;
const header = (n) => n * WIDTH;

function pack(a) {
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}

export function recordGhost(f, trace, previous) {
  if (
    !f.landing ||
    f.impact ||
    !Number.isFinite(f.nearDistance) ||
    f.nearDistance < 1 ||
    (previous && f.nearDistance <= previous.near) ||
    !trace.length ||
    trace.impact ||
    trace.times[0] !== 0 ||
    trace.duration < f.airTime ||
    !(f.airTime > 2.5 && f.airTime <= 150)
  )
    return null;
  const n = Math.min(limit, 1 + Math.floor(f.airTime * HZ));
  const raw = new Int32Array(n * stride);
  const course = raw.subarray(0, header(n));
  const distance = raw.subarray(header(n));
  const point = { wind: {} };
  for (let i = 0; i < n; i++) {
    trace.sample(i / HZ, point);
    if (point.phase !== 'exit' && point.phase !== 'flight' && point.phase !== 'opening') return null;
    if (!Number.isFinite(point.nearDistance)) return null;
    try {
      encodePose(point, course, i);
    } catch {
      return null;
    }
    distance[i] = Math.round(Math.min(f.nearDistance, point.nearDistance) * 100);
  }
  const near = f.nearDistance;
  distance[n - 1] = Math.round(near * 100);
  let saved = false;
  try {
    localStorage.setItem(key(f.world.theme), JSON.stringify({ near, data: pack(raw) }));
    saved = true;
  } catch {
    /* A personal reference is also useful in a private window. */
  }
  return { near, course, distance, saved };
}

export function loadGhost(id) {
  const v = read(key(id), null);
  if (
    !v ||
    !Number.isFinite(v.near) ||
    v.near < 1 ||
    typeof v.data !== 'string' ||
    v.data.length > Math.ceil((limit * stride * Int32Array.BYTES_PER_ELEMENT) / 3) * 4
  )
    return null;
  try {
    const s = atob(v.data);
    const n = s.length / (stride * 4);
    if (!Number.isInteger(n) || n < 2 * HZ || n > limit) return null;
    const bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    const raw = new Int32Array(bytes.buffer);
    const course = raw.subarray(0, header(n));
    const distance = raw.subarray(header(n));
    if (distance[n - 1] !== Math.round(v.near * 100) || course[0] !== 0 || distance[0] !== 0) return null;
    for (let i = 0; i < n; i++) {
      const k = i * WIDTH;
      if (
        course[k] < 0 ||
        course[k] > 2 ||
        Math.abs(course[k + 1]) > 640000 ||
        Math.abs(course[k + 2]) > 80000 ||
        Math.abs(course[k + 3]) > 80000 ||
        (i && distance[i] < distance[i - 1])
      )
        return null;
      for (let j = 4; j < WIDTH; j++) if (Math.abs(course[k + j]) > (j === 6 ? 2000000 : 200000)) return null;
    }
    return { near: v.near, course, distance, saved: true };
  } catch {
    return null;
  }
}

export function ghostDistance(best, time) {
  const a = best.distance;
  const k = clamp(time * HZ, 0, a.length - 1),
    i = Math.floor(k);
  return lerp(a[i], a[Math.min(i + 1, a.length - 1)], k - i) / 100;
}
