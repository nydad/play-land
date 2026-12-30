import * as T from 'three';
import { rng } from './course.js';
import { houseAtlas } from './village-architecture-atlas.js';
import { snowMaterial } from './village-architecture-snow.js';

// A patch of houses takes three submissions. All rigid detail is baked into
// the first mesh, including direction-dependent cold fill and eave shade.
const vertex = `
  varying vec2 st;
  varying vec3 tint;
  #include <fog_pars_vertex>
  void main(){
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    st=uv;
    tint=color;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;

function walls(atlas) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    vertexColors: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), atlas: { value: atlas } },
    vertexShader: vertex,
    fragmentShader: `
    uniform sampler2D atlas;
    varying vec2 st;
    varying vec3 tint;
    #include <fog_pars_fragment>
    void main(){
      vec4 texel=texture2D(atlas,st);
      if(texel.a<.39) discard;
      // Keep warm light in paper panes independent of their orientation.
      float lit=smoothstep(.75,.95,texel.r)*smoothstep(.18,.5,texel.r-texel.b);
      vec3 pixel=texel.rgb*mix(tint,vec3(1.03,.95,.89),lit);
      gl_FragColor=vec4(pixel,1.);
      #include <fog_fragment>
    }`,
  });
}
function lights(seconds) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    // Premultiplied coverage lets the smoke soften its background. Lamp
    // colors are still additive because their coverage is zero.
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { seconds },
    vertexShader: `
      uniform float seconds;
      varying vec2 st;
      varying vec3 tint;
      varying float coverage;
      void main(){
        // Small transparent puffs share a submission with the paper-lamp
        // glows. The whole quad has one phase and faces the camera.
        vec4 p = modelViewMatrix * vec4(position,1.);
        float gain = 1.;
        coverage=0.;
        st = uv;
        if(uv.x>1.5){
          st.x=mod(uv.x,2.);
          float age=fract(.5*floor(uv.x*.5)*.39+seconds*.21);
          vec3 billow=vec3(-age*(.19+age*1.71), .13+age*3.4, .36*age);
          billow.x+=sin(age*6.28+position.z)*.064;
          p.xyz+=mat3(viewMatrix)*billow;
          p.xy+=(st*2.-1.)*(.29+age*1.07);
          coverage=1.;
          gain=(1.-smoothstep(.42,.998,age))*smoothstep(.0,.14,age);
        }
        gain*=1.-smoothstep(42.,124.,-p.z);
        coverage*=gain;
        tint=color*gain;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 tint;
      varying float coverage;
      void main(){
        vec2 d=st*2.-1.;
        float a=max(0.,1.-dot(d,d));
        gl_FragColor=vec4(tint,coverage)*a*a*a*.64;
      }`,
  });
}
export function createHouseMaterials(theme, lean = false, village) {
  const seconds = { value: 0 };
  return {
    theme,
    lean,
    village,
    seconds,
    wall: walls(houseAtlas(theme, lean)),
    roof: snowMaterial(theme, lean),
    halo: lights(seconds),
  };
}

const white = 0xffffff;
const pennants = [0xffb12b, 0xf46686, 0x24ddc2];
const pack = [
  [0.57, 0.09, 0.31],
  [0.035, 0.035, 0.43],
  [0.534, 0.536, 0.43],
  [0.035, 0.538, 0.43],
];
// Which side owns a chimney? The silhouette is outside the collision
// rectangle. The same decision places the corner shadow on the snow.
function hearth(h) {
  if (h.hutch || (!h.goal && h.style % 4 === 1)) return null;
  const alongX = h.axis === 'x';
  const half = (alongX ? h.w : h.d) * 0.5;
  const anchor = (h.style % 2 ? 1 : -1) * (half - 1.31);
  return { side: alongX ? 0 : 3, u: anchor, dx: anchor, dy: alongX ? 1 : -1 };
}

// Sun, sky fill and the light cast by windows are balanced with each
// winter panorama. The house id selects individual paint and roof tones.
const snow = [0xd3dbff, 0xffe9de, 0xfffef4, 0xe8d8ff, 0xfff8ea, 0xffdfea, 0xf1ffff, 0xf9fbff];
const sunlight = [0xe8deff, 0xffdfcc, 0xfff8e8, 0xffd8e3, 0xfff4dc, 0xffcdce, 0xfff9ed, 0xfff7f0];
const skylight = [0x9aa5d8, 0xb0a5c9, 0xa9c5ef, 0xb29edf, 0xbcc9f0, 0xb1a1e3, 0xa5d1f3, 0x9ebdea];
const bulbs = [0xff9a53, 0xff9238, 0xffbf71, 0xff993e, 0xeb9b56, 0xff9461, 0xffb76e, 0xff8140];
const litWindows = [0.68, 0.65, 0.28, 0.83, 0.45, 0.58, 0.21, 0.48];
const litUpstairs = [0.75, 0.61, 0.33, 0.73, 0.32, 0.62, 0.19, 0.49];
const brick = [0xd0b19e, 0xffd5bd, 0xe4dcd8, 0xe2d0e0, 0xe2beae, 0xbec6d5, 0xf5efff, 0xf2dac9];
const smoke = [0xe3e3fd, 0xffe6de, 0xd5e8fb, 0xe8d2f3, 0xe0edfe, 0xebd7ec, 0xdcf1ff, 0xedf3fa];
const slate = [
  [0x405785, 0x3e5873, 0x4e5b77, 0x574865, 0x2a4669, 0x3f628b],
  [0x3a465f, 0x6b647f, 0x4f627d, 0x365c6b, 0x49496c, 0x566079],
  [0xb6534d, 0x28788a, 0x426d9b, 0x444a89, 0xc06452, 0x947184],
  [0x198569, 0x427e7f, 0x367593, 0x9c374f, 0x1d6771, 0x357a59],
  [0x474655, 0x665466, 0x6b4950, 0x3e556b, 0x713941, 0x524157],
  [0x244878, 0x3d437a, 0x37568b, 0x48507f, 0x58567f, 0x343456],
  [0xeb7542, 0x21aebe, 0xdb6647, 0x3e978c, 0xd24a38, 0x3c8ba1],
  [0x40768a, 0x923745, 0x3a8c83, 0x963932, 0x745851, 0x705067],
];
const trim = [
  [0x8d482c, 0x6d3930, 0x593039, 0xa43d31, 0x6f3832, 0x533047],
  [0x514252, 0x744a56, 0x474365, 0x523448, 0x433e48, 0x574058],
  [0x38688c, 0xa04148, 0x106c74, 0x2b5480, 0xb44e47, 0x753d70],
  [0x925047, 0x456774, 0x87615c, 0xb24640, 0x406857, 0x9c4864],
  [0x2b4142, 0x623533, 0x4b2a2c, 0x463643, 0x303442, 0x853733],
  [0x334365, 0x413655, 0x593151, 0x435875, 0x354375, 0x3e4760],
  [0x23828f, 0xce6544, 0x428695, 0x65ad9a, 0xc58f61, 0xd9898c],
  [0xae3e2d, 0x9a3529, 0x80312d, 0x6f362a, 0xa13134, 0x723325],
];
const tint = (color, s) =>
  (Math.min(255, (color >>> 16) * s) << 16) |
  (Math.min(255, ((color >>> 8) & 255) * s) << 8) |
  Math.min(255, (color & 255) * s);
const dyed = (color, light) =>
  ((((color >>> 16) * (light >>> 16)) / 255) << 16) |
  (((((color >>> 8) & 255) * ((light >>> 8) & 255)) / 255) << 8) |
  (((color & 255) * (light & 255)) / 255);

class Faces {
  constructor() {
    this.pos = [];
    this.rgb = [];
    this.uv = [];
    this.limits = [];
    this.props = [];
  }
  vertex(p, color, u, v) {
    this.pos.push(p[0], p[1], p[2]);
    this.rgb.push(color >>> 16, (color >>> 8) & 255, color & 255);
    this.uv.push(u, v);
  }
  quad(a, b, c, d, color, tile = 31, bottom = color) {
    const mini = tile >= 31;
    const [i, j, span] = mini ? pack[tile - 31] : [0.012, 0.012, 0.976];
    const source = mini ? 31 : tile;
    const u = ((source % 8) + i) / 8,
      v = (Math.floor(source / 8) + j) / 4;
    const right = u + span / 8,
      lower = v + span / 4;
    this.vertex(a, color, u, v);
    this.vertex(b, color, right, v);
    this.vertex(c, bottom, right, lower);
    this.vertex(d, bottom, u, lower);
  }
  light(a, b, c, d, color) {
    this.vertex(a, color, 0, 0);
    this.vertex(b, color, 1, 0);
    this.vertex(c, color, 1, 1);
    this.vertex(d, color, 0, 1);
  }
  mesh(parent, mat) {
    const n = this.pos.length / 3;
    if (!n) return;
    const g = new T.BufferGeometry();
    const ix = n > 65535 ? new Uint32Array(n * 1.5) : new Uint16Array(n * 1.5);
    for (let j = 0, i = 0; i < n; i += 4) {
      ix[j++] = i;
      ix[j++] = i + 1;
      ix[j++] = i + 2;
      ix[j++] = i;
      ix[j++] = i + 2;
      ix[j++] = i + 3;
    }
    g.setIndex(new T.BufferAttribute(ix, 1));
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new T.Uint8BufferAttribute(this.rgb, 3, true));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    if (this.limits.length) g.setAttribute('limits', new T.Float32BufferAttribute(this.limits, 4));
    if (this.props.length) g.setAttribute('fittings', new T.Float32BufferAttribute(this.props, 4));
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, mat);
    mesh.matrixAutoUpdate = false;
    parent.add(mesh);
    return mesh;
  }
}

function roof(mesh, h, t, bird) {
  const xAxis = h.axis === 'x';
  const a = (xAxis ? h.w : h.d) * 0.5,
    b = (xAxis ? h.d : h.w) * 0.5;
  const paint = h.goal ? 0xb9442d : slate[t][h.style % 6];
  const stove = hearth(h);
  const lightWell =
    h.goal ||
    (!h.hutch &&
      ((h.style % 4 === 1 && t !== 0 && t !== 7) || (t === 1 && h.style % 3 === 0) || (t === 5 && h.style % 3 !== 1)));
  const dormerSide = lightWell ? ((h.style & 4) !== 0 ? 1 : -1) : 0;
  const off = stove?.dx || 0;
  const salt = (h.h ? 0 : 1) + (0.001 + ((h.style * 29) % 1000) / 1003) * 0.92;
  for (let side of [-1, 1]) {
    const pitch = h.h / b;
    const sun = (0.91 + (xAxis ? 0.35 : -0.64) * side * pitch) / Math.hypot(1, pitch);
    const exposure = Math.max(0.08, Math.min(1, 0.58 + (sun - 0.91) * 1.84));
    for (const [i, j] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const u = i * a,
        v = j * side * b;
      const p = [h.x + (xAxis ? u : v), h.eave + h.h * (1 - j), h.z + (xAxis ? v : u)];
      mesh.vertex(p, paint, u, v);
      mesh.limits.push(a, b, exposure, salt);
      mesh.props.push(off, stove?.dy || 0, dormerSide, h.goal ? 4 : bird + 1);
    }
  }
}

// Local wall frame. u is horizontal and v points towards the street.
// The four actual walls sit slightly inside the roof's collision boundary.
const direction = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
function facade(batch, h, side, params, bird) {
  const { theme: t, lean, village } = params;
  const { wall: q, halo } = batch;
  const scarf = bird >= 0 ? pennants[bird] : h.goal ? 0xf0513c : 0;
  const chimney = hearth(h);
  const [dx, dz] = direction[side];
  const wide = !dx;
  const half = (wide ? h.w : h.d) * 0.5;
  const deep = (wide ? h.d : h.w) * 0.5;
  const east = t === 0 || t === 7,
    west = t === 1 || t === 4,
    harbor = t === 2 || t === 6;
  const night = t < 2 || t === 3 || t === 5;
  const overhang = east ? 0.42 : west ? 0.26 : 0.32;
  const length = half - overhang;
  const gable = (wide ? h.axis === 'z' : h.axis === 'x') && h.h > 0;
  const rand = rng(h.style * 37549 + side * 143 + 2968);
  const k = h.goal ? 0 : h.style % 6;
  const oak = trim[t][k];
  const sun = dx < 0 || dz > 0;
  const lit = dyed(
    (sun ? sunlight : skylight)[t],
    h.goal ? 0xffe191 : [0xffffff, 0xdeefec, 0xffdec9, 0xf4e4ff, 0xfdf5fd, 0xfde8ce][(h.style >> 4) % 6],
  );
  const lamp = bulbs[t];
  const shade = dyed(lit, oak);
  const cap = dyed(lit, snow[t]);
  const edge = h.eave;
  const top = edge - (east ? 0.41 : 0.35);
  const foot = h.base - 0.06;
  const levels = Math.max(1, Math.floor((top - foot + 0.83) / 2.935));
  const low = top - foot;
  const story = Math.min(3.18, (low - 0.58) / levels);
  const floor = top - story * (levels - 1);
  const bays = Math.max(2, Math.round((length * 2) / (east ? 3.08 : 2.8)));
  const interval = (length * 2) / bays;
  const main = side === 0 || side === 2;
  const door = main ? Math.floor(bays * 0.5) - (bays % 2 === 0 && side === 2 ? 1 : 0) : -1;
  const p = (u, y, v = 0) => [h.x + dz * u + dx * (deep - overhang + v), y, h.z - dx * u + dz * (deep - overhang + v)];
  const face = (a, b, hi, lo, v, color, tile = 31, bottom = color) =>
    q.quad(p(a, hi, v), p(b, hi, v), p(b, lo, v), p(a, lo, v), color, tile, bottom);
  const slab = (a, b, y, front, back, color, other = color) =>
    q.quad(p(a, y, front), p(b, y, front), p(b, y, back), p(a, y, back), color, 31, other);
  const soft = (u, y, w, h, v, col) =>
    halo.light(p(u - w, y + h, v), p(u + w, y + h, v), p(u + w, y - h, v), p(u - w, y - h, v), col);
  const terrain = (u, v = 0) => {
    if (!village) return h.base + 0.47;
    const [x, , z] = p(u, 0, v);
    return village.ground(x, z);
  };
  function box(a, b, hi, lo, v, back, color, lid) {
    face(a, b, hi, lo, v, color, 31, tint(color, 0.74));
    for (const u of [a, b])
      q.quad(p(u, hi, v), p(u, hi, back), p(u, lo, back), p(u, lo, v), tint(color, 0.87), 31, tint(color, 0.65));
    slab(a, b, hi, v, back, lid);
  }
  function lantern(u, y, size) {
    const v = overhang + 0.022;
    face(u - size * 0.5, u + size * 0.5, y + size * 0.56, y - size * 0.56, v, white, 27);
    q.quad(
      p(u, y + size * 0.56, v - size * 0.5),
      p(u, y + size * 0.56, v + size * 0.5),
      p(u, y - size * 0.56, v + size * 0.5),
      p(u, y - size * 0.56, v - size * 0.5),
      white,
      27,
    );
    soft(u, y, size * 1.91, size * 2, v + 0.028, tint(lamp, 0.61));
  }
  if (h.hutch) {
    face(-length, length, top, foot, 0, tint(shade, 1.4), 32, tint(shade, 0.76));
    const aperture = Math.min(top - foot - 0.16, 0.76);
    const x = Math.min(1.1, length * 0.59);
    if (aperture > 0.29 && main) face(-x, x, top - 0.12, top - 0.12 - aperture, 0.013, lit, k);
  } else
    for (let i = 0; i < bays; i++) {
      const a = -length + i * interval,
        b = a + interval,
        center = (a + b) * 0.5;
      const ground = terrain(center);
      const doorBay = i === door;
      const sill = doorBay ? ground - 0.035 : Math.max(ground - 0.12, floor - 3.62);
      const base = doorBay ? Math.min(floor, sill + 3.15) : floor;
      const litWindow = h.goal || rand() < litWindows[t];
      const bottom = tint(lit, 0.82);
      face(a, b, base, sill, 0, lit, k + (doorBay ? 12 : litWindow ? 0 : 6), bottom);
      if (sill > foot) face(a, b, sill, foot, 0, tint(lit, 0.73), k + 18, tint(lit, 0.42));
      if (base < floor) face(a, b, floor, base, 0, tint(lit, 0.69), k + 18, lit);
      for (let storyIndex = 1; storyIndex < levels; storyIndex++) {
        const bright = h.goal || rand() < litUpstairs[t];
        const y = floor + story * storyIndex;
        face(a, b, y, y - story, 0, tint(lit, 0.95), k + (bright ? 0 : 6), lit);
        if (bright && night && !lean)
          soft(center, y - story * 0.5, interval * 0.95, story * 0.72, 0.04, tint(lamp, 0.22));
      }
      if (litWindow && night && !lean)
        soft(center, (base + sill) * 0.5, interval * 0.9, (base - sill) * 0.68, 0.04, tint(lamp, 0.17));
      if (!lean && (east || t === 5) && i > 0)
        box(a - 0.07, a + 0.07, top, foot, 0.067, -0.01, tint(shade, 0.96), shade);
      if (!doorBay && !east && rand() < 0.37 && !lean) {
        const y = sill + (base - sill) * 0.257;
        const w = interval * 0.259;
        box(center - w, center + w, y, y - 0.143, 0.114, 0, tint(shade, 1.23), cap);
      }
      if (doorBay) {
        const roof = base - 0.08;
        if (east || t === 3 || t === 4 || t === 5) {
          const w = interval * (t === 3 ? 0.46 : 0.38);
          box(center - w, center + w, roof, roof - 0.145, 0.48, 0, t === 4 || t === 3 ? lit : shade, cap);
          if (t === 3 || t === 4) {
            for (const dir of [-1, 1]) {
              const u = center + dir * (w - 0.095);
              box(u - 0.094, u + 0.094, roof - 0.145, ground + 0.066, 0.27, 0, lit, cap);
            }
          }
        } else if (roof - ground > 2.2) {
          const w = interval * 0.48;
          q.quad(
            p(center - w, roof, 0.02),
            p(center + w, roof, 0.02),
            p(center + w, roof - 0.44, 0.62),
            p(center - w, roof - 0.44, 0.62),
            lit,
            28,
          );
        }
        for (const sign of [-1, 1]) {
          if (sign < 0 && !h.goal && !east) continue;
          lantern(center + sign * interval * 0.427, roof - 0.56, h.goal ? 0.63 : 0.53);
        }
        // Soft light from the panes falls onto the actual sloping snow.
        if (village && (h.goal || bird >= 0)) {
          const at = (u, v) => p(u, terrain(u, v) + 0.036, v);
          const dist = 2.04;
          halo.light(
            at(center - dist, 0),
            at(center + dist, 0),
            at(center + dist, 3.04),
            at(center - dist, 3.04),
            tint(lamp, harbor ? 0.15 : 0.31),
          );
        }
        box(center - 0.9, center + 0.9, ground + 0.065, ground - 0.16, 0.53, 0, shade, cap);
      }
    }
  for (const s of [-1, 1]) {
    const x = s * (length - 0.11);
    if (!lean) box(x - 0.115, x + 0.115, top, foot, 0.075, -0.015, east ? shade : tint(lit, 0.95), cap);
    else face(x - 0.1, x + 0.1, top, foot, 0.035, east ? shade : lit);
  }
  for (let storyIndex = 1; storyIndex < levels; storyIndex++) {
    const balcony = t === 4 ? main && h.style % 4 === 1 : main || ((h.style >> 4) % 3 === 1 && side === 1);
    const width = balcony ? 0.53 : 0.16;
    const color = east || t === 5 ? shade : tint(lit, 0.94);
    const y = floor + story * (storyIndex - 1);
    box(-length, length, y + 0.018, y - 0.17, width, -0.015, color, cap);
    if (balcony) {
      for (let i = 0; i < bays; i++) {
        const a = -length + i * interval,
          b = a + interval;
        face(a, b, y + 0.94, y - 0.048, width - 0.03, tint(lit, 0.96), 24);
      }
      for (const u of [-length, length])
        q.quad(
          p(u, y + 0.94, 0.015),
          p(u, y + 0.94, width - 0.03),
          p(u, y - 0.048, width - 0.03),
          p(u, y - 0.048, 0.015),
          lit,
          24,
        );
    }
  }
  if (gable) {
    const peak = top + h.h;
    const trimBase = top + (h.h * overhang) / half;
    q.quad(p(-length, trimBase), p(0, peak), p(0, top), p(-length, top), shade, 31, tint(shade, 0.75));
    q.quad(p(0, peak), p(length, trimBase), p(length, top), p(0, top), shade, 31, tint(shade, 0.75));
    if (h.h > 1.04) {
      // A narrow gable must fit the complete attic frame under the slope.
      const width = Math.min(1.32, h.h * 0.74, half * (0.206 + (edge - top - 0.055) / h.h));
      face(-width, width, top + h.h * 0.794, top + 0.02, 0.024, lit, 26);
      if (!harbor) soft(0, top + h.h * 0.35, width * 1.17, 1.15, 0.049, tint(lamp, 0.37));
    }
  }
  // Snow curls over the fascia. Korean timberwork includes a second,
  // swept eave band whose corners lift, still below the rideable surface.
  const rise = (u) => (gable ? h.h * (1 - Math.abs(u) / half) : 0);
  const runs = Math.max(4, Math.round(half / 3) * 2);
  for (let j = 0; j < runs; j++) {
    const i = -half + (j * 2 * half) / runs,
      end = -half + ((j + 1) * 2 * half) / runs;
    const y0 = edge + rise(i),
      y1 = edge + rise(end);
    const a = y0 - (edge - top),
      b = y1 - (edge - top);
    const v = overhang;
    q.quad(p(i, y0, v), p(end, y1, v), p(end, b, v), p(i, a, v), lit, 25, tint(lit, 0.93));
    q.quad(p(i, a, v), p(end, b, v), p(end, b, 0), p(i, a, 0), tint(shade, 0.81), 31, tint(shade, 0.55));
    if ((east || h.goal) && !h.hutch) {
      const y = a - 0.34 + 0.263 * Math.pow(i / half, 4),
        z = b - 0.34 + 0.263 * Math.pow(end / half, 4);
      q.quad(
        p(i, a, v - 0.085),
        p(end, b, v - 0.085),
        p(end, z, v - 0.085),
        p(i, y, v - 0.085),
        shade,
        31,
        tint(shade, 0.76),
      );
      q.quad(
        p(i, y + 0.061, v - 0.08),
        p(end, z + 0.061, v - 0.08),
        p(end, z, v - 0.08),
        p(i, y, v - 0.08),
        sun ? 0xc78f63 : 0x916c62,
      );
    }
    if (rand() < (lean ? 0.085 : 0.23))
      q.quad(
        p(i, y0 - 0.076, v + 0.004),
        p(end, y1 - 0.076, v + 0.004),
        p(end, y1 - 0.51, v + 0.05),
        p(i, y0 - 0.51, v + 0.05),
        cap,
        30,
      );
  }
  if (!h.hutch && (scarf || h.style % 4 === 0 || t === 7 || (t === 3 && h.style % 2 === 1)) && main) {
    for (let i = 0; i < bays; i++) {
      const a = -length + i * interval;
      face(a, a + interval, top + 0.18, top - 0.96, overhang + 0.08, white, 29);
    }
  }
  // Iron stairs and their shadows run down the street side, never
  // above a landing. Pale tracery columns support the harbor verandas.
  if (!h.hutch && main && levels > 1 && (t === 5 || t === 6)) {
    if (t === 5) {
      const u = length * (h.style % 2 ? -1 : 1) * 0.43;
      const w = 0.52;
      for (let n = 1; n < levels; n++) {
        const hi = floor + story * n - 0.23,
          lo = hi - story;
        const rail = overhang + 0.285;
        face(u - w, u + w, hi, lo, rail - 0.015, 0x1f2533, 24);
        for (const dir of [-1, 1]) {
          const x = u + w * dir;
          face(x - 0.045, x + 0.045, hi, lo, rail, 0x1c2744);
        }
        if (!lean)
          for (let j = 0; j < 8; j++) {
            const y = lo + (story * (j + 0.41)) / 8;
            face(u - w, u + w, y, y - 0.058, rail + 0.012, 0x354665);
          }
      }
    } else {
      for (let j = 0; j <= bays; j++) {
        const x = -length + 0.044 + ((2 * length - 0.088) * j) / bays;
        box(x - 0.056, x + 0.056, top - 0.03, terrain(x) - 0.095, 0.511, 0.42, lit, cap);
      }
    }
  }
  if (!h.hutch && east && (h.goal || h.style % 3 === 0) && main) {
    for (let s of [-1, 1]) lantern(s * (length - 0.49), top - 0.65, 0.69);
  }
  if (scarf) {
    // Cloth crests share the scarf color of the chick on this house. A
    // light silk border and an embroidered ice crystal catch the light.
    for (const dir of [-1, 1]) {
      const u = dir * (length * 0.79);
      const y = top + rise(u) - 0.073;
      const v = overhang + 0.072;
      const w = 0.45;
      q.quad(
        p(u - w, y, v),
        p(u + w, y, v),
        p(u + w + 0.055, y - 1.49, v + 0.1),
        p(u - w + 0.055, y - 1.49, v + 0.1),
        scarf,
        33,
      );
      soft(u, y - 0.17, 0.87, 0.86, v + 0.14, tint(scarf, 0.59));
    }
    for (let i = 0; i < runs; i++) {
      const x = (((i + 0.5) / runs) * 2 - 1) * half;
      const y = top + rise(x) + 0.009,
        v = overhang + 0.033;
      face(x - 0.088, x + 0.088, y, y - 0.17, v, scarf);
      soft(x, y - 0.1, 0.49, 0.41, v + 0.028, scarf);
    }
    if (h.goal && main) face(-0.51, 0.51, top - 0.32, top - 1.29, overhang + 0.195, white, 34);
  }
  // A narrow chimney rises *outside* the collision rectangle, attached to
  // the external wall, leaving the entire slope and ridge clear to ride.
  if (chimney?.side === side) {
    const x = chimney.u;
    const w = west ? 0.438 : 0.32;
    const paint = dyed(lit, brick[t]);
    const v = overhang + 0.268;
    const y = edge + (west ? 1.46 : 0.83) + rand() * 0.51;
    const count = Math.ceil((y - foot) / 1.32);
    const step = (y - foot) / count;
    for (let i = 0; i < count; i++) {
      const a = foot + step * i,
        b = a + step;
      face(x - w, x + w, b, a, v, paint, 32, tint(paint, 0.9));
      // Split the return at the eave so even its hidden portion cannot
      // intrude onto the playable top in plan view.
      for (const u of [x - w, x + w]) {
        const returnPanel = (lo, hi, offset) =>
          q.quad(
            p(u, hi, offset),
            p(u, hi, v),
            p(u, lo, v),
            p(u, lo, offset),
            tint(paint, 0.87),
            32,
            tint(paint, 0.74),
          );
        if (a < edge) returnPanel(a, Math.min(edge, b), 0.006);
        if (b > edge) returnPanel(Math.max(edge, a), b, overhang + 0.012);
      }
    }
    face(x - w, x + w, y, edge, overhang + 0.011, tint(paint, 0.94), 32);
    box(x - w - 0.047, x + w + 0.047, y + 0.064, y - 0.123, v + 0.052, overhang + 0.005, tint(shade, 0.84), snow[t]);
    if (h.goal || (!h.hutch && h.style % 7 === 0)) {
      const source = p(x, y + (west ? 0.37 : 0.09), v - 0.093);
      // Offsets above 1.5 encode smoke quads. Each has an integral seed
      // separated by 2 so UV.x still runs from zero to one in the shader.
      for (let i = 0; i < (lean ? 4 : 6); i++) {
        const set = (2 + i + h.id) * 2;
        const plume = smoke[t];
        halo.vertex(source, plume, set, 0);
        halo.vertex(source, plume, set + 1, 0);
        halo.vertex(source, plume, set + 1, 1);
        halo.vertex(source, plume, set, 1);
      }
    }
    if (west)
      for (const sign of [-1, 1]) {
        const cx = x + 0.206 * sign;
        box(cx - 0.112, cx + 0.112, y + 0.29, y + 0.063, v - 0.023, overhang + 0.023, 0xb06147, snow[t]);
        face(cx - 0.111, cx + 0.111, y + 0.28, y + 0.064, overhang + 0.023, 0x8a483e);
      }
  }
}

export function buildHouses(parent, houses, theme, lean = false, shared = createHouseMaterials(theme, lean)) {
  const batch = { roof: new Faces(), wall: new Faces(), halo: new Faces() };
  for (const h of houses) {
    const bird = shared.village?.friends?.findIndex((f) => f.houseId === h.id) ?? -1;
    roof(batch.roof, h, theme, bird);
    for (let side = 0; side < 4; side++) facade(batch, h, side, shared, bird);
  }
  batch.wall.mesh(parent, shared.wall);
  batch.roof.mesh(parent, shared.roof);
  batch.halo.mesh(parent, shared.halo);
}
