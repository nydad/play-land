import { clamp as limit, smooth as ease, lerp } from '../math.js';
import { axes } from '../flight/spatial.js';
const UP = Math.PI / 2;

export function solve(f, t, p) {
  const phase = f.phase,
    exit = phase === 'exit',
    landed = phase === 'landed',
    crash = phase === 'crashed';
  const age = f.phaseTime ?? f.time ?? 0;
  const jump = phase === 'ready' ? 0 : exit ? ease(age / 0.85) : 1;
  const open = landed || phase === 'canopy' ? 1 : limit(f.opening || 0);
  const hold = ease((open - 0.035) / 0.82);
  const release = landed ? ease((age - 0.14) / 0.94) : 0;
  const run = landed ? Math.sin(Math.PI * limit(age / 0.55)) : 0;
  const pre = 1 - jump;
  const turn = f.bank || 0;
  const seat = hold * ease(((f.clearance ?? 100) - 1.2) * 0.51) * (1 - release);
  const lean = turn * (1 - hold * 0.58) * (1 - release);
  const drop = crash ? ease(age / 0.36) : 0;
  // A seated pilot hangs aft of the straps, bringing the legs forward.
  // At ground contact the legs straighten before the knees absorb impact.
  const hang = 0.12 + 0.085 * (f.flare || 0);
  const body = lerp(UP, f.pitch || 0, jump) * (1 - hold) + UP * hold + hang * seat;
  p.up = lerp(Math.max(pre, hold), 1, release) * (1 - drop);
  p.pitch = lerp(lerp(body, UP, release), -0.055, drop);
  p.bank = lerp(lean, Math.sign(turn || 1) * 0.23, drop);
  p.yaw = f.yaw || 0;
  p.grip = hold * (1 - release);
  p.turn = turn;
  p.age = age;
  p.open = open;
  p.seat = seat;
  p.lift = exit ? Math.sin(Math.PI * limit(age / 0.7)) : 0;
  p.sink = run * 0.115;
  p.lean = (0.17 + 0.024 * Math.sin(2.2 * t)) * pre + 0.19 * p.lift + 0.05 * release + run * 0.22;
  p.shake = 0.009 * Math.sin(t * 2.57) * pre;
  p.y = f.y - p.sink;
  if (crash && f.impact?.kind === 'ground') p.y -= drop * limit((f.clearance || 0) - 0.28);
  p.crash = drop;
  p.pressure = limit(((f.v || 0) - 45) / 22);
  p.extract = phase === 'opening' ? ease(age / 0.126) * (1 - ease((age - 0.126) / 0.264)) : 0;
  // A pilot streamlines the arms on a dive, then catches air on the
  // pullout. Only those full strokes bring a wrist into the visor.
  const flare = f.flare || 0;
  const stroke = limit(Math.max((f.tuck || 0) + flare, 0.74 * Math.abs(turn)));
  const reach = lerp(p.pressure * 0.48, 1, stroke * (2 - stroke)) * (1 - hold);
  p.sweep = Math.max(flare, reach, 0.73 * p.lift) * (1 - p.extract);
  return p;
}

// Same eye and shoulder reference frame for a WebGL camera or a Worker.
export function eyeAt(f, p, out) {
  axes(p.yaw, p.pitch, p.bank, p);
  const stand = p.up;
  const x = 0.023 * p.turn * (1 - stand);
  const y = lerp(0.204, -0.17 - p.lean * 0.65, stand);
  const d = lerp(0.793, 0.722, stand);
  out.x = f.x + p.rx * x + p.ux * y + p.fx * d;
  out.y = p.y + p.ry * x + p.uy * y + p.fy * d;
  out.z = f.z + p.rz * x + p.uz * y + p.fz * d;
  return out;
}
