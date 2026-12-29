import * as T from 'three';
import { sheet, matte, plain } from './gfx.js';

const night = '#031632',
  blue = '#1264be',
  white = '#ffffff',
  yellow = '#ffda00',
  cyan = '#19edff',
  red = '#ff302b';
function shape(ctx, col, vertices) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(...vertices[0]);
  for (let p of vertices.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fill();
}
function stripe(ctx, col, x, y, w, h, offset = 0) {
  shape(ctx, col, [
    [x, y],
    [x + w, y],
    [x + w + offset, y + h],
    [x + offset, y + h],
  ]);
}
function label(ctx, message, x, y, h, col = '#ffffff') {
  ctx.fillStyle = col;
  ctx.font = 'italic 800 ' + h + 'px Race,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(message, x, y);
}
function chevron(ctx, x, y, w, h, co) {
  shape(ctx, co, [
    [x, y],
    [x + w * 0.5, y],
    [x + w, y + h * 0.5],
    [x + w * 0.5, y + h],
    [x, y + h],
    [x + 0.5 * w, y + h * 0.5],
  ]);
}
function weave(ctx, col, x, y, n, size) {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if ((i + j) % 2 === 0) {
        ctx.fillStyle = col;
        ctx.fillRect(x + i * size, y + j * size, size, size);
      }
}
function pad(ctx, w, h, ramp) {
  const bright = ramp ? yellow : cyan,
    mid = ramp ? '#ff7326' : '#006eff';
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bright);
  grad.addColorStop(0.29, mid);
  grad.addColorStop(0.74, ramp ? '#fa3016' : '#003da7');
  grad.addColorStop(1, night);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  for (let n = 0; n < h; n += 8) {
    ctx.fillStyle = 'rgba(3,18,43,.19)';
    ctx.fillRect(0, n, w, 3);
  }
  for (let i = 0; i < 3; i++) {
    const y = h * (0.068 + i * 0.293);
    ctx.shadowColor = ramp ? '#ff6500' : cyan;
    ctx.shadowBlur = 24;
    shape(ctx, bright, [
      [w * 0.13, y + h * 0.16],
      [w * 0.5, y],
      [w * 0.87, y + h * 0.16],
      [w * 0.87, y + h * 0.28],
      [w * 0.5, y + h * 0.12],
      [w * 0.13, y + h * 0.28],
    ]);
    ctx.shadowBlur = 0;
    shape(ctx, white, [
      [w * 0.14, y + h * 0.16],
      [w * 0.5, y + h * 0.008],
      [w * 0.86, y + h * 0.16],
      [w * 0.86, y + h * 0.214],
      [w * 0.5, y + h * 0.062],
      [w * 0.14, y + h * 0.214],
    ]);
  }
  for (let i of [0, 1]) {
    const x = i ? w * 0.91 : 0;
    ctx.fillStyle = night;
    ctx.fillRect(x, 0, w * 0.09, h);
    ctx.fillStyle = bright;
    ctx.fillRect(x + w * 0.026, 0, w * 0.038, h);
    for (let j = -h * 0.05; j < h; j += h * 0.1) {
      stripe(ctx, night, x + w * 0.016, j, w * 0.057, h * 0.04, 0.015 * w);
      ctx.fillStyle = '#fbfcff';
      ctx.fillRect(x + w * 0.037, j + 0.05 * h, w * 0.018, h * 0.025);
    }
  }
  ctx.fillStyle = bright;
  ctx.fillRect(0, 0, w, 18);
  ctx.fillRect(0, h - 12, w, 12);
}
export function createSigns(c) {
  const materials = {};
  function make(name, w, h, draw, unlit = true, alpha = false) {
    const m = sheet(w, h, draw);
    m.anisotropy = 6;
    materials[name] = (unlit ? plain : matte)(0xffffff, { map: m, side: T.DoubleSide, alphaTest: alpha ? 0.34 : 0 });
  }
  make('pad', 384, 640, (...a) => pad(...a, false));
  make('ramp', 384, 768, (...a) => pad(...a, true));
  make(
    'warning',
    768,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = red;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < w + 100; i += 117) stripe(ctx, '#faf4ef', i, 0, 58, h, -59);
      ctx.fillStyle = '#8e1526';
      ctx.fillRect(0, h - 12, w, 12);
      ctx.fillStyle = white;
      ctx.fillRect(0, 0, w, 7);
      shape(ctx, night, [
        [272, 0],
        [515, 0],
        [472, 120],
        [232, 120],
      ]);
      shape(ctx, yellow, [
        [384, 10],
        [446, 106],
        [322, 106],
      ]);
      label(ctx, '!', 383, 69, 68, night);
    },
    false
  );
  make('turn', 512, 192, (ctx, w, h) => {
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e1f9ff';
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) chevron(ctx, 20 + i * 164, 14, 144, 164, yellow);
  });
  for (let i of [0, 1]) {
    make('flag' + i, 160, 704, (ctx, w, h) => {
      ctx.fillStyle = i ? red : blue;
      ctx.fillRect(0, 0, w, h);
      stripe(ctx, night, w * 0.72, -2, w, h, -w * 0.65);
      ctx.fillStyle = white;
      ctx.fillRect(0, 0, 4, h);
      ctx.fillStyle = i ? yellow : cyan;
      ctx.fillRect(8, 0, 8, h);
      ctx.save();
      ctx.translate(0, h);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'SNOW', 160, 84, 98);
      label(ctx, 'RUSH', 370, 84, 98, i ? yellow : cyan);
      for (let k = 0; k < 3; k++) chevron(ctx, 503 + k * 52, 36, 64, 92, white);
      ctx.restore();
    });
    make(
      'fence' + i,
      512,
      112,
      (ctx, w, h) => {
        ctx.fillStyle = i ? red : '#0164bb';
        ctx.fillRect(0, 0, w, h);
        stripe(ctx, night, -10, 0, w * 0.73, h, -84);
        stripe(ctx, white, 383, 0, 16, h, -81);
        stripe(ctx, white, 420, 0, 16, h, -81);
        label(ctx, 'SNOW', 98, 51, 68);
        label(ctx, 'RUSH', 244, 51, 68, yellow);
        ctx.fillStyle = white;
        ctx.fillRect(0, 0, w, 5);
      },
      false
    );
  }
  for (const kind of ['start', 'finish', 'gate']) {
    make(kind, 1536, 224, (ctx, w, h) => {
      const gradient = ctx.createLinearGradient(0, 0, w, 50);
      gradient.addColorStop(0, '#093c7d');
      gradient.addColorStop(0.5, night);
      gradient.addColorStop(1, '#0b4286');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      for (let side of [0, 1]) {
        ctx.save();
        if (side) {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        if (kind !== 'gate') weave(ctx, white, 0, 0, 5, 44.8);
        for (let k = 0; k < 3; k++) chevron(ctx, 242 + k * 76, 28, 99, 168, [blue, '#04b2fd', cyan][k]);
        ctx.restore();
      }
      if (kind === 'gate') {
        label(ctx, 'SNOW', 639, 105, 144);
        label(ctx, 'RUSH', 924, 105, 144, yellow);
      } else label(ctx, kind.toUpperCase(), w / 2, 103, 193, white);
      ctx.fillStyle = cyan;
      ctx.fillRect(0, 0, w, 7);
      ctx.fillRect(0, h - 7, w, 7);
    });
  }
  make(
    'check',
    1152,
    112,
    (ctx, w, h) => {
      ctx.fillStyle = white;
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 112) weave(ctx, night, x, 0, 3, 112 / 3);
    },
    false
  );
  make(
    'net',
    384,
    96,
    (ctx, w, h) => {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fa4439';
      for (let x = -h; x < w + h; x += 23) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 62, h);
        ctx.moveTo(x, 0);
        ctx.lineTo(x - 62, h);
        ctx.stroke();
      }
      ctx.fillStyle = '#f53e24';
      ctx.fillRect(0, 0, w, 8);
      ctx.fillRect(0, h - 6, w, 6);
    },
    false,
    true
  );
  return materials;
}

// Opaque decals share one material. Packing once per race removes texture
// changes in the start area and lets the chunk builder merge all the signs.
export function signAtlas(materials) {
  const locations = {
    pad: [8, 8],
    ramp: [8, 664],
    start: [408, 8],
    gate: [408, 248],
    finish: [408, 488],
    check: [408, 728],
    flag0: [1576, 728],
    flag1: [1752, 728],
    warning: [408, 856],
    turn: [408, 1000],
    fence0: [936, 1000],
    fence1: [936, 1128],
  };
  const regions = new Map();
  const map = sheet(1952, 1440, (g, w, h) => {
    g.fillStyle = night;
    g.fillRect(0, 0, w, h);
    for (const [key, [x, y]] of Object.entries(locations)) {
      const mat = materials[key],
        image = mat.map.image,
        a = image.width,
        b = image.height;
      // Edge texels are extended down the mip chain, including at steep angles.
      for (const [sx, sw, dx, dw] of [
        [0, 1, x - 8, 8],
        [0, a, x, a],
        [a - 1, 1, x + a, 8],
      ]) {
        for (const [sy, sh, dy, dh] of [
          [0, 1, y - 8, 8],
          [0, b, y, b],
          [b - 1, 1, y + b, 8],
        ]) {
          g.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
        }
      }
      regions.set(mat, [(x + 0.5) / w, 1 - (y + b - 0.5) / h, (a - 1) / w, (b - 1) / h]);
      image.width = image.height = 1;
      mat.map.dispose();
      mat.map = null;
    }
  });
  map.anisotropy = 4;
  const atlas = plain(0xffffff, { map, side: T.DoubleSide });
  return (root) =>
    root.traverse((m) => {
      const region = regions.get(m.material);
      if (!region) return;
      const [x, y, w, h] = region,
        uv = m.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, x + w * uv.getX(i), y + h * uv.getY(i));
      m.material = atlas;
    });
}
