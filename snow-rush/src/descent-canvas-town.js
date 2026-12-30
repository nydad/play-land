import { blocks } from './descent-gl-blocks.js';
import { houseShell } from './village-canvas-town.js';
import { seed, shine, texture, glow } from './village-canvas-art.js';
import { sat } from './village-canvas-raster.js';

const point = (x, y, z, u, v) => ({ x, y, z, u, v });
const batch = (x, y, z, radius, deck = null, first = 0, last = 0) => ({
  x,
  y,
  z,
  radius,
  depth: 0,
  parts: [],
  deck,
  first,
  last,
});
const put = (g, texture, points, axis = null, sign = 0) =>
  g.parts.push({ texture, points, axis, sign, coord: axis ? points[0][axis] : 0 });
const band = (g, tex, a, b, c, d) => put(g, tex, [a, b, c, d]);
const stamp = (x, y, s, u, v) => point(x, y, -s, u, v);
const mix = (a, b, t) => a + t * (b - a);

// A low-frequency light map below the snow receives the cast shadows of
// the rideable structures. Its U coordinates follow the bends in the road.
function avenue(v, ink, town) {
  const start = -90,
    end = v.length + 266;
  const width = 138;
  const tex = texture(512, 4096, 2, (g, w, h) => {
    const image = ink.ground.mips[1];
    const source = new ImageData(new Uint8ClampedArray(image.pixels.buffer), image.w, image.h);
    for (let y = 0; y < h; y += image.h) g.putImageData(source, 0, y);
    g.scale(w / width, h / (end - start));
    g.translate(width * 0.5, -start);
    const night = [0, 1, 3, 5].includes(v.theme);
    // Imprints of the tramway and its steel runners continue a little
    // beyond each parked carriage, exposing the track from either end.
    for (const h of v.houses) {
      if (h.kind !== 'train') continue;
      const rail = (offset, breadth, tone) => {
        g.beginPath();
        for (let s = h.a - 15; s < h.b + 14; s += 2) g.lineTo(v.deckX(h, s) - v.center(s) + offset, s);
        g.lineWidth = breadth;
        g.strokeStyle = tone;
        g.stroke();
      };
      rail(0, 5.4, '#31446b45');
      for (let s = h.a - 14; s < h.b + 12; s += 1.35) {
        g.fillStyle = '#412e507d';
        g.fillRect(v.deckX(h, s) - v.center(s) - 2.8, s, 5.6, 0.37);
      }
      for (const sign of [-1, 1]) {
        rail(sign * 1.82, 0.41, '#223354');
        rail(sign * 1.82 - 0.12, 0.2, '#fbf8e3');
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        for (let s = -67; s < end; s += 3) g.lineTo(side * (v.width(s) - 0.2 - i * 0.19), s);
        g.lineWidth = i ? 0.17 : 1.06;
        g.strokeStyle = ['#27305e5b', '#fffaf5cf', '#86c4dc99'][i];
        g.stroke();
      }
    }
    function contact(x1, x2, x3, x4, a, b, distance) {
      const box = (dx, dz, spread) => {
        g.beginPath();
        g.moveTo(x1 - spread, a - spread);
        g.lineTo(x2 + spread, a - spread);
        g.lineTo(x4 + dx + spread, b + dz + spread);
        g.lineTo(x3 + dx - spread, b + dz + spread);
        g.closePath();
        g.fill();
      };
      g.fillStyle = '#24336846';
      box(distance * 0.65, distance * 0.34, 0.15);
      g.fillStyle = '#14296821';
      for (let i = 0; i < 6; i++) box(0, 0, 0.27 * i);
      if (night) {
        const c = '#ffac4938';
        glow(g, (x1 + x2) * 0.5, a, (x2 - x1) * 0.6, 3.1, '#ffbf5dad', c);
        glow(g, (x3 + x4) * 0.5, b, (x4 - x3) * 0.63, 3.5, '#ffa454c2', c);
      }
    }
    for (const h of town) {
      if (h.row > 1) continue;
      const u = h.x - v.center(h.a),
        w = h.x - v.center(h.b),
        k = h.w / 2;
      contact(u - k, u + k, w - k, w + k, h.a, h.b, h.eave - h.base);
    }
    for (const h of v.houses) {
      const d = h.w * 0.5;
      contact(h.from - d, h.from + d, h.to - d, h.to + d, h.a, h.b, h.base);
    }
  });
  tex.ground = true;
  return { tex, start, end, width };
}

function streets(v, ink, add, town) {
  const { tex, start, end, width } = avenue(v, ink, town);
  ink.ground = null;
  const sea = ink.sea;
  for (let s = -68; s <= v.length + 198; s += 8) {
    const x = v.center(s + 4),
      y = v.ground(x, -s - 4);
    const g = batch(x, y, -s - 4, 36);
    const edge = (t) => v.width(t) + 20;
    const street = (k, t) => {
      const p = v.center(t) + k;
      return stamp(p, v.ground(p, -t), t, 0.5 + k / width, (t - start) / (end - start));
    };
    for (const sign of [-1, 1]) {
      const coast = sign === 1 && sea;
      const rim = (t) => (coast ? edge(t) : 39);
      // Evaluate the coastline at both ends of each panel. The same
      // vertices close the wall of the quay and the bank below it.
      const nodes = [0, 9, 21, 39];
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = sign * nodes[i],
          b = (t) => sign * (i === 2 ? rim(t) : nodes[i + 1]);
        for (const z of [s, s + 4])
          band(g, tex, street(a, z), street(b(z), z), street(b(z + 4), z + 4), street(a, z + 4));
      }
      const f = batch(x + sign * 70, y, -s - 4, 41);
      for (const z of [s, s + 4]) {
        if (coast) {
          const water = (u, t) => {
            const q = street(u, t);
            q.y = v.ground(v.center(t) + rim(t), -t) - 2.7;
            q.u = u * 0.065;
            q.v = t * 0.065;
            return q;
          };
          const embank = (t, drop) => {
            const p = street(rim(t), t);
            p.y -= drop * 2.87;
            p.u = t * 0.16;
            p.v = 0.001 + drop * 0.998;
            return p;
          };
          band(f, sea, water(rim(z), z), water(107, z), water(107, z + 4), water(rim(z + 4), z + 4));
          band(f, ink.deck.arch, embank(z, 0), embank(z + 4, 0), embank(z + 4, 1), embank(z, 1));
        } else {
          const far = (t) => {
            const p = street(106 * sign, t);
            p.u = 0.5 + (65 * sign) / width;
            return p;
          };
          band(f, tex, street(39 * sign, z), far(z), far(z + 4), street(39 * sign, z + 4));
        }
      }
      add(f);
    }
    add(g);
  }
}

// Planes along the fall line are cut at the *same* chainages as the
// simulation. The ridge and both actual eaves are always sampled.
function deck(v, h, ink, add, prop) {
  const { kind, a, b, w } = h;
  const roof = kind === 'roof',
    train = kind === 'train',
    stone = kind === 'arch' || kind === 'terrace';
  const cloth = kind === 'sail' || kind === 'awning',
    glass = kind === 'glass';
  const style = h.style;
  const count = Math.ceil((b - a) / (train ? 4.6 : 3.65));
  const columns = train || glass || kind === 'sail' ? 4 : 2;
  const trim =
    kind === 'ramp'
      ? ink.trim[0]
      : kind === 'sail'
        ? ink.trim[2]
        : train || kind === 'awning'
          ? ink.trim[3]
          : ink.fascia;
  const floor = ink.deck[kind];
  const span = kind === 'ramp' ? 23 : train ? 17 : roof ? 16 : 13;
  const reps = Math.round((b - a) / span) || 1;
  const storefront = ink.walls[(style % 6) + (h.base >= 5.75 ? 6 : 0)];
  const body = {
    roof: storefront,
    train: ink.trainSide,
    arch: ink.viaduct,
    terrace: storefront,
    glass: ink.deck.glass,
    bridge: ink.trestle,
    ramp: ink.plank,
    awning: ink.bazaar,
    sail: ink.launch,
  }[kind];
  const row = (s, u, dz, tu, tv, foot = false) => {
    const x = v.deckX(h, s) + (u - 0.5) * w;
    return stamp(x, foot ? v.ground(x, -s) - 0.15 : v.deckY(h, x, s) - dz, s, tu, tv);
  };
  const front = (s, sign) => {
    const x = v.deckX(h, s),
      y = v.deckY(h, x, s),
      q = batch(x, y - h.base * 0.5, -s, Math.hypot(w, h.base + 4) * 0.5, h, s, s);
    const side = train ? ink.trainEnd : body;
    for (let i = 0; i < columns; i++) {
      const line = (u, drop, d, foot = false) => row(s, u, drop, 0.001 + 0.998 * u, d, foot);
      const left = i / columns,
        right = (i + 1) / columns;
      put(
        q,
        trim,
        [line(left, 0, 0.001), line(right, 0, 0.001), line(right, 0.48, 0.998), line(left, 0.48, 0.998)],
        'z',
        sign,
      );
      // Keep the upper storey level below the eaves. Stretching a
      // window across the triangular gable makes the wall look bent.
      const soffit = (u) => line(u, 0.48 + (roof ? h.rise * (1 - Math.abs(2 * u - 1)) : 0), 0.001);
      put(q, side, [soffit(left), soffit(right), line(right, 0, 0.998, true), line(left, 0, 0.998, true)], 'z', sign);
      if (roof && i === 0)
        put(q, ink.gable, [line(0, 0.48, 0.998), line(0.5, 0.48, 0.001), line(1, 0.48, 0.998)], 'z', sign);
    }
    add(q);
    if (sign < 0 || kind === 'ramp') return;
    if (train || roof || cloth || stone || kind === 'bridge') {
      const count = train ? 2 : Math.round(w / 1.55);
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count,
          p = row(s, u, train ? h.base * 0.7 : 0.47, 0.01, 0.01);
        prop(p.x, p.y, p.z + 0.13, 'light', train ? 2 : 0.9, train ? 1.28 : 0.86, null, h.id);
      }
    }
  };
  front(a, 1);
  front(b, -1);
  for (let i = 0; i < count; i++) {
    const f = i / count,
      t = (i + 1) / count;
    const s = mix(a, b, f),
      end = mix(a, b, t),
      c = (s + end) * 0.5,
      cx = v.deckX(h, c),
      cy = v.deckY(h, cx, c);
    const g = batch(cx, cy - h.base * 0.5, -c, Math.hypot(w + 3, h.base + 3, end - s) * 0.5, h, s, end);
    for (let k = 0; k < columns; k++) {
      const left = k / columns,
        right = (k + 1) / columns;
      const uv = (s, u, j) =>
        row(s, u, 0, roof ? j * reps : 0.001 + 0.998 * u, roof ? 0.001 + 0.998 * Math.abs(u * 2 - 1) : j * reps);
      const tile = roof ? ink.slopes[(style % 3) * 2 + (k === 0 ? 0 : 1)] : floor;
      band(g, tile, uv(s, left, f), uv(s, right, f), uv(end, right, t), uv(end, left, t));
    }
    for (const u of [0, 1]) {
      const rim = (s, j, d, v, foot = false) => row(s, u, d, j * reps, v, foot);
      band(g, trim, rim(s, f, 0, 0.001), rim(end, t, 0, 0.001), rim(end, t, 0.41, 0.998), rim(s, f, 0.41, 0.998));
      band(
        g,
        body,
        rim(s, f, 0.41, 0.001),
        rim(end, t, 0.41, 0.001),
        rim(end, t, 0, 0.998, true),
        rim(s, f, 0, 0.998, true),
      );
    }
    add(g);
  }
}
function finish(v, ink, add, prop) {
  const s = v.length,
    x = v.center(s),
    y = v.ground(x, -s),
    radius = v.width(s) + 1;
  const g = batch(x, y + 8, -s, radius + 7);
  const banner = (x0, x1, y0, y1, tile, reps) =>
    band(
      g,
      tile,
      stamp(x + x0, y + y1, s, 0, 0),
      stamp(x + x1, y + y1, s, reps, 0),
      stamp(x + x1, y + y0, s, reps, 0.999),
      stamp(x + x0, y + y0, s, 0, 0.999),
    );
  for (const side of [-1, 1]) {
    const q = radius * side;
    banner(q - 0.59, q + 0.59, -2, 21, ink.post, 1);
    for (let i = 0; i < 18; i++) prop(x + q, y + i + 1, -s + 0.25, 'light', 1.15, 1.12);
    prop(x + q, y + 20.93, -s + 0.25, 'light', 3.2, 3.15);
  }
  banner(-radius, radius, 15.88, 19.2, ink.sign, 3);
  prop(x, y + 17.54, -s + 0.28, 'star', 8.53, 8.53, ink.star);
  const check = (n, d) => {
    const k = radius * (n / 3 - 1),
      z = s + d,
      tx = v.center(z) + k;
    return stamp(tx, v.ground(tx, -z) + 0.087, z, n * 0.5, (d + 1.52) / 3.1);
  };
  for (let i = 0; i < 6; i++) band(g, ink.sign, check(i, -1.5), check(i + 1, -1.5), check(i + 1, 1.5), check(i, 1.5));
  add(g);
}
export class DownhillTown {
  constructor(v, ink) {
    this.world = Array.from({ length: Math.ceil(v.length / 24) + 18 }, () => ({ parts: [], sprites: [] }));
    const bin = (z) => this.world[Math.min(this.world.length - 1, Math.max(0, Math.floor(-z / 24) + 4))];
    const add = (o) => bin(o.z).parts.push(o);
    this.list = [];
    this.banks = [];
    this.rendered = [];
    this.cut = new Float64Array(v.houses.length);
    this.pool = [];
    this.glow = shine('#ffe478');
    this.glint = shine('#ffffd6');
    const prop = (x, y, z, kind, w, h, bitmap, deckId) => {
      bin(z).sprites.push({ x, y, z, kind, w, h, bitmap, deckId, view: { x: 0, y: 0, d: 0, k: 0 } });
    };
    const town = blocks(v),
      rand = seed(515 + v.theme);
    streets(
      v,
      ink,
      (g) => {
        g.ground = true;
        add(g);
      },
      town,
    );
    for (const h of v.houses) deck(v, h, ink, add, prop);
    for (const h of town) {
      const shell = houseShell(h, ink, -1);
      add(shell);
      if (ink.peak && v.theme !== 2 && h.style % 6 === 1) {
        const size = v.theme === 5 ? 6.9 : 10.5;
        prop(h.x, h.eave + h.h, h.z, 'stand', size * 0.65, size, ink.peak);
      }
      if (h.row !== 0) continue;
      const x = h.x - h.side * (h.w * 0.5 + 1.03);
      const y = v.ground(x, -h.b);
      if (h.style % 4 !== 0) {
        const size = 4.4 + rand() * 6;
        prop(x, y, -h.b, 'stand', size * 0.5, size, ink.trees[h.style % 3]);
      }
      if (h.style % 3 === 1) {
        const size = 2 + rand() * 0.7;
        prop(x, h.eave - 2.74, h.z, 'stand', size * 0.5, size, ink.lamp);
      }
    }
    if (ink.sea)
      for (let s = 0; s < v.length + 120; s += 20 + rand() * 36) {
        const x = v.center(s) + v.width(s) + 20,
          port = v.theme === 2 && rand() > 0.8;
        prop(
          x + 8 + rand() * 40,
          v.ground(x, -s) - 2.7,
          -s,
          'stand',
          port ? 11 : 8,
          port ? 19 : 8,
          port ? ink.peak : ink.boat,
        );
      }
    for (let s = 21; s < v.length + 160; s += 14 + rand() * 24) {
      const size = v.theme === 1 ? 9.7 : v.theme === 0 || v.theme === 3 ? 5.1 : 3.6;
      const k = size * (0.72 + rand() * 0.63);
      prop(
        v.center(s) + rand() * 120 - 60,
        v.ground(v.center(s), -s) + 30 + rand() * 18,
        -s,
        'air',
        k,
        k * 1.2,
        ink.air,
      );
    }
    finish(v, ink, add, prop);
  }
  // An eave beside the bowl can get between the camera and the landing
  // spot. Slice that building behind the player. Its forward side and
  // every other roof remain solid, including the one carrying the bowl.
  cutaways(v, p, eye) {
    this.cut.fill(-Infinity);
    this.used = 0;
    const s = -p.z;
    for (const h of v.near(s)) {
      if (h.id === p.houseId || h.a >= s || h.b < -eye.z - 0.2) continue;
      let pen = -Infinity;
      for (let i = 1; i <= 12; i++) {
        const u = i / 12,
          t = mix(s, -eye.z, u);
        if (t < h.a - 0.37 || t > h.b + 0.37) continue;
        const x = mix(p.x, eye.x, u),
          gap = h.w * 0.5 - Math.abs(x - v.deckX(h, t));
        if (gap < -1.05) continue;
        const y = mix(p.y + 0.46, eye.y, u);
        pen = Math.max(pen, Math.min(gap, v.deckY(h, x, t) - y));
      }
      if (pen > -1) this.cut[h.id] = mix(-eye.z - 1, s - 0.08, sat((pen + 1) * 1.65));
    }
  }
  // At most one segment of each occluding building crosses the slice.
  // Reuse all generated vertices while the camera is alongside that wall.
  slice(g, s) {
    const item = this.used++;
    const q = this.pool[item] ?? (this.pool[item] = batch(0, 0, 0, 0));
    q.x = g.x;
    q.y = g.y;
    q.z = g.z;
    q.radius = g.radius;
    const z = -s;
    // A slot can alternate between a four-panel curved roof and a
    // two-panel ridge. Keep all points in the face pool as it changes.
    q.seals ??= [];
    q.parts.length = q.count ?? 0;
    q.count = g.parts.length;
    for (let i = 0; i < g.parts.length; i++) {
      const src = g.parts[i].points;
      const slot = q.parts[i] ?? (q.parts[i] = { axis: null, points: [], edge: [{}, {}] });
      slot.texture = g.parts[i].texture;
      const out = slot.points;
      out.length = 0;
      let a = src[src.length - 1],
        index = 0;
      for (const b of src) {
        if (a.z < z !== b.z < z) {
          const t = (z - a.z) / (b.z - a.z);
          const p = slot.edge[index++];
          p.x = mix(a.x, b.x, t);
          p.y = mix(a.y, b.y, t);
          p.z = z;
          p.u = mix(a.u, b.u, t);
          p.v = mix(a.v, b.v, t);
          out.push(p);
        }
        if (b.z < z) out.push(b);
        a = b;
      }
    }
    // Seal the new near face with the same facade used on the long
    // walls. Its upper corners match the clipped roof vertices exactly.
    const n = g.parts.length,
      columns = n - 4;
    for (let i = 0; i < columns; i++) {
      const k = n + i;
      const span = q.seals[i] ?? (q.seals[i] = { axis: null, points: [{}, {}, {}, {}] });
      q.parts[k] = span;
      span.texture = g.parts[n - 1].texture;
      const [left, right] = q.parts[i].edge;
      for (let j = 0; j < 4; j++) {
        const side = j === 1 || j === 2;
        const corner = side ? right : left,
          p = span.points[j];
        p.x = corner.x;
        p.y = corner.y - (j < 2 ? 0 : 12);
        p.z = z;
        p.u = 0.001 + (0.998 * (i + (side ? 1 : 0))) / columns;
        p.v = j < 2 ? 0.001 : 1.997;
      }
    }
    q.parts.length = n + columns;
    return q;
  }
  draw(r, clock, me, level) {
    this.cutaways(r.village, me, r.eye);
    const s = -r.eye.z,
      start = Math.max(0, Math.floor(s / 24) + 2),
      end = Math.min(this.world.length, start + (level >= 3 ? 9 : 11));
    const groups = this.list,
      banks = this.banks;
    groups.length = banks.length = 0;
    for (let i = start; i < end; i++)
      for (const q of this.world[i].parts) {
        if (q.ground) {
          banks.push(q);
          continue;
        }
        if (q.deck) {
          const plane = this.cut[q.deck.id];
          if (q.last <= plane) continue;
          if (q.first < plane) {
            groups.push(this.slice(q, plane));
            continue;
          }
        }
        groups.push(q);
      }
    // The street always sits below roofs. Deferred terrain avoids
    // bilinear shading for the pixels already occupied by a building.
    r.fill(groups);
    r.fill(banks);
    const props = this.rendered;
    props.length = 0;
    for (let i = start; i < end; i++)
      for (const q of this.world[i].sprites) {
        if (q.deckId != null && -q.z <= this.cut[q.deckId]) continue;
        const view = r.project(q.x, q.y, q.z, q.view);
        if (
          (q.kind === 'light' && view.d > (level >= 2 ? 39 : 80)) ||
          view.d < 1.4 ||
          view.x < -q.w * view.k ||
          view.x > r.w + q.w * view.k ||
          view.y < -q.h * view.k ||
          view.y > r.h + q.h * view.k
        )
          continue;
        props.push(q);
      }
    props.sort((a, b) => b.view.d - a.view.d);
    for (const q of props) {
      const { x, y, d, k } = q.view,
        w = q.w * k,
        h = q.h * k;
      if (q.kind === 'light') {
        if (d < 3.5) continue;
        r.sprite(this.glow, x, y - h * 0.5, d - 0.24, w, h, 0.84);
        r.sprite(this.glint, x, y - h * 0.19, d - 0.22, w * 0.38, h * 0.38, 1);
      } else if (q.kind === 'star') r.sprite(q.bitmap, x, y - h * 0.5, d - 4, w, h);
      else if (q.kind === 'air') {
        const t = q.z * 0.063 + clock * 0.33;
        r.sprite(
          q.bitmap,
          x + Math.cos(t) * k * 2,
          y - h * 0.42 + Math.sin(t) * k * 0.83,
          d,
          w,
          h,
          0.85 * sat((d - 22) / 28) * sat((135 - d) / 28),
        );
      } else r.sprite(q.bitmap, x, y - h * 0.94, d, w, h, sat((d - 2.5) / 3) * (1 - 0.5 * sat((d - 30) / 98)));
    }
  }
}
