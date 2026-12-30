// CPU fallback for the village. Unlike a downhill strip the camera here can
// look in every direction, including back through overlapping roof edges.
// Keep a depth buffer all the way through projecting the character shadows.
const cut = 0.24;
export const sat = (n) => Math.min(1, Math.max(0, n));
const mix = (a, b, u) => a + (b - a) * u;
const blend = (src, dst, k) =>
  0xff000000 |
  ((((src & 0xff00ff) * k + (dst & 0xff00ff) * (256 - k)) >>> 8) & 0xff00ff) |
  ((((src & 0xff00) * k + (dst & 0xff00) * (256 - k)) >>> 8) & 0xff00);

function vertex() {
  return { x: 0, y: 0, z: 0, u: 0, v: 0, s: 0, t: 0, q: 0 };
}
function crossing(out, a, b) {
  const t = (cut - a.z) / (b.z - a.z);
  out.x = mix(a.x, b.x, t);
  out.y = mix(a.y, b.y, t);
  out.u = mix(a.u, b.u, t);
  out.v = mix(a.v, b.v, t);
  out.z = cut;
}

// Vertex coordinates are transformed once per visible batch. Each convex
// polygon is clipped to the near plane, then turned into a small triangle fan.
export class SnowRaster {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false, willReadFrequently: true, desynchronized: true });
    if (!this.g) throw Error('Missing village canvas context');
    this.tmp = Array.from({ length: 12 }, vertex);
    this.poly = [];
    this.visible = [];
  }
  resize(w, h) {
    if (w === this.w && h === this.h) return;
    this.w = this.canvas.width = w;
    this.h = this.canvas.height = h;
    this.frame = new ImageData(w, h);
    this.rgba = new Uint32Array(this.frame.data.buffer);
    this.depth = new Float32Array(w * h);
    this.skyColumn = new Int32Array(w);
  }
  camera(lens) {
    this.eye = lens.eye;
    this.forward = lens.forward;
    this.right = lens.right;
    this.up = lens.up;
    this.focal = (lens.focal * this.h) / lens.h;
    this.fovX = (this.w * 0.5) / this.focal;
    this.fovY = (this.h * 0.5) / this.focal;
    this.nx = Math.hypot(1, this.fovX);
    this.ny = Math.hypot(1, this.fovY);
    this.yaw = lens.yaw;
    this.pitch = lens.pitch;
  }
  project(x, y, z, out = {}) {
    const e = this.eye,
      f = this.forward,
      r = this.right,
      u = this.up;
    x -= e.x;
    y -= e.y;
    z -= e.z;
    const d = x * f.x + y * f.y + z * f.z;
    const k = this.focal / Math.max(0.01, d);
    out.x = this.w * 0.5 + (x * r.x + y * r.y + z * r.z) * k;
    out.y = this.h * 0.5 - (x * u.x + y * u.y + z * u.z) * k;
    out.k = k;
    out.d = d;
    return out;
  }
  sky(bitmap) {
    const { w, h, rgba, skyColumn, pitch, yaw, focal } = this;
    const { pixels: source, w: tw, h: th } = bitmap;
    // Centre the same full-turn panorama as WebGL, sampling one column
    // per horizontal pixel instead of evaluating the ray at every pixel.
    const fit = 1 - this.fit * Math.max(this.village.theme > 2 ? 0.48 : 0, sat((1 - w / h) * 2.3));
    const span = Math.max(w * 1.4, h * 1.9, focal * 2.89) * fit;
    const skyH = (h * 0.61 + focal * 0.26) * fit;
    const anchor = 0.5 + yaw / (2 * Math.PI) + 0.105 * Math.sin(yaw);
    for (let x = 0; x < w; x++) {
      const u = (x - w * 0.5) / span + anchor;
      skyColumn[x] = Math.min(tw - 1, Math.floor(tw * (u - Math.floor(u))));
    }
    const horizon = h * 0.5 - Math.tan(pitch) * focal * 0.86;
    const y0 = Math.min(0, horizon - skyH * this.panY);
    // Extend the water or treeline under the lip of the snow bank. A high
    // camera must not stretch a single row of sky down to the shore.
    const bottom = Math.floor(th * 0.21);
    for (let y = 0, i = 0; y < h; y++) {
      let v = Math.floor((th * (y - y0)) / skyH);
      if (v >= th) v = th - 1 - Math.abs(((v - th + bottom) % (2 * bottom)) - bottom);
      const j = v * tw;
      for (let x = 0; x < w; x++) rgba[i++] = source[j + skyColumn[x]];
    }
    this.depth.fill(0);
  }
  fill(groups) {
    const e = this.eye,
      f = this.forward,
      r = this.right,
      u = this.up;
    const list = this.visible;
    list.length = 0;
    for (const group of groups) {
      const x = group.x - e.x,
        y = group.y - e.y,
        z = group.z - e.z,
        b = group.radius;
      const d = x * f.x + y * f.y + z * f.z;
      if (
        d < cut - b ||
        Math.abs(x * r.x + y * r.y + z * r.z) > this.fovX * d + b * this.nx ||
        Math.abs(x * u.x + y * u.y + z * u.z) > this.fovY * d + b * this.ny
      )
        continue;
      group.depth = d;
      list.push(group);
    }
    // Early reciprocal-Z rejection avoids shading most of the streets
    // hidden beneath the houses and the back half of a steep roof.
    list.sort((a, b) => a.depth - b.depth);
    for (const group of list) {
      for (const part of group.parts) {
        if (part.axis && (e[part.axis] - part.coord) * part.sign < 0) continue;
        this.face(part.points, part.texture);
      }
    }
  }
  face(points, texture) {
    const e = this.eye,
      f = this.forward,
      r = this.right,
      u = this.up;
    const tmp = this.tmp,
      poly = this.poly;
    let n = points.length,
      behind = 0,
      far = 0;
    for (let i = 0; i < n; i++) {
      const m = points[i],
        p = tmp[i];
      const x = m.x - e.x,
        y = m.y - e.y,
        z = m.z - e.z;
      p.z = x * f.x + y * f.y + z * f.z;
      if (p.z < cut) behind++;
      p.x = x * r.x + y * r.y + z * r.z;
      p.y = -(x * u.x + y * u.y + z * u.z);
      p.u = m.u;
      p.v = m.v;
      far += p.z;
    }
    if (behind === n) return;
    const avg = far / n;
    let ring = tmp;
    if (behind) {
      let prev = tmp[n - 1],
        count = 0,
        k = n;
      for (let i = 0; i < n; i++) {
        const next = tmp[i];
        if (prev.z < cut !== next.z < cut) {
          const hit = tmp[k++];
          crossing(hit, prev, next);
          poly[count++] = hit;
        }
        if (next.z >= cut) poly[count++] = next;
        prev = next;
      }
      n = count;
      ring = poly;
    }
    const w = this.w,
      h = this.h;
    let code = 15;
    for (let i = 0; i < n; i++) {
      const p = ring[i],
        q = (p.q = 1 / p.z);
      p.s = w * 0.5 - 0.5 + p.x * this.focal * q;
      p.t = h * 0.5 - 0.5 + p.y * this.focal * q;
      code &= (p.s < 0 ? 1 : p.s >= w ? 2 : 0) | (p.t < 0 ? 4 : p.t >= h ? 8 : 0);
    }
    if (code) return;
    const lod = (avg * texture.density) / this.focal;
    const level = lod < 1.08 ? 0 : lod < 2.6 ? 1 : lod < 5.4 ? 2 : 3;
    const image = texture.mips[level];
    for (let i = 0; i < n; i++) {
      const p = ring[i];
      p.u *= p.q * image.w;
      p.v *= p.q * image.h;
    }
    const weight = Math.min(174, Math.max(0, (avg - 17) * 1.75)) | 0;
    for (let i = 1; i < n - 1; i++) this.tri(ring[0], ring[i], ring[i + 1], image, weight, texture.ground && avg < 26);
  }
  // Texture coordinates and reciprocal depth vary linearly over a projected
  // triangle. The high-frequency snow, shutters and brick rows share the
  // same mipmaps. The sampler wraps ground tiles without a modulo operation.
  tri(a, b, c, img, fog, smoothGround) {
    if (a.t > b.t) {
      const t = a;
      a = b;
      b = t;
    }
    if (b.t > c.t) {
      const t = c;
      c = b;
      b = t;
    }
    if (a.t > b.t) {
      const t = a;
      a = b;
      b = t;
    }
    const { w, h, rgba, depth, haze } = this;
    const lo = Math.max(0, Math.ceil(a.t)),
      hi = Math.min(h, Math.ceil(c.t));
    if (lo >= hi) return;
    const mid = Math.min(hi, Math.max(lo, Math.ceil(b.t)));
    const dy = c.t - a.t,
      sy = b.t - a.t;
    const sx = (c.s - a.s) / dy,
      span = b.s - a.s - sx * sy;
    if (Math.abs(span) < 1e-7) return;
    const ty = (c.u - a.u) / dy,
      tv = (c.v - a.v) / dy,
      td = (c.q - a.q) / dy;
    const du = (b.u - a.u - sy * ty) / span,
      dv = (b.v - a.v - sy * tv) / span,
      dq = (b.q - a.q - sy * td) / span;
    const { pixels, w: tw } = img,
      wrapU = tw - 1,
      wrapV = img.h - 1;
    for (let side = 0; side < 2; side++) {
      const from = side ? mid : lo,
        to = side ? hi : mid;
      if (from === to) continue;
      const p = side ? b : a,
        q = side ? c : b;
      const step = (q.s - p.s) / (q.t - p.t);
      let left = a.s + (from - a.t) * sx,
        right = p.s + (from - p.t) * step;
      for (let row = from; row < to; row++, left += sx, right += step) {
        const start = Math.max(0, Math.ceil(Math.min(left, right)));
        const stop = Math.min(w, Math.ceil(Math.max(left, right)));
        if (start >= stop) continue;
        const y = row - a.t,
          x = start - left;
        let d = a.q + td * y + dq * x;
        let u = a.u + ty * y + du * x,
          v = a.v + tv * y + dv * x;
        const last = row * w + stop;
        let i = row * w + start;
        if (smoothGround) {
          // The ground atlas spans the whole neighbourhood. Smooth its
          // texels only in nearby streets where they magnify at foot level.
          for (; i < last; i++, d += dq, u += du, v += dv) {
            if (depth[i] >= d) continue;
            const iz = 1 / d;
            const ax = u * iz - 0.5,
              ay = v * iz - 0.5;
            const tx = ax | 0,
              ty = ay | 0,
              base = ty * tw + tx;
            const fu = ((ax - tx) * 256) | 0,
              fv = ((ay - ty) * 256) | 0;
            const a = blend(pixels[base + 1], pixels[base], fu);
            const b = blend(pixels[base + tw + 1], pixels[base + tw], fu);
            rgba[i] = blend(b, a, fv);
            depth[i] = d;
          }
        } else if (!fog) {
          for (; i < last; i++, d += dq, u += du, v += dv) {
            if (depth[i] >= d) continue;
            const iz = 1 / d;
            rgba[i] = pixels[((u * iz) & wrapU) + ((v * iz) & wrapV) * tw];
            depth[i] = d;
          }
        } else {
          for (; i < last; i++, d += dq, u += du, v += dv) {
            if (depth[i] >= d) continue;
            const iz = 1 / d;
            rgba[i] = blend(haze, pixels[((u * iz) & wrapU) + ((v * iz) & wrapV) * tw], fog);
            depth[i] = d;
          }
        }
      }
    }
  }
  // Alpha sprites share the same occlusion test as the opaque houses.
  sprite(image, centerX, top, d, w, h, amount = 1, ground = false) {
    if (d < cut || w < 0.3 || h < 0.3 || amount <= 0) return;
    const x0 = centerX - w * 0.5;
    const W = this.w,
      H = this.h;
    const lo = Math.max(0, Math.ceil(top)),
      hi = Math.min(H, Math.ceil(top + h));
    const left = Math.max(0, Math.ceil(x0)),
      right = Math.min(W, Math.ceil(x0 + w));
    if (left >= right || lo >= hi) return;
    const { w: tw, h: th, pixels } = image;
    const dx = tw / w,
      dy = th / h;
    const { rgba, depth } = this;
    const mask = (amount * 256) | 0;
    const step = ground ? d / this.focal / Math.max(0.26, Math.sin(this.pitch)) : 0;
    const mid = top + 0.5 * h;
    for (let y = lo; y < hi; y++) {
      const j = (((y - top) * dy) | 0) * tw;
      const shadowD = d + (mid - y) * step;
      const z = 1 / (ground ? Math.max(0.15, shadowD - 0.34) : d);
      const floor = ground ? 1 / (shadowD + 0.63) : 0;
      let u = (left - x0) * dx;
      for (let x = left, i = y * W + x; x < right; x++, i++, u += dx) {
        if (depth[i] > z || depth[i] < floor) continue;
        const color = pixels[j + (u | 0)],
          a = ((color >>> 24) * mask) >> 8;
        if (a > 0) rgba[i] = a === 255 ? color : blend(color, rgba[i], a);
      }
    }
  }
}
