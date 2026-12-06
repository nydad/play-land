import { snowing } from './weather.js';
import { place } from './instances.js';

// 3.3.0 detail: small lives on the map that answer the season, the hour of the day (view/mood.js `day`) and the fight. View only. Everything is
// drawn through the ambient layers (`round`: spheres, `wings`: the bird's wing) and the effects' glow and mark layers, pooled in fixed arrays here
// (nothing allocates after the first frame), and capped by the graphics rung:
//
//                       full    phone (economy)   crowded
//   perched birds        6          3                 0     (they take off when a cannon or a blast goes off near them, or the hero or an animal comes close)
//   butterflies          8          4                 0     (by day, in the autumn stages)
//   fireflies           14          7                 0     (the night omens' dark, and every stage's dusk before the winter)
//   snow wisps / s       5          2                 0     (winter stages: snow blown along the ground)
//
// Reduced motion: no wisps, a third of the butterflies, and the birds still take off (it is a reaction, not an idle loop) but flap at half speed.
const TAU = Math.PI * 2;
const hash = n => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const wrap = (v, width) => v - width * Math.floor(v / width + 0.5);
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// Where a bird may perch: the props it would sit on (rocks, fence posts, bushes) and how high its feet stand.
const PERCH = { rock: 0.6, fence: 1.0, bush: 0.92 };
export const MAX_BIRDS = [6, 3, 0], MAX_BUTTERFLIES = [8, 4, 0], MAX_FIREFLIES = [14, 7, 0], WISPS = [5, 2, 0];
const FLEE = 3.2, RETURN = 2.4, SCARE_HERO = 2.4, SCARE_BODY = 2.0;
const PERCHED = 0, FLEEING = 1, AWAY = 2, RETURNING = 3;
const BIRD_COLORS = [0x6e6256, 0x7b6a58, 0x5d6670, 0x806552, 0x4f5a4a, 0x726a74];
const WINGS = [0xd8d0c4, 0xcfd6dc, 0xd9c6b0];

export class WorldLife {
  constructor(ambient) {
    this.ambient = ambient;
    this.terrain = ambient.terrain;
    this.fx = ambient.fx;
    this.birds = [];
    this.props = -1;
    this.last = -1;
    this.wispCarry = 0;
  }
  reset() {
    this.birds.length = 0;
    this.props = -1;
    this.last = -1;
    this.wispCarry = 0;
  }
  rung() {
    const fx = this.fx;
    return fx.crowded ? 2 : fx.economy ? 1 : 0;
  }
  // Pick the perches once the props are placed (and again when more of them are, as the stages open): every prop of a perching kind is a
  // candidate, a hashed share of them is taken (by their order, so the same map always gets the same birds), the spots far from the lanes first.
  pick() {
    const terrain = this.terrain, props = terrain.props, { minX, maxX, minZ, maxZ } = terrain.map.bounds, forest = terrain.forest;
    this.props = props.length;
    this.version = terrain.version;
    const keep = new Map(this.birds.map(b => [b.key, b]));
    this.birds.length = 0;
    // Candidates inside the play field, tried in a hashed order and kept when no bird already perches within 8 m.
    const order = [];
    for (let i = 0; i < props.length; i++) {
      const d = props[i].d;
      // 3.4.0: on the endless forest a bird keeps to the props standing now, out of a clearing still shut (its band forest).
      if (forest && (!props[i].record.rig.root.visible || forest.closedAt(d.x, d.z))) continue;
      if (PERCH[d.kind] !== undefined && d.x > minX + 3 && d.x < maxX - 3 && d.z > minZ + 3 && d.z < maxZ - 3) order.push(i);
    }
    order.sort((p, q) => hash(p * 7 + 3) - hash(q * 7 + 3) || p - q);
    for (const i of order) {
      if (this.birds.length >= MAX_BIRDS[0]) break;
      const d = props[i].d;
      if (this.birds.some(o => (o.x - d.x) ** 2 + (o.z - d.z) ** 2 < 64)) continue;
      this.birds.push(keep.get(i) ?? {
        key: i, x: d.x, z: d.z, y: PERCH[d.kind] * (d.s ?? 1), yaw: hash(i) * TAU, state: PERCHED, age: 0, rest: 0, delay: 0, dx: 1, dz: 0,
        body: BIRD_COLORS[i % BIRD_COLORS.length], wing: WINGS[i % WINGS.length], far: 14 + 8 * hash(i + 11),
      });
    }
  }
  // A shot or a blast at (x, z): perched birds within `r` metres take off, away from it.
  disturb(x, z, r) {
    const max = MAX_BIRDS[this.rung()];
    for (let i = 0; i < this.birds.length && i < max; i++) {
      const b = this.birds[i];
      if (b.state !== PERCHED) continue;
      const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz);
      if (d > r) continue;
      this.startle(b, d > 0.01 ? dx / d : Math.cos(b.yaw), d > 0.01 ? dz / d : Math.sin(b.yaw), hash(b.key * 13) * 0.3);
    }
  }
  startle(b, dx, dz, delay) {
    // The flight leaves away from the scare, turned a little by the bird's own head so a flock does not leave in one line.
    const turn = (hash(b.key + 5) - 0.5) * 0.9, c = Math.cos(turn), s = Math.sin(turn);
    b.dx = dx * c - dz * s;
    b.dz = dx * s + dz * c;
    b.state = FLEEING;
    b.age = -delay;
  }
  update(s, t, focus, hero, bodies) {
    const fx = this.fx, a = this.ambient, m = a.mood ?? {}, motion = fx.feel.motion;
    const dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.last));
    this.last = t;
    const rung = this.rung(), calm = motion < 1, winter = snowing(s);
    // 3.4.0: and again when the board or the forest's layout changed (terrain.version).
    if (this.props !== this.terrain.props.length || (this.terrain.forest && this.version !== this.terrain.version)) this.pick();
    const day = 1 - Math.max(m.lamp ?? 0, 0.8 * (m.dusk ?? 0)), night = Math.max(m.lamp ?? 0, winter ? 0 : 0.7 * (m.dusk ?? 0));
    this.birdsUpdate(dt, t, focus, hero, bodies, rung, calm);
    if (!winter && day > 0.2) this.butterflies(t, focus, rung, calm, smooth(0.2, 0.55, day));
    if (night > 0.05) this.fireflies(t, focus, rung, night);
    if (winter && !calm) this.wisps(dt, focus, rung, m.drift ?? 0);
  }
  birdsUpdate(dt, t, focus, hero, bodies, rung, calm) {
    const a = this.ambient, fx = this.fx, max = MAX_BIRDS[rung], flap = calm ? 0.5 : 1;
    for (let i = 0; i < this.birds.length && i < max; i++) {
      const b = this.birds[i];
      if (b.state === PERCHED) {
        // The hero or an animal walking up to the perch scares it too.
        if ((hero.x - b.x) ** 2 + (hero.z - b.z) ** 2 < SCARE_HERO ** 2) this.startle(b, b.x - hero.x, b.z - hero.z, 0);
        else for (let j = 0; j < bodies.length; j++) {
          const e = bodies[j];
          if (e.flying || (e.x - b.x) ** 2 + (e.z - b.z) ** 2 >= SCARE_BODY ** 2) continue;
          this.startle(b, b.x - e.x, b.z - e.z, 0);
          break;
        }
      }
      // A perch far from the camera is not drawn (30 m: past the edge of the picture on every screen).
      const seen = (b.x - focus.x) ** 2 + (b.z - focus.z) ** 2 < 900;
      if (b.state === PERCHED) {
        if (seen) this.perched(a, b, t);
        continue;
      }
      b.age += dt;
      if (b.age < 0) { if (seen) this.perched(a, b, t); continue; }
      if (b.state === FLEEING) {
        if (b.age >= FLEE) { b.state = AWAY; b.rest = 9 + 7 * hash(b.key + 2); continue; }
        const u = b.age, run = 3.6 * u + 1.1 * u * u, rise = 3.8 * (1 - Math.exp(-1.7 * u));
        this.flying(a, fx, b, b.x + b.dx * run, b.y + rise, b.z + b.dz * run, t, flap, Math.min(1, (FLEE - u) * 1.5));
      } else if (b.state === AWAY) {
        b.rest -= dt;
        // It comes back only once nothing is near the perch.
        if (b.rest <= 0 && (hero.x - b.x) ** 2 + (hero.z - b.z) ** 2 > 36) { b.state = RETURNING; b.age = 0; }
      } else {
        const k = Math.min(1, b.age / RETURN), e = 1 - (1 - k) ** 2, far = b.far * (1 - e), rise = 3.2 * (1 - e) ** 1.5;
        this.flying(a, fx, b, b.x + b.dx * far, b.y + rise, b.z + b.dz * far, t, flap * (1 - 0.5 * e), Math.min(1, b.age * 2));
        if (k >= 1) { b.state = PERCHED; b.age = 0; }
      }
    }
  }
  perched(a, b, t) {
    const round = a.round, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    // The head turns a little on its own beat and now and then pecks (a bird faces (cos yaw, sin yaw); place() turns about y the other way).
    const peck = Math.max(0, Math.sin(t * 1.3 + b.key * 2.1)) ** 6, look = b.yaw + 0.5 * Math.sin(t * 0.7 + b.key);
    const lc = Math.cos(look), ls = Math.sin(look), hx = b.x + 0.17 * c + 0.03 * lc, hz = b.z + 0.17 * s + 0.03 * ls, hy = b.y + 0.22 - 0.09 * peck;
    round.add(place(b.x, b.y + 0.12, b.z, 0.2, 0.15, 0.13, -b.yaw), b.body);
    round.add(place(b.x + 0.03 * c, b.y + 0.07, b.z + 0.03 * s, 0.14, 0.09, 0.1, -b.yaw), 0xeadfcf);
    round.add(place(hx, hy, hz, 0.085, 0.085, 0.085), b.body);
    round.add(place(hx + 0.09 * lc, hy - 0.01, hz + 0.09 * ls, 0.03, 0.022, 0.022, -look), 0xe7a43c);
    round.add(place(b.x - 0.19 * c, b.y + 0.12, b.z - 0.19 * s, 0.14, 0.025, 0.05, -b.yaw), 0x4a4036);
  }
  flying(a, fx, b, x, y, z, t, flap, fade) {
    const yaw = Math.atan2(-b.dz, b.dx), beat = 0.7 * Math.sin(t * 22 * flap + b.key);
    // A leaving bird heads away; a returning one faces back (its heading is the flight's, so reverse it on the way in).
    const face = b.state === RETURNING ? yaw + Math.PI : yaw;
    a.round.add(place(x, y, z, 0.2, 0.08, 0.08, face), b.body);
    for (let side = -1; side <= 1; side += 2) a.wings.add(place(x, y, z, 0.5, 0.5, 0.5, face + side * Math.PI / 2, 0, beat), b.wing);
    fx.mark(x, 0.039, z, 0.3 * fade, 0x443729, 0.34 * fade, 0);
  }
  butterflies(t, focus, rung, calm, fade) {
    const a = this.ambient, max = Math.ceil(MAX_BUTTERFLIES[rung] / (calm ? 3 : 1));
    for (let i = 0; i < max; i++) {
      // A slow wander round a point fixed in the world (wrapped about the camera's focus so there are always some in sight).
      const x = focus.x + wrap(i * 9.17 + 3.1 * Math.sin(t * 0.21 + i * 1.9) + 1.3 * Math.sin(t * 0.63 + i) - focus.x, 24);
      const z = focus.z + wrap(i * 5.43 + 2.7 * Math.cos(t * 0.17 + i * 2.3) + 1.1 * Math.cos(t * 0.71 + i * 3) - focus.z, 20);
      // 3.4.0: none over a clearing still shut (the band forest of the endless forest).
      if (this.terrain.closedAt?.(x, z)) continue;
      const y = 0.75 + 0.55 * Math.sin(t * 0.9 + i * 1.7) + 0.12 * Math.sin(t * 5 + i);
      const heading = t * 0.21 + i * 1.9 + Math.PI / 2, wing = 0.75 * Math.sin(t * (17 + i % 3) + i * 4) + 0.35;
      const size = 0.105 * fade, color = BUTTERFLY[i % BUTTERFLY.length];
      a.round.add(place(x, y, z, size * 0.5, size * 0.5, size * 1.2, heading), 0x3a2e28);
      for (let side = -1; side <= 1; side += 2) {
        const ox = side * size * 1.1 * Math.cos(heading), oz = -side * size * 1.1 * Math.sin(heading);
        a.round.add(place(x + ox, y + 0.02, z + oz, size * 1.15, size * 0.12, size * 0.95, heading, 0, side * wing), color);
      }
    }
  }
  fireflies(t, focus, rung, night) {
    const fx = this.fx, max = MAX_FIREFLIES[rung], strength = night * fx.feel.flash;
    if (strength <= 0) return;
    for (let i = 0; i < max; i++) {
      const x = focus.x + wrap(i * 7.31 + 2.3 * Math.sin(t * 0.31 + i * 1.7) + 1.7 * Math.sin(t * 0.53 + i) - focus.x, 22);
      const z = focus.z + wrap(i * 4.77 + 2.1 * Math.cos(t * 0.27 + i * 2.2) + 1.4 * Math.cos(t * 0.49 + i * 3) - focus.z, 18);
      if (this.terrain.closedAt?.(x, z)) continue;
      const y = 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.4 + i * 2.1)) + 0.1 * Math.sin(t * 1.9 + i);
      // They blink: lit in a soft pulse, dark between.
      const pulse = Math.max(0, Math.sin(t * 2.4 + i * 1.9)) ** 2;
      if (pulse < 0.04) continue;
      fx.glow(x, y, z, (0.1 + 0.07 * pulse) * (0.8 + 0.4 * hash(i)), i % 3 ? 0xd4ff72 : 0xffe57a, strength * (0.35 + 0.65 * pulse));
    }
  }
  // Snow the wind drags along the ground in low wisps (winter stages): a few a second, kept low, their drift the stage's own wind.
  wisps(dt, focus, rung, drift) {
    const rate = WISPS[rung];
    if (!rate) return;
    this.wispCarry += dt * rate;
    while (this.wispCarry >= 1) {
      this.wispCarry--;
      const fx = this.fx, r = Math.random;
      fx.particle('snow', focus.x + (r() - 0.5) * 24 - 5, 0.12 + 0.5 * r(), focus.z + (r() - 0.5) * 22,
        1.7 + r() * 1.3 + drift, 0.05, (r() - 0.5) * 0.6, 0xfff7f5, 0.07 + 0.04 * r(), 2.8 + r(), 0);
    }
  }
}
const BUTTERFLY = [0xffb03a, 0xfff3d2, 0x7fc4ff, 0xff8fb4, 0xffe36a];
