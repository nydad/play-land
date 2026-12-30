import { clamp, smooth } from '../math.js';

// Positive yaw and bank point right. A pilot flies towards -Z. The same frame
// drives world projection, the line of sight, and both sets of wingtip trails.
export function axes(yaw, pitch, bank, m = {}) {
  const a = Math.cos(yaw),
    b = Math.sin(yaw),
    c = Math.cos(pitch),
    d = Math.sin(pitch);
  const e = Math.cos(bank),
    k = Math.sin(bank);
  m.fx = b * c;
  m.fy = d;
  m.fz = -a * c;
  m.rx = e * a + k * b * d;
  m.ry = -k * c;
  m.rz = e * b - k * a * d;
  m.ux = k * a - e * b * d;
  m.uy = e * c;
  m.uz = k * b + e * a * d;
  m.yaw = yaw;
  m.pitch = pitch;
  m.bank = bank;
  return m;
}
export function project(cam, x, y, z, w, h, out = {}) {
  x -= cam.x;
  y -= cam.y;
  z -= cam.z;
  const d = (out.d = x * cam.fx + y * cam.fy + z * cam.fz);
  const k = (h * cam.focal) / Math.max(0.1, d);
  out.x = w * 0.5 + k * (x * cam.rx + y * cam.ry + z * cam.rz);
  out.y = h * 0.5 - k * (x * cam.ux + y * cam.uy + z * cam.uz);
  return out;
}

export function wristFlutter(wind, side, t) {
  return wind * (Math.sin(t * (side < 0 ? 9.2 : 8.4)) + 0.48 * Math.sin(t * (side < 0 ? 19.3 : 23.1)));
}

export const incidence = (p) => p.pitch + 0.11 + 0.11 * p.flare - 0.055 * p.tuck;

// The shader in pilot-satin.js bends opposite wings asymmetrically when
// banking. Express the two wrist positions as centre +/- half span. Both
// airflow and contact use these metres. The tiny fabric flutter is visual.
const taper = smooth(0.188 / 0.86);
export function foldWing(p, q) {
  const bank = clamp(p.bank * 1.3, -1, 1);
  const { tuck, flare } = p;
  q.cx = -bank * 0.016 * (1 - 0.47 * taper);
  q.cy = -0.005 + 0.117 * flare + tuck * 0.048;
  q.cz = -0.182 + (tuck * 0.52 - flare * 0.132) * (1 - 0.9 * taper);
  q.hx = 0.946 - (0.219 * Math.pow(tuck, 1.4) - 0.031 * flare) * (1 - 0.47 * taper);
  q.hy = -bank * 0.096;
  q.hz = bank * 0.047 * (1 - 0.9 * taper);
  return q;
}
