import { project } from './spatial.js';
import { lerp } from '../math.js';

// A projected glide point on a moving chase camera can cross a ring before
// the pilot has banked into the turn. Show a fraction of that lead, so a
// glance and a short correction are enough even in portrait orientation.
// Leave the impact point in place when warning of an imminent collision.
export function cursor(cam, prediction, w, h, out = {}) {
  project(cam, prediction.x, prediction.y, -prediction.s, w, h, out);
  out.danger = !!prediction.danger;
  out.kind = prediction.kind ?? null;
  if (!out.danger) {
    // The helmet already follows more of the pilot's heading.
    const lead = cam.first ? 0.23 : 0.35;
    if (cam.qMix) {
      const x = prediction.x - cam.eyeX,
        y = prediction.y - cam.eyeY,
        z = -prediction.s - cam.eyeZ;
      const depth = Math.max(1, x * cam.lineX + y * cam.lineY + z * cam.lineZ);
      // Project the chase reticle back into the world at a stable distance
      // (roughly one second of flight), then into the offset camera. Using
      // the next ring's depth would make this point jump at every crossing.
      const range = 74;
      const gain = (range * lead) / depth,
        base = range * (1 - lead);
      project(
        cam,
        cam.eyeX + cam.lineX * base + x * gain,
        cam.eyeY + cam.lineY * base + y * gain,
        cam.eyeZ + cam.lineZ * base + z * gain,
        w,
        h,
        out,
      );
      return out;
    }
    out.x = lerp(w * 0.5, out.x, lead);
    out.y = lerp(h * 0.5, out.y, lead);
  }
  return out;
}
