// This is an offline test pilot for the public controls. It reads the map and
// instrument panel, interpolates a smooth line between the visible rings, then
// adjusts the stick toward that line. No changes to the glider or the level.
import { clamp, lerp, smooth } from '../src/math.js';

const signed = (v) => clamp(v, -1, 1);

function aim(world, s, low) {
  const gates = world.gates;
  const i = gates.findIndex((q) => q.s > s);
  let from = i <= 0 ? (i < 0 ? gates.at(-1) : gates[0]) : gates[i - 1];
  let to = i < 0 ? { x: world.center(world.length), s: world.length, y: 24 } : gates[i];
  if (low) {
    from = from.low || from;
    to = to.low || to;
  }
  const t = clamp((s - from.s) / Math.max(1, to.s - from.s));
  const u = lerp(t, smooth(t), 0.72);
  return {
    x: lerp(from.x - world.center(from.s), to.x - world.center(to.s), u),
    y: lerp(from.y - world.base(from.s), to.y - world.base(to.s), u),
  };
}

export function driveWing(j, boost = true, rolls = true, low = false) {
  if (!j.started || j.done || j.recovering) return [0, 0];
  const v = j.world,
    p = j.me;
  const s = p.s,
    q = v.gates[j.nextGate];
  if (s < 80) return [0, 0];
  const goal = aim(v, s + 0.255 * p.vs, low);
  const dx = goal.x - (p.x - v.center(s));
  const dy = goal.y - (p.y - v.base(s));
  const advect = 0.112 * p.vs;
  const right = Math.tan(p.yaw) - Math.tan(v.heading(s));
  const climb = p.vy / p.vs + (v.base(s - 5) - v.base(s + 5)) / 10;
  const axis = signed((dx - advect * right) * 0.087);
  const pitch = signed((dy - advect * climb) * 0.086);
  if (boost && !p.boost && s > 168 && p.v < 77 && j.charge >= 0.35) j.boost();
  if (rolls && q && s >= q.s - p.vs * 0.23 && p.rollWait <= 0) j.roll(dx < 0 ? -1 : 1);
  return [axis, pitch];
}
