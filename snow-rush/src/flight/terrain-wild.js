import { random } from './terrain-batch.js';
import { crag, baseHeight } from './terrain-rocks.js';

// Horizontal parallax is real. Each tree stands on its own sampled foothold.
// The atlas has two rows (fir & broadleaf), drawn front to back in clusters.
function pine(b, x, y, s, w, h, tile, gain, angle = 0, lean = 0) {
  const id = b.vertices;
  const l = (tile % 4) * 0.25 + 0.003,
    r = l + 0.244;
  const k = tile >> 2,
    v = 1 - k * 0.5 - 0.003;
  const dx = w * 0.5 * Math.cos(angle),
    dz = w * 0.5 * Math.sin(angle);
  b.vertex(x - dx, y, -s - dz, l, v - 0.494, 0, gain);
  b.vertex(x + dx, y, -s + dz, r, v - 0.494, 0, gain);
  b.vertex(x + dx + lean, y + h, -s + dz, r, v, 1, gain);
  b.vertex(x - dx + lean, y + h, -s - dz, l, v, 1, gain);
  b.quad(id, id + 1, id + 2, id + 3);
}

// Build one umbrella-shaped canopy shadow per tree, into the static light
// field. No alpha-tested map sampling or extra depth pass on the device.
function canopy(batch, x, y, s, w, h, broadleaf) {
  const id = batch.vertices;
  const point = (offset, level) => batch.vertex(x + w * offset, y + h * level, -s, 0, 0, 0, 0);
  point(-0.08, 0);
  point(0.08, 0);
  point(0.44, broadleaf ? 0.46 : 0.25);
  point(-0.44, broadleaf ? 0.46 : 0.25);
  point(0.08, 0.89);
  point(-0.08, 0.89);
  batch.quad(id, id + 1, id + 2, id + 3);
  batch.quad(id + 3, id + 2, id + 4, id + 5);
}

export function grove(w, b, crown, rock, s, rng, lean, site) {
  const theme = w.theme;
  for (const side of [-1, 1]) {
    if (s < 4 || s > w.length - 36) continue;
    const xEdge = w.bound(s),
      r = w.river(s);
    const ravine = theme === 2 || theme === 5;
    const forest = theme === 0 || theme === 6;
    const barren = theme === 1 || theme === 4 || theme === 7;
    const clearing = site?.side === side;
    if ((!barren || theme === 4) && !clearing) {
      const clump = 0.68 + 0.33 * Math.sin(s * 0.039 + side * 1.82) + 0.23 * Math.cos(s * 0.068 + side * 0.67);
      const num = Math.floor((lean ? 13 : 17) * clump * (forest ? 1.85 : barren ? 0.55 : 0.96));
      for (let i = 0; i < num; i++) {
        const t = s + 9 * rng() - 4;
        const mass = i % 4 === 0 ? 1 : 0;
        const d =
          w.bound(t) +
          2.9 +
          3.3 * Math.sin(t * 0.083 + side * 6.4) ** 2 +
          Math.pow(rng(), mass ? 0.78 : 3.7) * (ravine ? 44 : 59);
        const x = w.center(t) + side * d;
        const ground = baseHeight(w, x, t);
        const h = (mass ? 11 : 8) + rng() ** 1.92 * (mass ? 27 : 15);
        const tile =
          theme === 6
            ? rng() < 0.21
              ? 0
              : 4 + Math.floor(rng() * 3)
            : theme === 4
              ? 2
              : theme === 5
                ? rng() < 0.52
                  ? 7
                  : 6
                : rng() < 0.31
                  ? 1
                  : 0;
        const v = tile >= 4 ? 0.71 + rng() * 0.29 : 0.56 + rng() * 0.22;
        const light = (0.71 + rng() * 0.52) * (theme === 6 ? 1.22 : 1);
        const angle = (rng() - 0.5) * 0.99 + side * (0.49 + rng() * 0.21);
        const y = ground - Math.min(10.9, h * 0.26 + 0.96);
        pine(b, x, y, t, h * v, h, tile, light, angle, -side * h * 0.049);
        if (i < 4 || !lean) canopy(crown, x, y, t, h * v, h, tile >= 4);
      }
    }
    if ((forest || theme === 2) && !clearing && Math.sin(0.037 * s - side * 6.3) > -0.57) {
      // Smaller adjoining trees naturally cover breaks between tall crowns.
      for (let j = 0; j < (lean ? 3 : 5); j++) {
        const t = s + 3.91 * rng(),
          d = w.bound(t) + 2.26 + 1.96 * rng();
        const x = w.center(t) + side * d,
          ground = baseHeight(w, x, t);
        const tile = theme === 6 ? (rng() > 0.44 ? 5 : 4) : rng() > 0.36 ? 1 : 0;
        const h = 5.72 + rng() * 7.26;
        pine(
          b,
          x,
          ground - h * 0.31,
          t,
          h * (tile >= 4 ? 0.98 : 0.73),
          h,
          tile,
          0.93 + rng() * 0.31,
          side * (0.32 + rng() * 0.61),
          -side * h * 0.08,
        );
      }
    }
    // Small outcroppings and grass have their foot embedded in the bank.
    // Clusters of worn rocks avoid a uniform spacing along the waterline.
    if (((s >> 3) + side) % 5 === 0) {
      const scatter = random(s * 3901 + side * 103);
      for (let i = 0; i < (lean ? 3 : 7); i++) {
        const station = s + 9.2 * scatter() - 3.6;
        const river = w.river(station);
        const px = river.x + side * (river.half + 0.23 + 3.28 * scatter());
        const y = w.ground(px, station);
        const h = 0.3 + scatter() * 0.71;
        if (y < river.y + 2.26)
          crag(
            rock,
            w,
            scatter,
            px,
            y - h * 0.78,
            station,
            0.47 + scatter() * 1.37,
            1.16 + scatter() * 0.93,
            h * 1.36,
            null,
            true,
          );
      }
    }
    const near = xEdge - 21;
    const span = near - r.half;
    if (span > 5) {
      const x = r.x + side * (r.half + 0.34 + rng() * 1.62),
        t = s + 3 * rng();
      const y = w.ground(x, t);
      const h = 0.32 + rng() * 0.48;
      if (y - w.base(t) < 1.73) crag(rock, w, rng, x, y - h * 0.66, t, 1 + rng() * 1.33, 2.66, h * 1.43, null, true);
      if (!barren && theme !== 5) {
        const px = r.x + side * (r.half + 2 + span * rng() * 0.87);
        if (Math.abs(w.center(t) - px) < near) {
          for (let i = 0; i < (lean ? 2 : 5); i++) {
            const qx = px + rng() * 5,
              ts = s + 8 * rng();
            const alt = w.ground(qx, ts);
            if (alt < w.base(ts) + 0.45) continue;
            const height = 0.59 + rng() * 0.72;
            const type = theme === 6 ? (rng() < 0.58 ? 4 : 5) : 7;
            pine(
              b,
              qx,
              alt - 0.56,
              ts,
              height * (0.84 + rng() * 0.87),
              height,
              type,
              1.29 + rng() * 0.77,
              rng() * 1.65 - 0.82,
            );
          }
        }
      }
    }
    if (!clearing && rng() < (lean ? 0.31 : 0.62)) {
      const x = w.center(s) + side * (xEdge + 21 + rng() * 54);
      const ground = baseHeight(w, x, s);
      const h = 29 + rng() * 83;
      crag(rock, w, rng, x, ground - h * 0.73, s, 25 + 15 * rng(), 38, h, null, lean);
    }
  }
}
