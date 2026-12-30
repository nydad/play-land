import { plans } from './village-math-plans.js';

// Houses are solid, free-standing islands. The same world-space roof planes
// are used for the rider, the camera and friends waiting at the ridges.
// Minimum eave clearance over the highest corner, roof rise, ridge axis.
// Heights are varied independently of the footprint and neighboring slope.
// prettier-ignore
const forms = {
  S: [5.8, 1.8, 'z'], X: [4.4, 0.92, 'z'], G: [4.15, 1.62, 'x'],
  1: [3.05, 1.2, 'x'], 2: [5.1, 1.9, 'z'], 3: [6.1, 1.75, 'x'],
  a: [3.1, 1.26, 'x'], b: [3.75, 1.15, 'z'], h: [5.28, 1.3, 'z'],
  A: [2.6, 1.68, 'z'], B: [3.54, 0, 'x'], s: [2.32, 0.65, 'x'],
  k: [2.54, 0, 'z'], K: [4.83, 1.56, 'x'],
  j: [0.58, 0.95, 'x'], t: [7.72, 1.93, 'z'], d: [4.18, 1.68, 'x'], D: [3.25, 2.34, 'x'],
  R: [5.86, 0, 'z'], P: [7.65, 0, 'x'], T: [9.91, 0, 'z'],
};

const strip = (z) => Math.floor((z + 88) / 16);

export function roofY(house, x, z) {
  const side = house.axis === 'x' ? ((z - house.z) * 2) / house.d : ((x - house.x) * 2) / house.w;
  return house.eave + house.h * Math.max(0, 1 - Math.abs(side));
}

export class Village {
  constructor(theme = 0) {
    this.theme = theme;
    this.bounds = { minX: -76, maxX: 76, minZ: -85, maxZ: 85 };
    this.houses = [];
    this.friends = [];
    this.rows = Array.from({ length: 11 }, () => []);
    let seed = 455003 + theme * 811;
    const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const [x0, z0, x1, z1, tag] of plans[theme]) {
      const [wall, rise, axis] = forms[tag];
      const landmark = 'S123G'.includes(tag);
      const special = landmark || tag === 'j';
      const w = x1 - x0,
        d = z1 - z0;
      const x = (x1 + x0) / 2,
        z = (z1 + z0) / 2;
      const corners = [this.ground(x0, z0), this.ground(x0, z1), this.ground(x1, z0), this.ground(x1, z1)];
      const base = Math.min(...corners) - 0.18;
      const eave = Math.max(...corners) + wall + (special ? 0 : roll() * 0.52 - 0.12);
      const h = rise && rise + (special ? 0 : roll() * 0.44 - 0.16);
      const id = this.houses.length;
      const house = {
        id,
        x,
        z,
        w,
        d,
        base,
        eave,
        h,
        axis,
        style: Math.floor(roll() * 65535),
        goal: tag === 'G',
        hutch: tag === 'j',
      };
      this.houses.push(house);
      // 16m strips in world Z; a long ridge can span more than one strip.
      for (let k = strip(z0); k <= strip(z1); ++k) this.rows[k].push(house);
      if (landmark) {
        const post = { x, y: eave + h, z, houseId: id };
        if (tag === 'S') this.start = post;
        else if (tag === 'G') this.goal = post;
        else this.friends[+tag - 1] = post;
      }
    }
  }
  ground(x, z) {
    if (this.theme === 0) return z * 0.087 + 0.88 * Math.sin(x / 24) - 0.42 * Math.cos(z / 22);
    if (this.theme === 1) return z * 0.044 - 0.97 * Math.cos((x - z * 0.17) / 21) + 0.4 * Math.sin(z / 17);
    if (this.theme === 2) return z * 0.052 + 1.25 * Math.cos((x + z * 0.32) / 26) + 0.44 * Math.sin(z / 19);
    if (this.theme === 3) return z * 0.031 - 1.4 * Math.cos(x / 26) * Math.cos(z / 29);
    if (this.theme === 4) return z * 0.046 + 1.63 * Math.sin((x + z * 0.4) / 33) + 0.46 * Math.cos(z / 16);
    if (this.theme === 5) return z * 0.027 - 0.52 * Math.cos(x / 18);
    if (this.theme === 6) return z * 0.039 + x * 0.023 + 1.23 * Math.sin((x - z * 0.74) / 27);
    return z * 0.142 + 1.98 * Math.sin((x + z * 0.51) / 29) - 0.63 * Math.cos(z / 13);
  }
  houseAt(x, z) {
    const row = this.rows[strip(z)];
    if (row) {
      for (const h of row) {
        if (Math.abs(x - h.x) <= h.w / 2 && Math.abs(z - h.z) <= h.d / 2) return h;
      }
    }
    return null;
  }
  surface(x, z) {
    const h = this.houseAt(x, z);
    return h ? roofY(h, x, z) : this.ground(x, z);
  }
}
