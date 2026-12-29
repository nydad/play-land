import { clamp, smooth, lerp, rampY } from './course.js';
import { cityLight } from './city2d-art.js';

// Software renderer for a snow slope and a panorama. A single pixel buffer
// replaces hundreds of canvas transformations and full-width alpha blends.
// It is used only in the absence of accelerated WebGL or in light mode.
const ink = (r, g, b) => (clamp(r, 0, 255) | (clamp(g, 0, 255) << 8) | (clamp(b, 0, 255) << 16) | (255 << 24)) >>> 0;
const tones = [
  [220, 238, 253],
  [246, 210, 217],
  [124, 167, 230],
];
const ice = [
  [104, 162, 214],
  [109, 131, 194],
  [50, 102, 175],
];
const haze = [
  [170, 210, 252],
  [255, 167, 173],
  [46, 104, 161],
];
// Landmark centre, angular size and pitch bias in screen-height units.
const framing = {
  seoul: [0.516, 0.706, 0.526],
  paris: [0.501, 0.521, 0.457],
  busan: [0.485, 0.672, 0.553],
  moscow: [0.501, 0.515, 0.474],
  london: [0.5, 0.556, 0.474],
  newyork: [0.5, 0.579, 0.45],
  sydney: [0.496, 0.583, 0.507],
  fuji: [0.5, 0.751, 0.5],
  himalaya: [0.509, 0.664, 0.496],
};
const base = [
  [231, 244, 255],
  [245, 206, 210],
  [119, 171, 219],
];

function palette(color, stage, fade = 0, amplitude = 1) {
  const out = new Uint32Array(256),
    offset = tones[stage][0];
  for (let i = 0; i < 256; i++) {
    const light = amplitude * (i - offset) * (1 - fade);
    out[i] = ink(
      lerp(color[0], haze[stage][0], fade) + light,
      lerp(color[1], haze[stage][1], fade) + light,
      lerp(color[2], haze[stage][2], fade) + light,
    );
  }
  return out;
}
function keys(image, shrink = 1, veil = '', light) {
  const t = document.createElement('canvas');
  t.width = image.width / shrink;
  t.height = image.height / shrink;
  const g = t.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, t.width, t.height);
  if (light != null) cityLight(g, t.width, t.height, light);
  if (veil) {
    g.fillStyle = veil;
    g.fillRect(0, 0, t.width, t.height);
  }
  const pixels = g.getImageData(0, 0, t.width, t.height).data;
  // Release the scratch canvas without waiting for a WebKit GC pass.
  t.width = t.height = 1;
  return pixels;
}
const bitmap = (image, shrink = 1, veil = '') => ({
  data: new Uint32Array(keys(image, shrink, veil).buffer),
  w: image.width / shrink,
  h: image.height / shrink,
});
const over = (src, dst, a) =>
  0xff000000 |
  ((((src & 0xff00ff) * a + (dst & 0xff00ff) * (256 - a)) >>> 8) & 0xff00ff) |
  ((((src & 0xff00) * a + (dst & 0xff00) * (256 - a)) >>> 8) & 0xff00);
export class Powder {
  constructor(course, sky, sprites) {
    const tile = sprites.snow;
    this.images = {};
    this.city = !!course.data.city;
    const textures = this.city
      ? [
          'check',
          'pad',
          'ramp',
          'block0',
          'block1',
          'block2',
          'block3',
          'road',
          'roof0',
          'roof1',
          'roof2',
          'sidewalk',
          'terrace',
        ]
      : ['treesLow', 'treesSmall', 'rocks', 'cabin', 'ramp', 'pad'];
    for (const k of textures) {
      this.images[k] = bitmap(sprites[k]);
      if (this.city) {
        // Bake the two smaller levels once, including distance haze. This
        // also suppresses shimmer on fine tile and slate patterns.
        const haze = course.data.fog;
        if (k !== 'pad' && k !== 'ramp' && k !== 'check') {
          const image = sprites[k],
            sheet = this.images[k];
          sheet.mid = bitmap(image, 2, haze + '1b');
          sheet.far = bitmap(image, 4, haze + '78');
        }
        sprites[k].width = sprites[k].height = 1;
        sprites[k] = null;
      }
    }
    const id = (this.zone = course.zone);
    this.profileSky = framing[course.data.sky];
    if (!this.city) {
      const img = keys(tile),
        noise = (this.noise = new Uint8Array(1024 * 768));
      for (let j = 0; j < noise.length; j++) noise[j] = img[j * 4];
    }
    this.sky = new Uint32Array(keys(sky, 1, '', course.data.city).buffer);
    this.skyW = sky.width;
    this.skyH = sky.height;
    if (this.city) return;
    this.climate = [tones[id], ice[id]].map((c) => Array.from({ length: 16 }, (_, i) => palette(c, id, i * 0.045)));
    this.edge = [
      [-0.1, 0.02, 0.07],
      [0.06, 0.06, 0.04],
    ].map((t) =>
      palette(
        base[id].map((v, i) => v * (1 + t[i])),
        id,
        0.05,
        0.61,
      ),
    );
    this.side = palette(base[id], id, 0.05, 0.37);
    this.haze = palette(haze[id], id, 1, 0);
  }
  resize(w, h) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.data = new ImageData(w, h);
    this.pixels = new Uint32Array(this.data.data.buffer);
    this.table = new Int32Array(w);
  }
  // Map the projected horizon onto the same panoramic mountain image as 3D.
  background(view) {
    const { w, h, sky, skyW, skyH, table, pixels, zone: id } = this,
      L = view.lens;
    // Keep the landmark in the upper third across portrait and landscape.
    const frame = this.profileSky;
    const skyline = frame ? frame[1] * h : L;
    const tx = frame ? Math.max((skyline * skyW) / skyH, w * 1.14) : Math.max(L * 3.04, w * 1.27),
      half = (w * 0.516) / tx;
    const anchor = frame ? frame[0] + view.theta * 0.125 : [0.354, 0.61, 0.478][id] + view.theta * 0.279;
    const x0 = view.bx - tx * (!frame && id === 0 ? anchor : clamp(anchor, half + 0.01, 0.989 - half));
    const y0 = frame
      ? Math.min(-1, view.by + L * Math.tan(view.pitch) * 0.17 - h * frame[2])
      : Math.min(-2, view.by + L * Math.tan(view.pitch) - L * [0.435, 0.45, 0.337][id]);
    const horizon = frame ? 0.698 : 0.57;
    const split = horizon * skyline,
      bottom = Math.max(skyline * (1 - horizon), h - y0 - split);
    for (let x = 0; x < w; x++) table[x] = Math.min(skyW - 1, Math.abs(((x - x0) * skyW) / tx)) | 0;
    for (let y = 0; y < h; y++) {
      const y1 = y - y0;
      const v = y1 > split ? horizon + ((y1 - split) * (1 - horizon)) / bottom : y1 / skyline;
      const row = Math.min(skyH - 1, (v * skyH) | 0) * skyW;
      let i = y * w;
      for (let x = 0; x < w; x++) pixels[i++] = sky[row + table[x]];
    }
  }
  // Fill a triangle in scanline order. Texture coordinates are measured in
  // texels so each scanline needs no trigonometry or new arrays.
  tri(a, b, c, lookup) {
    if (a.y > b.y) {
      const t = a;
      a = b;
      b = t;
    }
    if (b.y > c.y) {
      const t = b;
      b = c;
      c = t;
    }
    if (a.y > b.y) {
      const t = a;
      a = b;
      b = t;
    }
    const w = this.w,
      h = this.h;
    if (c.y < 0 || a.y >= h || (a.x < 0 && b.x < 0 && c.x < 0) || (a.x >= w && b.x >= w && c.x >= w)) return;
    const lo = Math.max(0, Math.ceil(a.y)),
      hi = Math.min(h, Math.ceil(c.y));
    if (lo >= hi) return;
    const dy = c.y - a.y,
      sx = (c.x - a.x) / dy,
      sy = b.y - a.y;
    const inv = b.x - a.x - sx * sy;
    if (Math.abs(inv) < 0.000012) return;
    const ty = (c.u - a.u) / dy,
      tv = (c.v - a.v) / dy;
    const du = (b.u - a.u - sy * ty) / inv,
      dv = (b.v - a.v - sy * tv) / inv;
    const dz = (c.q - a.q) / dy;
    const dq = (b.q - a.q - sy * dz) / inv;
    const pixels = this.pixels,
      noise = this.noise,
      mid = clamp(Math.ceil(b.y), lo, hi);
    const decal = lookup.data,
      tw = lookup.w,
      th = lookup.h;
    for (let side = 0; side < 2; side++) {
      const from = side ? mid : lo,
        to = side ? hi : mid;
      if (from === to) continue;
      const m = side ? b : a,
        n = side ? c : b;
      const step = (n.x - m.x) / (n.y - m.y);
      let left = a.x + (from - a.y) * sx,
        right = m.x + (from - m.y) * step;
      for (let y = from; y < to; y++, left += sx, right += step) {
        let x0 = Math.max(0, Math.ceil(Math.min(left, right)));
        const x1 = Math.min(w, Math.ceil(Math.max(left, right)));
        if (x0 >= x1) continue;
        let off = y * w + x0;
        if (lookup.shade) {
          // Contact shadow. Only the two span ends need perspective
          // division; inside this narrow strip interpolate the opacity.
          const start = a.u + ty * (y - a.y) + du * (x0 - left);
          const depth = a.q + dz * (y - a.y) + dq * (x0 - left);
          const count = x1 - x0;
          let weight = start / depth;
          const inc = ((start + du * count) / (depth + dq * count) - weight) / count;
          const stop = off + count;
          for (; off < stop; off++, weight += inc) pixels[off] = over(lookup.shade, pixels[off], weight | 0);
          continue;
        }
        if (decal) {
          let u = a.u + ty * (y - a.y) + du * (x0 - left);
          let v = a.v + tv * (y - a.y) + dv * (x0 - left);
          const stop = off + x1 - x0;
          // Interpolate reciprocal depth. A single 2-D affine mapping over
          // a wide road strip makes straight lane markings appear zigzagged.
          let q = a.q + dz * (y - a.y) + dq * (x0 - left);
          if (lookup.fade) {
            // A ragged melt line between tiles and slush. Only the first
            // and final few metres of a pitched building need this pass.
            for (; off < stop; off++) {
              const invQ = 1 / q;
              const col = Math.max(0, Math.min(tw - 1, (u * invQ) | 0));
              const row = Math.max(0, Math.min(th - 1, (v * invQ) | 0));
              const shade = decal[row * tw + col];
              const weight = (v * invQ - lookup.edge) * lookup.fade + (((col >> 2) * 31 + (row >> 4) * 17) % 55) - 48;
              if (weight >= 256) pixels[off] = shade;
              else if (weight > 0) pixels[off] = over(shade, pixels[off], weight | 0);
              u += du;
              v += dv;
              q += dq;
            }
            continue;
          }
          for (; off < stop; off++) {
            const invQ = 1 / q;
            const col = Math.max(0, Math.min(tw - 1, (u * invQ) | 0));
            const row = Math.max(0, Math.min(th - 1, (v * invQ) | 0));
            pixels[off] = decal[row * tw + col];
            u += du;
            v += dv;
            q += dq;
          }
          continue;
        }
        // A short run of pixels on snow shares a near-constant gradient.
        // Perspective-correct endpoints remove accordion distortion from
        // close turns without paying for a division at every texel.
        let uq = a.u + ty * (y - a.y) + du * (x0 - left);
        let vq = a.v + tv * (y - a.y) + dv * (x0 - left);
        let q = a.q + dz * (y - a.y) + dq * (x0 - left);
        let u = uq / q,
          v = vq / q;
        const stop = off + x1 - x0;
        while (off < stop) {
          const step = Math.min(24, stop - off);
          uq += du * step;
          vq += dv * step;
          q += dq * step;
          const eu = uq / q,
            ev = vq / q;
          const incU = (eu - u) / step,
            incV = (ev - v) / step;
          u += 32768;
          v -= 768 * Math.floor(v / 768);
          const to = off + step;
          for (; off < to; off++) {
            pixels[off] = lookup[noise[((v | 0) << 10) + (u & 1023)]];
            u += incU;
            v += incV;
            if (v >= 768) v -= 768;
            else if (v < 0) v += 768;
          }
          u = eu;
          v = ev;
        }
      }
    }
  }
  strip(a, b, c, d, lookup) {
    this.tri(a, b, d, lookup);
    this.tri(d, b, c, lookup);
  }
  profile(view, row) {
    const { w, x, y, b, k, s } = row;
    const bridge = view.course.drop(s);
    let cliff = 0;
    for (const [start, end] of view.ridges) {
      if (s >= start - 19 && s < end + 19) cliff = smooth(Math.min(s - start + 19, end + 19 - s) / 19);
    }
    const q = k;
    const point = (step, alt = 0) => ({
      x: x + step * k,
      y: y - (b * step + alt) * k,
      u: (512 + step * 23.2727) * q,
      v: -s * 24 * q,
      q,
    });
    const points = [point(-w), point(w)];
    for (let sign of [-1, 1]) {
      const slope = sign === (this.zone === 1 ? -1 : 1) ? cliff : 0;
      const extent = 1 - bridge;
      const rise = (1.45 + Math.sin(s * 0.28 + sign) * 0.67 + Math.cos(s * 0.41) * 0.29) * extent;
      const lip = lerp(3.1, 1.2, slope) * extent;
      points.push(point(sign * (w + lip), rise));
      points.push(point(sign * (w + lip + 27.2 * extent * (1 - slope)), rise - 0.46 * extent));
    }
    return points;
  }
  paint(view, rows) {
    this.resize(view.w, view.h);
    this.background(view);
    const s = view.race.me.s,
      lit = view.course.data.shadeSide === 1 ? 1 : 0;
    let far = rows[rows.length - 1],
      a = this.profile(view, far);
    for (let i = rows.length - 2; i >= 0; i--) {
      const row = rows[i];
      if (row.depth < 0.64) break;
      const b = this.profile(view, row);
      let level = clamp(Math.round((row.s - s - 45) * 0.084), 0, 15);
      const palette = this.climate[row.region === 'ice' ? 1 : 0][level];
      this.strip(a[0], a[1], b[1], b[0], palette);
      if (view.course.drop(row.s) < 1 || view.course.drop(far.s) < 1) {
        this.strip(a[2], a[0], b[0], b[2], this.edge[lit]);
        this.strip(a[1], a[4], b[4], b[1], this.edge[1 - lit]);
        this.strip(a[3], a[2], b[2], b[3], this.side);
        this.strip(a[4], a[5], b[5], b[4], this.side);
      }
      far = row;
      a = b;
    }
    for (const o of view.course.items) {
      if (o.s > s + 142) break;
      if (o.s < s - 6) continue;
      if (o.type === 'ramp' || o.type === 'pad') this.decal(view, o);
    }
    const objects = view.props;
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.s > s + 141) continue;
      if (o.s < s - 4.1) break;
      const row = view.sample(o.s),
        h = o.h * row.k;
      const x = row.x + row.k * o.x,
        y = row.y - row.k * (o.x * row.b + o.offset);
      const opacity = clamp(1 - (o.s - s - 17) / 194, 0.17, 1);
      if (o.type === 'fir') {
        const image = h > 133 ? this.images.treesLow : this.images.treesSmall;
        this.blit(
          image,
          (o.idx * image.w) / 3,
          0,
          image.w / 3,
          image.h,
          x - 0.252 * h,
          y - 0.936 * h,
          0.505 * h,
          h,
          opacity,
        );
      } else if (o.type === 'cabin') {
        const img = this.images.cabin;
        this.blit(img, 0, 0, img.w, img.h, x - h * 0.683, y - h, h * 1.366, h, opacity);
      } else {
        const small = o.type === 'stone',
          scale = small ? 1.63 : 1.07;
        const top = y - (small ? 0.93 : 0.97) * h;
        this.blit(
          this.images.rocks,
          o.idx * 384,
          small ? 0 : 384,
          384,
          384,
          x - h * 0.5 * scale,
          top,
          h * scale,
          h * 1.04,
          opacity,
          small ? y + 0.014 * h : y - 0.5 * row.k,
        );
      }
    }
    view.g.putImageData(this.data, 0, 0);
  }
  // Single clipped sprite span into the same buffer. The distant tree layer
  // uses mip-sized source art, avoiding wasteful resampling of giant billboards.
  blit(img, sx, sy, sw, sh, x, y, w, h, alpha, foot = Infinity) {
    const W = this.w,
      H = this.h;
    if (x + w < 0 || x >= W || y + h < 0 || y >= H || w <= 0.2 || h <= 0.2) return;
    const i0 = Math.max(0, Math.ceil(x)),
      i1 = Math.min(W, Math.ceil(x + w));
    const j0 = Math.max(0, Math.ceil(y)),
      j1 = Math.min(H, Math.ceil(y + h), Math.ceil(foot));
    const feather = sh === 384 ? Math.max(3, h * 0.067) : 1;
    const du = sw / w,
      dv = sh / h;
    const bytes = img.data,
      dst = this.pixels;
    const a = Math.round(alpha * 256);
    for (let j = j0; j < j1; j++) {
      const first = (sy + (((j - y) * dv) | 0)) * img.w + sx;
      let off = j * W + i0;
      const coverage = foot === Infinity ? a : Math.floor(a * Math.min(1, (foot - j) / feather));
      let u = (i0 - x) * du;
      for (let i = i0; i < i1; i++, off++, u += du) {
        const src = bytes[first + (u | 0)];
        const opacity = ((src >>> 24) * coverage) >> 8;
        if (opacity < 8) continue;
        dst[off] = opacity >= 255 ? src : over(src, dst[off], opacity);
      }
    }
  }
  decal(view, o) {
    const ramp = o.type === 'ramp',
      check = o.type === 'check',
      img = this.images[o.type];
    const n = ramp ? 26 : check ? 3 : 19,
      len = ramp ? 11 : check ? 1.42 : 7.8;
    const roof = this.city && !o.street && view.course.roof(o.s);
    // Cut exactly along the ridge; perspective interpolation handles the
    // flat halves so a city ramp needs at most two strips per row.
    const ridge = roof ? 0.5 + ((roof.lo + roof.hi) * 0.5 - o.x) / o.width : 0;
    const steps = this.city ? (ridge > 0 && ridge < 1 ? 2 : 1) : 4;
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const v = i / n,
        s = o.s + (ramp ? 0 : check ? 0.71 : 5.5) - len * v;
      const row = view.sample(s);
      if (row.depth < 0.8) break;
      const base = 0.055 + (ramp ? rampY(1 - v) : 0);
      const b = [];
      for (let j = 0; j <= steps; j++) {
        const u = steps === 2 && j === 1 ? ridge : j / steps,
          x = o.x + o.width * (u - 0.5);
        // One kicker can straddle the ridge. Both sides follow its actual
        // pitch so the lip and the airborne rider leave the same surface.
        const h = base + (roof ? view.course.deck(s, x) : 0);
        b.push({
          x: row.x + row.k * x,
          y: row.y - row.k * (h + x * row.b),
          u: u * (img.w - 1) * row.k,
          v: v * (img.h - 1) * row.k,
          q: row.k,
        });
      }
      if (prev) for (let j = 0; j < steps; j++) this.strip(prev[j], prev[j + 1], b[j + 1], b[j], img);
      prev = b;
    }
  }
}
