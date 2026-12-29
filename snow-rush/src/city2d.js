// Rooftops are a second, playable surface. The CPU renderer projects each
// running strip and both side walls in the same coordinates as the road
// below. Visible spans alone enter the software triangle rasterizer.
import { clamp, lerp, rng } from './course.js';
import { elevation } from './rooftops.js';
import { line, poly } from './primitives.js';
import { AC_DEPTH, AC_HEIGHT } from './obstacles.js';
const period = 12;
const TOP = 18;
const STREET = 24;
const DEPTH = 176;
const tone = ['#ef4350', '#ff9824', '#12ebec'];
const dark = ['#172842', '#331a39', '#191d4f'];
const snow = ['#f4feff', '#ffe6d2', '#a3cdff'];

function block(s, kind, rnd, city, side) {
  const Paris = city === 'paris',
    home = city === 'seoul';
  const market = kind === 'market';
  const high = kind === 'avenue';
  const width = 10 + rnd() * 5;
  const inset = rnd() < 0.14 ? 1.6 + rnd() * 4.5 : rnd() * 1.3;
  const skyline =
    city === 'newyork' ? 6.7 + (high ? 18 : 3) * rnd() : city === 'london' ? 1.8 : city === 'moscow' ? 3 : 0;
  const h =
    (market ? 7.5 : high ? 12.7 : Paris ? 9.3 : home ? 5.8 : 7) +
    rnd() * (home ? 5.6 : 6.8) +
    skyline +
    (kind === 'roofs' ? -0.7 : 0);
  const paint = Math.floor(rnd() * 4);
  const vacant = kind === 'bridge' || (kind === 'harbor' && side < 0) || rnd() < (market ? 0.04 : 0.11);
  return { s, side, kind, paint, market, width, inset, h, vacant };
}

export class CityRun {
  constructor(c) {
    this.zone = c.zone;
    this.items = [];
    this.blocks = [];
    this.edges = [];
    this.sparkle = [];
    // A small fixed field repeats in world space. No particles to simulate.
    const shimmer = rng(c.data.seed + 387);
    for (let i = 0; i < 53; i++) this.sparkle.push({ x: shimmer() - 0.5, s: shimmer() * 28, phase: shimmer() * 9 });
    this.width = c.width(0);
    const rnd = rng(c.data.seed * 33);
    const add = (s, x, type, props) => this.items.push({ s, x, type, ...props });
    const city = c.data.city;
    const lights = city === 'busan' || city === 'moscow';
    for (let i = -2; i <= Math.ceil((c.length + 216) / period); i++) {
      const s = period * i,
        kind = c.sector(s + 6)[2];
      const pair = [];
      const bridge = kind === 'bridge';
      for (const side of [-1, 1]) {
        const lot = block(s, kind, rnd, city, side);
        pair.push(lot);
        const corner = i + (side > 0 ? 3 : 0);
        if (city === 'london' && !bridge) {
          if (corner % 5 === 4) {
            lot.inset += 3.5;
            add(s + 4, side * (this.width + 1.92), 'doubleDecker', { offset: 0, h: 5.34, side, prop: true });
          } else if (corner % 3 === 1) {
            lot.inset += 1;
            add(s + 7.2, side * (this.width + 1.15), 'phoneBox', { offset: 0, h: 3.57, side, prop: true });
          }
        }
        if (city === 'sydney' && !bridge) {
          if (corner % 3 === 1) {
            lot.inset += 1.6;
            add(s + 2.5, side * (this.width + 1.78), 'sunshade', { h: 3, side, prop: true });
          }
          if ((!lot.vacant && corner % 7 === 2) || (lot.vacant && corner % 3 === 2)) {
            for (let j = 0; j < 3; j++)
              add(s + j * 4, side * (6 + j * 2.87), 'gull', { offset: 11.4 + j * 0.88, h: 0.77, side, prop: true });
          }
        }
        const x = side * (this.width + 1.42 + lot.inset);
        if (!lot.vacant) {
          const post = s + 1.4 + 4 * rnd();
          const chimney = city === 'paris' || city === 'london' || (city === 'seoul' && rnd() < 0.39);
          const ht = lot.h;
          if (city === 'moscow' && corner % 3 === 0) {
            add(s + 3.8, x + 4 * side, corner % 2 ? 'redSpire' : 'blueSpire', {
              offset: ht - 0.6,
              h: 10.2 + rnd() * 3.7,
              side,
              prop: true,
            });
            if (corner % 2 === 0)
              add(s + 8, x + 1.9 * side, 'redSpire', { offset: ht - 0.4, h: 7.7, side, prop: true });
          } else if (city === 'newyork' && corner % 2 === 1) {
            add(s + 3.7, x + 3.19 * side, 'reservoir', { offset: ht - 0.5, h: 5.69, side, prop: true });
          } else if (city === 'newyork' && corner % 5 === 2) {
            add(s + 1.5, x + 3.21 * side, 'theater', { offset: ht - 0.23, h: 4.72, side, prop: true });
          } else if (rnd() < 0.8) {
            add(post, x + 1.9 * side, chimney ? 'stack' : 'antenna', {
              offset: ht,
              h: chimney ? 1.3 + rnd() : 2.14 + rnd() * 2,
            });
          }
          if (city === 'paris') {
            for (let j = 0; j < 2; j++) add(s + 2.8 + j * 5, x + 1.65 * side, 'dormer', { offset: ht - 0.57, h: 1.42 });
          }
          if (lot.market || rnd() < 0.67)
            add(s + 8, x - side * 1.06, 'blade', {
              offset: 3.25 + rnd() * 2,
              pick: (i + 4 + (side > 0 ? 2 : 1)) % 4,
              h: 3.5 + 1.2 * rnd(),
            });
          if (city === 'seoul')
            for (let j = 0; j < 2; j++) add(s + 1 + j * 7.6, x - side * 0.42, 'lantern', { offset: 3.95, h: 1.37 });
        }
        if (i % 2 === +(side > 0) || bridge)
          add(s + 0.4, side * (this.width + 0.72), 'lamp', { offset: 0, h: bridge ? 8.5 : 6.6 });
        if (bridge) add(s, side * (this.width + 0.1), 'riverRail', { side });
        if (
          (city === 'sydney' || city === 'seoul' || city === 'paris' || city === 'busan') &&
          (i + 2 + (side > 0 ? 1 : 0)) % 4 === 0 &&
          !bridge
        )
          add(s + 6, side * (this.width + 0.82), 'rotor', { offset: 0, h: 7.45 + 2 * rnd() });
        if (i % 4 === 1 && Math.sign(c.curvature(s + 3)) !== side && Math.abs(c.curvature(s + 3)) > 0.0048) {
          add(s + 3, side * (this.width + 0.13), 'turn', { side, offset: 0.75 });
        }
      }
      this.blocks.push(pair);
      const garland = kind === 'market' ? i % 2 === 0 : lights ? i % 6 === 2 : i % 8 === 5;
      if (!bridge && s > 42 && garland && !c.gates.some((g) => Math.abs(g.s - s) < 21)) {
        add(s + 5, 0, 'wire', { offset: 11.5 + rnd() * 3.2 });
      }
    }
    for (const roof of c.roofs) {
      const end = roof.b - roof.down;
      if (!roof.down) add(roof.b, (roof.hi + roof.lo) * 0.5, 'edge', { offset: roof.h, width: roof.hi - roof.lo });
      const start = roof.a + roof.up + 3;
      for (let s = start; s < end - 2; s += 14) {
        for (const side of [-1, 1]) {
          const x = side < 0 ? roof.lo : roof.hi;
          add(s, x, 'edgeLight', { offset: roof.h, side });
          if (s > 35 && Math.abs(x) > 8.5 && rnd() < 0.38)
            add(s, x + 0.27 * side, rnd() < 0.47 ? 'rotor' : 'antenna', { offset: roof.h, h: 1.7 + rnd() * 1.3 });
        }
      }
    }
    for (const o of c.gates) add(o.s, 0, 'gate', { label: o.kind, height: o.height });
    this.items.sort((a, b) => a.s - b.s);
    const breaks = [];
    for (let s = -2 * period; s < c.length + 240; s += period) breaks.push(s);
    for (let s = -2 * TOP; s < c.length + 240; s += TOP) if (s % period) breaks.push(s);
    for (const r of c.roofs) {
      for (const s of [r.a, r.a + r.up, r.b - r.down, r.b]) breaks.push(s);
    }
    this.breaks = [...new Set(breaks)].sort((a, b) => a - b);
  }
  // Clip sprites projected through a nearer rooftop. Unlike a depth buffer
  // these few cross sections only need testing once per visible billboard.
  cover(view, row, o) {
    if (o.p === view.race.me || o.type === 'gate' || o.type === 'wire' || o.type === 'riverRail') return view.h;
    if (o.type === 'edge' && o.s < view.race.me.s) return 0;
    const x = row.x + row.k * o.x;
    const pad = row.k * (o.prop ? Math.max(4, o.h * 0.72) : 4);
    if (x < -pad || x > view.w + pad) return 0;
    let limit = view.h;
    const loft = o.p ? (o.p.deck || 0) + o.p.y + o.p.onRamp : (o.offset ?? view.course.deck(o.s, o.x));
    const foot = row.y - row.k * (loft + o.x * row.b);
    const top = foot - row.k * (o.type === 'spark' ? o.h + 0.7 : o.h || 3);
    const edges = this.edges;
    for (let i = edges.length - 1; i >= 0; i--) {
      const e = edges[i];
      if (e.s >= o.s - 0.32) break;
      if (x < e.left || x > e.right) continue;
      const y = e.y - (x - e.x) * e.bank;
      if (y < top) return 0;
      if (y < foot - row.k * 0.16 && y < limit) limit = y;
    }
    return limit;
  }
  glints(view) {
    const { g, race, course } = view;
    const s = race.me.s,
      roof = course.roof(s);
    if (!roof || !race.me.deck) return;
    const width = roof.hi - roof.lo;
    const center = (roof.hi + roof.lo) * 0.5;
    const phase = view.settings.motion ? race.time * 4.75 : 0;
    for (const dot of this.sparkle) {
      const z = dot.s + 28 * Math.ceil((s - dot.s - 3) / 28);
      if (z < roof.a || z > roof.b) continue;
      const d = (z - s) / 28;
      const flicker = 0.5 + 0.5 * Math.sin(phase + dot.phase + z * 0.47);
      if (flicker < 0.35) continue;
      const x = center + dot.x * width;
      const a = view.project(z, x, elevation(roof, z) + 0.03);
      if (a.x < 0 || a.x > view.w || a.y < 0 || a.y > view.h) continue;
      const r = a.k * (0.12 + 0.16 * flicker);
      g.globalAlpha = clamp((1 - d) * (0.85 * flicker));
      g.drawImage(view.sprites.glint, a.x - r, a.y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }
  paint(view, rows) {
    const p = view.ground;
    p.resize(view.w, view.h);
    p.background(view);
    const rider = view.race.me;
    const start = rider.s;
    const far = start + DEPTH;
    this.edges.length = 0;
    // With an airborne camera, the street behind the rider can remain
    // visible over more than eight metres of track.
    rows.push(view.sample(start - 18), view.sample(start - 13), view.sample(start - 10));
    for (const s of this.breaks) {
      if (s <= start - 18) continue;
      if (s > far) break;
      rows.push(view.sample(s));
    }
    rows.sort((a, b) => a.s - b.s);
    // On a short jump or a low-speed drop, the chase camera can still
    // be inside the previous building. Reveal the road below it instead
    // of showing the roof's underside and hiding the sled.
    const previous = view.course.roof(start - 9);
    const passed =
      previous &&
      previous.b < start &&
      !previous.down &&
      view.cameraY - view.course.base(previous.b) < previous.h + 0.56
        ? previous
        : null;
    let back = null;
    for (let i = rows.length - 1; i >= 0; i--) {
      let near = rows[i];
      if (near.s > far) continue;
      const clipped = near.depth < 0.22;
      if (clipped) {
        if (!back) break;
        near = view.sample(lerp(near.s, back.s, (0.22 - near.depth) / (back.depth - near.depth)));
      }
      if (back && back.s - near.s > 0.0001) {
        const mid = (near.s + back.s) * 0.5;
        const pair = this.blocks[Math.floor(mid / period) + 2];
        const roof = view.course.roof(mid);
        street(p, near, back, pair, roof === passed ? null : roof);
        if (roof && near.s >= start - 0.2)
          this.edges.push({
            s: near.s,
            bank: near.b,
            x: near.x,
            y: near.y - near.k * elevation(roof, near.s),
            left: near.x + near.k * roof.lo,
            right: near.x + near.k * roof.hi,
          });
      }
      if (clipped) break;
      back = near;
    }
    for (const o of view.course.items) {
      if (o.s > start + 139) break;
      if (o.s < start - 6 || (passed && o.s <= passed.b)) continue;
      if (o.type !== 'ramp' && o.type !== 'pad') continue;
      // A rider on the lower lane should not see the floating underside
      // of a ramp on top of the adjacent roof.
      const sample = o.s - (o.type === 'ramp' ? 5 : 0);
      const deck = view.course.deck(sample, o.x);
      if (deck) {
        const roof = view.course.roof(sample);
        const beside = rider.x < roof.lo || rider.x > roof.hi;
        if (beside && view.course.roof(start) === roof && rider.deck + rider.y < deck - 1) continue;
        if (view.cameraY < view.course.y(sample, o.x) + deck) continue;
      }
      p.decal(view, o);
    }
    view.g.putImageData(p.data, 0, 0);
    this.glints(view);
  }
}

function point(row, x, h, u, v) {
  const q = row.k;
  return { x: row.x + q * x, y: row.y - q * (h + x * row.b), u: u * q, v: v * q, q };
}
// The strip endpoints are cut exactly at the join of each roof and each
// repeating texture. This keeps the parallax locked as a roof scrolls past.
function mip(a, img) {
  return a.depth > 62 ? img.far : a.depth > 28 ? img.mid : img;
}
function level(p, a, b, lo, hi, h0, h1, img, repeat) {
  img = mip(a, img);
  if (lo >= hi || a.depth < 0.2) return;
  const u = img.w - 1,
    v = img.h - 1,
    z = Math.floor(((b.s + a.s) * 0.5) / repeat);
  const v0 = (1 + z - a.s / repeat) * v;
  const v1 = (1 + z - b.s / repeat) * v;
  p.strip(point(a, lo, h0, 0, v0), point(a, hi, h0, u, v0), point(b, hi, h1, u, v1), point(b, lo, h1, 0, v1), img);
}
function roadway(p, a, b, lo, hi, img) {
  img = mip(a, img);
  if (hi <= lo) return;
  const u1 = (img.w - 1) * (0.5 + lo / (a.w * 2)),
    u2 = (img.w - 1) * (0.5 + hi / (a.w * 2));
  const v = img.h - 1,
    z = 1 + Math.floor(((b.s + a.s) * 0.5) / STREET);
  const v0 = (z - a.s / STREET) * v,
    v1 = (z - b.s / STREET) * v;
  p.strip(point(a, lo, 0, u1, v0), point(a, hi, 0, u2, v0), point(b, hi, 0, u2, v1), point(b, lo, 0, u1, v1), img);
}
function wall(p, a, b, x, h0, h1, img, side) {
  img = mip(a, img);
  const da = a.x + a.k * x,
    db = b.x + b.k * x;
  if ((da < 0 && db < 0) || (da >= p.w && db >= p.w)) return;
  const z = Math.floor(((b.s + a.s) * 0.5) / period);
  const u0 = a.s / period - z,
    u1 = b.s / period - z;
  const v = img.h - 1,
    u = img.w - 1;
  const ua = (side > 0 ? 1 - u0 : u0) * u,
    ub = (side > 0 ? 1 - u1 : u1) * u;
  p.strip(point(a, x, h0, ua, 0), point(b, x, h1, ub, 0), point(b, x, 0, ub, v), point(a, x, 0, ua, v), img);
}
function front(p, a, lo, hi, h, img) {
  img = mip(a, img);
  const u = img.w - 1,
    v = img.h - 1;
  p.strip(point(a, lo, h, 0, 0), point(a, hi, h, u, 0), point(a, hi, 0, u, v), point(a, lo, 0, 0, v), img);
}
function street(p, a, b, pair, r) {
  const { images } = p,
    width = a.w;
  if (pair) {
    for (const lot of pair) {
      const side = lot.side;
      const x = side * (width + 1.4 + lot.inset);
      if (!lot.vacant) {
        const tex = images['block' + lot.paint];
        wall(p, a, b, x, lot.h, lot.h, tex, side);
        if (Math.abs(a.s - lot.s) < 0.001) {
          front(
            p,
            a,
            Math.min(x, x + lot.width * side),
            Math.max(x, x + lot.width * side),
            lot.h,
            images['block' + ((lot.paint + 1) % 4)],
          );
        }
      }
      const reach = lot.vacant ? (lot.kind === 'bridge' ? 0.95 : 8) : 1.4 + lot.inset;
      level(
        p,
        a,
        b,
        side === 1 ? width : -width - reach,
        side === 1 ? width + reach : -width,
        0,
        0,
        images.sidewalk,
        period,
      );
    }
  }
  if (!r) {
    roadway(p, a, b, -width, width, images.road);
    return;
  }
  const low = elevation(r, a.s),
    high = elevation(r, b.s);
  roadway(p, a, b, -width, r.lo, images.road);
  roadway(p, a, b, r.hi, width, images.road);
  level(p, a, b, r.lo, r.hi, low, high, images.roofTile, TOP);
  // From the alley only the outer, street-facing wall is visible. Drawing
  // both sides over the rooftop would incorrectly hide the running surface.
  const left = a.x + a.k * r.lo,
    right = a.x + a.k * r.hi;
  const leftBack = b.x + b.k * r.lo,
    rightBack = b.x + b.k * r.hi;
  if (leftBack < left) wall(p, a, b, r.lo, low, high, images.terrace, 1);
  if (rightBack > right) wall(p, a, b, r.hi, low, high, images.terrace, -1);
  if (!r.up && Math.abs(r.a - a.s) < 0.001) front(p, a, r.lo, r.hi, r.h, images.terrace);
}

function unit(view, row, o) {
  const g = view.g;
  const c = view.course;
  const loft = c.deck(o.s, o.x);
  const front = view.sample(o.s - AC_DEPTH),
    back = view.sample(o.s + AC_DEPTH);
  const l = o.x - o.width * 0.5,
    r = o.x + o.width * 0.5;
  const a = point(front, l, loft + AC_HEIGHT),
    b = point(front, r, loft + AC_HEIGHT);
  const e = point(back, l, loft + AC_HEIGHT),
    f = point(back, r, loft + AC_HEIGHT);
  const low = point(front, l, loft),
    high = point(front, r, loft);
  if (b.x < -3 * row.k || a.x > view.w + 3 * row.k) return;
  const zone = c.zone;
  const k = front.k,
    span = k * o.width;
  g.drawImage(view.sprites.shadow, low.x - span * 0.5, low.y - k * 0.88, span * 2, k * 1.5);
  if (e.x < a.x) poly(g, dark[zone], a.x, a.y, e.x, e.y, e.x, e.y + AC_HEIGHT * back.k, low.x, low.y);
  if (f.x > b.x) poly(g, dark[zone], b.x, b.y, f.x, f.y, f.x, f.y + AC_HEIGHT * back.k, high.x, high.y);
  if (a.y > e.y) poly(g, snow[zone], a.x, a.y, b.x, b.y, f.x, f.y, e.x, e.y);
  g.save();
  g.translate(a.x, a.y);
  g.transform(1, -front.b, 0, 1, 0, 0);
  g.drawImage(view.sprites.ac, 0, 0, span, k * AC_HEIGHT);
  g.restore();
}

function drawGate(view, row, o) {
  const g = view.g,
    k = row.k,
    c = view.course;
  const width = k * row.w,
    x = row.x,
    y = row.y;
  const ht = o.height * k,
    foot = c.deck(o.s, 0);
  if (row.depth < 1.7) return;
  for (const side of [-1, 1]) {
    const xp = x + side * width;
    const bottom = y - side * row.b * width;
    line(g, '#081939', k * 1.2, xp, bottom, xp, y - ht);
    line(g, '#1860a1', k * 0.85, xp, bottom, xp, y - ht);
    line(g, '#50eeff', k * 0.14, xp - side * k * 0.34, bottom, xp - side * k * 0.34, y - ht);
    line(g, '#0a203b', k * 0.55, xp, y - ht + k * 3.1, xp - side * k * 3.8, y - ht + k * 0.6);
    line(g, '#55eeff', k * 0.091, xp, y - ht + k * 3.1, xp - side * k * 3.8, y - ht + k * 0.6);
  }
  g.drawImage(view.sprites[o.label], x - width - 0.68 * k, y - ht - 1.5 * k, width * 2 + 1.36 * k, 3 * k);
  if (o.label !== 'gate') {
    g.save();
    g.translate(x, y - foot * k);
    g.transform(1, -row.b, 0, 1, 0, 0);
    g.drawImage(view.sprites.check, -width, -k * 0.437, width * 2, k * 0.874);
    g.restore();
  }
}
function wire(g, view, row, y, zone) {
  const width = view.city.width + 2.4,
    k = row.k;
  for (const side of [-1, 1]) {
    const x = row.x + side * width * k;
    line(g, dark[zone], 0.1 * k, x, row.y, x, y - k * 0.22);
  }
  g.drawImage(view.sprites.wire, row.x - width * k, y - k * 0.29, 2 * width * k, 3 * k);
  if (zone === 2 && row.depth < 57) {
    g.globalAlpha *= 0.38;
    for (const side of [-1, 1]) {
      g.drawImage(view.sprites.glow, row.x + width * 0.8 * k * side - 2 * k, y - k, 4 * k, 4 * k);
    }
  }
}
function bracing(view, row, o) {
  const k = row.k,
    g = view.g,
    side = o.side;
  const x = row.x + o.x * k,
    y = row.y - k * o.x * row.b;
  const end = view.project(o.s + period, o.x, 0),
    x2 = end.x,
    y2 = end.y,
    k2 = end.k;
  if ((x < 0 && x2 < 0) || (x > view.w && x2 > view.w)) return;
  for (let z of [0, 0.65, 1.34]) {
    line(g, z === 1.34 ? '#bbeaff' : '#4e668c', Math.max(1.6, k * 0.133), x, y - z * k, x2, y2 - z * k2);
  }
  for (let j = 0; j < 4; j++) {
    const u = j * 0.25;
    line(
      g,
      '#182848',
      Math.max(1, k * 0.19),
      lerp(x, x2, u),
      lerp(y, y2, u),
      lerp(x, x2, u),
      lerp(y, y2, u) - lerp(k, k2, u) * 1.4,
    );
  }
}
export function paintCityObject(view, row, o) {
  const g = view.g,
    k = row.k,
    c = view.course,
    zone = c.zone;
  const x = row.x + o.x * k,
    y = row.y - ((o.offset || 0) + o.x * row.b) * k;
  if (o.type === 'rider') return false;
  if (o.type === 'gate') {
    drawGate(view, row, o);
    return true;
  }
  if (o.type === 'spark') {
    row.y -= c.deck(o.s, o.x) * k;
    return false;
  }
  if (o.type === 'rock') {
    unit(view, row, o);
    return true;
  }
  const deck = c.deck(o.s, o.x);
  if (o.type === 'fence') {
    const span = k * o.width;
    g.save();
    g.translate(x, y - k * deck);
    g.transform(1, -row.b, 0, 1, 0, 0);
    g.drawImage(view.sprites.shadow, -span * 0.66, -0.6 * k, span * 1.32, 1.21 * k);
    g.drawImage(view.sprites.barrier, -span * 0.5, -1.27 * k, span, 1.27 * k);
    g.restore();
    return true;
  }
  if (o.type === 'wire') {
    wire(g, view, row, y, zone);
    return true;
  }
  if (o.type === 'riverRail') {
    bracing(view, row, o);
    return true;
  }
  if (o.type === 'edge') {
    const span = k * o.width;
    g.save();
    g.translate(x, y);
    g.transform(1, -row.b, 0, 1, 0, 0);
    g.drawImage(view.sprites.crown, -span * 0.5, -0.327 * k, span, 0.703 * k);
    g.restore();
    return true;
  }
  if (o.prop) {
    const sprite = view.sprites[o.type];
    if (!sprite) return true;
    const h = k * o.h,
      w = (h * sprite.width) / sprite.height;
    if (y < 0 || y - h > view.h) return true;
    const fly = o.type === 'gull' && view.settings.motion;
    g.save();
    g.translate(x, y);
    if (fly) {
      g.translate(k * 3.1 * Math.sin(o.s + view.race.time * 1.23), -0.82 * k * Math.sin(view.race.time * 1.7 + o.s));
      g.rotate(Math.sin(view.race.time * 2.7 + o.s) * 0.26);
    }
    if (o.side < 0 && o.type === 'gull') g.scale(-1, 1);
    if (!o.offset) g.drawImage(view.sprites.shadow, -w * 0.72, -0.58 * k, w * 1.45, k * 1.18);
    g.imageSmoothingEnabled = true;
    g.drawImage(sprite, -w * 0.5, -h, w, h);
    g.restore();
    return true;
  }
  if (x < -4 * k || x > view.w + 4 * k) return true;
  if (o.type === 'turn') return false;
  if (o.type === 'edgeLight') {
    const w = 0.13 * k;
    g.fillStyle = dark[zone];
    g.fillRect(x - w, y - 0.55 * k, 2 * w, 0.6 * k);
    g.fillStyle = tone[zone];
    g.fillRect(x - w * 0.96, y - 0.52 * k, w * 1.92, 0.31 * k);
    g.fillStyle = '#fff9bc';
    g.fillRect(x - w, y - 0.58 * k, w * 2, 0.13 * k);
    if (zone === 2) g.drawImage(view.sprites.glow, x - 0.8 * k, y - 1.35 * k, k * 1.6, k * 1.6);
    return true;
  }
  if (o.type === 'rotor') {
    const top = y - k * o.h;
    line(g, dark[zone], Math.max(0.86, k * 0.075), x, y, x, top);
    const rad = k * (o.h > 5 ? 1.17 : 0.7);
    g.save();
    g.translate(x, top);
    g.rotate(view.settings.motion ? view.race.time * 5.4 + o.s : o.s);
    g.drawImage(view.sprites.rotor, -rad, -rad, rad * 2, rad * 2);
    g.restore();
    return true;
  }
  const h = k * o.h;
  if (y < 0 || y - h > view.h) return true;
  if (o.type === 'blade') {
    const w = h * 0.305;
    g.fillStyle = dark[zone];
    g.fillRect(x - w * 0.55, y - h * 1.02, w * 1.1, h * 1.04);
    g.drawImage(view.sprites['blade' + o.pick], x - w * 0.5, y - h, w, h);
    if (zone === 2) {
      g.globalAlpha *= 0.46;
      g.drawImage(view.sprites.glow, x - 2 * k, y - h * 0.5 - 3 * k, 4 * k, 6 * k);
    }
    return true;
  }
  const scale = o.type === 'lamp' ? 0.32 : o.type === 'antenna' ? 0.67 : o.type === 'stack' ? 0.88 : 0.78;
  const sprite = view.sprites[o.type];
  g.drawImage(sprite, x - h * scale * 0.5, y - h, h * scale, h);
  if ((o.type === 'lamp' && zone !== 0) || (o.type === 'lantern' && zone === 2)) {
    const lightY = y - h * (o.type === 'lamp' ? 0.83 : 0.5);
    g.globalAlpha *= 0.46;
    g.drawImage(view.sprites.gold, x - 2.12 * k, lightY - k * 2.12, k * 4.24, k * 4.24);
  }
  return true;
}
