import { line, poly } from './primitives.js';
import { roofY } from './village.js';
import { seed, pixels, surface, colors, shine, skyDetail } from './village-canvas-art.js';
import { sat } from './village-canvas-raster.js';

const coastal = (theme) => theme === 2 || theme === 6;
const flagColors = ['#286cd6', '#fffcee', '#eb3c35', '#149371', '#ffd444'];

// Faces are emitted in roof coordinates. Use the physical support equation
// at every ridgeline and eave, including houses with no pitch.
const point = (x, y, z, u, v) => ({ x, y, z, u, v });

function flue(h) {
  if (h.hutch || h.w < 7 || h.d < 6 || (h.style % 3 !== 2 && !h.goal)) return null;
  const x = h.x + 0.5 * h.w - 0.52,
    z = h.z - 0.5 * h.d - 0.17;
  return { x, y: roofY(h, x, z) + 1.01, z };
}

function houseShell(h, ink, index) {
  const { x, z, w, d, h: rise, eave, base, axis, style } = h;
  const house = {
    x,
    y: (eave + base + rise) * 0.5,
    z,
    radius: Math.hypot(w, d, eave + rise - base) * 0.5 + 0.55,
    parts: [],
    depth: 0,
  };
  const put = (points, texture, axis, sign = 0) => {
    house.parts.push({ points, texture, axis, sign, coord: axis ? points[0][axis] : 0 });
  };
  const len = (axis === 'x' ? w : d) * 0.5,
    run = (axis === 'x' ? d : w) * 0.5;
  const ridge = (t, v) => {
    const X = x + (axis === 'x' ? len * t : run * v),
      Z = z + (axis === 'x' ? run * v : len * t);
    return point(X, roofY(h, X, Z), Z, t * 0.499 + 0.5, Math.abs(v) * 0.998 + 0.001);
  };

  const dark = rise ? (style % 3) * 2 : 6;
  const chimney = flue(h);
  if (chimney) {
    const { x: X, y: Y, z: Z } = chimney;
    const high = Y,
      low = Y - 1.8;
    for (let side = 0; side < 2; side++)
      for (let sign of [-1, 1]) {
        const project = (a, b) => {
          const m = 0.255 * (side ? a : sign),
            n = 0.255 * (side ? sign : a);
          return point(X + m, b ? low : high, Z + n, 0.5 + a * 0.499, b ? 0.999 : 0.001);
        };
        put([project(-1, 0), project(1, 0), project(1, 1), project(-1, 1)], ink.stack, side ? 'z' : 'x', sign);
      }
    const top = (a, b) => point(X + a * 0.261, Y, Z + b * 0.261, 0.5 + a * 0.499, 0.5 + b * 0.499);
    put([top(-1, -1), top(1, -1), top(1, 1), top(-1, 1)], ink.metal);
  }
  for (const s of [-1, 1]) {
    // Keep the eave facings aligned with the snow lane at angular corners.
    put(
      [ridge(-1, 0), ridge(1, 0), ridge(1, s), ridge(-1, s)],
      ink.slopes[dark + ((axis === 'x' ? -s : s) > 0 ? 1 : 0)],
    );
    for (const side of ['x', 'z']) {
      const flat = side !== axis || rise === 0;
      const pos = (t, u, v, along = 0, bottom = false) => {
        const X = x + (side === 'x' ? s : t) * w * 0.5,
          Z = z + (side === 'x' ? t : s) * d * 0.5;
        const Y = bottom ? base - 0.12 : roofY(h, X, Z) - along;
        return point(X, Y, Z, u, v);
      };
      const repeats = (side === 'x' ? d : w) > 16 ? 2 : 1;
      const wall = (t, bottom) => {
        const pt = pos(t, (t * 0.499 + 0.5) * repeats, bottom ? 0.999 : 0.001, 0.49, bottom);
        if (!bottom) pt.y = eave - 0.48;
        return pt;
      };
      const styleID = ((style + (side === 'z' ? 0 : 1)) % 6) + (eave - base > 5.25 ? 6 : 0);
      put(
        [wall(-1, false), wall(1, false), wall(1, true), wall(-1, true)],
        h.hutch ? ink.plank : ink.walls[styleID],
        side,
        s,
      );
      const strip = (a, b) => {
        const u0 = a * 0.499 + 0.5,
          u1 = b * 0.499 + 0.5;
        put(
          [pos(a, u0, 0), pos(b, u1, 0), pos(b, u1, 0.999, 0.51), pos(a, u0, 0.999, 0.51)],
          ink.trim[index] || ink.fascia,
          side,
          s,
        );
      };
      if (flat) strip(-1, 1);
      else {
        strip(-1, 0);
        strip(0, 1);
        put([pos(-1, 0.001, 0.999, 0.48), pos(0, 0.5, 0.001, 0.48), pos(1, 0.999, 0.999, 0.48)], ink.gable, side, s);
      }
    }
  }
  return house;
}

function streets(village, ink) {
  const groups = [];
  const grid = (x, z) => {
    const q = point(x, village.ground(x, z), z, x / 196 + 0.5, z / 196 + 0.5);
    if (coastal(village.theme)) {
      const coast = Math.min(x + 91 + Math.sin(z * 0.211) * 1.38, z + 96 + Math.sin(x * 0.155) * 1.6);
      if (coast < 0) q.y -= Math.min(3, -coast);
    }
    return q;
  };
  const span = 192 / 10;
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++) {
      const x = i * span - 96,
        z = j * span - 96;
      const patches = [];
      const div = 3;
      for (let u = 0; u < div; u++)
        for (let v = 0; v < div; v++) {
          const a = x + (u * span) / div,
            b = z + (v * span) / div;
          const c = x + ((u + 1) * span) / div,
            d = z + ((v + 1) * span) / div;
          patches.push({
            texture: ink.ground,
            axis: null,
            sign: 0,
            coord: 0,
            points: [grid(a, b), grid(a, d), grid(c, d), grid(c, b)],
          });
        }
      const mid = grid(x + span / 2, z + span / 2);
      groups.push({ x: mid.x, y: mid.y, z: mid.z, radius: span * 0.73, parts: patches, depth: 0 });
    }
  return groups;
}

function winterTree(image, theme, id) {
  return pixels(
    surface(128, 256, (g, w, h) => {
      const tw = image.width / 3;
      g.drawImage(image, id * tw, 0, tw, image.height, 0, 0, w, h);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = [
        '#25308b73',
        '#66367e42',
        '#2374b529',
        '#623db476',
        '#3d5c7f26',
        '#70376a53',
        '#3298b622',
        '#385ba22a',
      ][theme];
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
      const rnd = seed(127 + id);
      for (let i = 0; i < 28; i++) {
        const y = 66 + 142 * rnd(),
          x = 64 + (rnd() - 0.5) * y * 0.38;
        const color = colors[i % 4];
        const light = g.createRadialGradient(x, y, 0, x, y, 7);
        light.addColorStop(0, '#fff6ed');
        light.addColorStop(0.23, color);
        light.addColorStop(1, color + '00');
        g.fillStyle = light;
        g.fillRect(x - 7, y - 7, 14, 14);
      }
    }),
  );
}

// Distant blocks only need four walls and two snow planes. Their
// foundations continue below terrain along the drop beyond the rope.
function backingBlock(v, ink, x, z, along, span, style) {
  const w = along ? span : 9,
    d = along ? 9 : span;
  const y = v.ground(x, z);
  const top = y + (v.theme === 5 ? 12 + (style % 12) : v.theme === 7 ? 2 : 4.8) + (style % 6);
  const ridge = top + (v.theme === 5 ? 0.28 : v.theme === 1 || v.theme === 4 ? 3.26 : 1.93);
  const parts = [];
  const corner = (i, j, high) => {
    const roof = along ? !j : !i;
    const q = point(
      x + i * w * 0.5,
      high ? (roof ? ridge : top) : y - 9,
      z + j * d * 0.5,
      0.5 + 0.499 * (i || j),
      high ? 0.001 : 0.999,
    );
    return q;
  };
  for (let side = 0; side < 2; side++)
    for (let s of [-1, 1]) {
      const wall = (a, b) => {
        const q = corner(side ? a : s, side ? s : a, b);
        q.u = 0.5 + 0.499 * a;
        return q;
      };
      const points = [wall(-1, true), wall(1, true), wall(1, false), wall(-1, false)];
      if (v.theme === 5) points[2].v = points[3].v = 2.998;
      const axis = side ? 'z' : 'x';
      parts.push({ points, texture: ink.walls[6 + (style % 6)], axis, coord: points[0][axis], sign: s });
      if (!!side !== along) continue;
      const near = along ? corner(-1, 0, true) : corner(0, -1, true);
      const far = along ? corner(1, 0, true) : corner(0, 1, true);
      const a = wall(-1, true),
        b = wall(1, true);
      a.v = b.v = 0.994;
      parts.push({ points: [near, far, b, a], texture: ink.slopes[s > 0 ? 1 : 0] });
    }
  const radius = Math.hypot(w, d, ridge - y + 9) * 0.5;
  return { x, y: (ridge + y - 9) * 0.5, z, radius, depth: 0, parts };
}

// The tanks, finials and tall festival ropes sit outside bounds. They
// give the skyline a local silhouette without intruding on landing zones.
function waterTower() {
  return pixels(
    surface(144, 208, (g) => {
      for (const x of [28, 106]) {
        line(g, '#231b32', 7, x, 128, x, 205);
        line(g, '#36283d', 5, x, 128, 140 - x, 194);
        line(g, '#513956', 3, x + 4, 131, 144 - x, 200);
      }
      const plank = g.createLinearGradient(16, 0, 128, 0);
      plank.addColorStop(0, '#573746');
      plank.addColorStop(0.42, '#ad664f');
      plank.addColorStop(1, '#492539');
      g.fillStyle = plank;
      g.fillRect(16, 47, 112, 98);
      for (let x = 18; x < 128; x += 8) line(g, '#49232fa4', 2, x, 49, x, 145);
      for (const y of [53, 89, 134]) {
        line(g, '#241933', 7, 14, y, 130, y);
        line(g, '#dec3ad', 2, 14, y - 2, 130, y - 2);
      }
      poly(g, '#382940', 6, 47, 72, 4, 138, 47);
      poly(g, '#fff2ee', 7, 45, 72, 4, 130, 42, 71, 34, 49, 39);
      line(g, '#18132e', 7, 12, 146, 132, 146);
      for (const x of [99, 121]) line(g, '#3e243e', 4, x, 45, x, 205);
      for (let y = 57; y < 204; y += 12) line(g, '#342337', 3, 99, y, 121, y);
    }),
  );
}

function finial() {
  return pixels(
    surface(160, 248, (g) => {
      line(g, '#ffd142', 5, 80, 1, 80, 58);
      line(g, '#ffc747', 4, 65, 12, 95, 12);
      g.fillStyle = '#da6547';
      g.fillRect(30, 137, 100, 110);
      for (let x = 30; x < 138; x += 25) {
        g.fillStyle = '#fff0c4';
        g.fillRect(x, 146, 6, 106);
        g.fillStyle = '#ffd760';
        g.fillRect(x + 8, 176, 13, 34);
      }
      g.fillStyle = '#80333d';
      g.fillRect(20, 140, 120, 15);
      const glaze = g.createLinearGradient(11, 0, 161, 0);
      glaze.addColorStop(0, '#973633');
      glaze.addColorStop(0.44, '#fff392');
      glaze.addColorStop(0.65, '#ffb426');
      glaze.addColorStop(1, '#914948');
      g.beginPath();
      g.moveTo(80, 19);
      g.bezierCurveTo(66, 64, -43, 94, 38, 139);
      g.lineTo(125, 139);
      g.bezierCurveTo(203, 94, 100, 63, 80, 19);
      g.fillStyle = glaze;
      g.fill();
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.moveTo(80, 23);
        g.quadraticCurveTo(i * 45, 97, 42 + 22 * i, 138);
        g.strokeStyle = '#9c4a3b99';
        g.lineWidth = 3;
        g.stroke();
      }
      line(g, '#fff3df', 5, 18, 140, 142, 140);
    }),
  );
}

function lighthouse() {
  return pixels(
    surface(192, 320, (g) => {
      poly(g, '#253c5f', 9, 298, 39, 259, 157, 251, 184, 299, 89, 310);
      poly(g, '#7488a1', 9, 288, 39, 259, 162, 255, 125, 280, 72, 296);
      poly(g, '#e5f9ff', 20, 286, 58, 248, 123, 240, 152, 261, 108, 268);
      line(g, '#253c5f', 3, 95, 4, 95, 47);
      poly(g, '#476478', 48, 261, 71, 59, 118, 59, 142, 257);
      for (let n = 0; n < 6; n++) {
        const w = 24 + n * 3.5,
          y = 73 + n * 30;
        poly(g, n % 2 ? '#fffafa' : '#f04447', 95 - w, y, 95 + w, y, 98 + w, y + 32, 91 - w, y + 32);
      }
      poly(g, '#2a51788a', 100, 73, 121, 73, 142, 256, 114, 252);
      g.fillStyle = '#253c5f';
      g.fillRect(61, 42, 68, 42);
      g.fillStyle = '#ffcb50';
      g.fillRect(65, 37, 59, 34);
      g.fillStyle = '#fff2ae';
      g.fillRect(69, 43, 42, 17);
      for (let x = 65; x < 124; x += 15) line(g, '#253c5f', 4, x, 38, x, 72);
      poly(g, '#d42f42', 53, 37, 95, 9, 137, 37);
      poly(g, '#fff2fc', 52, 34, 95, 8, 129, 30, 94, 21);
      g.fillStyle = '#253c5f';
      g.fillRect(61, 74, 68, 10);
      g.fillRect(83, 220, 22, 33);
      for (let y = 95; y < 208; y += 60) g.fillRect(88, y, 10, 12);
    }),
  );
}

function sail() {
  return pixels(
    surface(144, 144, (g) => {
      line(g, '#44344e', 4, 66, 14, 66, 123);
      poly(g, '#fff6e5', 60, 46, 17, 109, 60, 109);
      poly(g, '#fffaff', 72, 14, 81, 107, 132, 107);
      poly(g, '#f45654', 72, 14, 74, 46, 94, 46);
      poly(g, '#f5902f', 72, 16, 72, 4, 111, 11);
      poly(g, '#26395c', 7, 115, 136, 115, 112, 131, 31, 131);
    }),
  );
}

// Trees and lamps are isolated from the traversable physics. The smaller
// lamps use a local depth bias instead of a scene-sized translucent layer.
export class VillageTown {
  constructor(v, ink, tree) {
    this.world = [
      ...v.houses.map((h) => houseShell(h, ink, h.goal ? 3 : v.friends.findIndex((p) => p.houseId === h.id))),
      ...streets(v, ink),
    ];
    this.sprites = [];
    this.shine = shine('#ffbd4e');
    this.glint = shine('#ffefbb');
    this.rose = shine('#ff4e32');
    this.smoke = shine('#ffefee');
    this.props = [];
    const firs = [0, 1, 2].map((i) => winterTree(tree, v.theme, i));
    const rnd = seed(v.theme * 11 + 4881);
    const plant = (x, z, h) => {
      const y = v.ground(x, z);
      const tree = { x, z, y, w: h * 0.5, h, bitmap: firs[Math.floor(rnd() * 3)], type: 'fir' };
      this.props.push(tree);
    };

    const range = v.bounds;
    const flags =
      v.theme === 7
        ? flagColors.map((c) =>
            pixels(
              surface(24, 32, (g) => {
                poly(g, c, 1, 0, 23, 0, 21, 30, 15, 29, 13, 32, 5, 31);
                line(g, '#fff8d9af', 1, 3, 3, 21, 3);
                line(g, '#241c425c', 2, 22, 1, 21, 29);
              }),
            ),
          )
        : null;
    // A low lantern rope identifies the end of the playable village. Each
    // support is outside the collision boundary, unlike the rideable houses.
    for (const flip of [-1, 1])
      for (const end of [true, false]) {
        const along = end ? range.maxX : range.maxZ;
        const extent = (end ? range.maxZ : range.maxX) + 0.22;
        const world = (offset, t) => (end ? [t, (extent + offset) * flip] : [(extent + offset) * flip, t]);
        for (let i = 0; i < 12; i++) {
          const from = (i / 6 - 1) * along;
          const [x, z] = world(0, from + along / 12);
          const batch = { x, z, y: v.ground(x, z) + 0.8, radius: along / 10, depth: 0, parts: [] };
          this.world.push(batch);
          const part = (a, b, c, d) =>
            batch.parts.push({ texture: ink.metal, axis: null, sign: 0, coord: 0, points: [a, b, c, d] });
          let prev;
          for (let k = 0; k <= 6; k++) {
            const t = from + (along * k) / 36;
            const [x, z] = world(0, t);
            const y = v.ground(x, z) + 1.35 - 0.44 * Math.sin((k * Math.PI) / 6);
            const a = point(x, y, z, 0.01, 0.01),
              b = point(x, y - 0.082, z, 0.99, 0.99);
            if (prev) part(prev[0], a, b, prev[1]);
            prev = [a, b];
            if (!k) {
              const post = (offset, u, v) => point(x + offset, y + 0.28 - v * 2.06, z + u, 0.5 + offset, v);
              part(post(-0.11, -0.11, 0), post(0.11, 0.11, 0), post(0.11, 0.11, 0.99), post(-0.11, -0.11, 0.99));
              part(post(-0.11, 0.11, 0), post(0.11, -0.11, 0), post(0.11, -0.11, 0.99), post(-0.11, 0.11, 0.99));
            }
            if (flags) this.props.push({ x, y, z, type: 'flag', bitmap: flags[(i + k) % 5] });
            else if (k % 2) this.props.push({ x, y: y - 0.12, z, type: 'lamp', art: i % 3 ? this.shine : this.rose });
          }
        }
      }
    const tower = v.theme === 5 ? waterTower() : v.theme === 3 ? finial() : null;
    for (const side of [-1, 1]) {
      if (coastal(v.theme) && side === -1) continue;
      for (let j = 0; j < 29; j++) {
        const x = (j - 14) * 5.9 + rnd() * 2;
        if (v.theme === 5 && j % 4 !== 1) continue;
        plant(side * (range.maxX + 3 + rnd() * 8), x, 5 + rnd() * 6);
        plant(x * 0.9, side * (range.maxZ + 4 + rnd() * 5), 4 + rnd() * 5);
      }
      for (const along of [true, false]) {
        const span = along ? range.maxX : range.maxZ;
        for (let j = -span - 14; j <= span + 14; j += 13.6) {
          const d = side * ((along ? range.maxZ : range.maxX) + 16 + rnd() * 4);
          const length = 10.5 + rnd() * 2.4,
            style = (rnd() * 120) | 0;
          const block = backingBlock(v, ink, along ? j : d, along ? d : j, along, length, style);
          this.world.push(block);
          if (tower && style % (v.theme === 3 ? 5 : 3) === 1) {
            const h = v.theme === 5 ? 6.41 : 11.76;
            const y = block.parts[0].points[0].y;
            this.props.push({ x: block.x, y, z: block.z, w: h * 0.68, h, bitmap: tower, type: 'stand' });
          }
        }
      }
    }
    if (coastal(v.theme)) {
      const boat = sail();
      const place = (x, z, w, h, bitmap) => this.props.push({ x, y: -7.2, z, w, h, bitmap, type: 'stand' });
      if (v.theme === 2) place(-35, -124, 12, 20, lighthouse());
      else for (const x of [-40, -17, 43]) place(x, -109 - Math.abs(x) * 0.36, 9.5, 9.5, boat);
      for (const [x, z] of [
        [18, -113],
        [74, -127],
        [-74, -109],
        [-117, -44],
        [-127, 12],
        [-110, 45],
      ])
        place(x, z, 7.7, 7.7, boat);
    }
    for (const h of v.houses) {
      const chimney = flue(h);
      if (chimney) this.props.push({ ...chimney, type: 'fume', n: h.style });
      if (h.hutch) continue;
      if (flags) {
        const count = Math.max(5, Math.round(h.w / 0.75));
        for (let i = 0; i < count; i++) {
          const x = h.x + h.w * ((i + 0.5) / count - 0.5),
            z = h.z + h.d * 0.5 + 0.095;
          const y = roofY(h, x, z) - 0.29 - 0.37 * Math.sin((Math.PI * i) / count);
          this.props.push({ x, y, z, type: 'flag', bitmap: flags[i % 5] });
        }
        continue;
      }
      if (h.style % 3 === 2 && !h.goal) continue;
      const art = h.goal ? this.glint : (v.theme === 0 || v.theme === 3) && h.style % 4 === 0 ? this.rose : this.shine;
      const cluster = h.goal ? 18 : Math.max(4, Math.round(h.w / (coastal(v.theme) ? 3 : v.theme === 3 ? 1.17 : 1.85)));
      for (let i = 0; i < cluster; i++) {
        const x = h.x + h.w * ((i + 0.5) / cluster - 0.5),
          z = h.z + h.d * 0.5 + 0.04;
        const y = roofY(h, x, z) - 0.49 - 0.32 * Math.sin(((i + 0.5) * Math.PI) / cluster);
        this.props.push({ x, y, z, type: 'lamp', art });
      }
    }
    const skyStyle = [0, 1, 2, 0, 2, 2, 2, 2][v.theme];
    const bitmap = skyDetail(skyStyle),
      count = [42, 9, 24, 23, 21, 12, 36, 18][v.theme];
    this.sky = Array.from({ length: count }, (_, i) => {
      const a = (i / count + rnd() * 0.016 + (v.theme === 1 ? 0.044 : 0)) * Math.PI * 2;
      const radius = 99 + rnd() * 39;
      const w = (0.61 + rnd() * 0.68) * [6.59, 11.64, 3.72, 5.7, 2.6, 3.4, 3.96, 3.84][v.theme];
      const prop = {
        type: 'sky',
        bitmap,
        x: Math.sin(a) * radius,
        z: -Math.cos(a) * radius,
        y: 12 + rnd() * 20,
        w,
        h: w * 1.2,
      };
      this.props.push(prop);
      return { prop, x: prop.x, y: prop.y, phase: a * 4, gull: skyStyle === 2 };
    });
    for (const a of this.props) a.view = { x: 0, y: 0, d: 0, k: 0 };
  }
  draw(raster, t) {
    raster.fill(this.world);
    for (const { prop, x, y, phase, gull } of this.sky) {
      prop.x = x + Math.sin(phase + t * (gull ? 0.33 : 0.084)) * (gull ? 17 : 3);
      prop.y = y + Math.sin(phase + t * 0.31) * 1.42;
      if (gull) prop.h = prop.w * (1 + 0.43 * Math.sin(phase + t * 4));
    }
    const list = this.sprites;
    list.length = 0;
    for (const a of this.props) {
      const view = raster.project(a.x, a.y, a.z, a.view);
      const { x, y, d, k } = view;
      if (d < 0.4 || x < -8 * k || x > raster.w + 8 * k || y < -9 * k || y > raster.h + 20 * k) continue;
      if ((a.type === 'lamp' || a.type === 'flag') && d > 70) continue;
      if (a.type === 'fume' && d > 65) continue;
      list.push(a);
    }
    list.sort((a, b) => b.view.d - a.view.d);
    for (const a of list) {
      const { x, y, d, k } = a.view;
      if (a.type === 'sky') {
        raster.sprite(a.bitmap, x, y - a.h * 0.5 * k, d, a.w * k, a.h * k, 0.86);
      } else if (a.type === 'stand') {
        raster.sprite(a.bitmap, x, y - a.h * 0.94 * k, d, a.w * k, a.h * k, 1 - 0.42 * sat((d - 50) / 125));
      } else if (a.type === 'flag') {
        const width = 0.62 * k;
        raster.sprite(a.bitmap, x, y, d - 0.24, width, width * (1.28 + 0.119 * Math.cos(a.x * 2 + t * 3)), 0.98);
      } else if (a.type === 'fir') {
        const h = a.h * k,
          w = a.w * k;
        const power = 0.95 - 0.65 * sat((d - 25) / 105);
        raster.sprite(a.bitmap, x, y - 0.924 * h, d, w, h, power);
      } else if (a.type === 'lamp') {
        const size = k * 0.61 + 1;
        raster.sprite(a.art, x, y - size * 0.5, d - 0.16, size, size, 0.89);
        raster.sprite(this.glint, x, y - size * 0.16, d - 0.15, size * 0.32, size * 0.32);
      } else if (a.type === 'fume') {
        for (let i = 0; i < 5; i++) {
          const u = (t * 0.41 + a.n * 0.2 + i * 0.2) % 1,
            size = (0.96 + u * 1.28) * k;
          raster.sprite(this.smoke, x + k * u * 1.7, y - k * u * 3.4 - size * 0.5, d, size, size, 0.37 * (1 - u));
        }
      }
    }
  }
}

// The downhill neighbourhoods use the same wall geometry and local landmarks.
export { houseShell, winterTree, finial, waterTower, sail, lighthouse };
