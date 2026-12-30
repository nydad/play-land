import { TAU, random } from './terrain-batch.js';
import { baseHeight } from './terrain-rocks.js';

// High skyline details sit outside the flight volume. Low vertex counts and
// the shared terrain material keep these in the same draw as the valley.
const iceberg = [
  [-0.25, 1],
  [0.29, 0.96],
  [0.73, 0.69],
  [0.88, 0.43],
  [1, 0.035],
];
const hoodoo = [
  [-0.16, 1],
  [0.41, 0.74],
  [0.62, 0.47],
  [0.74, 0.39],
  [0.79, 0.57],
  [0.91, 0.49],
  [1, 0.38],
];
const stacks = [
  [-0.4, 0.99],
  [0.27, 0.74],
  [0.81, 0.72],
  [0.94, 0.56],
  [1, 0.49],
];
const mesa = [
  [-0.39, 1],
  [0.38, 0.78],
  [0.5, 0.76],
  [0.59, 0.64],
  [0.92, 0.61],
  [0.96, 0.67],
  [1, 0.59],
];

function column(batch, x, s, y, h, span, thickness, profile, rng, lean, isIce) {
  const sides = lean ? 7 : 12;
  const phase = TAU * rng();
  const facets = Array.from({ length: sides }, () => 0.82 + rng() * 0.26);
  const pitch = rng() - 0.5,
    roll = rng() - 0.5;
  for (let i = 0; i < profile.length; i++) {
    const [t, diameter] = profile[i];
    const ring = batch.vertices;
    const cap = i === profile.length - 1;
    const strata = 0.76 + rng() * 0.18;
    for (let j = 0; j < sides; j++) {
      const a = phase + (j * TAU) / sides;
      const d = 0.5 * diameter * facets[j] * (strata + rng() * 0.13);
      const px = x + Math.cos(a) * span * d + pitch * t * span * 0.34;
      const ps = s + Math.sin(a) * thickness * d + roll * t * thickness * 0.51;
      const py = y + h * (t + 0.027 * Math.sin(a * 3.1 + phase) + 0.062 * (rng() - 0.5));
      batch.vertex(px, py, -ps, 12, 32, cap && isIce ? 170 : 22, 1);
      const k = ring + j,
        next = ring + ((j + 1) % sides);
      if (i) batch.quad(k - sides, next - sides, next, k);
    }
    if (cap) {
      const top = batch.vertices;
      batch.vertex(x + pitch * span * 0.34, y + h, -s - roll * thickness * 0.51, 12, 32, isIce ? 170 : 31, 1);
      for (let k = 0; k < sides; k++) batch.triangle(ring + k, ring + ((k + 1) % sides), top);
    }
  }
}

export function outcrop(w, b, site, lean) {
  const { type, s, side } = site;
  const rng = random(s * 143 + w.theme * 912 + 310);
  const ice = type === 'berg',
    coast = type === 'stacks',
    broad = type === 'mesa';
  const profile = ice ? iceberg : coast ? stacks : broad ? mesa : hoodoo;
  const count = (ice ? 5 : broad ? 2 : 3) + (lean ? 0 : 2);
  for (let i = 0; i < count; i++) {
    const q = s + (rng() - 0.5) * (ice ? 58 : 43);
    const width = (broad ? 74 : ice ? 23 : coast ? 38 : 26) * (1 - 0.42 * rng());
    const terrainEdge = side * w.center(q) + w.bound(q);
    const x = side * (terrainEdge + width * 0.67 + 5 + rng() * (broad ? 17 : 12));
    const floor = baseHeight(w, x, q);
    const height = 15 + (broad ? 69 : ice ? 91 : coast ? 52 : 64) * (0.14 + 0.85 * rng());
    column(b, x, q, floor - height * 0.25, height, width, width * (broad ? 0.74 : 1.56), profile, rng, lean, ice);
  }
}
