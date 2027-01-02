// 6.0.0 떼가 길을 꽉 채운다 (the owner: "대량 몬스터를 죽이는 재미"): where a small animal of a new run is DRAWN. The sim walks every animal down the middle
// of its road, so ninety mice stood in one file and melted into one long purple tube. Here each of them keeps a stable place across the road by
// its id, a little ahead of or behind its spot, in step with nobody, a tenth bigger or smaller than its neighbour. View only, a run with v6 only;
// no THREE and no allocation (the answer goes into the caller's object). The rules, the ranges and the saves never see it.

// half: metres to each side of the road's middle (the dirt is 1.2 m wide to a side; a body's half-width more spills onto the grass: a full road).
// ahead: metres of jitter along the road. art: the drawn size (1.6 is the old one: two mice side by side filled the whole road). size: +- its share.
export const MARCH = Object.freeze({
  mouse: Object.freeze({ half: 1.1, ahead: 0.5, art: 1.12, size: 0.1, hop: 0.16 }),
  ant: Object.freeze({ half: 1.05, ahead: 0.36, art: 1.27, size: 0.1, hop: 0.19 }),
  soldierAnt: Object.freeze({ half: 0.8, ahead: 0.2, art: 1.2, size: 0.06, hop: 0.19 }),
  // The heavy bodies of a wave-5 mass (data/v6/waves.js EXAM): only a body that came in a mass (e.mass, sim/dust.js) walks so; their files look as ever.
  weasel: Object.freeze({ half: 1.15, ahead: 0.5, art: 1.15, size: 0.06, hop: 0.14, mass: true }),
  crow: Object.freeze({ half: 1.9, ahead: 0.8, art: 1.3, size: 0.08, hop: 0, mass: true }),
  hedgehog: Object.freeze({ half: 0.85, ahead: 0.4, art: 1.3, size: 0.06, hop: 0.08, mass: true }),
  snail: Object.freeze({ half: 0.85, ahead: 0.35, art: 1.3, size: 0.06, hop: 0, mass: true }),
  mole: Object.freeze({ half: 0.85, ahead: 0.35, art: 1.3, size: 0.06, hop: 0, mass: true }),
  beetle: Object.freeze({ half: 0.7, ahead: 0.35, art: 1.35, size: 0.04, hop: 0, mass: true }),
});
// How body e marches, or undefined: one of the small kinds, or a heavy one that came in a mass.
// (wild: a body one of the new things places, e.trick, stands where the sim has it.)
export const marchOf = e => { const m = e.trick ? undefined : MARCH[e.type]; return m && (!m.mass || e.mass) ? m : undefined; };
// Out of the burrow's mouth over EASE m; round a corner over TURN m to each side of it; through the barn's door over DOOR m.
export const EASE = 2.2, TURN = 1, DOOR = 2;
// The golden sequence (and two more like it): successive ids sit far from each other across the road, so a horde spreads evenly and not by chance.
const part = (id, k) => { const v = (id || 0) * k; return v - Math.floor(v); };
export const laneOf = id => part(id, 0.61803398875) * 2 - 1;
export const aheadOf = id => part(id, 0.7548776662) * 2 - 1;
// A faint shade of its own (multiplied into the fur): neighbours never have quite the same coat, so the eye tells them apart.
const SHADES = [0xffffff, 0xf3ecff, 0xfff3e6, 0xe6e0ee, 0xffffff, 0xf6f6ff];
// A mass of big bodies lies closer still: its coats differ more.
const MASS_SHADES = [0xffffff, 0xd9c7bd, 0xf3e0cf, 0xc2b0aa, 0xe8d6cf];
export const shadeOf = (id, mass = false) => mass ? MASS_SHADES[(id || 0) % MASS_SHADES.length] : SHADES[(id || 0) % SHADES.length];
export const sizeOf = (type, id) => { const m = MARCH[type]; return m ? 1 + m.size * (part(id, 0.56984029099) * 2 - 1) : 1; };
// How far a marching body looks round from its heading: each sways on a beat of its own, and on a road that runs across the picture they look a little
// toward the camera (south: yaw 0), so a crowd shows its faces and not one row of flanks.
export const glance = (id, yaw, t) => 0.22 * Math.sin(t * 3.1 + part(id, 0.7548776662) * 6.28) - (0.5 + 0.3 * laneOf(id)) * Math.sin(yaw);
// Where body e is drawn: out.x, out.z (metres) and out.yaw. route: its road (sim/world.js segments), or nothing (then only its own heading counts).
export function marchAt(e, route, out) {
  const m = marchOf(e), list = route?.segments;
  out.x = e.x; out.z = e.z; out.yaw = e.yaw;
  if (!m) return out;
  let nx = Math.cos(e.yaw), nz = -Math.sin(e.yaw), door = 1;
  const u = Math.max(0, Math.min(1, e.d / EASE)), ease = u * u * (3 - 2 * u);
  if (list) {
    let i = 0;
    while (i + 1 < list.length && e.d >= list[i].end) i++;
    const s = list[i], from = e.d - s.start, left = s.end - e.d, turn = Math.min(TURN, (s.end - s.start) / 2);
    const next = from < turn ? list[i - 1] : left < turn ? list[i + 1] : undefined;
    if (next) {
      // The sim's heading turns in one step at a corner: the crowd wheels round it instead, the outer ones swinging wide.
      const k = (1 - Math.min(from, left) / turn) / 2, same = s.dx * next.dx + s.dz * next.dz, wide = 1 + 0.9 * k * (1 - Math.max(0, same));
      const dx = s.dx + k * (next.dx - s.dx), dz = s.dz + k * (next.dz - s.dz);
      if (dx * dx + dz * dz > 0.05) { nx = dz * wide; nz = -dx * wide; if (same < 0.999) out.yaw = Math.atan2(dx, dz); }
    }
    door = 0.45 + 0.55 * Math.max(0, Math.min(1, (route.length - e.d) / DOOR));
  }
  const side = m.half * laneOf(e.id) * ease * door, along = m.ahead * aheadOf(e.id) * ease;
  out.x += side * nx - along * nz;
  out.z += side * nz + along * nx;
  return out;
}

// ---- the fall ----
// 6.0.0 a small body is thrown by what felled it: away from the middle of the blast, harder the nearer it stood, or a short hop back from a plain shot.
export const THROW = Object.freeze({ far: 4.6, near: 2.3, hit: 0.9, high: 2.3, low: 0.8, time: 0.52, spread: 0.24, wave: 0.045, most: 0.34 });
// x, z: where the body is drawn. from: the blast { x, z, r }, or null; (hx, hz): the way the blow pushed. out: dx, dz (its landing, metres from here), high (m),
// time (s in the air), wait (s before it goes: the blast's front runs outward, so the pops do too).
export function throwOf(id, x, z, from, hx, hz, out) {
  let dx = hx, dz = hz, k = 0, far = 0;
  if (from) { dx = x - from.x; dz = z - from.z; far = Math.hypot(dx, dz); k = Math.max(0, 1 - far / Math.max(0.5, from.r + 1)); }
  let n = Math.hypot(dx, dz);
  if (n < 0.15) { const a = part(id, 0.61803398875) * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); n = 1; }
  // Each goes a little off the straight line, so a knot opens like a fan and not like spokes.
  const turn = 0.45 * aheadOf(id), c = Math.cos(turn), s = Math.sin(turn), own = 0.6 + 0.65 * part(id, 0.56984029099);
  const length = (from ? THROW.near + (THROW.far - THROW.near) * k : THROW.hit) * own;
  out.dx = (dx * c - dz * s) / n * length;
  out.dz = (dx * s + dz * c) / n * length;
  out.high = (from ? THROW.low + (THROW.high - THROW.low) * (0.4 + 0.6 * k) : THROW.low) * own;
  out.time = (from ? THROW.time : THROW.time * 0.6) + THROW.spread * (own - 0.6);
  out.wait = from ? Math.min(THROW.most, THROW.wave * far) : 0;
  return out;
}
