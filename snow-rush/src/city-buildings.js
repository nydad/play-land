import * as T from 'three';
import { rng, lerp } from './course.js';
import { CHUNK, fogGLSL, fogUniforms } from './terrain.js';
import { TENEMENT } from './rooftops.js';
import { makeFacades } from './city-facades.js';
import { districtRoof, palm, streetDetail, vehicleLot } from './city-props.js';

// Dimensions are metres. Coordinates inside a lot are [downhill, outside,
// elevation]. Adjacent homes use the same street boundary at their join.
// Bake paint, contact shadow and side-light into four vertices per face.
const paint = (a, b, c) => (Math.min(255, a | 0) << 16) | (Math.min(255, b | 0) << 8) | Math.min(255, c | 0);
function tint(c, r, g = r, b = r) {
  return paint((c >>> 16) * r, ((c >> 8) & 255) * g, (c & 255) * b);
}
function combine(c, t) {
  return tint(c, (t >> 16) / 255, ((t >> 8) & 255) / 255, (t & 255) / 255);
}
const WHITE = 0xffffff,
  NIGHT = 0x243249,
  SNOW = 0xf4fbff,
  WOOD = 0x6a3624;
function indexedMesh(parent, vertices, mat) {
  const count = vertices.pos.length / 3;
  if (!count) return;
  const ix = new Uint16Array((count / 4) * 6);
  for (let i = 0, j = 0; i < count; i += 4) {
    ix[j++] = i;
    ix[j++] = i + 1;
    ix[j++] = i + 2;
    ix[j++] = i;
    ix[j++] = i + 2;
    ix[j++] = i + 3;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices.pos, 3));
  geo.setAttribute('color', new T.Uint8BufferAttribute(vertices.colors, 3, true));
  geo.setAttribute('uv', new T.Uint16BufferAttribute(vertices.uv, 2, true));
  geo.setIndex(new T.BufferAttribute(ix, 1));
  const m = new T.Mesh(geo, mat);
  parent.add(m);
}
const buffer = () => ({ pos: [], colors: [], uv: [] });
function streetMaterial(c, atlas, sky, light) {
  const mist = fogUniforms(c, sky);
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: light,
    depthWrite: !light,
    vertexColors: true,
    forceSinglePass: true,
    blending: light ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { ...mist, atlas: { value: atlas.texture } },
    vertexShader: `
    varying vec3 rgb, ray;
    varying vec2 coord;
    varying float eyeZ;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      ray=position-cameraPosition;
      eyeZ=-v.z;
      rgb=color;
      coord=uv;
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader: `
      varying vec3 rgb, ray;
      varying vec2 coord;
      varying float eyeZ;
      uniform sampler2D atlas;
      ${fogGLSL}
      void main(){
        vec4 a=texture2D(atlas,coord);
        ${
          light
            ? `
          gl_FragColor=vec4(rgb, a.a*(1.-smoothstep(28.,farZ*.8,eyeZ)));
        `
            : `
          if(a.a<.34) discard;
          vec3 exposed=a.rgb*rgb;
          gl_FragColor=vec4(fogged(exposed,eyeZ,ray),1.);
        `
        }
      }`,
  });
}

class Lot {
  constructor(city, start) {
    this.city = city;
    this.c = city.course;
    this.paris = city.paris;
    this.harbor = city.harbor;
    this.seoul = city.seoul;
    this.key = city.course.data.city;
    this.series = city.series;
    this.day = city.course.zone === 0;
    this.gold = city.course.zone === 1;
    this.atlas = city.atlas;
    this.solid = buffer();
    this.light = buffer();
    this.rand = rng(Math.imul(start + 5079, 36741) + this.c.data.seed);
    this.reduced = city.reduced;
  }
  orient(side, a, b, setback = 0, height = 0) {
    const c = this.c;
    this.side = side;
    this.start = a;
    this.length = b - a;
    this.s = (a + b) * 0.5;
    this.base = c.base(this.s) + height;
    const x = c.center(a) + side * c.width(a);
    this.x = x + side * setback;
    this.slope = (c.center(b) + side * c.width(b) - x) / (b - a);
    const sun = side !== c.data.shadeSide;
    this.front = this.gold ? (sun ? 0xffd29c : 0xc5afc9) : this.day ? (sun ? 0xfff4dd : 0xb2c5e8) : 0xd3dcff;
    this.end = this.gold ? (sun ? 0xc49dad : 0xffc188) : this.day ? (sun ? 0x9db0d2 : 0xe9e5db) : 0xaebfed;
    this.rear = tint(this.end, 0.87);
    this.top = this.gold ? 0xffc99e : this.day ? WHITE : 0xabc4f3;
    this.snow = this.gold ? 0xffdfc4 : this.day ? SNOW : 0x98bef2;
    this.btm = Math.min(c.base(a), c.base(b)) - this.base - 0.74;
    return this;
  }
  // Atlas UV coordinates are packed as normalized 16-bit integers. The inset
  // prevents light from the next building leaking into a mip-mapped window.
  v(buf, a, u, v, c) {
    const t = a[0];
    buf.pos.push(this.x + t * this.slope + this.side * a[1], this.base + a[2], -this.start - t);
    buf.colors.push(c >> 16, (c >> 8) & 255, c & 255);
    buf.uv.push((u * 31.999) | 0, (v * 31.999) | 0);
  }
  face(a, b, c, d, col, img = 'blank', foot = col, w = 1, h = 1, flip = false) {
    const [x, y, width, height] = this.atlas.map[img];
    const pad = img === 'blank' ? 36 : img === 'snow' || img === 'giwa' ? 14 : 3.8;
    let u = x + pad,
      r = x + width * w - pad;
    const v = y + pad,
      f = y + height * h - pad;
    if (flip) [u, r] = [r, u];
    const target = img === 'glow' ? this.light : this.solid;
    this.v(target, a, u, v, col);
    this.v(target, b, r, v, col);
    this.v(target, c, r, f, foot);
    this.v(target, d, u, f, foot);
  }
  wall(a, b, u, y, z, col, img, foot, w, h) {
    this.face([a, u, z], [b, u, z], [b, u, y], [a, u, y], col, img, foot, w, h, this.side > 0);
  }
  gable(t, u, v, y, z, col, img, foot, w, h) {
    this.face([t, u, z], [t, v, z], [t, v, y], [t, u, y], col, img, foot, w, h, this.side < 0);
  }
  slab(a, b, u, v, y, col, img, foot) {
    this.face([a, u, y], [b, u, y], [b, v, y], [a, v, y], col, img, foot);
  }
  box(a, b, u, v, y, z, color, cap, base = 0.82, rear = false) {
    const front = combine(this.front, color),
      end = combine(this.end, color);
    this.wall(a, b, u, y, z, front, 'blank', tint(front, base));
    this.gable(a, u, v, y, z, end, 'blank', tint(end, base));
    this.gable(b, u, v, y, z, end, 'blank', tint(end, base));
    if (rear) this.wall(a, b, v, y, z, tint(front, 0.85));
    this.slab(a, b, u, v, z, cap || combine(this.top, color));
  }
  // A ribbon in a vertical plane is enough for wires, apron trim and
  // hanging flags. Their silhouettes are visible from either camera.
  wire(a, b, r, color) {
    this.face([a[0], a[1], a[2] + r], [b[0], b[1], b[2] + r], b, a, color);
  }
  glow(t, u, y, span, c, dist = 1) {
    const size = span * 0.5;
    this.face(
      [t + size * 0.55, u - size * 0.84, y + size],
      [t - size * 0.55, u + size * 0.84, y + size],
      [t - size * 0.55, u + size * 0.84, y - size],
      [t + size * 0.55, u - size * 0.84, y - size],
      tint(c, dist),
      'glow',
    );
  }
  render(root) {
    indexedMesh(root, this.solid, this.city.coat);
    indexedMesh(root, this.light, this.city.bloom);
  }
}

const marketColors = [0xe8473b, 0x1ac0bb, 0xd4243b, 0xff9242];
function shop(b, a, d, h, id) {
  const { harbor, paris } = b;
  const width = d - a,
    t = 0.5 * (a + d);
  const shade = harbor ? WHITE : b.front;
  const hue = harbor ? [0xffb082, 0xff8a76, 0x93f6ff, 0xff829e][id] : 0xffce6c;
  const height = h - 0.1;
  b.wall(a, d, -0.028, b.btm, height, shade, 'shop' + id, tint(shade, 0.83));
  b.box(a - 0.035, d + 0.035, -0.17, 0.06, height - 0.83, h + 0.04, 0x362939, b.top);
  b.wall(a + 0.035, d - 0.035, -0.179, height - 0.79, height - 0.005, harbor ? WHITE : 0xf3e8e2, 'fascia' + id);
  const awning = paris || harbor || b.rand() < 0.64;
  if (awning) {
    const z = height - 0.85,
      edge = paris ? 1.12 : harbor ? 1.48 : 1.1;
    b.face([a, -0.16, z], [d, -0.16, z], [d, -edge, z - 0.36], [a, -edge, z - 0.36], b.top, 'awning' + id);
    b.wall(a, d, -edge, z - 0.59, z - 0.357, shade, 'awning' + id, undefined, 1, 0.21);
    if (paris || b.seoul) b.slab(a, d, -0.28, -0.11, z + 0.009, b.snow, 'snow');
  }
  if (!b.day) {
    b.glow(t, -0.56, height - 1.73, width * 0.77, hue, harbor ? 0.42 : 0.18);
    b.slab(a + 0.51, d - 0.51, -1.44, -0.04, b.c.base(b.s) - b.base + 0.032, tint(hue, 0.4), 'glow');
  }
}
function blade(b, t, z, id) {
  const depth = b.paris ? 0.83 : 0.91,
    h = b.paris ? 2.4 : 3.1;
  b.box(t - 0.11, t + 0.11, -0.48, -0.02, z - 0.55, z - 0.49, NIGHT);
  b.box(t - 0.11, t + 0.11, -0.48, -0.02, z - h + 0.21, z - h + 0.27, NIGHT);
  b.box(t - 0.108, t + 0.108, -0.4 - depth, -0.37, z - h, z, b.harbor ? 0x4b4575 : 0x28344a, b.snow);
  b.gable(t - 0.117, -0.4 - depth, -0.37, z - h, z, WHITE, 'blade' + id);
  b.gable(t + 0.117, -0.4 - depth, -0.37, z - h, z, WHITE, 'blade' + id);
  if (b.harbor || b.key === 'newyork') {
    const light = [0xff2536, 0x64e7ff, 0xff5648, 0x25ffc6, 0xf863ec, 0x957aff, 0xffb138, 0x78e2ff][id];
    b.glow(t - 0.19, -0.86, z - h * 0.5, 4, light, 0.38);
  }
}
function facade(b, a, d, depth, h, wall, bays, floors, low, near, extension = false) {
  const v = depth,
    paint = 'wall' + wall;
  const front = b.front,
    end = b.end;
  const bottom = b.btm;
  const foot = b.harbor ? 0.64 : 0.6;
  const shade = b.harbor ? 0.96 : 1;
  b.wall(a, d, 0, low, h, tint(front, shade), paint, tint(front, b.harbor ? 0.81 : 0.75), bays / 4, floors / 4);
  if (near) b.wall(a, d, depth, low, h, b.rear, paint, tint(b.rear, 0.65), bays / 4, floors / 4);
  b.gable(
    a,
    0,
    v,
    low,
    h,
    tint(end, shade),
    paint,
    tint(end, 0.75),
    Math.min(4, Math.round(depth / 3)) / 4,
    floors / 4,
  );
  b.gable(d, 0, v, low, h, b.rear, paint, tint(b.rear, 0.7), Math.min(4, Math.round(depth / 3)) / 4, floors / 4);
  if (!extension && low > bottom) {
    const baseTint = wall < 2 && b.seoul ? 0xbfb4a0 : b.gold ? 0xdbb594 : b.day ? 0xaf9f96 : 0x62718d;
    const base = combine(baseTint, end);
    b.gable(a, 0, v, bottom, low, base, 'blank', tint(base, foot));
    b.gable(d, 0, v, bottom, low, base, 'blank', tint(base, foot));
    b.wall(a, d, 0, bottom, low, combine(baseTint, front), 'blank', tint(base, foot));
  }
}

function hanok(b, D, H, near) {
  const W = b.length,
    L = near ? 0.96 : 0.56,
    c = near ? 6 : 3;
  // The hipped roof has a concave sweep along the ridge, flared corners
  // and black ceramic caps peeking below pillows of snow.
  const roofLift = 1.5 + D * 0.133;
  const ridge = H + roofLift;
  const ridgePt = (u) => [lerp(W * 0.16, W * 0.84, u), D * 0.5, ridge + Math.pow(2 * u - 1, 4) * 0.23];
  for (const side of [-1, 1]) {
    const front = side === -1,
      x = front ? -L : D + L,
      dx = front ? 1 : -1;
    const cap = front ? 0x344760 : 0x283344;
    const snow = front ? b.snow : combine(b.snow, 0xc5dcf6);
    const edge = (u) => [lerp(-L, W + L, u), x, H + Math.pow(2 * u - 1, 4) * 0.67];
    const middle = (u) => [
      lerp(-L * 0.27, W + L * 0.27, u),
      x + dx * D * 0.29,
      H + Math.pow(2 * u - 1, 3) * 0.022 + roofLift * 0.28 + Math.pow(2 * u - 1, 4) * 0.34,
    ];
    for (let i = 0; i < c; i++) {
      const l = i / c,
        r = (i + 1) / c;
      const a = edge(l),
        d = edge(r),
        m = middle(l),
        n = middle(r);
      const z = (p, h, x = 0) => [p[0], p[1] + x, p[2] + h];
      const bottom = near ? -0.34 : -0.25;
      b.face(ridgePt(l), ridgePt(r), n, m, snow, near ? 'giwa' : 'snow', tint(snow, 0.88));
      b.face(m, n, z(d, 0.11), z(a, 0.11), tint(snow, 0.95), near ? 'giwa' : 'snow', snow);
      b.face(z(a, 0.12), z(d, 0.12), d, a, snow, 'snow', tint(snow, 0.91));
      b.face(a, d, z(d, bottom), z(a, bottom), cap, 'roof', 0x142237, 1 / c, 0.12);
      if (near) {
        b.face(
          z(a, bottom),
          z(d, bottom),
          [d[0], D * 0.5, H - 0.32],
          [a[0], D * 0.5, H - 0.32],
          0x49302a,
          'roof',
          0x261514,
          1 / c,
          0.3,
        );
        b.wire(z(a, bottom + 0.02), z(d, bottom + 0.02), 0.066, 0xd87945);
      }
    }
    for (const u of [0, 1]) {
      const end = u === 0 ? -L : W + L,
        ed = edge(u),
        m = middle(u),
        r = ridgePt(u);
      const e = [end, D * 0.5, H + 0.06];
      b.face(ed, m, r, e, tint(snow, 0.95), 'snow', snow);
      // Folded hip ribs join each swept corner to the ridge.
      if (near) {
        const lead = [ed[0], ed[1], ed[2] + 0.1];
        b.wire(lead, m, 0.109, 0x344968);
        b.wire(m, r, 0.103, 0x3b4b64);
        b.wire([lead[0], lead[1], lead[2] + 0.101], [m[0], m[1], m[2] + 0.091], 0.069, SNOW);
      }
      b.face(
        [ed[0], ed[1], ed[2] + 0.11],
        [e[0], e[1], e[2] + 0.11],
        [e[0], e[1], e[2] - 0.32],
        [ed[0], ed[1], ed[2] - 0.32],
        cap,
        'roof',
        0x182b42,
        0.5,
        0.11,
      );
    }
  }
  if (!near) return;
  const wallEnd = H - 0.27;
  for (const n of [0, W]) {
    b.box(n - 0.064, n + 0.084, -0.13, D + 0.12, wallEnd - 0.23, wallEnd, 0x673926);
  }
  for (let i = 0; i <= 3; i++) {
    const t = (i * W) / 3;
    b.box(t - 0.077, t + 0.091, -0.14, 0.06, b.btm + 0.35, wallEnd, WOOD);
    b.wall(t - 0.28, t + 0.31, -0.163, H - 0.6, H - 0.33, 0x22554e, 'blank', 0x9a5231);
  }
  b.wall(0, W, -0.17, H - 0.66, H - 0.56, 0x5d2d1d);
  for (const n of [W * 0.14, W * 0.86]) {
    const y = H - 0.18;
    b.wall(n - 0.25, n + 0.25, -0.57, y - 0.83, y, WHITE, 'lantern');
    b.gable(n, -0.845, -0.3, y - 0.83, y, WHITE, 'lantern');
    b.wall(n - 0.013, n + 0.013, -0.56, y, y + 0.19, WOOD);
  }
  if (b.rand() < 0.75) {
    const x0 = W * 0.32,
      x1 = W * 0.68;
    b.box(x0, x1, -0.67, -0.14, H - 1.25, H - 0.45, 0x552611, b.snow);
    b.wall(x0, x1, -0.68, H - 1.25, H - 0.45, WHITE, 'fascia' + Math.floor(b.rand() * 4));
  }
  b.box(W * 0.14, W * 0.86, D * 0.5 - 0.17, D * 0.5 + 0.17, ridge - 0.05, ridge + 0.18, 0x39495f, b.snow);
  for (const t of [W * 0.14, W * 0.86])
    b.box(t - 0.12, t + 0.12, D * 0.5 - 0.24, D * 0.5 + 0.24, ridge - 0.08, ridge + 0.44, 0x374258, b.snow);
}

function mansard(b, D, H, near, bays) {
  const W = b.length,
    x = 1.58,
    z = H + 2.71;
  const slate = 0xcccfe2;
  const rim = -0.21;
  b.slab(x, W - x, x, D - x, z, b.snow, 'snow');
  for (const a of [0, 1]) {
    const outside = a ? D - rim : rim,
      inside = a ? D - x : x;
    const t = a ? W - rim : rim,
      t2 = a ? W - x : x;
    b.face(
      [x, inside, z],
      [W - x, inside, z],
      [W - rim, outside, H],
      [rim, outside, H],
      slate,
      'roof',
      a ? tint(slate, 0.58) : tint(slate, 0.87),
    );
    b.face([t2, x, z], [t2, D - x, z], [t, D - rim, H], [t, rim, H], a ? 0xf9d2ad : slate, 'roof', 0xc99194, 0.75);
  }
  b.slab(rim, W - rim, rim, D - rim, H + 0.02, tint(b.snow, 0.89));
  if (!near) return;
  b.box(-0.31, W + 0.31, -0.42, D + 0.27, H - 0.24, H + 0.037, 0xf7d2a3, b.snow);
  b.wall(0, W, -0.11, H - 0.56, H - 0.26, 0xc99773, 'blank', 0x73505f);
  for (let i = 0; i < bays; i++) {
    const a = ((i + 0.5) * W) / bays;
    b.wall(a - 0.74, a + 0.74, -0.15, H + 0.08, H + 1.94, WHITE, 'dormer' + (b.rand() > 0.61 ? 1 : 0));
    for (const j of [-1, 1])
      b.face(
        [a + j * 0.63, -0.1, H + 1.52],
        [a + j * 0.63, 0.85, H + 1.52],
        [a + j * 0.63, 0.16, H + 0.17],
        [a + j * 0.63, -0.1, H + 0.17],
        0xb8a397,
      );
    b.slab(a - 0.79, a + 0.79, -0.29, 0.87, H + 1.61, b.snow, 'snow');
    if (i % 2 === 0 && !b.reduced) b.box(a - 0.73, a + 0.73, -0.4, 0.22, H + 0.075, H + 0.19, 0xefe6dd, b.snow);
  }
  for (const j of [0, 1]) {
    const a = j ? W - 0.06 : 0;
    b.gable(a, x, x + 1.4, H + 0.16, H + 1.94, WHITE, 'dormer' + j);
    b.gable(a, D - x - 1.4, D - x, H + 0.16, H + 1.94, WHITE, 'dormer' + Number(!j));
  }
  // Group the chimney flues by party wall, as on the old Paris roofs.
  const u = b.rand() > 0.52 ? D * 0.61 : D * 0.37;
  const count = b.reduced ? 1 : 2;
  for (let i = 0; i < count; i++) {
    const t = i === 0 ? 1.85 : W - 1.88,
      y = z + b.rand() * 0.56 + 0.66;
    b.box(t - 0.45, t + 0.45, u - 1.13, u + 1.12, z - 0.49, y, 0xc99d88, b.snow);
    for (let j = 0; j < 3; j++) {
      const y2 = y + b.rand() * 0.31 + 0.51,
        v = u - 0.75 + j * 0.73;
      b.box(t - 0.18, t + 0.18, v - 0.2, v + 0.2, y, y2, 0x9c523d, 0x622526);
      b.box(t - 0.25, t + 0.25, v - 0.24, v + 0.24, y2 - 0.12, y2, 0xe08b53, 0x632f2c);
    }
  }
}
function balcony(b, level) {
  const W = b.length,
    y = level;
  b.box(-0.31, W + 0.21, -0.85, 0.1, y - 0.19, y, 0xe1c39e, b.snow);
  b.wall(-0.32, W + 0.21, -0.82, y, y + 0.98, 0x523f3a, 'rail');
  b.gable(-0.27, -0.84, 0.03, y, y + 0.98, 0x533f40, 'rail', undefined, 0.13);
  b.gable(W + 0.2, -0.84, 0.03, y, y + 0.98, 0x533f40, 'rail', undefined, 0.13);
  b.wall(-0.31, W + 0.2, -0.821, y + 0.93, y + 0.99, 0x402734);
  b.slab(-0.34, W + 0.23, -0.88, -0.79, y + 1.03, b.snow);
  const pots = Math.floor(b.rand() * 3);
  for (let n = 0; n < pots; n++) {
    const t = ((n + 0.5) * W) / pots;
    b.box(t - 0.39, t + 0.39, -1.15, -0.81, y + 0.63, y + 0.92, 0x9d674b, 0x465e31);
    b.wall(t - 0.28, t + 0.23, -1.06, y + 0.92, y + 1.08, 0xac3c3c);
  }
}
function pipeTank(b, t, u, z, color) {
  const N = b.reduced ? 8 : 12,
    r = 0.72,
    h = 1.31;
  const point = (i, level, R = r) => [
    t + Math.sin((i * Math.PI * 2) / N) * R,
    u + Math.cos((i * Math.PI * 2) / N) * R,
    z + level,
  ];
  for (let i = 0; i < N; i++) {
    const shade = 0.71 + 0.28 * Math.sin((i * Math.PI * 2) / N + 0.4);
    b.face(
      point(i, h),
      point(i + 1, h),
      point(i + 1, 0),
      point(i, 0),
      tint(color, shade),
      'cyl',
      tint(color, shade * 0.76),
      0.18,
    );
    b.face(point(i, h), point(i + 1, h), point(i + 1, h + 0.17, 0.17), point(i, h + 0.17, 0.17), b.snow, 'snow');
  }
  b.box(t - 0.19, t + 0.19, u - 0.19, u + 0.19, z + h + 0.14, z + h + 0.25, color);
}
function ac(b, t, u, y, side) {
  const v = b.harbor ? 0xc2c9df : 0xf3ece3;
  if (side) {
    b.box(t - 0.48, t, u - 0.59, u + 0.59, y, y + 0.78, v, b.snow);
    b.gable(t - 0.49, u - 0.59, u + 0.59, y + 0.025, y + 0.77, combine(b.end, v), 'ac');
  } else {
    b.box(t - 0.55, t + 0.55, u - 0.48, u, y, y + 0.78, v, b.snow);
    b.wall(t - 0.55, t + 0.55, u - 0.489, y + 0.012, y + 0.76, combine(b.front, v), 'ac');
  }
}
function roofHouse(b, t, v, y) {
  const W = 3.4,
    D = 2.76,
    z = y + 2.43;
  const base = b.harbor ? 0x919acb : 0xe1e3d2;
  b.box(t, t + W, v, v + D, y, z, base, b.snow, 0.72, true);
  b.wall(t + 0.13, t + 1.35, v - 0.015, y + 0.04, z - 0.28, 0x24404b);
  b.wall(t + 0.23, t + 1.25, v - 0.025, y + 0.21, z - 0.36, b.harbor ? 0x48648e : 0x467775);
  b.wall(t + 0.53, t + 0.93, v - 0.038, z - 0.82, z - 0.55, b.harbor ? 0xffb740 : 0xc1c0aa);
  b.wall(
    t + 1.49,
    t + W - 0.07,
    v - 0.017,
    y + 0.28,
    z - 0.08,
    b.front,
    'wall' + (b.harbor ? 4 : 6),
    undefined,
    0.25,
    0.25,
  );
  b.box(t - 0.23, t + W + 0.24, v - 0.2, v + D + 0.23, z, z + 0.176, 0x798291, b.snow);
  if (!b.reduced) ac(b, t, v + 0.94, y + 0.65, true);
}
function laundry(b, a, d, v, y) {
  const c = b.harbor ? 0x443971 : 0x635252;
  const cloth = [0xf7f2d8, 0x36b3c7, 0xfb9d32, 0xbd3544, 0xb1bdeb, 0xebddbe];
  for (const t of [a, d]) b.wall(t - 0.027, t + 0.03, v, y, y + 1.85, c);
  for (let i = 0; i < 7; i++) {
    const t = a + (i * (d - a)) / 7,
      x = t + (d - a) / 7;
    const sag = (k) => y + 1.72 - 0.29 * Math.sin((Math.PI * k) / 7);
    const h = sag(i),
      k = sag(i + 1);
    b.wire([t, v, h], [x, v, k], 0.034, c);
    if (i === 0 || i === 6) continue;
    const shade = cloth[(i + Math.floor(b.rand() * 3)) % cloth.length];
    const size = 0.64 + b.rand() * 0.36;
    const tt = i % 2 === 0 ? 0.01 : 0.08;
    b.face(
      [t + 0.038, v, h + 0.02],
      [x - 0.028, v, k + 0.02],
      [x - 0.06, v - tt, k - size],
      [t + 0.1, v - 0.14, h - size],
      shade,
      'blank',
      tint(shade, 0.72),
    );
    if (i % 2)
      b.face(
        [t - 0.04, v, h + 0.02],
        [x + 0.05, v, k + 0.02],
        [x + 0.14, v + 0.02, k - 0.26],
        [t - 0.12, v + 0.03, h - 0.26],
        shade,
      );
  }
}

function flat(b, depth, H, near, style) {
  const W = b.length,
    blue = b.harbor;
  const border = blue ? 0.26 : 0.32;
  const color = blue ? [0x699fe3, 0xee987a, 0xa790c3, 0x659f96][style % 4] : 0xdee3df;
  const roof = blue ? [0x47a58f, 0xa26a89, 0x679aca, 0x488ca2][style % 4] : b.snow;
  b.slab(0, W, 0, depth, H, combine(roof, b.top), blue ? 'roof' : 'snow', combine(tint(roof, 0.82), b.top));
  if (!near) return;
  // Parapet and shadow against the inside wall.
  b.box(-0.1, 0.1, -0.15, depth + 0.15, H - 0.16, H + border, color, b.snow, 0.83, true);
  b.box(W - 0.1, W + 0.1, -0.15, depth + 0.15, H - 0.16, H + border, color, b.snow);
  b.box(0, W, -0.12, 0.12, H - 0.17, H + border, color, b.snow, 0.83, true);
  b.box(0, W, depth - 0.12, depth + 0.13, H - 0.17, H + border, color, b.snow);
  b.slab(0.1, W - 0.1, 0.13, 0.62, H + 0.028, combine(roof, 0x63617b), 'blank', combine(roof, b.top));
  const seed = b.rand();
  if (seed < 0.41) {
    roofHouse(b, W * 0.19, depth * 0.32, H);
    if (b.rand() < 0.84) pipeTank(b, W * 0.79, depth * 0.57, H, blue ? 0xabc6ed : 0x5baed5);
  } else if (seed < 0.76) {
    pipeTank(b, W * 0.32, depth * 0.44, H, blue ? 0x83a8c6 : 0x38a6da);
    if (!b.reduced) ac(b, W * 0.6, depth * 0.53, H, false);
  }
  if (seed > 0.74 || (blue && seed > 0.35)) laundry(b, W * 0.28, W * 0.81, 1.21, H);
  if (b.rand() < 0.76) ac(b, W * 0.62, 0, H - 1.64, false);
  if (b.rand() < 0.64 && !b.reduced) ac(b, 0, depth * 0.34, H - 1.16, true);
}

function kiosk(b, W, id) {
  const red = marketColors[id],
    P = 1.48;
  // Canvas tent, counter, cooking lights and short noren.
  b.wall(0.29, W - 0.29, 3, b.btm, 2.77, 0xffce76, 'shop' + id);
  b.box(0.02, W - 0.02, 0.125, 0.76, b.btm, 1.22, red, 0xffbf65, 0.47, true);
  for (const t of [0.13, W - 0.13]) {
    b.box(t - 0.038, t + 0.038, 0.18, 0.27, b.btm, 2.8, 0xdfbb86);
    b.gable(t, 0.07, 3, b.btm, 2.62, tint(red, 0.83), 'blank', tint(red, 0.37));
  }
  const hi = id % 2 ? 0xff9253 : 0xe13224;
  b.face([0, P, 3.63], [W, P, 3.63], [W, -0.18, 2.72], [0, -0.18, 2.72], red, 'blank', hi);
  b.face([0, P, 3.63], [W, P, 3.63], [W, 3, 2.72], [0, 3, 2.72], hi, 'blank', red);
  b.face([0, P, 3.63], [0, -0.18, 2.72], [0, 3, 2.72], [0, P, 3.63], hi);
  b.wall(0, W, -0.18, 2.23, 2.72, red);
  b.wall(0.12, W - 0.12, -0.08, 0.18, 0.86, tint(red, 1.25), 'awning' + id);
  b.wall(0.06, W - 0.06, -0.25, 1.47, 2.14, WHITE, 'swag');
  b.wall(W * 0.09, W * 0.91, -0.194, 2.19, 2.78, WHITE, 'fascia' + id);
  b.wire([0.04, -0.01, 2.11], [W, -0.01, 2.11], 0.06, 0xffffc7);
  for (let i = 0; i <= 3; i++) {
    const t = 0.22 + (i * (W - 0.44)) / 3;
    b.wall(t - 0.19, t + 0.19, -0.25, 1.56, 2.1, WHITE, 'lantern');
    b.glow(t, -0.37, 1.85, 1.42, 0xff6b3f, 0.56);
  }
  for (let i = 0; i <= 3; i++) {
    const t = 0.62 + (i * (W - 1.24)) / 3;
    b.box(t - 0.24, t + 0.28, 0.18, 0.61, 1.2, 1.43, 0xcc6232, 0xffbe64);
  }
  b.glow(W * 0.5, -0.31, 1.65, 5.48, 0xf9874d, 0.41);
}

// Sockets are positioned in world space at a fixed lateral offset. This
// makes the sag continuous between parcels and across chunk seams.
function overhead(b, side, s, w) {
  b.orient(side, s, s + w, 1.71);
  const { c } = b,
    H = 8.31 + 1.93 * Math.sin(0.041 * s + side);
  const H2 = 8.31 + 1.93 * Math.sin(0.041 * (s + w) + side);
  const y = c.base(s) - b.base;
  b.box(-0.089, 0.089, -0.1, 0.1, y - 0.24, y + H + 0.18, 0x665747, b.snow, 0.63, true);
  for (let k = 0; k < 2; k++)
    b.box(-0.08, 0.08, -0.73, 0.75, y + H - 0.91 * k - 0.11, y + H - 0.91 * k, 0x25233a, 0x574c49);
  for (const a of [-0.53, 0.49]) {
    b.gable(0, a - 0.08, a + 0.09, y + H, y + H + 0.21, 0x839ba8);
    b.wall(-0.08, 0.08, a, y + H, y + H + 0.21, 0x839ba8);
  }
  let slack = 1.07;
  for (const offset of b.reduced ? [-0.5, 0.48] : [-0.5, 0.48, -0.17]) {
    const get = (i) => {
      const j = i / 6,
        st = s + w * j;
      return [
        st - s,
        (c.center(st) - b.x - (st - s) * b.slope) * side + c.width(st) + 1.71 + offset,
        lerp(c.base(s) + H, c.base(s + w) + H2, j) -
          b.base -
          (offset === -0.17 ? 0.84 : 0) +
          0.17 -
          4 * slack * j * (1 - j),
      ];
    };
    let x = get(0);
    for (let i = 1; i <= 6; i++) {
      const f = get(i);
      b.wire(x, f, offset === -0.17 ? 0.064 : 0.036, b.harbor ? 0x172239 : 0x2d3144);
      x = f;
    }
    slack += 0.15;
  }
  if (b.harbor) {
    b.gable(-0.106, -0.46, 0.47, y + H - 2.7, y + H - 1.25, 0x707b89, 'ac');
    b.gable(0.108, -0.46, 0.47, y + H - 2.7, y + H - 1.25, 0x707b89, 'ac');
  }
}
function lamppost(b, side, s) {
  b.orient(side, s, s + 1, 1.63);
  const z = b.c.base(s) - b.base,
    c = b.paris ? 0x343536 : b.seoul ? 0x4e403c : 0x323459;
  const h = z + (b.paris ? 5.65 : 5.2),
    glass = b.paris ? 0xffe6b2 : 0xffde87;
  b.box(-0.075, 0.078, -0.078, 0.078, z - 0.159, h, c, undefined, 0.94, true);
  b.box(-0.141, 0.14, -0.14, 0.14, z - 0.17, z + 0.56, c, undefined, 0.95, true);
  if (b.paris) {
    b.box(-0.21, 0.21, -0.22, 0.22, h - 0.28, h - 0.18, c);
    b.box(-0.22, 0.22, -0.215, 0.215, h - 0.17, h + 0.47, 0xffefcd, 0xffedbb, 1, true);
    b.gable(-0.232, -0.223, 0.223, h - 0.18, h + 0.47, 0xffdd8b);
    for (const a of [-0.216, 0.216]) b.wall(-0.236, 0.236, a, h - 0.18, h + 0.47, 0xffedad);
    b.box(-0.34, 0.34, -0.34, 0.34, h + 0.47, h + 0.57, 0x303136, b.snow);
    b.box(-0.19, 0.19, -0.19, 0.19, h + 0.57, h + 0.74, c, b.snow);
  } else {
    b.box(-0.06, 0.06, -0.39, 0.12, h - 0.18, h - 0.07, c);
    b.box(-0.23, 0.23, -0.855, -0.17, h - 0.33, h - 0.05, c, b.snow);
    b.slab(-0.235, 0.235, -0.86, -0.17, h - 0.34, glass);
    b.gable(-0.238, -0.859, -0.177, h - 0.34, h - 0.23, glass);
  }
  b.glow(-0.25, b.paris ? -0.18 : -0.64, h - (b.paris ? -0.01 : 0.3), 2.62, glass, b.seoul ? 0.23 : 0.69);
}

function roadsideTree(b, s, side, id) {
  if (b.key === 'sydney') return palm(b, s, side);
  b.orient(side, s, s + 0.6, 1.72);
  const y = b.c.base(s) - b.base;
  const h = 6.65 + Math.sin(s * 0.79) * 0.81 + (b.paris ? 1.49 : 0);
  const r = 2.94 + Math.cos(s * 0.2) * 0.28;
  const lit = b.day ? WHITE : b.gold ? 0xffd1b6 : 0x736397;
  b.box(-0.42, 0.42, -0.44, 0.44, y - 0.24, y + 0.12, 0x675864, b.snow);
  b.wall(-r, r, 0, y + 0.08, y + h, lit, 'winter');
  b.face(
    [r * 0.49, -0.81, y + h],
    [r * -0.49, 0.81, y + h],
    [r * -0.49, 0.81, y + 0.08],
    [r * 0.49, -0.81, y + 0.08],
    lit,
    'winter',
  );
  if (!b.day || id % 4 === 2) {
    for (let j = 0; j < 7; j++) {
      const t = Math.sin(j * 2.4) * (0.53 + j * 0.14),
        u = j < 4 ? -0.29 : -0.39,
        v = y + h * (0.4 + j * 0.079);
      const color = b.harbor ? (j % 3 ? 0x80ffff : 0xff528a) : 0xffcf8f;
      b.wall(t - 0.055, t + 0.055, u, v, v + 0.11, color);
      b.glow(t, u - 0.05, v + 0.04, 0.51, color, 0.73);
    }
  }
}
function river(b, s, side, q) {
  const { c } = b;
  const edge = b.gold ? 0x6d535d : b.day ? 0x526882 : 0x26364a;
  const rail = b.day ? 0xf7fdff : b.harbor ? 0x39d7fe : 0xffefa7;
  for (const y of [0.32, 0.57, 0.79, 1.08]) {
    b.face(q(0, 1.65, y + 0.1), q(6, 1.65, y + 0.1), q(6, 1.65, y), q(0, 1.65, y), y > 1 ? rail : edge);
  }
  for (let i = 0; i < 3; i++) {
    const t = i * 2,
      y = q(t, 0, 0)[2];
    b.box(t - 0.077, t + 0.072, 1.54, 1.72, y - 0.06, y + 1.24, edge, rail);
  }
  b.face(q(0, 1.81, 0.12), q(6, 1.81, 0.12), q(6, 1.81, -6.2), q(0, 1.81, -6.2), edge, 'blank', tint(edge, 0.43));
  const surface = (t, d) => q(t, d, -5.77 - d * 0.046);
  const bands = [1.81, 15, 32, 54, 80, 116];
  for (let n = 0; n < bands.length - 1; n++) {
    const x = bands[n],
      v = bands[n + 1],
      reverse = n % 2 === 1;
    const a = reverse ? v : x,
      d = reverse ? x : v;
    const inner = b.gold ? 0xffbf80 : b.day ? 0x87bbe0 : 0x3398fb;
    const outer = 0xdad6e3;
    b.face(surface(0, a), surface(6, a), surface(6, d), surface(0, d), n === 0 ? inner : outer, 'water', 0xf0f3ff);
    if (n <= 1) {
      const f = b.gold ? 0xfbc062 : b.day ? 0xeff1da : 0x32aef5;
      const pool = (t, m) => q(t, m, -5.74 - m * 0.046);
      b.face(pool(0, a), pool(6, a), pool(6, d), pool(0, d), tint(f, 0.38), 'glow');
    }
  }
  // Close the vertical banks at each end so the panorama never shows
  // through the gap between the quay and the river plane.
  for (const t of [0, 6]) {
    const region = c.sector(s + t + (t === 0 ? -3 : 3))[2];
    if (region === 'bridge' || (region === 'harbor' && side > 0)) continue;
    const y = q(t, 1.6, 0)[2];
    const stain = b.day ? 0x8ca2c1 : b.gold ? 0xb18c81 : 0x364773;
    b.gable(t, 1.6, 69, y - 9.2, y + 0.02, stain, 'paving', tint(stain, 0.56));
    b.gable(t, 1.6, 69, y - 0.11, y + 0.33, b.snow);
    for (let u = 4; u <= 65; u += 9) {
      b.box(t - 0.24, t + 0.23, u, u + 1, y - 9.08, y + 0.38, stain, b.snow);
      if (!b.day) b.glow(t - 0.3, u + 0.46, y + 0.18, 4.6, b.harbor ? 0x36d8ff : 0xffac41, 0.54);
    }
  }
  if (s % 18 === 0) {
    const y = q(1, 0, 0)[2];
    b.box(0.82, 1.13, 1.47, 1.87, y - 0.12, y + 1.55, edge, rail);
    b.gable(0.81, 1.49, 1.85, y + 1.15, y + 1.5, rail);
    b.glow(0.49, 1.69, y + 1.345, 2.23, rail, 0.76);
  }
}
// Follow the road camber at the curb, including a 7 cm overlap so two
// differently sampled curves never open up into a gap on sharp bends.
function ground(b, side, start) {
  const c = b.c;
  for (let j = 0; j < 12; j++) {
    const s = start + 6 * j;
    b.orient(side, s, s + 6);
    const level = (t) => c.y(s + t, side * c.width(s + t)) - b.base;
    const point = (t, u, k = 0) => [t, u, level(t) + k];
    const zone = c.sector(s + 3)[2],
      water = zone === 'bridge' || (zone === 'harbor' && side > 0);
    const snow = b.day ? 0xcfe1ff : b.gold ? 0xffc7aa : 0x7c82af;
    const curb = b.day ? 0xf5faff : b.gold ? 0xffd2af : 0x8ca4c6;
    const width = water ? 1.81 : 3.45;
    b.face(
      point(0, -0.07, 0.12),
      point(6, -0.07, 0.12),
      point(6, -0.07, -0.69),
      point(0, -0.07, -0.69),
      tint(curb, 0.65),
      'blank',
      tint(curb, 0.41),
    );
    b.face(
      point(0, -0.07, 0.119),
      point(6, -0.07, 0.119),
      point(6, 0.22, 0.119),
      point(0, 0.22, 0.119),
      curb,
      'snow',
    );
    b.face(
      point(0, 0.22, 0.116),
      point(6, 0.22, 0.116),
      point(6, width, 0.12),
      point(0, width, 0.12),
      snow,
      b.seoul ? 'snow' : 'paving',
      tint(snow, 0.57),
    );
    if (water) {
      river(b, s, side, point);
      continue;
    }
    if (!b.day) {
      b.face(
        point(0, 0.34, 0.144),
        point(6, 0.34, 0.144),
        point(6, width, 0.16),
        point(0, width, 0.16),
        tint(b.harbor ? 0xf36b76 : 0xf9b772, 0.52),
        'glow',
      );
    }
    b.face(
      point(0, 2.53, -0.057),
      point(6, 2.53, -0.057),
      point(6, 10, -0.057),
      point(0, 10, -0.057),
      snow,
      b.seoul ? 'snow' : 'paving',
      tint(snow, 0.5),
    );
    b.face(
      point(0, 9.98, -0.07),
      point(6, 9.98, -0.07),
      point(6, 35, -0.29),
      point(0, 35, -0.29),
      tint(snow, 0.53),
      'paving',
      tint(snow, 0.44),
    );
    b.face(
      point(0, 34.98, -0.29),
      point(6, 34.98, -0.29),
      point(6, 69, -4),
      point(0, 69, -4),
      tint(snow, 0.52),
      'blank',
      tint(snow, 0.23),
    );
  }
}

function buildHome(b, a, d, side, style, far, high, market, index) {
  const { s, seoul, paris, harbor, rand } = b;
  const near = !far;
  const W = b.length,
    D = far ? 11 + rand() * 5 : 7.1 + rand() * 3;
  const bays = Math.min(4, Math.round(W / 3.5));
  const zone = b.c.sector(s)[2];
  const featured = s > -25 && s < 79;
  const lowRise = zone === 'harbor' || zone === 'avenue' || zone === 'bridge';
  const upper = seoul && style < 2;
  const shopPresent = near && !upper && (paris || market || featured || rand() < 0.53);
  const level = paris ? 3.05 : 2.76;
  const base = shopPresent ? 3.66 : b.btm;
  const upperStorey = near && featured && s >= 21 && s < 72 && !paris && (harbor || high);
  const floorCount = paris
    ? lowRise
      ? 1
      : high
        ? 3
        : 2
    : upper
      ? high
        ? 2
        : 1
      : Math.min(4, 1 + (high ? 1 : 0) + (far ? 1 : 0) + (upperStorey ? 1 : 0));
  let height = upper ? (high ? (upperStorey ? 8.04 : 6.33) : 4.12) : Math.max(base, 0.11) + floorCount * level;
  const sign = (index + (side > 0 ? 1 : 0) + 12) % 4;
  if (shopPresent) shop(b, a, d, base, sign);
  if (b.series) {
    const variant = (index + (side > 0 ? 0 : 1)) % 6;
    const skyline = b.key === 'newyork',
      bay = b.key === 'sydney';
    const tower = !lowRise && (high || far) && ((skyline && style >= 3) || (bay && far && index % 2 === 0));
    const tall = skyline && far && style >= 4;
    const floors = Math.max(2, floorCount) + (tower ? (tall ? 7 : 3) : 0);
    const levels = skyline && style >= 4 ? 3.29 : 3.04;
    height = Math.max(base, 0.19) + floors * levels;
    // Repeat the atlas in full storeys, never stretch a bay over a skyscraper.
    for (let k = 0; k < floors; k += 4) {
      const n = Math.min(4, floors - k);
      const start = k === 0 ? base : Math.max(base, 0.19) + k * levels;
      const end = Math.max(base, 0.19) + (k + n) * levels;
      facade(b, a, d, D, end, style, bays, n, start, near, k > 0);
    }
    districtRoof(b, D, height, near, style, base, floors, variant);
  } else {
    facade(b, a, d, D, height, style, bays, floorCount, base, near);
    if (upper) hanok(b, D, height, near);
    else if (paris) {
      mansard(b, D, height, near, bays);
      if (near) {
        balcony(b, height - level + 0.025);
        if (floorCount > 2 && !b.reduced) balcony(b, base + 0.05);
      }
    } else flat(b, D, height, near, style);
  }
  if (near && !upper && (featured || market || rand() < 0.56))
    blade(
      b,
      Math.min(W * 0.2, 1.22),
      paris ? height - 1.02 : Math.max(4.5, Math.min(b.series ? 9.7 : Infinity, height - 0.61)),
      (index * 3 + (side > 0 ? 2 : 3) + 80) % 8,
    );
}

// Keep the silhouettes specific to each neighbourhood, including the
// reverse side of the opening blocks seen by the pre-launch orbit camera.
// Give the blocks we can actually ride the same storefronts as the
// neighbourhood. Bake curved façades into its existing mesh and atlas.
// All trim is tucked under the eave and inside the tub's clearance.
function underEaves(b, start) {
  const c = b.c;
  for (const r of c.roofs) {
    if (r.b < start || r.a > start + CHUNK) continue;
    const side = Math.sign(r.lo + r.hi);
    const edge = side > 0 ? r.lo : r.hi;
    const top = r.h - r.pitch;
    const first = r.a + r.up,
      last = r.b - r.down;
    b.orient(side, r.a, r.b);
    b.base = b.slope = b.x = b.start = 0;
    const pt = (s, offset, y) => [s, (c.center(s) + edge) * side - offset, c.y(s, edge) + y];
    const face = (a, z, d, y, h, col, map, foot = col) =>
      b.face(pt(a, d, h), pt(z, d, h), pt(z, d, y), pt(a, d, y), col, map, foot, 1, 1, side > 0);
    const shade = tint(b.front, 0.89);
    const hue = [0xffad5e, 0xff7171, 0x93f6ff, 0xffa857];
    // Run the fascia along the bank of this particular alley. Individual
    // units are kept short enough that the curve never cuts through a shop.
    for (let i = 0; first + i * TENEMENT < last; i++) {
      const a = first + i * TENEMENT,
        end = Math.min(a + TENEMENT, last);
      if (a >= start + CHUNK || a < start || end - a < 4.5) continue;
      const id = (i * 3 + r.idx) % 4;
      const e = end - 0.12,
        span = e - a;
      const cornice = top - 0.36;
      const h = Math.min(3.15, cornice - 0.17);
      const sign = Math.min(0.87, h * 0.3);
      const shopColor = b.harbor ? WHITE : b.front;
      const front = (l, r, kind) => {
        face(l, r, 0.105, 0.03, h, shopColor, 'shop' + kind, shade);
        face(l + 0.05, r - 0.05, 0.145, h - sign, h, WHITE, 'fascia' + kind);
        if (!b.reduced) {
          face(l, l + 0.14, 0.154, 0.02, h, WOOD, 'blank', NIGHT);
          if (b.seoul || b.harbor) {
            face(l + 0.16, l + 0.54, 0.205, h - sign - 0.48, h - sign + 0.02, WHITE, 'lantern');
            if (!b.day) {
              const t = l + 0.33;
              b.glow(t, pt(t, 0.245, 0)[1], c.y(t, edge) + h - sign - 0.24, 1.27, hue[kind], 0.42);
            }
          }
        }
      };
      if (span > 8.4) {
        front(a, (e + a) * 0.5, id);
        front((e + a) * 0.5, e, (id + 1) % 4);
      } else front(a, e, id);
      // Match the tiles on the ridden pitch with a projecting cornice
      // and a thin, uneven ribbon of snow, visible from the lower lane.
      for (let j = 0; j < 3; j++) {
        const l = a + (j * span) / 3,
          z = l + span / 3;
        face(l, z, 0.115, cornice, top - 0.1, b.seoul ? WOOD : NIGHT, 'blank', NIGHT);
        face(l, z, 0.185, top - 0.19, top - 0.055, b.snow, 'snow', shade);
        b.face(
          pt(l, -0.08, top + 0.028),
          pt(z, -0.08, top + 0.028),
          pt(z, 0.185, top - 0.055),
          pt(l, 0.185, top - 0.055),
          b.snow,
          'snow',
        );
      }
    }
  }
}

export class CityBuildings {
  constructor(c, reduced = false, photo = null) {
    this.course = c;
    this.seoul = c.data.city === 'seoul';
    this.harbor = c.data.city === 'busan';
    this.paris = c.data.city === 'paris';
    this.series = ['moscow', 'newyork', 'london', 'sydney'].includes(c.data.city);
    this.reduced = reduced;
    this.atlas = makeFacades(c.data.city, reduced);
    this.coat = streetMaterial(c, this.atlas, photo, false);
    this.bloom = streetMaterial(c, this.atlas, photo, true);
  }
  build(root, start) {
    const b = new Lot(this, start);
    const c = this.course,
      { seoul, paris, harbor, reduced } = this;
    for (const side of [-1, 1]) {
      ground(b, side, start);
      const count = paris ? 5 : 6;
      const step = CHUNK / count;
      for (let i = 0; i < count; i++) {
        const s = start + i * step,
          index = Math.floor(s / step) + 72;
        const zone = c.sector(s + step * 0.5)[2];
        const featured = s >= -24 && s < 81;
        const market = zone === 'market' || (harbor && featured);
        const alley = i === 3 && b.rand() < 0.4;
        const plaza = zone === 'avenue' && Math.sin((s + side * 110) * 0.039) > 0.14;
        const coast = (zone === 'harbor' && side > 0) || zone === 'bridge';
        const gap = featured ? false : alley || plaza || coast || b.rand() < 0.13;
        // Raised outer neighbourhood, lower foreground horizon by the harbour.
        let style = seoul
          ? (featured ? (i + (side > 0 ? 0 : 2)) % 4 !== 1 : b.rand() < (zone === 'roofs' ? 0.39 : 0.55))
            ? i % 2
            : 2 + (index % 6)
          : (i + Math.floor(8 * b.rand())) % 8;
        const upper = style < 2 && seoul;
        const inView = s >= 24 && s < 76;
        const high = featured ? inView || (!upper && i % 2 === 0) : b.rand() < (zone === 'roofs' ? 0.61 : 0.42);
        const margin = upper ? 1.06 : 0.39;
        const traffic = this.series && !coast && streetDetail(b, side, s + step * 0.5, index);
        const setback = 2.64 + (paris ? 0.34 : 0.8) * b.rand() + (traffic ? 2.86 : 0);
        if (this.series && featured) {
          if (b.key === 'newyork') style = [0, 4, 2, 7, 1, 5][(i + (side > 0 ? 2 : 0)) % 6];
          if (b.key === 'sydney') style = (i * 4 + (side > 0 ? 2 : 1)) % 8;
          if (b.key === 'moscow') style = i % 4;
        }
        if (!gap) {
          const W = step - margin * 2;
          b.orient(side, s + margin, s + step - margin, setback);
          if (harbor && market && (i + (side > 0 ? 1 : 0)) % 3 === 2) {
            kiosk(b, W, (index + (side > 0 ? 0 : 1)) % 4);
            b.orient(side, s + margin, s + step - margin, setback + 3.77);
            buildHome(b, 0, W, side, style, 0, true, true, index);
          } else buildHome(b, 0, W, side, style, 0, high, market, index);
        } else if (!coast && !traffic && (harbor || seoul || paris) && (market || b.rand() < 0.32)) {
          b.orient(side, s + step * 0.16, s + step * 0.84, 2.75);
          kiosk(b, b.length, index % 4);
        }
      }
      if (harbor || seoul)
        for (let i = 0; i < 3; i++) {
          if (c.sector(start + i * 24 + 12)[2] !== 'bridge') overhead(b, side, start + i * 24, 24);
        }
      const occupied = (at) => this.series && vehicleLot(b.key, side, Math.floor(at / step) + 72);
      for (let i = 0; i < 3; i++) {
        const s = start + 9 + (side > 0 ? 1 : 0) + i * 24;
        if (!occupied(s)) lamppost(b, side, s);
        const tree = s + 8.1,
          zone = c.sector(tree)[2];
        if (
          !occupied(tree) &&
          zone !== 'bridge' &&
          zone !== 'harbor' &&
          zone !== 'market' &&
          (b.key === 'sydney' || zone === 'avenue' || (Math.floor(s / 24) + side) % 2 === 0)
        ) {
          roadsideTree(b, tree, side, i);
        }
      }
      // Background terraces are lower-detail meshes sharing the front atlas.
      const lanes = reduced ? 1 : 2;
      for (let row = 0; row < lanes; row++)
        for (let i = 0; i < 4; i++) {
          const s = start + i * 18,
            j = Math.floor(s / 18) + 96;
          const zone = c.sector(s + 9)[2];
          const place = zone === 'harbor' || zone === 'avenue';
          if ((zone === 'harbor' && side > 0) || zone === 'bridge') continue;
          if (i === 2 && row && b.rand() < 0.36) continue;
          const shift = row === 0 ? 16 : 34,
            fall = place ? 7 : 0;
          const nearStart = s >= 0 && s < 112;
          const elevate =
            harbor && side < 0 ? 7.25 + row * 7.25 : seoul && nearStart ? 4.02 + row * 3.23 : 1.17 + row * 3.28;
          const raised = elevate + b.rand() * 3.64 - fall;
          b.orient(side, s + 0.92, s + 17, shift + b.rand() * 1.8, raised);
          const style = seoul ? (b.rand() < 0.41 ? j % 2 : 2 + (j % 6)) : j % 8;
          buildHome(b, 0, b.length, side, style, row + 1, b.rand() > 0.4, false, j);
        }
    }
    underEaves(b, start);
    b.render(root);
  }
}
