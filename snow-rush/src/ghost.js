import { COURSE, clamp, lerp, smooth } from './course.js';

// Keep numeric personal records and unlocks across course edits. A
// recording made on the old viaduct would now float above an alley or
// go through a shop. Mountain layouts still accept those early poses.
export const ROUTE_VERSION = 2;
export function readRecord(b, i) {
  if (!Number.isFinite(b?.time) || b.time <= 0 || b.time > 3600) return null;
  const splits = Array.isArray(b.splits)
    ? b.splits.slice(0, 9).map((v) => (Number.isFinite(v) && v >= 0 && v <= b.time ? v : null))
    : [];
  const compatible = !COURSE[i].city || b.layout === ROUTE_VERSION;
  const route = compatible && readLine(b, COURSE[i].length) ? b.route : undefined;
  return { time: b.time, place: b.place, speed: b.speed, splits, layout: route ? ROUTE_VERSION : undefined, route };
}

// Save poses, never a second set of AI riders or a second simulation. Twenty
// samples per second cost 320 base64 characters per second of personal best.
// Byte layout: downhill position, lane, lift, edge, rotation, flip, flags,
// jump phase and boost intensity. The route is entirely cosmetic.
const RATE = 20,
  STRIDE = 12;
const angle = Math.PI * 2;
export function capturePose(bytes, p) {
  const s = Math.round(Math.max(0, p.s) * 20),
    x = Math.round(p.x * 1000) + 32768,
    y = Math.round((p.y + p.onRamp + (p.deck || 0)) * 1000);
  bytes.push(
    s >> 8,
    s & 255,
    x >> 8,
    x & 255,
    y >> 8,
    y & 255,
    Math.round(127 + 127 * clamp(p.carve, -1, 1)),
    Math.round(127 + (127 * p.spin) / angle),
    Math.round(127 + (127 * p.tilt) / angle),
    p.trick + (p.air ? 4 : 0),
    p.air ? Math.round(255 * clamp(p.air / p.hang)) : 0,
    Math.round(255 * p.boostEase),
  );
}
export function saveLine(tape) {
  const bytes = tape.poses;
  if (!bytes?.length || bytes.length > STRIDE * RATE * 180) return;
  let data = '';
  for (let i = 0; i < bytes.length; i += 4096) data += String.fromCharCode(...bytes.slice(i, i + 4096));
  return btoa(data);
}
export function readLine(record, length) {
  if (!Number.isFinite(record?.time) || typeof record.route !== 'string' || record.route.length > 60000) return;
  let data;
  try {
    data = atob(record.route);
  } catch {
    return;
  }
  const frames = data.length / STRIDE;
  if (!Number.isInteger(frames) || frames < 2 || Math.abs(frames - RATE * record.time) > 2) return;
  const buf = Uint8Array.from(data, (ch) => ch.charCodeAt(0));
  const word = (i) => buf[i] * 256 + buf[i + 1];
  let prev = 0;
  for (let i = 0; i < buf.length; i += STRIDE) {
    const s = word(i) / 20,
      x = (word(i + 2) - 32768) / 1000;
    if (s < prev || s > prev + 4 || Math.abs(x) > 16 || word(i + 4) > 16500 || buf[i + 9] > 7) return;
    prev = s;
  }
  if (Math.abs(prev - length) > 4) return;
  // Fields match RiderModel.update and the lightweight painter. Racing and
  // collision logic only read the six competitors in race.riders.
  const pose = { id: 0, ghost: true, hang: 1, vy: 0, land: 0, onRamp: 0, deck: 0, bump: 0, bumpSide: 1 };
  const mix = (x, y, t) => (Math.abs(x - y) > 132 ? (t < 0.5 ? x : y) : lerp(x, y, t));
  return {
    sample(time, me) {
      if (time <= 0 || time > record.time) return null;
      const q = clamp(time * RATE, 0, frames - 1),
        row = Math.floor(q),
        t = q - row;
      const i = row * STRIDE,
        j = Math.min(i + STRIDE, buf.length - STRIDE);
      const a = word(i) * 0.05,
        b = word(j) * 0.05;
      pose.s = lerp(a, b, t);
      pose.x = (lerp(word(i + 2), word(j + 2), t) - 32768) * 0.001;
      const gap = pose.s - me.s,
        lane = Math.abs(pose.x - me.x);
      pose.alpha =
        smooth((gap + 1.8) / 2) *
        smooth((87 - gap) / 31) *
        Math.max(smooth((gap - 1.58) / 4.8), smooth((lane - 0.86) / 2.7));
      pose.v = (b - a) * RATE;
      pose.y = lerp(word(i + 4), word(j + 4), t) * 0.001;
      pose.steer = pose.carve = lerp(buf[i + 6], buf[j + 6], t) / 127 - 1;
      pose.spin = (mix(buf[i + 7], buf[j + 7], t) / 127 - 1) * angle;
      pose.tilt = (mix(buf[i + 8], buf[j + 8], t) / 127 - 1) * angle;
      pose.trick = buf[(t < 0.5 ? i : j) + 9] & 3;
      pose.air = mix(buf[i + 10], buf[j + 10], t) / 255;
      pose.boostEase = lerp(buf[i + 11], buf[j + 11], t) / 255;
      return pose;
    },
  };
}

// Shared between the two renderers, including the worker's bitmap library.
export function paintPB(g, w, h) {
  g.beginPath();
  g.moveTo(12, 2);
  g.lineTo(w - 2, 2);
  g.lineTo(w - 12, h - 2);
  g.lineTo(2, h - 2);
  g.closePath();
  g.fillStyle = '#063569';
  g.fill();
  g.strokeStyle = '#65ffff';
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = '#98ffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'italic 800 43px Race,sans-serif';
  g.fillText('PB', w * 0.5, h * 0.55);
}
