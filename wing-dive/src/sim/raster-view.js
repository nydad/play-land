import { Spindrift, colors } from './spindrift.js';
import { buildBridges, uploadBridges } from './bridge-art.js';
import { guideAt, smokeBank, smokePoints } from './formation.js';
import { CanvasAviator } from './aviator-canvas.js';
import { TileMesh, buildTerrain, visible, distance } from './mesh.js';
import { uploadFeatures, uploadTerrain } from './soft-atlas.js';
import { project } from '../flight/spatial.js';
import { clamp, smooth } from '../math.js';

function color(n) {
  return '#' + n.toString(16).padStart(6, '0');
}
const surface = (w, h) =>
  typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });

export async function startCpu() {
  const bytes = Uint8Array.from(atob(__WASM__), (x) => x.charCodeAt(0));
  const { instance } = await WebAssembly.instantiate(bytes);
  return instance.exports;
}

export class RasterView {
  constructor(canvas, api) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false, desynchronized: true });
    this.layer = surface(1, 1);
    this.ctx = this.layer.getContext('2d');
    this.api = api;
    this.point = {};
    this.projected = {};
    this.items = [];
    this.mem = api.memory;
  }
  init(data, kit, assets) {
    const { api } = this;
    const { info, world, shade, maps } = data;
    this.info = info;
    this.world = world;
    this.pilot = new CanvasAviator(kit, assets);
    this.leader = new CanvasAviator(1, assets);
    this.lead = {};
    this.smoke = smokeBank();
    this.drift = new Spindrift(info.id);
    this.fleck = color(colors[info.id]);
    const tile = (this.puff = surface(32, 32)),
      puffCtx = tile.getContext('2d');
    const sp = puffCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
    sp.addColorStop(0, '#ffde6b');
    sp.addColorStop(0.55, '#ff913183');
    sp.addColorStop(1, '#ff481000');
    puffCtx.fillStyle = sp;
    puffCtx.fillRect(0, 0, 32, 32);
    this.sky = data.sky;
    this.skyColor = color(info.zenith);
    this.mist = color(info.haze);
    this.horizon = [0.492, 0.418, 0.441, 0.585, 0.545, 0.57, 0.401, 0.503][info.id];
    this.lights = info.sun;
    this.tint = info.id === 7 ? '#c3e2ff' : '#f9f5ff';
    let cursor = api.base();
    const alloc = (n) => {
      const start = cursor;
      cursor += (n + 15) & ~15;
      if (cursor > api.memory.buffer.byteLength)
        api.memory.grow(Math.ceil((cursor - api.memory.buffer.byteLength) / 65536));
      return start;
    };
    const mesh = data.mesh || buildTerrain(world.relief, shade);
    const bridges = buildBridges(data);
    uploadTerrain(api, alloc, mesh, data.photo, info, world.water, this);
    this.tiles = new TileMesh(mesh.patches, mesh.xyz, { orderOnly: true });
    this.objects = uploadFeatures(api, alloc, data.features);
    this.bridges = uploadBridges(api, alloc, bridges);
    const scratch = surface(1024, 1024);
    const ctx = scratch.getContext('2d', { willReadFrequently: true });
    ctx.globalCompositeOperation = 'copy';
    ctx.imageSmoothingQuality = 'high';
    let t = 0;
    for (const idx of [0, 1, 4, 5, 3]) {
      const image = maps[idx];
      for (let level = 0; level <= 6; level++) {
        const size = 1024 >> level;
        ctx.drawImage(image, 0, 0, size, size);
        const p = alloc(size * size * 4);
        new Uint8Array(api.memory.buffer, p, size * size * 4).set(ctx.getImageData(0, 0, size, size).data);
        api.texture(t, level, p, size);
      }
      t++;
    }
    scratch.width = scratch.height = 1;
    this.eye = alloc(18 * 4);
    this.color = cursor;
    this.w = this.h = 0;
  }
  resize(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = this.canvas.width = this.layer.width = w;
    this.h = this.canvas.height = this.layer.height = h;
    this.depth = this.color + w * h * 4;
    const limit = this.depth + w * h * 4;
    const { mem } = this;
    if (limit > mem.buffer.byteLength) mem.grow(Math.ceil((limit - mem.buffer.byteLength) / 65536));
    this.view = new Float32Array(mem.buffer, this.eye, 18);
    this.z = new Float32Array(mem.buffer, this.depth, w * h);
    this.frame = new ImageData(new Uint8ClampedArray(mem.buffer, this.color, w * h * 4), w, h);
  }
  backdrop(c, f) {
    const w = this.w,
      h = this.h,
      g = this.g;
    const L = c.focal * h;
    const id = this.info.id;
    const pitch = clamp(c.pitch, -1.3, 1.3);
    const urban = id === 3 || id === 5;
    const k = urban ? 1.6 : id === 2 ? 1.19 : 1.045;
    const scale = 1 / Math.max(0.78, Math.cos(pitch));
    const sw = Math.PI * L * scale,
      sh = (L / k) * scale;
    const t = this.horizon + (0.055 * (f.y - this.world.lz.y)) / this.world.site.drop;
    const angle = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw));
    const x = sw * (0.5 + angle / Math.PI);
    const y = sh * (1 - t - k * pitch);
    g.fillStyle = c.pitch < -0.5 ? this.mist : this.skyColor;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.rotate(-c.bank);
    g.drawImage(this.sky, -x, -y, sw + 0.5, sh);
    g.scale(-1, 1);
    if (x < Math.max(w, h)) g.drawImage(this.sky, x, -y, sw + 0.75, sh);
    if (sw - x < Math.max(w, h)) g.drawImage(this.sky, x - sw * 2, -y, sw + 0.75, sh);
    g.scale(-1, 1);
    const fade = g.createLinearGradient(0, sh * 0.57 - y, 0, sh * 0.969 - y);
    fade.addColorStop(0, this.mist + '00');
    fade.addColorStop(1, this.mist);
    g.fillStyle = fade;
    g.fillRect(-2 * w, sh * 0.57 - y, w * 4, h * 3 + sh);
    if (y < 0.75 * h) {
      const top = g.createLinearGradient(0, -y, 0, sh * 0.152 - y);
      top.addColorStop(0, this.skyColor);
      top.addColorStop(1, this.skyColor + '00');
      g.fillStyle = top;
      g.fillRect(-w, -y - 1, w * 2, sh * 0.154);
    }
    g.restore();
  }
  drawObjects(objects, c, near = 0, far = Infinity) {
    const { api } = this;
    for (const o of objects) {
      const x = o.x - c.x,
        y = o.y - c.y,
        z = o.z - c.z;
      const d = distance(o, x, y, z);
      if (d < near || d >= far || d > o.limit || !visible(o, c, x, y, z, 0)) continue;
      // Use only depth already written this frame. Expand the horizontal bounds
      // to a square and pad for conversion to the rasterizer float coordinates.
      if (d > 90 && api.occluded(o.x, o.y, o.z, Math.max(o.rx, o.rz) + 0.06, o.ry + 0.06)) continue;
      api.render(o.v, o.scratch, o.ii, o.elements, o.material);
    }
  }
  draw(f, c, w, h, t, first, guide) {
    this.resize(w, h);
    const { g, api, view, tiles, info } = this;
    view[0] = c.x;
    view[1] = c.y;
    view[2] = c.z;
    view[3] = c.rx;
    view[4] = c.ry;
    view[5] = c.rz;
    view[6] = c.ux;
    view[7] = c.uy;
    view[8] = c.uz;
    view[9] = c.fx;
    view[10] = c.fy;
    view[11] = c.fz;
    view[12] = h * c.focal;
    view[13] = 6150;
    view[14] = t;
    view[15] = info.haze >>> 16;
    view[16] = (info.haze >> 8) & 255;
    view[17] = info.haze & 255;
    tiles.refresh(c);
    api.begin(this.color, this.depth, w, h, this.eye);
    // Populate depth with a nearby span before shading the terrain it hides.
    this.drawObjects(this.bridges, c, 0, 125);
    for (const tile of tiles.order) {
      if (!tile.mask) continue;
      const id = this.indices[tile.key];
      api.relief(tile.v, this.scratch, id.addr, id.n, id.spans, tile.mask);
    }
    this.drawObjects(this.bridges, c, 125);
    this.drawObjects(this.objects, c);
    this.backdrop(c, f);
    this.ctx.putImageData(this.frame, 0, 0);
    g.drawImage(this.layer, 0, 0);
    this.paintLanding(f, c);
    this.drawDrift(f, c, t);
    const lead = guideAt(this.track || this.world.guide, f, guide, this.lead);
    if (lead) this.drawLeader(lead, c, t);
    this.pilot.draw(g, f, c, w, h, t, first);
  }
  drawDrift(f, c, t) {
    const { g, h, w, z, drift } = this;
    const n = drift.sample(f, c, t, h, w),
      p = drift.points;
    if (!n) return;
    g.save();
    g.strokeStyle = this.fleck;
    g.lineCap = 'round';
    for (let i = 0; i < n; i += 7) {
      const x = p[i],
        y = p[i + 1];
      if (z[(y | 0) * w + (x | 0)] * p[i + 2] > 1.001) continue;
      const u = p[i + 3] * 0.37,
        v = p[i + 4] * 0.37;
      g.globalAlpha = p[i + 6] * 0.58;
      g.lineWidth = p[i + 5];
      g.beginPath();
      g.moveTo(x - u, y - v);
      g.lineTo(x + u, y + v);
      g.stroke();
    }
    g.restore();
  }
  projectVisible(point, c) {
    const p = project(c, point.x, point.y, point.z, this.w, this.h, this.projected);
    if (p.d < 1 || p.x < 0 || p.x >= this.w || p.y < 0 || p.y >= this.h) return false;
    const depth = this.z[(p.y | 0) * this.w + (p.x | 0)];
    return depth <= 0 || depth * p.d <= 1.001;
  }
  drawLeader(lead, c, t) {
    const { g, w, h } = this,
      p = this.projected;
    const count = smokePoints(this.track || this.world.guide, lead, this.smoke);
    for (let i = count - 1; i >= 0; i--) {
      const dot = this.smoke[i];
      if (!this.projectVisible(dot, c)) continue;
      const size = (dot.size * h * c.focal) / p.d;
      g.globalAlpha = dot.alpha * smooth((p.d - 2) / 6);
      g.drawImage(this.puff, p.x - size, p.y - size, 2 * size, 2 * size);
    }
    if (this.projectVisible(lead, c)) {
      g.globalAlpha = lead.opacity;
      this.leader.draw(g, lead, c, w, h, t, false);
    }
    g.globalAlpha = 1;
  }
  paintLanding(f, c) {
    const { lz } = this.world,
      w = this.w,
      h = this.h,
      g = this.g;
    const p = project(c, lz.x, lz.y + 0.088, lz.z, w, h, this.projected);
    if (p.d < 1 || p.d > 3850 || p.x < -0.5 * w || p.x > w * 1.5 || p.y < -0.7 * h || p.y > 1.6 * h) return;
    const depth = this.z[clamp(p.y | 0, 0, h - 1) * w + clamp(p.x | 0, 0, w - 1)];
    if (depth > 0 && 1 / depth < p.d - 22) return;
    const size = (c.focal * h) / p.d;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(-c.bank);
    g.scale(size, size * clamp((c.y - lz.y) / p.d, 0.02, 1.25));
    g.fillStyle = '#ef5522';
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 9, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 20, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#fff';
    for (let k = 0; k < 4; k++) {
      g.fillRect(-1, 45, 2, 16);
      g.rotate(Math.PI * 0.5);
    }
    g.restore();
  }
  dispose() {
    this.pilot?.dispose();
    this.leader?.dispose();
    this.layer.width = 1;
    this.world = null;
  }
}
