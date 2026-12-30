import { samplePanorama } from './village-panorama.js';
import * as T from 'three';
import { bankHeight, distantTown } from './village-architecture-horizon.js';
import { sheet, mesh, grid, rgb, plain } from './gfx.js';
import { lerp, rng, TAU } from './course.js';

const climate = [0, 1, 2, 0, 1, 0, 2, 0];
// The panorama stays on a sphere so the horizon follows the orbiting lens.
// Sample the same sky as the far buildings, including at the back seam.
export function makeSky(scene, image, theme) {
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    side: T.BackSide,
    fog: false,
    uniforms: {
      image: { value: image },
      zenith: { value: rgb([0x142766, 0x564776, 0x1a66c7, 0x1b205b, 0x2a80d9, 0x6b5173, 0x1b96cc, 0x1748ad][theme]) },
      horizon: { value: [0.47, 0.51, 0.38, 0.517, 0.484, 0.502, 0.48, 0.508][theme] },
    },
    vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D image;uniform vec3 zenith;uniform float horizon;varying vec3 ray;
    ${samplePanorama}
    void main(){
     vec3 n=normalize(ray);
     vec2 uv=skyUv(n,horizon);
     vec3 skyCol=texture2D(image,clamp(uv,vec2(.003),vec2(.997))).rgb;
     gl_FragColor=vec4(mix(skyCol,zenith,smoothstep(.964,1.28,uv.y)),1.);
    }`,
  });
  const sky = mesh(scene, new T.SphereGeometry(351, 48, 24), mat);
  sky.frustumCulled = false;
  sky.renderOrder = 120;
  return sky;
}

// The sunlight, soft eave contact and windows are baked into the ground
// once per town. No per-frame shadow pass or dynamic point lights.
export function snowfield(scene, v, lean) {
  const span = 208,
    theme = climate[v.theme];
  const n = lean ? 1024 : 1792;
  const rand = rng(93066);
  const coat = sheet(n, n, (g) => {
    g.scale(n / span, n / span);
    g.translate(span / 2, span / 2);
    g.fillStyle = ['#c3cef0', '#f0e2ed', '#dfedf6'][theme];
    g.fillRect(-104, -104, 208, 208);
    // Powder accumulates along the curbs, leaving bits of glowing blue
    // cobblestone and the small tracks of wandering penguins underneath.
    const mx = v.bounds.maxX,
      mz = v.bounds.maxZ;
    for (let i = 0; i < 2900; i++) {
      const x = (rand() * 2 - 1) * mx,
        z = (rand() * 2 - 1) * mz;
      const r = rand() * 1.9 + 0.25;
      g.fillStyle = rand() < 0.5 ? '#a9b9e71c' : '#ffffff1e';
      g.beginPath();
      g.ellipse(x, z, r, r * (0.36 + 0.56 * rand()), rand() * 5, 0, TAU);
      g.fill();
    }
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * 15;
      g.beginPath();
      for (let s = -85; s <= 85; s += 0.5) g.lineTo(x + 2.4 * Math.sin(s * 0.055 + j * 0.7), s);
      g.strokeStyle = '#7087ad26';
      g.lineWidth = 2.5;
      g.stroke();
      g.strokeStyle = '#fff6';
      g.lineWidth = 0.13;
      g.setLineDash([0.66, 0.36]);
      g.stroke();
      g.setLineDash([]);
    }
    for (let i = 0; i < 4500; i++) {
      const x = (rand() * 2 - 1) * mx,
        z = (rand() * 2 - 1) * mz;
      const m = 0.2 + 0.65 * rand(),
        d = 0.18 + 0.25 * rand();
      g.fillStyle = '#51578514';
      g.fillRect(x, z, m, d);
      g.fillStyle = '#ffffff42';
      g.fillRect(x, z + d, m, 0.09);
    }
    const shadow = ['#26317368', '#5944784f', '#17569554'][theme];
    g.fillStyle = shadow;
    for (const h of v.houses) {
      const x = h.x - h.w / 2,
        z = h.z - h.d / 2,
        delta = h.eave - v.ground(h.x, h.z);
      const dx = delta * 0.69,
        dz = -delta * 0.38;
      g.beginPath();
      g.moveTo(x, z);
      g.lineTo(x + dx, z + dz);
      g.lineTo(x + h.w + dx, z + dz);
      g.lineTo(x + h.w + dx, z + h.d + dz);
      g.lineTo(x + h.w, z + h.d);
      g.lineTo(x, z + h.d);
      g.fill();
    }
    for (const h of v.houses) {
      const x = h.x - h.w / 2,
        z = h.z - h.d / 2;
      for (let k = 6; k > 0; k--) {
        g.fillStyle = '#08215d10';
        const r = k * 0.24;
        g.beginPath();
        if (g.roundRect) g.roundRect(x - r, z - r, h.w + 2 * r, h.d + 2 * r, r * 1.35);
        else g.rect(x - r, z - r, h.w + 2 * r, h.d + 2 * r);
        g.fill();
      }
      if (theme !== 2) {
        for (const side of [-1, 1]) {
          const lightZ = h.z + (side * h.d) / 2;
          const grad = g.createRadialGradient(h.x, lightZ, 0, h.x, lightZ, 3.66);
          grad.addColorStop(0, theme === 0 ? '#ffcc89aa' : '#fff0ac66');
          grad.addColorStop(1, '#ff9b3700');
          g.fillStyle = grad;
          g.fillRect(h.x - 4, lightZ - 4, 8, 8);
        }
      }
    }
    g.resetTransform();
    const img = g.getImageData(0, 0, n, n),
      data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const change = (rand() + rand() - 1) * 16;
      data[i] += change;
      data[i + 1] += change;
      data[i + 2] += change;
    }
    g.putImageData(img, 0, 0);
  });
  coat.anisotropy = lean ? 2 : 4;
  const ground = grid(
    84,
    84,
    (u, w) => {
      const x = (u - 0.5) * span,
        z = (w - 0.5) * span;
      return [x, bankHeight(v, x, z), z, u, 1 - w];
    },
    true,
  );
  const m = mesh(scene, ground, plain(0xffffff, { map: coat }));
  m.renderOrder = -1;
  return m;
}

// Build the non-interactive skyline, tree line and far silhouettes as
// vertex-coloured meshes. A shape costs no additional draw call.
class Shapes {
  pos = [];
  col = [];
  idx = [];
  v(x, y, z, c, l) {
    const n = this.pos.length / 3;
    this.pos.push(x, y, z);
    this.col.push(c.r * l, c.g * l, c.b * l);
    return n;
  }
  ring(x, y, z, bottom, top, height, color, n = 10, ruffle = 0, phase = 0) {
    const c = new T.Color(color);
    let a, b;
    for (let i = 0; i <= n; i++) {
      const f = (i / n) * TAU,
        dx = Math.cos(f),
        dz = Math.sin(f);
      const s = 1 + ruffle * (0.46 * Math.sin(f * 5 + phase) + 0.54 * Math.sin(f * 3 + phase * 0.72));
      const l = 0.68 + 0.37 * Math.max(-0.83 * dx + 0.54 * dz, 0) + 0.04 * Math.sin(f * 5);
      const a0 = this.v(
        x + dx * bottom * s,
        y + ruffle * (Math.sin(f * 3 + phase) * 0.63 + 0.15),
        z + dz * bottom * s,
        c,
        l * 0.88,
      );
      const b0 = this.v(x + dx * top, y + height, z + dz * top, c, l * 1.13);
      if (i) this.idx.push(a, a0, b, b, a0, b0);
      a = a0;
      b = b0;
    }
  }
  bar(a, b, r, color) {
    const c = new T.Color(color);
    const v = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = new T.Vector3(v.z, 0, -v.x);
    if (u.length() < 0.01) u.set(1, 0, 0);
    u.normalize().multiplyScalar(r);
    const w = new T.Vector3().crossVectors(v, u);
    let first, prev;
    for (let i = 0; i < 4; i++) {
      const q = [u, w, u, w][i],
        m = i < 2 ? 1 : -1;
      const j = this.pos.length / 3;
      for (const p of [a, b]) this.v(p[0] + q.x * m, p[1] + q.y * m, p[2] + q.z * m, c, i === 1 ? 1.2 : 0.78);
      if (i === 0) first = j;
      else this.idx.push(prev, j, prev + 1, j, j + 1, prev + 1);
      if (i === 3) this.idx.push(j, first, j + 1, first, first + 1, j + 1);
      prev = j;
    }
  }
}
function pine(a, x, y, z, h, rng, theme, detail) {
  const green = [0x194964, 0x38627b, 0x216364][theme];
  const white = [0xc6d3ff, 0xf9eafa, 0xf3fcff][theme];
  const layers = detail ? 5 : 3,
    n = detail ? 11 : 7;
  a.ring(x, y, z, h * 0.05, h * 0.038, 0.42 * h, 0x63504f, 6);
  for (let i = 0; i < layers; i++) {
    const k = i / layers;
    const t = y + h * (0.12 + 0.72 * k),
      r = h * (0.305 - 0.22 * k),
      p = rng() * 7;
    const rise = h * (0.43 - 0.15 * k);
    a.ring(x, t, z, r, r * 0.04, rise, green, n, 0.14, p);
    a.ring(x, t + h * 0.061, z, r * 0.92, 0.019, rise * 0.91, white, n, 0.17, p);
  }
}
function lanternRope(a, x1, z1, x2, z2, v) {
  const warm = [0xff8544, 0xffc159, 0xff5757];
  let prev;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10,
      x = lerp(x1, x2, t),
      z = lerp(z1, z2, t);
    const y = v.ground(x, z) + 1.4 - Math.sin(t * Math.PI) * 0.42;
    const point = [x, y, z];
    if (i === 0 || i === 10) {
      a.ring(x, y - 2, z, 0.11, 0.095, 2.37, 0x74484b, 6);
      a.ring(x, y + 0.32, z, 0.22, 0, 0.085, 0xdaf7ff, 7);
    }
    if (prev) a.bar(prev, point, 0.036, 0x785049);
    if (i % 2 === 1) a.ring(x, y - 0.18, z, 0.09, 0.065, 0.18, warm[(i + v.theme) % 3], 6);
    prev = point;
  }
}
export function skyline(scene, v, lean, sky) {
  const a = new Shapes(),
    r = rng(1742 + v.theme);
  const { maxX: mx, maxZ: mz } = v.bounds;
  for (let i = 0; i < 4; i++) {
    const flip = i % 2 ? 1 : -1,
      zside = i > 1,
      rad = zside ? mz : mx,
      along = zside ? mx : mz;
    const here = (offset, t) => (zside ? [t, (rad + offset) * flip] : [(rad + offset) * flip, t]);
    for (let j = 0; j < 12; j++) {
      const [x, z] = here(0.22, (j / 6 - 1) * along);
      const [u, w] = here(0.22, ((j + 1) / 6 - 1) * along);
      lanternRope(a, x, z, u, w, v);
    }
    for (let j = 0; j < 30; j++) {
      if (climate[v.theme] === 2 && (i === 2 || i === 0)) continue;
      const [x, z] = here(3 + r() * 11, (j * 0.067 - 1) * along + r() * 4.7);
      const h = 5 + r() ** 2 * 11;
      pine(a, x, v.ground(x, z) - 1, z, h, r, climate[v.theme], !lean && j % 3 === 0);
    }
  }
  distantTown(scene, v, lean, sky, a);
}
