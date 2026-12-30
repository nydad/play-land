import { animateWrists } from './visor.js';
import { paintShade } from './draft.js';
import { paintGhost } from './ghost.js';
import * as T from 'three';
import { Landscape, TERRAIN_FILES } from './landscape.js';
import { regions } from './regions.js';
import { PILOT_FILES, QUARTER_FILES, drawPilot } from './pilot-canvas.js';
import { project } from './lens.js';
import { clamp, lerp, smooth } from '../math.js';
import { drawGate, exitRing, Plume } from './effects.js';

export const softFiles = (theme, kit) => [regions[theme].file, PILOT_FILES[kit], QUARTER_FILES[kit], ...TERRAIN_FILES];
const surface = (w, h) => {
  const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const blend = (a, b, t) => a + (b - a) * clamp(t);
const at = (rgb, i) => (i === 0 ? rgb.x : i === 1 ? rgb.y : rgb.z);
const material = ['rocks', 'flora', 'river', 'town'];

// Bake the same sun field, palettes and terrain normals as the GPU path into
// the vertex stream once. No >1 MB allocations or mesh generation in flight.
function bake(w, b, kind, uni, target) {
  const { attributes: a } = b.geometry;
  const xyz = a.position.array,
    bits = a.bits.array,
    n = a.normal?.array;
  const { sun, sunlight, haze, cliffColor, soilColor, sandColor, snowColor, deepColor, shallows, params } = uni;
  const { data, width, height } = uni.shadowField.image;
  const theme = w.theme;
  const ambient = theme === 3 ? [0.55, 0.48, 0.75] : theme === 1 ? [0.57, 0.44, 0.51] : [0.42, 0.56, 0.715];
  const direct =
    theme === 3
      ? [0.99, 0.64, 0.49]
      : theme === 7
        ? [0.29, 0.49, 0.51]
        : [0.87 * sunlight.x, 0.74 * sunlight.y, 0.55 * sunlight.z];
  const cliff = theme === 7 ? [0.64, 1.23, 1.32] : [1, 0.98, 1];
  let facing = 0.9;
  for (let i = 0; i < b.vertices; i++) {
    const pos = i * 3,
      o = i * 9,
      j = i * 4;
    const x = (target[o] = xyz[pos]),
      y = (target[o + 1] = xyz[pos + 1]),
      z = (target[o + 2] = xyz[pos + 2]);
    const d = (y - z * w.grade - w.drop) * params.z;
    const col = Math.floor(x - sun.x * d + width * 0.5 + 0.5),
      row = Math.floor((-z + sun.z * d + 400) * 0.5 + 0.5);
    const sunLit =
      col < 2 || row < 2 || col >= width || row >= height
        ? 1
        : clamp((d + 37 - (data[col + row * width] * 320) / 255) * 0.118);
    const l = bits[j],
      k = bits[j + 1],
      h = bits[j + 2],
      v = bits[j + 3];
    let u,
      uv,
      tile = 0;
    if (kind === 0) {
      let nx = n[pos],
        ny = n[pos + 1],
        nz = n[pos + 2];
      if ((v < 0.5 && ny < -0.25) || ny < -0.81 || (v > 0.5 && nz < -0.54)) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const low = smooth((Math.abs(ny) - 0.32) / 0.57) * (1 - 0.91 * v);
      const strata =
        theme === 1 ? Math.sin((y + 0.094 * x - 0.06 * z) * 0.404) : Math.sin(z * 0.063 + x * 0.13 + y * 0.051);
      const bank = clamp((13 - k) / 12) * (1 - v);
      const ice =
        theme === 4
          ? smooth((low * 0.96 + clamp(h / 180) * 0.4 - 0.15) * 2.5)
          : theme === 7
            ? smooth((low * 0.8 + clamp(h / 201) * 0.2 - 0.193) * 1.89)
            : theme === 0
              ? smooth((clamp((h - 66) / 117) * 0.7 + low * 0.58 - 0.72) * 2.65)
              : 0;
      const moss = low * clamp((l + 13) / 28) * clamp((51 - l) / 33);
      const slope = (0.16 + 0.97 * Math.max(0, nx * sun.x + ny * sun.y + nz * sun.z)) * sunLit;
      for (let c = 0; c < 3; c++) {
        const earth = blend(at(soilColor, c), at(sandColor, c), 0.535 + 0.23 * strata);
        let wall = at(cliffColor, c) * cliff[c] * (0.98 + 0.105 * strata);
        if (theme === 1) wall = blend(wall, at(sandColor, c), 0.29 + strata * 0.27);
        let base = blend(wall, earth, low * 0.93);
        if (theme === 0) base = blend(base, c === 0 ? 0.11 : c === 1 ? 0.28 : 0.16, moss * 0.66);
        base = blend(base, at(sandColor, c), bank * (theme === 5 ? 1 : 0.45));
        base = blend(base, at(snowColor, c), ice);
        const light = ambient[c] * (0.86 + 0.2 * ny) + direct[c] * slope;
        const extra = theme === 7 ? [0.04, 0.17, 0.24][c] : theme === 4 ? 0.112 * ice : 0.036 * sunLit;
        target[o + 5 + c] = Math.min(249, (base * light + extra) * (theme === 7 ? 214 : theme === 4 ? 232 : 230));
      }
      // Continuous coordinates even when the ground turns into a cliff.
      // Signed vertex normals affect light and tint but never break the UVs.
      u = (z + 0.27 * x) * 0.036;
      uv = (y + 0.83 * x + z * 0.08) * (theme === 1 ? 0.051 : 0.032);
      tile = low > 0.52 && theme !== 1 && theme !== 7 ? 1 : 0;
    } else if (kind === 1) {
      u = l;
      uv = k;
      const occlusion = (0.58 + 0.69 * h) * v;
      for (let c = 0; c < 3; c++) {
        target[o + 5 + c] = 255 * occlusion * (ambient[c] + direct[c] * (0.32 + sunLit * 0.68));
      }
    } else if (kind === 2) {
      const ed = smooth(1 - (k - Math.abs(l)) / 7.5);
      const turbulence = 0.06 * Math.sin(x * 0.33 - z * 0.097) + 0.12 * Math.sin(z * 0.21 + x * 0.39);
      for (let c = 0; c < 3; c++) {
        const tint = blend(at(deepColor, c), at(shallows, c), 0.53 + turbulence + ed * 0.25);
        const water = blend(tint, [0.82, 1, 1][c], ed * 0.59 + 0.14);
        target[o + 5 + c] = 255 * water * (1 - (1 - sunLit) * [0.51, 0.31, 0.2][c]);
      }
      u = x * 0.11 + z * 0.009;
      uv = z * 0.054;
    } else {
      tile = Math.round(h);
      u = l;
      uv = k;
      if (i % 4 === 0 && pos + 8 < xyz.length) {
        const dx = xyz[pos + 3] - x,
          dy = xyz[pos + 4] - y,
          dz = xyz[pos + 5] - z;
        const ex = xyz[pos + 6] - x,
          ey = xyz[pos + 7] - y,
          ez = xyz[pos + 8] - z;
        const nx = dy * ez - dz * ey,
          ny = dz * ex - dx * ez,
          nz = dx * ey - dy * ex;
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const dir = ny < -0.75 * len || nz < -0.52 * len ? -1 : 1;
        facing = Math.max(0.11, (dir * (nx * sun.x + ny * sun.y + nz * sun.z)) / len);
      }
      for (let c = 0; c < 3; c++) {
        const value = (v >> ((2 - c) * 8)) & 255;
        const gain = ambient[c] + direct[c] * (0.26 + sunLit * (0.25 + 0.86 * facing));
        target[o + 5 + c] = tile > 15 ? [177, 221, 252][c] : value * (tile === 0 ? Math.max(0.9, gain) : gain);
      }
    }
    target[o + 3] = u;
    target[o + 4] = uv;
    target[o + 8] = tile;
  }
}

export class SoftScene {
  static async create(canvas, w, kit, assets, progress) {
    const bytes = Uint8Array.from(atob(__WASM__), (c) => c.charCodeAt(0));
    const { instance } = await WebAssembly.instantiate(bytes);
    const view = new SoftScene();
    view.init(canvas, w, kit, assets, progress, instance.exports);
    return view;
  }
  init(canvas, w, kit, assets, progress, api) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false, desynchronized: true });
    this.layer = surface(1, 1);
    this.ctx = this.layer.getContext('2d');
    this.world = w;
    this.kit = kit;
    this.wrists = { left: {}, right: {} };
    this.assets = assets;
    this.sky = assets[regions[w.theme].file];
    this.plume = new Plume();
    this.api = api;
    const scene = new T.Scene();
    const land = new Landscape(scene, w, assets, 3);
    const uniforms = Object.fromEntries(Object.entries(land.paint.uniforms).map(([k, row]) => [k, row.value]));
    this.haze = uniforms.haze;
    this.skyColor = '#' + regions[w.theme].zenith.toString(16).padStart(6, '0');
    this.hazeColor =
      '#' +
      [uniforms.haze.x, uniforms.haze.y, uniforms.haze.z]
        .map((k) =>
          Math.round(k * 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
    this.gates = w.gates.concat(exitRing(w));
    progress(0.68);
    let cursor = api.base();
    const alloc = (bytes) => {
      const p = cursor;
      cursor += (bytes + 15) & ~15;
      return p;
    };
    const batches = (this.batches = []);
    let n = 0;
    for (let kind = 0; kind < material.length; kind++) {
      const b = land[material[kind]];
      if (!b.geometry) continue;
      n = Math.max(n, b.vertices);
      batches.push({
        ranges: b.ranges,
        kind,
        v: alloc(36 * b.vertices),
        ids: alloc(4 * b.count),
        batch: b,
      });
    }
    this.points = alloc(n * api.point_size());
    const mips = [];
    for (let i = 0; i < TERRAIN_FILES.length; i++) {
      for (let level = 0; level <= 4; level++) {
        const size = (i === 1 ? 512 : 1024) >> level;
        mips.push({ i, level, size, id: alloc(size * size * 4) });
      }
    }
    this.eye = alloc(18 * 4);
    this.color = cursor;
    this.grow(cursor);
    for (const q of batches) {
      const b = q.batch;
      bake(w, b, q.kind, uniforms, new Float32Array(api.memory.buffer, q.v, b.vertices * 9));
      new Uint32Array(api.memory.buffer, q.ids, b.count).set(b.geometry.index.array);
      q.batch = null;
    }
    land.dispose();
    const scratch = surface(1024, 1024);
    const out = scratch.getContext('2d', { willReadFrequently: true });
    out.globalCompositeOperation = 'copy';
    out.imageSmoothingQuality = 'high';
    for (const { i, level, size, id } of mips) {
      const img = assets[TERRAIN_FILES[i]];
      out.drawImage(img, 0, 0, size, size);
      new Uint8Array(api.memory.buffer, id, size * size * 4).set(out.getImageData(0, 0, size, size).data);
      api.texture(i, level, id, size);
    }
    for (const file of TERRAIN_FILES) {
      assets[file].close?.();
      delete assets[file];
    }
    scratch.width = 1;
    progress(0.9);
  }
  grow(bytes) {
    const m = this.api.memory;
    if (m.buffer.byteLength < bytes) m.grow(Math.ceil((bytes - m.buffer.byteLength) / 65536));
  }
  resize(w, h, level, touch) {
    this.touch = touch;
    this.level = level;
    if (this.w === w && this.h === h) return;
    this.w = this.canvas.width = this.layer.width = w;
    this.h = this.canvas.height = this.layer.height = h;
    this.z = this.color + w * h * 4;
    this.grow(this.color + w * h * 8);
    const mem = this.api.memory.buffer;
    this.view = new Float32Array(mem, this.eye, 18);
    this.depth = new Float32Array(mem, this.z, w * h);
    this.frame = new ImageData(new Uint8ClampedArray(mem, this.color, w * h * 4), w, h);
  }
  backdrop(f) {
    const c = f.cam,
      w = this.w,
      h = this.h,
      g = this.g;
    const length = h * c.focal;
    const sw = length * Math.PI * 0.97,
      sh = length / 0.785;
    const t = regions[this.world.theme].horizon + 0.041 * clamp(f.me.s / this.world.length);
    const nx = sw * (0.5 + c.yaw / Math.PI),
      ny = sh * (1 - t - 0.785 * c.pitch);
    const y = h * 0.5 - ny;
    g.save();
    g.fillStyle = this.skyColor;
    g.fillRect(0, 0, w, h);
    g.translate(w * 0.5, h * 0.5);
    g.rotate(-c.bank);
    g.drawImage(this.sky, -nx, -ny, sw + 0.25, sh);
    g.scale(-1, 1);
    if (nx < w * 0.71) g.drawImage(this.sky, nx, -ny, sw, sh);
    if (sw - nx < w * 0.71) g.drawImage(this.sky, nx - 2 * sw, -ny, sw + 0.5, sh);
    g.scale(-1, 1);
    const mist = g.createLinearGradient(0, sh * 0.64 - ny, 0, sh - ny);
    mist.addColorStop(0, this.hazeColor + '00');
    mist.addColorStop(1, this.hazeColor);
    g.fillStyle = mist;
    g.fillRect(-2 * w, sh * 0.64 - ny, 4 * w, sh + 2 * h);
    if (y > -h * 0.5) {
      const top = g.createLinearGradient(0, -ny, 0, 0.157 * sh - ny);
      top.addColorStop(0, this.skyColor);
      top.addColorStop(1, this.skyColor + '00');
      g.fillStyle = top;
      g.fillRect(-w, -ny - 1, w * 2, sh * 0.16);
    }
    g.restore();
  }
  draw(f) {
    const w = this.w,
      h = this.h,
      g = this.g,
      api = this.api,
      c = f.cam;
    const far = [690, 590, 505, 422, 365][this.level],
      fog = this.haze,
      s = f.me.s;
    this.view.set([
      c.x,
      c.y,
      c.z,
      c.rx,
      c.ry,
      c.rz,
      c.ux,
      c.uy,
      c.uz,
      c.fx,
      c.fy,
      c.fz,
      h * c.focal,
      far,
      f.time,
      255 * fog.x,
      255 * fog.y,
      255 * fog.z,
    ]);
    api.begin(this.color, this.z, w, h, this.eye);
    for (const q of this.batches) {
      const r = q.ranges;
      const end = s + far * (q.kind === 1 ? 0.69 : 1);
      let a = 0,
        b = r.length - 1;
      while (a < b && r[a + 1].s < s - 60) a++;
      while (b > a && r[b].s > end) b--;
      api.render(q.v, this.points, q.ids + 4 * r[a].start, r[b].end - r[a].start, q.kind);
    }
    this.ctx.putImageData(this.frame, 0, 0);
    this.backdrop(f);
    g.drawImage(this.layer, 0, 0);
    paintShade(g, w, h, f, this.depth);
    this.plume.emit(f);
    for (let i = Math.min(f.next + 3, this.gates.length - 1); i >= f.next; i--) {
      const ring = this.gates[i];
      this.marker(f, ring, i - f.next);
      if (ring.low) this.marker(f, ring.low, i - f.next);
    }
    paintGhost(g, w, h, f, this.depth);
    this.plume.ribbons(g, w, h, f);
    if (!f.pilot.head) {
      const p = f.pilot,
        a = project(c, p.x, p.y, p.z, w, h);
      drawPilot(g, this.assets, f.me, this.kit, a.x, a.y, (2.05 * h * c.focal) / a.d, p.theta, f.time, f);
    }
    this.plume.air(g, w, h, f, this.level);
    if (c.first && this.assets.leftHand) this.gloves(g, f, w, h);
  }
  gloves(g, f, w, h) {
    const pair = this.wrists;
    animateWrists(f, pair);
    const tall = w <= h * 0.8;
    const wide = this.touch && w >= h * 1.4;
    const tablet = this.touch && !wide;
    const size = tall
      ? Math.min(w * 0.26, h * 0.18)
      : wide
        ? Math.min(h * 0.29, w * 0.17)
        : tablet
          ? Math.min(w * 0.19, h * 0.17)
          : h * 0.22;
    const x = tall
      ? Math.max(-w * 0.05, -h * 0.038)
      : wide
        ? w * 0.23
        : tablet
          ? Math.max(-w * 0.04, -h * 0.035)
          : -h * 0.038;
    const y = h * (tall ? 0.56 : wide ? 0.74 : tablet ? 0.45 : 0.525);
    for (let i = 0; i < 2; i++) {
      const arm = i ? pair.right : pair.left;
      g.save();
      if (i) {
        g.translate(w, 0);
        g.scale(-1, 1);
      }
      g.translate(x + (0.42 + arm.x * 0.01) * size, y + (0.74 + arm.y * 0.01) * size);
      g.rotate((arm.angle * Math.PI) / 180);
      g.scale(size / 300, (size / 300) * arm.reach);
      g.drawImage(i ? this.assets.rightHand : this.assets.leftHand, -129, -225, 339, 738);
      g.restore();
    }
  }
  marker(f, q, step) {
    const a = project(f.cam, q.x, q.y, -q.s, this.w, this.h);
    if (a.d < 0.45 || a.d > 562) return;
    const z = this.depth[Math.floor(a.x) + Math.floor(a.y) * this.w];
    if (z && a.d - 2 > 1 / z && a.x >= 0 && a.x < this.w && a.y >= 0 && a.y < this.h && a.d > 40) return;
    drawGate(this.g, this.w, this.h, f, q, step);
  }
  dispose() {
    for (const a of Object.values(this.assets)) a.close?.();
    this.layer.width = 1;
    this.depth = this.view = this.frame = this.api = null;
    this.canvas.width = 1;
  }
}
