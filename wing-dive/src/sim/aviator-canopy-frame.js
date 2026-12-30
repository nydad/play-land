// Pure kinematics, in metres. Shared by swept collision probes and the
// ram-air canopy so a bank and opening move the actual horizontal span.
import { smooth as ease } from '../math.js';

export function canopyFrame(f, out) {
  const open = f.phase === 'canopy' || f.phase === 'landed' ? 1 : f.opening || 0;
  const seated = ease((open - 0.035) / 0.82);
  const rise = ease((open + 0.035) / 0.91);
  const air = ease(open / 0.925);
  const fallen = f.phase === 'landed' || f.phase === 'crashed';
  const age = f.phaseTime ?? 0;
  const fold = fallen ? ease((age - 0.08) / 1.72) : 0;
  const line = f.phase === 'opening' ? ease((age - 0.09) / 0.72) : 1;
  const roll = (f.bank || 0) * 0.65 * (1 - fold) * seated;
  out.sin = Math.sin(roll);
  out.cos = Math.cos(roll);
  out.x = -fold * 1.28;
  out.y = (0.24 + line * (1.8 + 4.55 * rise)) * (1 - fold) - 0.846 * fold;
  out.z = (0.08 + line * (3.5 - 3.64 * rise)) * (1 - fold) + 5.56 * fold;
  out.arc = (0.16 + 1.14 * air) * (1 - fold);
  out.half = (0.118 + 3.582 * air) * (1 - fold * 0.29);
  out.chord = 0.14 + 3.06 * ease((open - 0.01) / 0.64);
  out.air = air;
  out.fold = fold;
  out.line = line;
  return out;
}
const current = {};
export function canopyAt(f, offset, out) {
  const q = canopyFrame(f, current);
  const x = q.x + q.half * offset;
  const r2 = offset * offset;
  const y = q.y - q.arc * r2 * (0.69 + 0.31 * r2);
  const r = q.cos * x + q.sin * y;
  const c = Math.cos(f.yaw || 0);
  const s = Math.sin(f.yaw || 0);
  out.x = f.x + c * r - s * q.z;
  out.y = f.y + q.cos * y - q.sin * x;
  out.z = f.z + s * r + c * q.z;
  return out;
}
