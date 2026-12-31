// Force model in SI units. Coefficients include reference area (S CL, S CD, m²).
// Polar parameters are fitted for a game, never for operational flight planning.
import { clamp, lerp, smooth } from '../math.js';

export const G = 9.80665;
export const STEP = 1 / 120;
const MASS = 90;
const TRIM = -0.343;
const CL_ALPHA = 4.3;
export const TRIM_AOA = 0.68 / CL_ALPHA;
const response = (rate) => 1 - Math.exp(-rate * STEP);
const rollResponse = response(13.5),
  stickResponse = response(8.5),
  suitResponse = response(7.55);
const separationResponse = response(4.25),
  harnessResponse = response(10.5),
  brakeResponse = response(1.7);

function bankPilot(f, target, authority, rate = 4.05, gain = 7.1) {
  f.rollRate += (clamp((target - f.bank) * gain, -rate, rate) - f.rollRate) * authority;
  f.bank += f.rollRate * STEP;
}

export function air(f) {
  const w = f.wind;
  f.ux = f.vx - w.x;
  f.uy = f.vy - w.y;
  f.uz = f.vz - w.z;
  const forward = Math.sqrt(f.ux * f.ux + f.uz * f.uz);
  f.v = Math.sqrt(forward * forward + f.uy * f.uy);
  f.airPath = Math.atan2(f.uy, forward);
  f.airForward = forward;
  f.airYaw = forward > 0.1 ? Math.atan2(f.ux, -f.uz) : f.yaw;
  const delta = f.airYaw - f.yaw;
  f.slip = Math.atan2(Math.sin(delta), Math.cos(delta));
}

// Lift lies in the plane perpendicular to the air velocity. Banking rotates
// that vector about the airflow, trading vertical support for a turning force.
function forces(f, lift, drag, q) {
  const cp = Math.cos(f.airPath),
    sp = Math.sin(f.airPath);
  const sy = Math.sin(f.airYaw),
    cy = Math.cos(f.airYaw);
  const up = lift * Math.cos(f.bank),
    turn = lift * Math.sin(f.bank);
  // Lateral airflow is resisted, but the suit also weathervanes slowly in a
  // gust. The heading is free to make unbounded turns in either direction.
  const slip = Math.sin(f.slip);
  const across = turn - q * clamp(3.8 * slip, -0.78, 0.78);
  f.yaw += STEP * (turn / Math.max(3, f.airForward) + slip * 0.09 * smooth((f.v - 8) / 22));
  drag += q * slip * slip;
  const ahead = -up * sp - drag * cp;
  f.ax = ahead * sy + across * cy;
  f.ay = up * cp - drag * sp - G;
  f.az = -ahead * cy + across * sy;
  f.g = Math.sqrt(up * up + across * across + drag * drag) / G;
}

function wingsuit(f, q, x) {
  const flow = smooth((f.v - 4) / 13);
  const turn = x * (0.75 + 0.25 * Math.abs(x));
  bankPilot(f, turn * 1.22 * flow, rollResponse);
  // A trimmed suit tends back towards its angle in the air mass. No goal
  // position, world heading or height above terrain enters this computation.
  const feedback = (TRIM - f.airPath) * (f.assist ? 2.15 : 1.52);
  const support = (1 - Math.cos(f.bank)) * (f.assist ? 0.87 : 0.55);
  let target = clamp(0.68 + feedback + support, 0.31, 1.85);
  const dive = 0.095 + 0.2 * smooth((-f.airPath - 0.9) / 0.55);
  target = lerp(target, dive, f.tuck * (1.45 - 0.45 * f.tuck));
  // The initial fill needs meaningful ram pressure. Once pressurized,
  // the wing can be driven past its critical angle by a slow, deep pull.
  f.pressure = Math.max(f.pressure, smooth((f.v - 28) / 10));
  const slow = smooth((40 - f.v) / 10) * f.pressure;
  // Separated flow needs a reduction in AoA to reattach. The deep-stall
  // hysteresis also prevents repeated stall notices for one held pull.
  const flare = 1.8 + 0.95 * Math.max(slow, 0.87 * f.separation);
  target = lerp(target, flare, f.flare);
  // Unload smoothly at very high dynamic pressures. Only AoA changes, never
  // speed or altitude. A deep pull at low airspeed exceeds the critical AoA.
  const limit = (3.35 * G) / Math.max(0.01, q);
  f.aoa += (Math.min(target, limit) / CL_ALPHA - f.aoa) * suitResponse;
  const separated = smooth((f.aoa - 0.436) / 0.13);
  f.separation += (separated - f.separation) * separationResponse;
  const cl = lerp(f.aoa * CL_ALPHA, 0.45, f.separation);
  const area = 1 + 1.12 * smooth((cl - 0.68) / 1.12);
  const cd = 0.121 * area + (0.264 * cl * cl) / area + 0.18 * (1 - flow) + 0.72 * f.separation + 0.018 * f.tuck;
  f.pitch = lerp(-0.72 * smooth(f.time / 0.9), f.airPath + f.aoa, smooth((f.time - 0.6) / 0.92));
  // Store the last loaded areas for continuity through line stretch.
  f.suitLift = cl * flow;
  f.suitDrag = cd;
  forces(f, q * f.suitLift, q * cd, q);
}

export const canopyTrim = 0.51;
const canopyArea = 10.55;
const density = (altitude) => 1.225 * (1 - 2.25577e-5 * clamp(altitude, -300, 9000)) ** 4.25588;

export function trimSink(altitude) {
  return Math.sin(canopyTrim) * Math.sqrt((2 * MASS * G * Math.cos(canopyTrim)) / (density(altitude) * canopyArea));
}

function canopy(f, q, x) {
  const fill = f.opening;
  const steering = smooth((fill - 0.35) / 0.65);
  bankPilot(f, x * 0.65 * steering, harnessResponse, 1.85, 4.25);
  f.brake += (f.flare - f.brake) * brakeResponse;
  const pull = f.flare * steering,
    dive = f.tuck * steering;
  const trim = -canopyTrim - 0.21 * dive - 0.24 * (1 - Math.cos(f.bank)) + 0.29 * (pull - f.brake);
  // Raising the brake lines increases trim speed. Pulling them converts the
  // available forward speed into a short round-out before settling again.
  const area = 1 + 0.99 * pull + 0.55 * f.brake - 0.49 * dive;
  const cl = canopyArea * area * clamp(1 + 1.75 * (trim - f.airPath), 0.42, 2.1);
  const cd = canopyArea * area * Math.tan(-trim);
  // A deploying slider reefs the opening. Line stretch, inflation and final
  // canopy loading are continuous even after a very fast low dive.
  const a = lerp(f.suitLift, cl, fill);
  const d = lerp(f.suitDrag, cd, fill);
  const drag = Math.min(q * d, G * (0.6 + 3.15 * smooth(fill * 4)));
  const lift = Math.min(q * a, G * (1.15 + 1.5 * steering));
  f.pitch = lerp(f.airPath + f.aoa, -0.08 + 0.14 * pull - 0.15 * dive, fill);
  forces(f, lift, drag, q);
}

export function accelerate(f, x, y) {
  const rho = density(f.y);
  const q = (0.5 * rho * f.v * f.v) / MASS;
  f.tuck += (Math.max(0, -y) - f.tuck) * stickResponse;
  f.flare += (Math.max(0, y) - f.flare) * stickResponse;
  if (f.phase === 'opening' || f.phase === 'canopy') canopy(f, q, x);
  else wingsuit(f, q, x);
}
