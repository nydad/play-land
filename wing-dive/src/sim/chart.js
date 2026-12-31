// A north-up, orthographic chart in metres. The terrain never depends on the
// pilot's heading, and the recorded track is never projected onto a route.
import { clamp } from '../math.js';
import { N, SIDE } from './dem.js';
import { HOUSE } from './settlement.js';

const ink = '#0a1219';
const paper = '#f4fcf8';
const arrival = '#8debd1';
const amber = '#ff6129';
const type = 'Barlow, KR, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const tau = 2 * Math.PI;
const valid = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z);

function bounds(w, points, pilot, aspect) {
  let west = Math.min(w.exit.x, w.lz.x - w.lz.r),
    east = Math.max(w.exit.x, w.lz.x + w.lz.r);
  let south = Math.max(w.exit.z, w.lz.z + w.lz.r),
    north = Math.min(w.exit.z, w.lz.z - w.lz.r);
  function include(p) {
    if (!valid(p)) return;
    west = Math.min(west, p.x);
    east = Math.max(east, p.x);
    south = Math.max(south, p.z);
    north = Math.min(north, p.z);
  }
  if (points) for (const p of points) include(p);
  include(pilot);
  // Leave room around the two surveyed landmarks even on a long diversion.
  const height = Math.ceil(Math.max((south - north) / 0.79, (east - west) / (0.72 * aspect), 400) / 100) * 100;
  const width = height * aspect;
  const left = Math.round((west + east - width) / 2 / 20) * 20;
  const top = Math.round((south + north - height) / 2 / 20) * 20;
  return { left, top, width, height };
}

// Visit each tile once per chart, avoiding a quadtree walk at each pixel.
// Use the same diagonal as Relief.ground and allow a one-pixel border for
// finite differences. Terrain outside the survey inherits its edge height.
function survey(grid, world, box, width, height, pitch) {
  const left = box.left - 0.5 * pitch;
  const north = 0.5 * pitch - box.top;
  const rel = world.relief;
  const line = width + 2;
  if (
    !rel ||
    left < -8192 ||
    north > 12288 ||
    left + (width + 1) * pitch > 8192 ||
    north - (height + 1) * pitch < -4096
  ) {
    for (let j = 0, k = 0; j < height + 2; j++)
      for (let i = 0; i < width + 2; i++) {
        grid[k++] = world.ground(left + i * pitch, j * pitch - north);
      }
    return;
  }
  const d = rel.dem;
  for (const t of rel.leaves) {
    const x0 = Math.max(0, Math.ceil((t.x - left) / pitch));
    const x1 = Math.min(width + 2, Math.ceil((t.x + t.size - left) / pitch));
    const z0 = Math.max(0, Math.ceil((north - t.z - t.size) / pitch));
    const z1 = Math.min(height + 2, Math.ceil((north - t.z) / pitch));
    if (x0 >= x1 || z0 >= z1) continue;
    for (let j = z0; j < z1; j++) {
      const sy = (north - t.z - j * pitch) / t.step;
      const iy = Math.min(N - 1, sy | 0),
        v = sy - iy;
      const row = t.offset + iy * SIDE;
      for (let i = x0; i < x1; i++) {
        const sx = (left - t.x + i * pitch) / t.step;
        const ix = Math.min(N - 1, sx | 0),
          u = sx - ix;
        const a = row + ix;
        grid[j * line + i] =
          u + v < 1
            ? d[a] + u * (d[a + 1] - d[a]) + v * (d[a + SIDE] - d[a])
            : d[a + SIDE + 1] + (1 - u) * (d[a + SIDE] - d[a + SIDE + 1]) + (1 - v) * (d[a + 1] - d[a + SIDE + 1]);
      }
    }
  }
}

// Relief with northwest raking light. The gradient is measured in metres
// per sample, so slope shading survives a change of map scale. Suppress
// minor contours where several levels would share the same steep pixel.
function raster(ctx, world, box, width, height) {
  const data = ctx.createImageData(width, height);
  const pixels = data.data;
  const line = width + 2;
  const grid = new Float32Array(line * (height + 2));
  const pitch = box.width / width;
  const low = world.lz.y,
    climb = 1 / (world.exit.y - low),
    water = world.water;
  survey(grid, world, box, width, height, pitch);
  let offset = 0;
  const level = box.width > 6400 ? 200 : 100;
  for (let j = 0; j < height; j++) {
    let p = (j + 1) * line + 1;
    for (let i = 0; i < width; i++, p++) {
      const y = grid[p],
        w = grid[p - 1],
        e = grid[p + 1],
        n = grid[p - line],
        s = grid[p + line];
      const dx = (e - w) * 0.5,
        dz = (s - n) * 0.5;
      const rise = Math.sqrt(dx * dx + dz * dz);
      const elevation = clamp((y - low) * climb);
      const facing = (dx * 0.73 + dz * 0.51 + 0.45 * pitch) / Math.sqrt(rise * rise + pitch * pitch);
      const relief = clamp(((4 * y - n - e - s - w) * 0.23) / pitch, -0.8, 0.8);
      const hill = (facing - 0.38) * (21 + 20 * elevation) + 14 * relief;
      const nearest = Math.round(y / level);
      const distance = Math.abs(y - nearest * level);
      const major = nearest % 5 === 0;
      const contour =
        clamp(1.07 - distance / Math.max(0.03, rise * (major ? 1.23 : 0.95))) *
        clamp(rise / 2) *
        clamp((level - rise) / (0.75 * level));
      const luma = hill + contour * (major ? 87 : 47);
      let r = 12 + 43 * elevation + luma;
      let g = 32 + 52 * elevation + luma * 1.06;
      let b = 30 + 46 * elevation + luma;
      const coast = clamp(1.15 - Math.abs(y - water) / Math.max(0.35, rise * 1.05));
      if (y < water) {
        const shoal = clamp(1 - (water - y) / 64);
        r = 4 + shoal * 3;
        g = 24 + shoal * 40;
        b = 32 + shoal * 46;
      }
      const ax = (2 * i - width) / width,
        az = (2 * j - height) / height;
      const vignette = 1 - 0.31 * (ax * ax + az * az);
      pixels[offset++] = Math.max(5, (r + coast * 57) * vignette);
      pixels[offset++] = Math.max(10, (g + coast * 103) * vignette);
      pixels[offset++] = Math.max(12, (b + coast * 103) * vignette);
      pixels[offset++] = 255;
    }
  }
  return data;
}

function line(ctx, x, y, u, v) {
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
}

// Building footprints follow the live landing hazards. Mute distant
// structures, preserving the moving trace as the chart's main accent.
function buildings(ctx, box, unit, lots) {
  if (!lots?.length) return;
  ctx.beginPath();
  for (const b of lots) {
    const w = Math.max(0.4, b.w * unit),
      h = Math.max(0.4, b.d * unit);
    ctx.rect((b.x - box.left) * unit - w, (b.z - box.top) * unit - h, 2 * w, 2 * h);
  }
  ctx.fillStyle = 'rgba(172,193,184,.31)';
  ctx.fill();
}

function markings(ctx, box, width, height, unit) {
  const interval = box.width > 6400 ? 1000 : 500;
  const step = interval * unit;
  const startX = Math.ceil(box.left / interval) * step - box.left * unit;
  const startZ = Math.ceil(box.top / interval) * step - box.top * unit;
  ctx.beginPath();
  for (let i = startX; i < width; i += step) line(ctx, i, 0, i, height);
  for (let j = startZ; j < height; j += step) line(ctx, 0, j, width, j);
  ctx.strokeStyle = 'rgba(186,224,203,.16)';
  ctx.lineWidth = 0.65;
  ctx.stroke();
  ctx.beginPath();
  for (let i = startX; i < width; i += step) {
    line(ctx, i, 0, i, 6);
    line(ctx, i, height, i, height - 6);
    for (let j = startZ; j < height; j += step) {
      line(ctx, i - 1.8, j, i + 1.8, j);
      line(ctx, i, j - 1.8, i, j + 1.8);
    }
  }
  for (let j = startZ; j < height; j += step) {
    line(ctx, 0, j, 6, j);
    line(ctx, width, j, width - 6, j);
  }
  ctx.lineWidth = 0.85;
  ctx.strokeStyle = 'rgba(198,231,214,.42)';
  ctx.stroke();

  // The measuring bar spans one complete grid square.
  ctx.save();
  ctx.translate(17, height - 17);
  ctx.fillStyle = paper;
  ctx.font = '700 11px ' + type;
  ctx.lineJoin = 'round';
  ctx.textAlign = 'left';
  ctx.lineWidth = 2;
  ctx.strokeStyle = ink;
  const label = interval === 500 ? '500 m' : '1 km';
  ctx.strokeText(label, -1, -8);
  ctx.fillText(label, -1, -8);
  ctx.fillRect(0, 0, step, 2.7);
  ctx.fillStyle = ink;
  ctx.fillRect(step * 0.5, 0.7, step * 0.5 - 0.7, 1.3);
  ctx.restore();

  ctx.save();
  ctx.translate(width - 24, 32);
  ctx.fillStyle = paper;
  ctx.textAlign = 'center';
  ctx.font = '800 13px ' + type;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeText('N', 0, -6);
  ctx.fillText('N', 0, -6);
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(6, 15);
  ctx.lineTo(0, 11);
  ctx.lineTo(-6, 15);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = '#849991';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, 11);
  ctx.lineTo(-6, 15);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Diverted flights can cross either label. Keep both readings on the
// quieter side of the landmark and the trace underneath the lettering.
function captionSide(x, z, width, landing, box, unit, points, pilot) {
  let preference = landing ? 1 : -1;
  if (x < 98) return 1;
  if (x > width - 98) return -1;
  function score(p) {
    if (!valid(p) || Math.abs((p.z - box.top) * unit - z) > 15) return;
    const d = (p.x - box.left) * unit - x;
    if (Math.abs(d) > 15 && Math.abs(d) < 91) preference -= 2 * Math.sign(d);
  }
  if (points) for (const p of points) score(p);
  score(pilot);
  return preference > 0 ? 1 : -1;
}

function landmark(ctx, mark, x, z, r, landing, dir) {
  const tint = landing ? arrival : paper;
  const leader = r + 14;
  ctx.save();
  ctx.translate(x, z);
  ctx.beginPath();
  line(ctx, dir * (r + 3), 0, dir * leader, 0);
  ctx.strokeStyle = tint;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  if (landing) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fillStyle = '#5af2ba28';
    ctx.fill();
    ctx.strokeStyle = arrival;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      line(ctx, 0, r - 3, 0, r + 3);
      ctx.rotate(Math.PI / 2);
    }
    ctx.stroke();
    ctx.fillStyle = arrival;
    ctx.fillRect(-1.65, -1.65, 3.3, 3.3);
  } else {
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.64);
    ctx.lineTo(0, -r);
    ctx.lineTo(r, r * 0.64);
    ctx.closePath();
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.strokeStyle = paper;
    ctx.lineWidth = 1.75;
    ctx.stroke();
    ctx.fillStyle = paper;
    ctx.fillRect(-1.25, -1, 2.5, 2.5);
  }
  ctx.translate((leader + 5) * dir, 0);
  ctx.textAlign = dir > 0 ? 'left' : 'right';
  ctx.lineJoin = 'round';
  ctx.font = '800 13px ' + type;
  ctx.fillStyle = tint;
  ctx.strokeStyle = '#030b0de8';
  ctx.lineWidth = 3;
  const label = landing ? '착륙' : '이륙';
  ctx.strokeText(label, 0, -2);
  ctx.fillText(label, 0, -2);
  const h = String(Math.round(mark.y)).replace(/(\d)(\d{3})$/, '$1,$2') + ' m';
  ctx.font = '600 12px ' + type;
  ctx.fillStyle = paper;
  ctx.strokeText(h, 0, 13);
  ctx.fillText(h, 0, 13);
  ctx.restore();
}

function track(ctx, box, unit, points, flight) {
  const x = (p) => (p.x - box.left) * unit;
  const z = (p) => (p.z - box.top) * unit;
  const active = valid(flight) && flight.phase !== 'ready';
  let previous, last;
  ctx.beginPath();
  if (points)
    for (const p of points) {
      if (!valid(p)) continue;
      if (last) ctx.lineTo(x(p), z(p));
      else ctx.moveTo(x(p), z(p));
      previous = last;
      last = p;
    }
  const pilot = active ? flight : last;
  if (!pilot || (!active && !previous)) return;
  if (active && last) ctx.lineTo(x(pilot), z(pilot));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#020909b8';
  ctx.stroke();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = amber;
  ctx.stroke();
  return { pilot, previous };
}

function position(ctx, box, unit, flight, { pilot, previous }) {
  ctx.save();
  ctx.translate((pilot.x - box.left) * unit, (pilot.z - box.top) * unit);
  if (flight?.landing || flight?.impact || flight?.phase === 'landed' || flight?.phase === 'crashed') {
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, tau);
  } else {
    const angle = Number.isFinite(flight?.yaw)
      ? flight.yaw
      : previous
        ? Math.atan2(pilot.x - previous.x, previous.z - pilot.z)
        : 0;
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6.3, 6.8);
    ctx.lineTo(0, 3.7);
    ctx.lineTo(-6.3, 6.8);
    ctx.closePath();
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}

export class SiteChart {
  constructor(world, canvas) {
    this.world = world;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.lots = world.contacts?.sites.filter((item) => item.type === HOUSE);
  }

  draw(history = null, flight = null) {
    if (!this.ctx) return;
    const { width: w, height: h } = this.canvas;
    if (!w || !h) return;
    const ctx = this.ctx,
      world = this.world;
    const box = bounds(world, history, flight, w / h);
    const key = [w, h, box.left, box.top, box.width, box.height].join('/');
    if (key !== this.key) {
      // Build the hillshade once at chart resolution. A high-density display
      // can still draw the route and the labels at native resolution.
      const limit = world.relief ? 416 : 206;
      const scale = Math.min(1, limit / Math.max(w, h));
      const rw = Math.max(1, Math.round(w * scale)),
        rh = Math.max(1, Math.round(h * scale));
      this.image = raster(ctx, world, box, rw, rh);
      this.buffer = null;
      if (scale < 1 && typeof OffscreenCanvas === 'function') {
        const buffer = new OffscreenCanvas(rw, rh);
        const bg = buffer.getContext('2d', { alpha: false });
        if (bg) {
          bg.putImageData(this.image, 0, 0);
          this.buffer = buffer;
          this.image = null;
        }
      }
      this.key = key;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if (this.buffer) ctx.drawImage(this.buffer, 0, 0, w, h);
    else {
      ctx.putImageData(this.image, 0, 0);
      if (this.image.width !== w || this.image.height !== h) {
        ctx.drawImage(this.canvas, 0, 0, this.image.width, this.image.height, 0, 0, w, h);
      }
    }
    const ratio = Math.min(w, h) / 360;
    const width = w / ratio,
      height = h / ratio;
    const unit = width / box.width;
    ctx.scale(ratio, ratio);
    buildings(ctx, box, unit, this.lots);
    markings(ctx, box, width, height, unit);
    const x = (p) => (p.x - box.left) * unit;
    const z = (p) => (p.z - box.top) * unit;
    for (const span of world.spans || []) {
      const d = unit * span.half;
      ctx.beginPath();
      line(ctx, x(span) - d, z(span), x(span) + d, z(span));
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = flight?.passMask & (1 << span.id) ? arrival : paper;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    const cursor = track(ctx, box, unit, history, flight);
    for (const marker of [world.exit, world.lz]) {
      const landing = marker === world.lz;
      const px = x(marker),
        py = z(marker);
      const dir = captionSide(px, py, width, landing, box, unit, history, flight);
      landmark(ctx, marker, px, py, landing ? Math.max(7, marker.r * unit) : 7, landing, dir);
    }
    if (cursor) position(ctx, box, unit, flight, cursor);
    ctx.restore();
  }

  dispose() {
    this.ctx = this.world = this.canvas = this.buffer = this.image = this.lots = null;
  }
}
