import { project } from './lens.js';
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
    out.x = lerp(w * 0.5, out.x, lead);
    out.y = lerp(h * 0.5, out.y, lead);
  }
  return out;
}
