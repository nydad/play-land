import { regions } from './regions.js';
import { SUITS } from './pilot-canvas.js';
import { clamp, lerp } from '../math.js';

export const slot = 'wingDive.v1';
const previous = 'snowRush.wingsuit.v1';
const traceSlot = (i) => slot + '.line.' + i;
const isStat = (k) => Number.isFinite(k) && k >= 0 && k < 1e8;
const own = (id, items) => (Number.isInteger(id) && id >= 0 && id < items.length ? id : 0);
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? localStorage.getItem(previous + key.slice(slot.length)));
  } catch {
    return null;
  }
}
function save(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function profile(motion = true) {
  const d = read(slot);
  const opt = {
    motion,
    quality: 'auto',
    response: 'normal',
    music: true,
    effects: true,
    sound: true,
    first: false,
    quarter: false,
    assist: true,
    invert: false,
    line: true,
    cursor: true,
    haptic: true,
  };
  const options = d?.opt;
  for (const key in opt)
    if (typeof opt[key] === 'boolean' && typeof options?.[key] === 'boolean') opt[key] = options[key];
  if (opt.first) opt.quarter = false;
  if (['auto', 'high', 'low'].includes(options?.quality)) opt.quality = options.quality;
  if (['fine', 'normal', 'quick'].includes(options?.response)) opt.response = options.response;
  const best = regions.map((_, i) => {
    const data = d?.best?.[i];
    const r = { score: 0, time: 0, speed: 0, rings: 0, combo: 0, runs: 0, knives: 0, near: 0 };
    for (const k in r) if (isStat(data?.[k])) r[k] = data[k];
    return r;
  });
  return { opt, course: own(d?.course, regions), kit: own(d?.kit, SUITS), best };
}
export const storeProfile = (p) => save(slot, p);
export function result(j) {
  return {
    score: j.score,
    time: j.time,
    speed: j.maxSpeed * 3.6,
    rings: j.passed,
    combo: j.bestCombo,
    knives: j.knives,
    near: Math.round(j.proximity),
  };
}
export const points = (n) => Math.round(n).toLocaleString('en-US');
export const clock = (s) => {
  const n = Math.round(s * 100);
  return Math.floor(n / 6000) + ':' + ((n % 6000) / 100).toFixed(2).padStart(5, '0');
};
export const meters = (d) => (d >= 1000 ? (d / 1000).toFixed(2) + ' km' : Math.max(0, Math.round(d)) + ' m');
export const grade = (n, count) => (n >= 580 * count ? 'S' : n >= 365 * count ? 'A' : n >= 225 * count ? 'B' : 'C');

// Use the time across each 10 m segment of the fastest run, not RAF count.
// The ghost carries neither collision nor points. It can be switched off.
const interval = 10;
const stride = 6;
export class Track {
  constructor(world, stats) {
    this.course = world.theme;
    const first = world.start;
    this.current = [0, first.x * 100, Math.round(first.y * 100), 0, 0, 0];
    this.last = { s: 0, x: first.x, y: first.y, time: 0, bank: 0, yaw: 0, pitch: 0 };
    this.distance = interval;
    this.progress = 0;
    this.speed = null;
    const row = read(traceSlot(this.course));
    if (
      row &&
      stats.time === row.time &&
      stats.time > 0 &&
      Array.isArray(row.line) &&
      row.line.length === stride * (1 + Math.floor(world.length / interval)) &&
      row.line.every((n) => Number.isInteger(n) && Math.abs(n) < 1200000)
    ) {
      let good = true;
      for (let i = stride; i < row.line.length; i += stride) if (row.line[i] < row.line[i - stride]) good = false;
      if (good) this.speed = row.line;
    }
    this.pose = {};
    this.landing = world.length;
  }
  sample(j) {
    const p = j.me,
      u = this.last,
      dist = Math.min(this.landing, p.s);
    while (dist >= this.distance && this.distance <= this.landing) {
      const k = clamp((this.distance - u.s) / Math.max(0.0001, dist - u.s));
      this.current.push(
        Math.round(lerp(u.time, j.time, k) * 1000),
        Math.round(lerp(u.x, p.x, k) * 100),
        Math.round(lerp(u.y, p.y, k) * 100),
        Math.round(lerp(u.bank, p.bank, k) * 1000),
        Math.round(lerp(u.yaw, p.yaw, k) * 1000),
        Math.round(lerp(u.pitch, p.pitch, k) * 1000),
      );
      this.distance += interval;
    }
    u.s = p.s;
    u.time = j.time;
    u.x = p.x;
    u.y = p.y;
    u.bank = p.bank;
    u.yaw = p.yaw;
    u.pitch = p.pitch;
    const t = this.speed;
    if (!t) return;
    const a = clamp(Math.floor(dist / interval), 0, t.length / stride - 2);
    const best = lerp(t[a * stride], t[(a + 1) * stride], clamp(dist / interval - a));
    this.split = j.time - best / 1000;
    while (this.progress < t.length - stride && t[this.progress + stride] < j.time * 1000) this.progress += stride;
  }
  ghost(j) {
    if (!this.speed || j.done || j.recovering || j.time < 1.5) return null;
    const data = this.speed,
      i = this.progress;
    if (i + stride >= data.length || data[i + stride] - data[i] > 460) return null;
    const u = clamp((j.time * 1000 - data[i]) / Math.max(1, data[i + stride] - data[i]));
    const p = this.pose;
    p.s = (i / stride + u) * interval;
    const delta = p.s - j.me.s;
    if (delta < 2.4 || delta > 285) return null;
    p.x = lerp(data[i + 1], data[i + 1 + stride], u) * 0.01;
    p.y = lerp(data[i + 2], data[i + 2 + stride], u) * 0.01;
    p.bank = lerp(data[i + 3], data[i + 3 + stride], u) * 0.001;
    p.yaw = lerp(data[i + 4], data[i + 4 + stride], u) * 0.001;
    p.pitch = lerp(data[i + 5], data[i + 5 + stride], u) * 0.001;
    p.alpha = clamp((delta - 2.4) * 0.23) * clamp((285 - delta) / 80) * 0.66;
    return p;
  }
  finish(profile, j) {
    const prev = profile.best[this.course],
      r = result(j);
    const best = { ...prev };
    const top = r.score > best.score,
      fast = !best.time || r.time < best.time;
    for (const k in r) best[k] = k === 'time' ? (fast ? r.time : best.time) : Math.max(best[k], r[k]);
    best.runs++;
    profile.best[this.course] = best;
    const stored = storeProfile(profile);
    if (fast && stored) save(traceSlot(this.course), { time: r.time, line: this.current });
    return { r, best, prev, top, fast, stored };
  }
}
