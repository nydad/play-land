// Artwork is baked once before departure. All four levels of the tile
// pyramid are powers of two so the pixel sampler can wrap without division.
import { line, poly } from './primitives.js';

export const colors = ['#ffb12b', '#f46686', '#24ddc2', '#ff6651'];
const schemes = [
  {
    walls: ['#ba8e74', '#8d6357', '#c68d62', '#e3c6a4', '#cf7f51', '#9b7e85'],
    night: '#462737',
    trim: '#693432',
    fascia: '#88362b',
    roof: '#475079',
    flash: '#a6c9ff',
    snow: ['#fff0ec', '#bbceff', '#82a4e2'],
    shadow: ['#d3dbfd', '#8aa2da', '#6174af'],
    road: ['#b3c7f2', '#748ccc'],
    haze: 0xffc89988,
    groundShadow: '#39468571',
  },
  {
    walls: ['#da9886', '#b68795', '#e8be96', '#bb736f', '#e9ad95', '#9a7290'],
    night: '#442339',
    trim: '#623133',
    fascia: '#834338',
    roof: '#555277',
    flash: '#ead9fa',
    snow: ['#fff9e5', '#ffdee0', '#c898bc'],
    shadow: ['#ffe6d9', '#ceb9dd', '#9a87b0'],
    road: ['#e1c9df', '#b49dc4'],
    haze: 0xffb2a2ed,
    groundShadow: '#65396566',
  },
  {
    walls: ['#ef715c', '#ffad3c', '#61c3c8', '#ea8daa', '#5397d6', '#59cab7'],
    night: '#194669',
    trim: '#1e6180',
    fascia: '#45849c',
    roof: '#49729b',
    flash: '#bfedff',
    snow: ['#fffefa', '#dcf2ff', '#8abcdc'],
    shadow: ['#e9f5ff', '#accfeb', '#648db6'],
    road: ['#d4edff', '#99b9e0'],
    haze: 0xffffd294,
    groundShadow: '#29629361',
  },
  // Moscow. Pinks from the sky on top of blue snow, gilded trim.
  {
    walls: ['#b43943', '#a5293c', '#db774d', '#ba3e31', '#40907d', '#bb5e58'],
    night: '#391e42',
    trim: '#673344',
    fascia: '#8c2035',
    roof: '#39458a',
    flash: '#b9cafe',
    clay: ['#298676', '#2d8286', '#357678', '#8b304a'],
    snow: ['#ffe7fd', '#d7c3fa', '#826bce'],
    shadow: ['#c6c0ff', '#8b92ec', '#554aa4'],
    road: ['#b2a9ee', '#8068c0'],
    haze: 0xffdb85aa,
    groundShadow: '#471c8075',
  },
  // London. Oxide brick, pale sandstone and soot-dark slate.
  {
    walls: ['#983f33', '#a95242', '#b6684c', '#bc7452', '#793c37', '#a36b51'],
    night: '#202b45',
    trim: '#442e3c',
    fascia: '#743132',
    roof: '#314e6e',
    flash: '#9bc0ee',
    clay: ['#33435a', '#664c42', '#475975', '#77483e'],
    snow: ['#fffbdb', '#d1e2ff', '#8da1d1'],
    shadow: ['#e0efff', '#9abbea', '#5c79b1'],
    road: ['#d1e0fb', '#8aade0'],
    haze: 0xfff6c4a3,
    groundShadow: '#233e7573',
  },
  // New York. Reflections on glass and the mauve of a sunset.
  {
    walls: ['#614956', '#40517e', '#71484a', '#435476', '#365682', '#984f45'],
    night: '#1c1a36',
    trim: '#2e2044',
    fascia: '#43618f',
    roof: '#583864',
    flash: '#ffc0cb',
    clay: ['#423861', '#313f6d', '#503c47', '#2f3a62'],
    snow: ['#ffdfbd', '#f7bed4', '#ae719e'],
    shadow: ['#dec9ff', '#a387cd', '#6a518f'],
    road: ['#dbb6d9', '#a581bf'],
    haze: 0xffb384e1,
    groundShadow: '#351c6f71',
  },
  // Sydney. Pastel weatherboards above the harbour.
  {
    walls: ['#f3a279', '#8ad1af', '#f6c688', '#63afa9', '#f1acaf', '#e4dfbe'],
    night: '#21415a',
    trim: '#346675',
    fascia: '#1c8085',
    roof: '#6b94b7',
    flash: '#caeefe',
    clay: ['#30a6af', '#bb6045', '#64948a', '#808fac'],
    snow: ['#fffae9', '#eafffd', '#9fcaef'],
    shadow: ['#d4fafe', '#9ad4ed', '#6aa3c2'],
    road: ['#d1f0f4', '#8cc2d5'],
    haze: 0xffe4d995,
    groundShadow: '#16739464',
  },
  // Himalayan hillside. Chalk walls, painted red lintels and golden trim.
  {
    walls: ['#f7e5c6', '#f4d8a4', '#efd8c3', '#d19e6e', '#faf1de', '#eec890'],
    night: '#3b2034',
    trim: '#6c2932',
    fascia: '#a93628',
    roof: '#474a6e',
    flash: '#99baca',
    clay: ['#4c6070', '#a1483c', '#467172', '#41658c'],
    snow: ['#fffcec', '#d5eaff', '#8cb8f8'],
    shadow: ['#deedff', '#98bdee', '#638bd8'],
    road: ['#c7e3ff', '#819ada'],
    haze: 0xffffbd89,
    groundShadow: '#213e8170',
  },
];

export function surface(w, h, draw) {
  const c = typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h);
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
  return c;
}

export function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function pixels(c) {
  const w = c.width,
    h = c.height;
  const data = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h);
  return { w, h, pixels: new Uint32Array(data.data.buffer) };
}

function texture(w, h, density, paint) {
  let c = surface(w, h, paint);
  const mips = [pixels(c)];
  for (let i = 1; i < 4; i++) {
    w >>= 1;
    h >>= 1;
    const next = surface(w, h, (g) => g.drawImage(c, 0, 0, w, h));
    mips.push(pixels(next));
    c.width = c.height = 1;
    c = next;
  }
  c.width = c.height = 1;
  return { density, mips };
}

function band(g, x, y, w, h, ...stops) {
  const p = g.createLinearGradient(x, y, x, y + h);
  for (let i = 0; i < stops.length; i++) p.addColorStop(i / (stops.length - 1), stops[i]);
  g.fillStyle = p;
  g.fillRect(x, y, w, h);
}

function glow(g, x, y, w, h, hot, cool) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const p = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  p.addColorStop(0, hot);
  p.addColorStop(0.44, cool);
  p.addColorStop(1, cool.slice(0, 7) + '00');
  g.fillStyle = p;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

function dot(g, x, y, r, c, ry = r) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  g.fill();
}

function plaster(g, w, h, theme, rnd, coat) {
  g.fillStyle = coat;
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 12) {
    g.fillStyle = '#41214825';
    g.fillRect(0, y, w, 1.3);
    g.fillStyle = '#ffffff1d';
    g.fillRect(0, y + 1, w, 1);
    for (let x = y % 24 === 0 ? -16 : 0; x < w; x += 32) {
      const v = rnd(),
        u = rnd();
      if (theme !== 0 || v > 0.86) {
        g.fillStyle = '#25346620';
        g.fillRect(x, y, 1.3, 12);
        g.fillStyle = '#ffffff13';
        g.fillRect(x + 1, y + 1, 2, 10);
      }
      g.fillStyle = u > 0.5 ? '#ffffff13' : '#301a300e';
      g.fillRect(x + 1, y + 1, 31, 11);
    }
  }
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = rnd() > 0.5 ? '#fffcf039' : '#5318371e';
    g.fillRect(rnd() * w, rnd() * h, rnd() * 5 + 0.5, rnd() * 3 + 0.5);
  }
}

function lantern(g, x, y, scale) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  line(g, '#30152b', 2, 0, -35, 0, 38);
  dot(g, 0, 0, 13, '#6c172f', 20);
  dot(g, 0, 0, 11.5, '#ed422e', 18);
  glow(g, 0, -1, 13, 21, '#ffef86', '#ff9126dc');
  glow(g, 0, 0, 46, 51, '#ffe78156', '#ff7c1c57');
  for (let y = -11; y <= 11; y += 6) line(g, '#a72b216d', 1, -10, y, 10, y);
  g.fillStyle = '#552030';
  g.fillRect(-7, -21, 14, 4);
  g.fillRect(-7, 16, 14, 4);
  g.fillStyle = '#ffb144';
  g.fillRect(-2, 19, 4, 12);
  g.restore();
}

function windowBay(g, p, x, y, w, h, theme, lit, door = false) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#33153683';
  g.fillRect(-6, 3, w + 16, h + 13);
  g.fillStyle = p.trim;
  g.fillRect(-6, -5, w + 12, h + 11);
  g.strokeStyle = theme ? '#ffe2bf' : '#b37352';
  g.lineWidth = 2.3;
  g.strokeRect(-6, -6, w + 13, h + 12);
  band(g, 0, 0, w, h, ...(lit ? ['#f48144', '#ffbe51', '#fff1a5', '#f18d47'] : ['#1c1d41', '#3c466c', '#737ca0']));
  if (lit) {
    poly(g, '#fffbe86e', 0, 0, w, 0, w, 4, 1, h * 0.73, 0, h * 0.64);
    g.fillStyle = '#be6232bb';
    g.fillRect(3, h * 0.74, w * 0.3, h * 0.26);
    g.fillStyle = '#c04a354f';
    g.fillRect(w * 0.81, h * 0.5, w * 0.19, h * 0.5);
    dot(g, w * 0.43, h * 0.15, 4, '#fff8c5');
  } else {
    poly(g, '#a49ce779', 0, 0, w * 0.63, 0, 0, h * 0.65);
  }
  const panes = theme === 0 ? 6 : 2;
  g.fillStyle = p.night;
  for (let j = 1; j < panes; j++) g.fillRect((w * j) / panes - 1, 0, j === panes / 2 ? 3.8 : 1.6, h);
  for (let j = 1; j < (theme ? 3 : 5); j++) g.fillRect(0, (h * j) / (theme ? 3 : 5), w, theme ? 2.5 : 1.55);
  if (door) {
    band(g, 1, h * 0.61, w - 2, h * 0.4, p.fascia, p.trim);
    g.strokeStyle = '#efa77c';
    g.lineWidth = 1;
    for (let j = 0; j < 2; j++) g.strokeRect(j * w * 0.5 + 5, h * 0.66, w * 0.5 - 10, h * 0.29);
    dot(g, w * 0.62, h * 0.7, 2.8, '#ffd57b');
  }
  if (theme === 1) {
    g.fillStyle = p.trim;
    g.fillRect(-16, -13, w + 32, 7);
    g.fillStyle = '#ffe7d4';
    g.fillRect(-16, -16, w + 32, 4);
    g.fillStyle = '#fff5f1';
    g.fillRect(-12, h + 2, w + 24, 5);
  }
  if (theme === 2) {
    for (const side of [-18, w + 6]) {
      g.fillStyle = p.trim;
      g.fillRect(side, -2, 13, h + 4);
      for (let j = 0; j < h; j += 6) {
        g.fillStyle = '#8eb8df';
        g.fillRect(side + 1, j, 10, 1.8);
      }
    }
    g.fillStyle = '#effaff';
    g.fillRect(-8, h + 2, w + 16, 5);
  }
  if (lit && theme !== 2) glow(g, w * 0.5, h * 0.52, w * 0.87, h * 0.98, '#ffca5c24', '#ff98393b');
  g.restore();
}

// Local architecture is baked into the same 512x256 wall tile budget.
// Large glass towers, gilded arches and red brick are identifiable even
// at a grazing angle, with no per-frame draw calls for the details.
function glassWall(g, p, style, rnd) {
  const levels = style >= 6 ? 3 : 2,
    n = style % 2 ? 6 : 8;
  const pitch = 512 / n,
    rise = 244 / levels;
  band(g, 0, 0, 512, 256, '#ffae88', p.fascia, p.night);
  if (style % 3 === 1) plaster(g, 512, 256, 5, rnd, '#a55b5e');
  for (let j = 0; j < levels; j++) {
    const y = j * rise;
    for (let i = 0; i < n; i++) {
      const x = i * pitch;
      const lit = rnd() < 0.49;
      const colors = lit ? ['#eb6b53', '#ffc659', '#ffe9b1', '#f78046'] : ['#344673', '#a671a1', '#ff938d', '#765078'];
      const inset = style % 3 === 1 ? 8 : 3;
      band(g, x + inset, y + 5, pitch - 2 * inset, rise - 14, ...colors);
      g.fillStyle = lit ? '#67376165' : '#231e50b8';
      g.fillRect(x + 4, y + rise * 0.79, pitch - 8, rise * 0.17);
      g.fillRect(x + 10, y + rise * 0.67, pitch * 0.3, rise * 0.19);
      g.fillStyle = '#fddfd562';
      g.fillRect(x + 4, y + 8, pitch - 7, 2.5);
      poly(g, '#fff0e833', x + 4, y + 7, x + pitch - 5, y + 7, x + pitch - 5, y + 15, x + 4, y + rise * 0.65);
      if (lit && rnd() > 0.29) {
        g.fillStyle = '#ffffee';
        g.fillRect(x + pitch * 0.21, y + 14, pitch * 0.55, 3);
      }
      if (style % 3 !== 1) band(g, x - 3, y, 7, rise, '#ada2ba', p.night, p.trim);
      g.fillStyle = '#160c30cd';
      g.fillRect(x, y + rise * 0.61, pitch, 2.4);
    }
    band(g, 0, y, 512, 9, '#cabbde', p.night, p.walls[style % 6]);
  }
  if (style % 3 === 0) {
    for (let y = 7; y < 220; y += 80) {
      for (let x = 38; x < 170; x += 6) line(g, p.night, 2, x, y + 29, x, y + 52);
      line(g, p.night, 5, 32, y + 30, 172, y + 30);
      line(g, p.night, 10, 32, y + 54, 172, y + 54);
      line(g, p.snow[0], 3, 32, y + 49, 172, y + 49);
      for (const off of [0, 25]) line(g, p.night, 5, 41 + off, y + 53, 133 + off, y + 130);
      for (let off = 0; off < 90; off += 12)
        line(g, p.night, 3, 41 + off, y + 51 + off * 0.84, 66 + off, y + 51 + off * 0.84);
    }
  }
  band(g, 0, 0, 512, 40, '#1b102fe0', '#63356000');
  band(g, 0, 241, 512, 15, p.fascia, p.night);
}

function localWindow(g, p, theme, x, y, w, h, door, lit, style) {
  const cx = x + w / 2;
  if (theme === 3) {
    // Rounded white and gold carved surrounds.
    dot(g, cx, y + 2, w * 0.62, '#ffdda0', 21);
    dot(g, cx, y + 2, w * 0.5, p.fascia, 17);
    dot(g, cx, y + 2, w * 0.44, lit ? '#ffcb50' : p.roof, 12);
    for (let j = -1; j < 2; j++) line(g, p.trim, 2, cx, y + 2, cx + w * 0.33 * j, y - 9);
    for (const s of [-1, 1]) {
      const u = cx + s * (w * 0.5 + 9);
      band(g, u - 4, y, 8, h + 3, '#fffade', '#fab469', '#fffbe0');
      for (const z of [y, y + h - 4]) band(g, u - 7, z, 14, 6, '#fffad1', '#dc8147');
    }
    band(g, x - 14, y + h, w + 28, 10, p.snow[0], '#eda43e', p.fascia);
    poly(g, '#ffc646', cx - 6, y - 20, cx, y - 30, cx + 6, y - 20, cx, y - 15);
  } else if (theme === 4) {
    // Sash windows and tall Victorian entry doors.
    const chalk = '#ffe4c3';
    g.strokeStyle = chalk;
    g.lineWidth = 4;
    g.strokeRect(x - 2, y - 2, w + 4, h + 4);
    if (!door) {
      line(g, chalk, 3, cx, y, cx, y + h);
      line(g, chalk, 5, x, y + h * 0.51, x + w, y + h * 0.51);
    } else {
      const paint = ['#9f2f2c', '#27584e', '#193566'][style % 3];
      const top = y + h * 0.26;
      band(g, x, top, w, h * 0.74, p.trim, paint, paint);
      for (const v of [0.34, 0.6])
        for (const s of [-1, 1]) {
          g.strokeStyle = '#f8dfb993';
          g.lineWidth = 1.5;
          g.strokeRect(cx + s * w * 0.22 - w * 0.165, y + h * v, w * 0.33, h * 0.2);
        }
      g.fillStyle = '#fac171';
      g.fillRect(cx - w * 0.21, y + h * 0.84, w * 0.42, 4);
      dot(g, x + w * 0.84, y + h * 0.57, 2.7, '#ffe49c');
    }
    band(g, x - 12, y - 13, w + 24, 10, '#fffbf2', '#ebc5a5', '#805a57');
    band(g, x - 11, y + h + 4, w + 22, 7, p.snow[0], '#ddbfad', '#947a6a');
  } else if (theme === 6) {
    // Sea-green shutters with contrasting diamond-shaped vents.
    band(g, x - 10, y - 9, w + 20, 7, '#fffaf0', '#c4dad5');
    for (const s of [-1, 1]) {
      const u = cx + s * (w * 0.5 + 13);
      g.fillStyle = p.fascia;
      g.fillRect(u - 6, y, 12, h);
      for (let j = 8; j < h; j += 8) line(g, '#c2edda', 2, u - 5, y + j, u + 5, y + j);
    }
  } else if (theme === 7) {
    for (const s of [-1, 1]) {
      const u = cx + s * (w * 0.5 + 10);
      band(g, u - 7, y - 5, 14, h + 15, p.fascia, p.trim, p.night);
      line(g, '#f7a733', 2.5, u, y - 3, u, y + h + 5);
    }
    band(g, x - 21, y - 17, w + 42, 16, p.night, '#d54123', '#f9c253', p.trim);
    band(g, x - 16, y + h + 5, w + 32, 9, '#fdaa49', p.fascia, p.night);
    for (let i = 0; i < 4; i++) dot(g, x + (w * (i + 0.5)) / 4, y - 10, 3, '#fff5e4');
  }
}

function facade(p, theme, style) {
  const rnd = seed(style * 467 + theme * 997 + 123);
  return texture(512, 256, 45, (g, w, h) => {
    if (theme === 5) return glassWall(g, p, style, rnd);
    plaster(g, w, h, theme, rnd, p.walls[style % p.walls.length]);
    if (theme === 4) {
      for (let j = 0; j < 256; j += 12) {
        line(g, '#ffeecd4f', 1.5, 0, j, 512, j);
        for (let x = j % 24 ? -16 : 0; x < 512; x += 32) line(g, '#ffe2b74c', 1.4, x, j, x, j + 12);
      }
    }
    if (theme === 6) for (let y = 0; y < 256; y += 16) band(g, 0, y, 512, 3, '#0c6d7953', '#fffef566');
    if (theme === 7) band(g, 0, 0, w, 36, p.night, p.trim, p.fascia, '#f39734', p.trim);
    const double = style >= 6,
      count = style % 3 === 0 ? 4 : 5;
    const stride = w / count,
      tall = double ? 104 : 164;
    for (let i = 0; i <= +double; i++) {
      const top = i ? 135 : double ? 24 : 41;
      for (let k = 0; k < count; k++) {
        const door = (i || !double) && k === (style % 2 ? 1 : count - 2);
        const width = stride * (theme === 0 ? 0.77 : theme === 7 ? 0.55 : door ? 0.57 : 0.46);
        const hh = tall * (door ? 1 : 0.75);
        const x = (k + 0.5) * stride - width * 0.5,
          y = top + tall - hh - 7;
        const lit = rnd() > [0.18, 0.18, 0.61, 0.12, 0.32, 0.41, 0.56, 0.28][theme];
        windowBay(g, p, x, y, width, hh, theme, lit, door);
        if (theme > 2) localWindow(g, p, theme, x, y, width, hh, door, lit, style);
        if (!theme) {
          band(g, k * stride - 6, 0, 12, h, p.trim, p.fascia, p.trim);
          g.fillStyle = '#ffcda163';
          g.fillRect(k * stride, 1, 2, h);
        }
      }
    }
    // Snow sits unevenly on the handrails. Tiny lights in recesses contrast
    // with the dark contact band under the eaves.
    if (theme <= 2 && (!theme || double || style % 3 !== 0)) {
      const y = double ? 116 : 198;
      g.fillStyle = '#341b3281';
      g.fillRect(0, y + 7, w, 15);
      for (let i = 0; i < 512; i += theme === 1 ? 12 : 19) {
        const bar = i % 6 ? 3 : 5;
        g.fillStyle = p.night;
        g.fillRect(i, y - 26, bar, 34);
        if (theme === 1) {
          g.strokeStyle = p.night;
          g.lineWidth = 1.9;
          g.beginPath();
          g.ellipse(i + 6, y - 9, 5, 8, 0, 0, 6.283);
          g.stroke();
        }
      }
      band(g, 0, y + 3, w, 12, p.fascia, p.night);
      g.fillStyle = p.night;
      g.fillRect(0, y - 29, w, 5);
      g.fillStyle = p.snow[0];
      g.fillRect(0, y - 33, w, 4);
      for (let x = 4; x < w; x += 6) dot(g, x, y - 32, 5, p.snow[0], rnd() * 3 + 1);
    }
    if (!theme) {
      for (const x of [12, 500]) {
        g.fillStyle = p.night;
        g.fillRect(x - 10, 0, 20, h);
        g.fillStyle = p.trim;
        g.fillRect(x - 8, 0, 14, h);
        g.fillStyle = '#eb8441';
        g.fillRect(x - 5, 0, 2, h);
      }
      for (const x of [30, 478]) lantern(g, x, 68, double ? 0.88 : 1.1);
    } else if (theme === 1) {
      for (const x of [18, 494]) {
        band(g, x - 15, 0, 30, h, '#bb9989', '#ffdeb7', '#a2817c');
        for (let i = 0; i < h; i += 19) ((g.fillStyle = '#7c4e405f'), g.fillRect(x - 15, i, 30, 2));
      }
    } else if (theme === 2 || theme === 6) {
      g.fillStyle = '#fff8dc';
      g.fillRect(0, 4, w, 10);
      g.fillStyle = '#6087a5';
      g.fillRect(0, 0, 11, h);
      g.fillRect(w - 11, 0, 11, h);
    }
    if (theme === 3 || theme === 4) {
      for (const x of [11, 501]) {
        band(g, x - 10, 0, 20, 245, '#ffe2bd', theme === 4 ? '#be8d73' : '#ffd35d', '#e7ba85');
        for (let y = 0; y < 240; y += 20) line(g, p.trim + '8f', 1.4, x - 11, y, x + 11, y);
      }
    }
    if (theme === 6) {
      const y = double ? 111 : 192;
      g.fillStyle = '#22686e78';
      g.fillRect(0, y + 6, w, 9);
      for (let x = 0; x < 512; x += 28) {
        line(g, '#fffde9', 4, x, y, x + 28, y - 28);
        line(g, '#fffde9', 4, x, y - 28, x + 28, y);
      }
      for (const j of [y, y - 31]) band(g, 0, j, w, 7, '#ffffff', '#a0b6ac');
    }
    if (theme === 7) {
      for (const x of [12, 500]) band(g, x - 9, 0, 18, 243, p.fascia, p.trim, p.night);
      for (const y of [16, 226])
        for (let x = 0; x < 512; x += 16) {
          g.fillStyle = x % 32 ? '#f2bb4f' : '#2d8581';
          g.fillRect(x, y, 10, 6);
        }
    }
    band(g, 0, 231, w, 25, p.night, p.night, p.trim);
    for (let x = 0; x < w; x += 28) {
      g.fillStyle = '#ffffe33c';
      g.fillRect(x + 1, 233, 26, 16);
    }
    band(g, 0, 0, w, 63, '#081138c6', '#17143158', '#27385600');
    band(g, 0, 0, w, 11, p.shadow[2], p.night);
    if (theme === 2 || theme === 6) {
      // Stitched canvas shade and scalloped valance.
      const y = double ? 127 : 24;
      for (let i = 0; i < 14; i++) {
        const x = 102 + i * 22,
          c =
            i % 2 === 1
              ? '#fff5cc'
              : theme === 6
                ? style % 2
                  ? '#3bbaa5'
                  : '#4297d6'
                : style % 2
                  ? '#ffa046'
                  : '#ec4e48';
        g.fillStyle = c;
        g.fillRect(x, y, 22, 16);
        dot(g, x + 11, y + 15, 11, c, 7);
      }
    }
  });
}

function tiles(p, theme, style) {
  // Separate surface layers keep the powder pattern independent of the
  // underlying slates. The grain stays locked to the roof as the camera turns.
  const r = seed(849 + style * 76 + theme * 129);
  return texture(512, 256, 40, (g, w, h) => {
    const shadow = style % 2 === 1;
    const snow = shadow ? p.shadow : p.snow;
    const flat = style >= 6,
      sparse = style > 1;
    const cap = ['#35466b', '#614564', '#496f8f', '#944522', '#44567b', '#69385c', '#416781', '#92361f'][theme];
    const plate = style >> 1;
    const clay = (p.clay ||
      [
        ['#364c7f', '#424469', '#463d5d', '#4e627e'],
        ['#504c72', '#4f4867', '#675879', '#745265'],
        ['#416089', '#b55743', '#348583', '#3981b8'],
      ][theme])[plate];
    const tileW = [16, 24, 21, 28, 25, 48, 12, 34][theme];
    const tileH = [31, 18, 31, 20, 18, 46, 81, 34][theme];
    const rounded = theme === 1 || theme === 3 || theme === 4;
    g.fillStyle = clay;
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < h; j += tileH) {
      const shift = rounded && (j / tileH) % 2 ? tileW / 2 : 0;
      for (let x = shift - tileW; x < w; x += tileW) {
        const stripe = g.createLinearGradient(x, 0, x + tileW, 0);
        if (theme === 0 || theme === 6) {
          stripe.addColorStop(0, '#23375e');
          stripe.addColorStop(0.25, clay);
          stripe.addColorStop(0.6, p.flash + '72');
          stripe.addColorStop(1, '#162241cc');
        } else {
          stripe.addColorStop(0, '#162241c6');
          stripe.addColorStop(0.14, clay);
          stripe.addColorStop(0.74, clay);
          stripe.addColorStop(0.92, p.flash + '67');
          stripe.addColorStop(1, '#26305264');
        }
        g.fillStyle = stripe;
        g.fillRect(x, j, tileW, tileH);
        g.fillStyle = r() > 0.55 ? '#06163329' : '#ede7ff21';
        g.fillRect(x + 1, j + 1, tileW - 2, tileH - 2);
        const depth = rounded ? (theme === 3 ? 6 : Math.min(4, tileH * 0.24)) : 1.55;
        for (const i of [0, 1]) {
          g.beginPath();
          g.moveTo(x, j + i * 1.6);
          g.quadraticCurveTo(x + tileW / 2, j + depth * 2 + i * 1.6, x + tileW, j + i * 1.6);
          g.strokeStyle = i ? p.flash + '88' : '#1f2846a5';
          g.lineWidth = i ? 1.4 : 2.6;
          g.stroke();
        }
      }
    }
    // Broad wind-scoured patches and smaller drifts across the channels.
    const bare = g.getImageData(0, 0, w, h);
    band(g, 0, 0, w, h, snow[0], snow[1], snow[1], snow[1]);
    for (let i = 0; i < 38; i++) {
      const x = r() * w,
        y = r() * h;
      const icy = r() < 0.25 ? snow[2] : snow[0];
      glow(g, x, y, 30 + r() * 110, 25 + r() * 67, icy + 'a5', icy + '52');
    }
    const covered = g.getImageData(0, 0, w, h);
    const src = bare.data,
      out = covered.data;
    const salt = Float32Array.from({ length: 128 * 128 }, () => r() - 0.5);
    const gust = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        dx = x - i,
        dy = y - j;
      const a = (i & 127) + ((j & 127) << 7),
        b = ((i + 1) & 127) + ((j & 127) << 7);
      return (
        (salt[a] * (1 - dx) + salt[b] * dx) * (1 - dy) +
        (salt[(a + 128) & 16383] * (1 - dx) + salt[(b + 128) & 16383] * dx) * dy
      );
    };
    const roll = Float32Array.from({ length: w }, (_, x) => Math.sin((x / tileW) * Math.PI * 2));
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k += 4) {
        const ridge = flat ? 0 : Math.max(0, 1 - y / 28);
        const rim = Math.max(0, 1 - Math.min(x, w - x, h - y) / 42);
        const flake = r() - 0.5;
        const groove = roll[x];
        const pile = gust(x / 107, y / 78) + gust((x + 164) / 37, y / 23) * 0.69 + gust(x / 11, (y + 248) / 9) * 0.31;
        const powder = Math.min(
          1,
          Math.max(
            0.03,
            (sparse ? 0.76 : 1.19) +
              (theme === 7 ? 0.16 : theme === 3 ? -0.09 : 0) +
              pile * 1.74 +
              0.185 * groove +
              ridge * 2.5 -
              rim * 0.86 +
              flake * 0.16,
          ),
        );
        const value = (rounded || theme === 5 ? 3.8 : 7.3) * groove + flake * 12 + pile * 17 - (y % tileH < 2 ? 6 : 0);
        const sparkle = flake > 0.493 ? 32 : 0;
        for (let u = 0; u < 3; u++) out[k + u] = src[k + u] * (1 - powder) + (out[k + u] + value) * powder + sparkle;
      }
    g.putImageData(covered, 0, 0);
    // Glazed ridge caps overlap by one seam. They stay flush to the
    // collision surface, even when a row ends partway along a long house.
    if (!flat) {
      band(g, 0, 0, w, 15, snow[0], snow[1], snow[2], cap, cap + '00');
      for (let x = 0; x < w; x += 25) {
        line(g, cap + 'c8', 1.8, x, 0, x + 1.8, 11);
        line(g, '#ffffff83', 1, x + 1.8, 0, x + 3.5, 11);
        if (r() > 0.55) glow(g, x, 0, 22, 12, snow[0] + 'f6', snow[1] + 'aa');
      }
    }
    for (const side of [0, w - 9]) {
      band(g, side, 0, 9, h, snow[0], snow[1], snow[1], snow[0]);
      g.fillStyle = cap + '87';
      g.fillRect(side ? side - 2 : 9, 0, 2, h);
    }
    for (let x = 0; x < w; x += 5) dot(g, x, h - 2, 4, snow[0], 2 + r() * 4);
    band(g, 0, h - 5, w, 5, snow[0], snow[1]);
  });
}

function plank(p, theme) {
  return texture(256, 64, 32, (g, w, h) => {
    band(g, 0, 0, w, h, p.night, p.fascia, p.trim, p.roof);
    for (let x = 0; x < w; x += 15) {
      line(g, p.night, 2, x, 0, x, 64);
      line(g, '#ffffff28', 1.3, x + 2, 0, x + 2, 64);
    }
    if (theme === 1) line(g, p.trim, 6, 0, 3, 256, 54);
  });
}

function stack(p) {
  return texture(64, 128, 59, (g, w, h) => {
    band(g, 0, 0, w, h, p.fascia, p.trim, p.trim);
    for (let y = 0; y < h; y += 14) {
      line(g, '#ffe4b56e', 1.7, 0, y, w, y);
      for (let x = (y / 14) % 2 ? 14 : 0; x < w; x += 28) line(g, '#ffe4b56e', 1.4, x, y, x, y + 14);
    }
    band(g, 0, 0, w, 25, p.snow[0], p.snow[0], p.roof, p.night, p.fascia);
    g.fillStyle = '#25183475';
    g.fillRect(0, 0, 9, h);
  });
}

function metal(p) {
  return texture(32, 32, 6, (g, w, h) => band(g, 0, 0, w, h, p.snow[0], p.night, p.trim, p.night));
}

function fascia(p, theme, tint) {
  return texture(512, 32, 42, (g, w, h) => {
    band(g, 0, 0, w, h, p.snow[0], p.snow[2], p.roof, p.trim, p.fascia, p.night);
    for (let i = 0; i < w; i += 16) {
      dot(g, i + 8, 10, 7, p.night, 4.5);
      dot(g, i + 8, 9, 5.5, p.roof, 4);
      dot(g, i + 8, 8, 2.7, p.shadow[1], 2);
      g.fillStyle = theme ? '#fff8dd80' : '#ed90468a';
      g.fillRect(i + 3, 21, 11, 3);
      if (!theme) {
        g.fillStyle = '#45b098';
        g.fillRect(i + 4, 26, 7, 3);
      }
    }
    if (theme === 3 || theme === 7) {
      const accents =
        theme === 3 ? ['#ffc356', '#fff2ab', '#ffa448'] : ['#346ecf', '#fefefa', '#ce3232', '#209077', '#f8c543'];
      for (let x = 0; x < w; x += 16) {
        const c = accents[(x / 16) % accents.length];
        poly(g, c, x, 20, x + 8, 12, x + 16, 20, x + 8, 29);
      }
    }
    band(g, 0, 0, w, 6, p.snow[0], p.snow[1], p.shadow[1]);
    if (tint) band(g, 0, 6, w, 11, tint, '#fff8d0', tint, tint);
  });
}

function gable(p, theme) {
  return texture(256, 64, 28, (g, w, h) => {
    band(g, 0, 0, w, h, p.night, p.trim, p.walls[3]);
    g.lineWidth = 5;
    for (let x = 0; x < w; x += 15) line(g, p.trim, 2, x, 0, x, h);
    for (const s of [-1, 1]) {
      line(g, p.trim, 6, 128, 10, 128 + 66 * s, 64);
      line(g, p.night, 13, 128, 1, 128 + 128 * s, 64);
    }
    line(g, p.trim, 6, 128, 0, 128, 64);
    if (theme) {
      dot(g, 128, 40, 18, p.night, 16);
      dot(g, 128, 40, 14, '#ffb052', 12);
      line(g, p.trim, 3, 112, 40, 144, 40);
      line(g, p.trim, 3, 128, 28, 128, 54);
    }
  });
}

function ground(v, p) {
  return texture(1024, 1024, 5, (g, w, h) => {
    const rng = seed(54450);
    band(g, 0, 0, w, h, p.road[1], p.road[0], p.road[0], p.road[1]);
    for (let i = 0; i < 23000; i++) {
      const x = rng() * w,
        y = rng() * h;
      g.fillStyle = rng() > 0.4 ? '#ffffff21' : '#41517b12';
      g.fillRect(x, y, 0.6 + rng() * 2, 0.6 + rng() * 2);
    }
    for (let i = 0; i < 66; i++) {
      const x = rng() * w,
        y = rng() * h;
      glow(g, x, y, 16 + rng() * 28, 29 + rng() * 11, '#ffffff61', '#ffffff32');
    }
    g.save();
    g.translate(512, 512);
    g.scale(1024 / 196, 1024 / 196);
    // Melted patches expose rows of paving stones. Small staggered
    // tracks trace the courtyards without suggesting a racing line.
    for (let j = 0; j < 190; j++) {
      const x = rng() * 164 - 82,
        z = rng() * 178 - 89;
      const runs = 3 + Math.floor(rng() * 5);
      const tint = rng() > 0.43 ? '#5c72952a' : '#53619725';
      for (let v = 0; v < runs; v++)
        for (let u = 0; u < runs; u++) {
          if (rng() < 0.34) continue;
          const tx = x + u * 0.62 + (v % 2) * 0.31,
            tz = z + v * 0.38;
          g.fillStyle = tint;
          g.fillRect(tx, tz, 0.58, 0.34);
          g.fillStyle = '#ffffff57';
          g.fillRect(tx, tz + 0.26, 0.58, 0.066);
        }
    }
    for (let i = 0; i < 11; i++) {
      const sx = (i - 5) * 14.1;
      const wander = (z) => sx + Math.sin(i * 0.7 + z * 0.119) * 3.1 + Math.cos(2.2 * i + z * 0.08) * 1.31;
      g.beginPath();
      for (let z = -92; z <= 92; z += 0.65) g.lineTo(wander(z), z);
      g.lineWidth = 1.68;
      g.strokeStyle = '#52628e16';
      g.stroke();
      g.lineWidth = 1.4;
      g.strokeStyle = '#ffffff1f';
      g.stroke();
      for (let step = -118; step < 118; step++) {
        const z = 0.74 * step,
          x = wander(z) + 0.14 * (step % 2 === 0 ? -1 : 1);
        if (rng() > 0.18) {
          dot(g, x, z + 0.1, 0.16, '#ffffff8e', 0.22);
          dot(g, x, z, 0.16, '#40528c75', 0.22);
        }
      }
    }
    for (const house of v.houses) {
      const x = house.x - house.w / 2,
        z = house.z - house.d / 2;
      const d = house.eave - house.base;
      poly(
        g,
        p.groundShadow,
        x,
        z,
        x + d * 0.55,
        z - d * 0.42,
        x + house.w + d * 0.55,
        z - d * 0.42,
        x + house.w + d * 0.55,
        z + house.d - d * 0.42,
        x + house.w,
        z + house.d,
        x,
        z + house.d,
      );
      for (let i = 1; i < 7; i++) {
        g.fillStyle = '#14255514';
        g.fillRect(x - 0.22 * i, z - 0.22 * i, house.w + 0.44 * i, house.d + 0.44 * i);
      }
      for (const k of [-1, 1]) {
        const light = v.theme === 2 || v.theme === 6 ? '#ffebaf65' : '#ffbb657a';
        glow(g, house.x, house.z + house.d * k * 0.5, house.w * 0.5, 3.45, light, '#ff9f433a');
      }
    }
    g.restore();
  });
}

export function villageInk(village) {
  const theme = village.theme,
    p = schemes[theme];
  return {
    haze: p.haze,
    walls: Array.from({ length: 12 }, (_, i) => facade(p, theme, i)),
    trim: colors.map((c) => fascia(p, theme, c)),
    slopes: Array.from({ length: 8 }, (_, i) => tiles(p, theme, i)),
    fascia: fascia(p, theme),
    gable: gable(p, theme),
    ground: { ...ground(village, p), ground: true },
    plank: plank(p, theme),
    stack: stack(p),
    metal: metal(p),
  };
}

export function shine(c) {
  return pixels(surface(64, 64, (g) => glow(g, 32, 32, 32, 32, c + 'ff', c + '63')));
}

export function hatchling(color) {
  return [true, false].map((front) =>
    surface(144, 160, (g) => {
      const dark = '#111b39';
      dot(g, 72, 148, 37, '#1f27505d', 7);
      for (const x of [54, 89]) dot(g, x, 139, 19, '#ff9e21', 10);
      const coat = g.createRadialGradient(60, 43, 7, 64, 73, 72);
      coat.addColorStop(0, '#657296');
      coat.addColorStop(0.65, '#162745');
      coat.addColorStop(1, '#0e1934');
      g.fillStyle = coat;
      g.beginPath();
      g.ellipse(72, 89, 45, 56, 0, 0, Math.PI * 2);
      g.fill();
      for (const s of [-1, 1]) {
        g.save();
        g.translate(72 + 42 * s, 87);
        g.rotate(-s * 0.68);
        dot(g, 0, 7, 10, dark, 22);
        g.restore();
      }
      if (front) {
        dot(g, 72, 104, 36, '#ebf6ff', 35);
        for (let x of [55, 89]) {
          dot(g, x, 69, 21, '#ffffff', 23);
          dot(g, x, 66, 6, dark, 7);
          dot(g, x + 1, 64, 2, 'white');
          dot(g, x + (x < 70 ? -8 : 8), 76, 5, '#feb6a9', 2.5);
        }
        poly(g, '#ff9b23', 58, 77, 72, 70, 86, 77, 72, 85);
        poly(g, '#ffcc47', 58, 77, 72, 70, 86, 77, 72, 78);
      }
      g.lineCap = 'round';
      line(g, dark, 17, 31, 93, 74, 99, 113, 90);
      line(g, color, 13, 31, 93, 74, 99, 113, 90);
      line(g, color, 13, 103, 94, 123, 111, 135, 107);
      line(g, dark, 20, 34, 39, 69, 34, 110, 44);
      dot(g, 72, 36, 38, color, 21);
      line(g, '#fff9f4', 13, 34, 42, 69, 37, 110, 46);
      for (let k = 0; k < 11; k++)
        line(g, '#a292a84c', 2, 34 + 7 * k, 41 + Math.abs(k - 5.5), 35 + 7 * k, 33 + Math.abs(k - 5.5));
      line(g, '#ffffff8c', 4, 37, 33, 69, 28, 105, 37);
      dot(g, 65, 14, 12, 'white', 11);
    }),
  );
}

export function beacon(color, index) {
  return surface(128, 128, (g) => {
    glow(g, 64, 64, 64, 64, color + 'ec', color + '5d');
    const glyph = (r, c) => {
      g.beginPath();
      g.fillStyle = c;
      if (index === 3) {
        g.save();
        g.translate(64, 64);
        g.scale(r / 42, r / 42);
        g.moveTo(0, 37);
        g.bezierCurveTo(-87, -22, -23, -57, 0, -24);
        g.bezierCurveTo(23, -57, 87, -22, 0, 37);
        g.restore();
      } else
        for (let j = 0; j < 10; j++) {
          const radius = j % 2 ? r * 0.57 : r;
          const a = (j * Math.PI) / 5;
          g.lineTo(64 + Math.sin(a) * radius, 64 - Math.cos(a) * radius);
        }
      g.closePath();
      g.fill();
    };
    glyph(40, '#472447');
    glyph(36, 'white');
    glyph(29, color);
    dot(g, 58, 56, 4, '#fffde8', 6);
  });
}

// Five tiny cels animate the paper folds with the front wing crossing the
// tail, keeping the edge highlights visible even at street viewing distance.
export function paperCrane() {
  return Array.from({ length: 5 }, (_, n) =>
    surface(192, 192, (g) => {
      const flap = n * 6;
      glow(g, 94, 94, 94, 90, '#fffde3', '#ffba287e');
      g.save();
      g.lineJoin = 'round';
      const fold = (fill, ...v) => {
        g.beginPath();
        for (let i = 0; i < v.length; i += 2) g.lineTo(v[i], v[i + 1]);
        g.closePath();
        g.lineWidth = 4;
        g.strokeStyle = '#8b4a23';
        g.stroke();
        g.fillStyle = fill;
        g.fill();
      };
      fold('#fcc042', 77, 111, 38, 35 + flap, 112, 107);
      poly(g, '#fff4ac', 79, 101, 38, 35 + flap, 107, 103);
      fold('#ffc022', 103, 97, 161, 71, 102, 129);
      poly(g, '#fff0a4', 101, 102, 161, 71, 108, 115);
      fold('#e78c11', 84, 124, 54, 102, 48, 60, 65, 91, 92, 103);
      poly(g, '#ffffad', 49, 62, 66, 91, 92, 103, 67, 100);
      fold('#ffba2a', 28, 80, 48, 60, 58, 74);
      poly(g, '#fffad5', 28, 80, 48, 60, 51, 67);
      fold('#ffd751', 56, 104, 101, 85, 132, 106, 93, 133);
      poly(g, '#ff9a0d', 56, 104, 105, 110, 93, 133);
      poly(g, '#fff6a9', 56, 104, 101, 85, 105, 110);
      fold('#ffcc37', 78, 101, 135, 36 + flap, 108, 118);
      poly(g, '#fffec0', 78, 101, 135, 36 + flap, 105, 88);
      poly(g, '#fff094', 78, 101, 105, 88, 108, 118);
      line(g, '#fffdec', 2, 135, 36 + flap, 108, 118);
      line(g, '#ffe899', 2, 78, 101, 108, 118);
      g.restore();
    }),
  );
}

export function skyDetail(theme) {
  return pixels(
    surface(144, 168, (g) => {
      if (!theme) {
        glow(g, 72, 83, 72, 84, '#fff29d', '#ff642448');
        band(g, 53, 54, 38, 60, '#e83e29', '#ff822f', '#fffdae');
        g.fillStyle = '#fff49994';
        g.fillRect(56, 54, 7, 60);
        dot(g, 72, 114, 19, '#fff8bf', 4.5);
        dot(g, 72, 54, 19, '#e94029', 4.5);
      } else if (theme === 1) {
        for (const sign of [-1, 1]) line(g, '#693955', 3, 72 + sign * 33, 93, 72 + sign * 10, 140);
        band(g, 59, 138, 26, 17, '#edbd72', '#af5d34', '#663745');
        const cloth = g.createLinearGradient(22, 12, 118, 110);
        cloth.addColorStop(0, '#ffdd72');
        cloth.addColorStop(0.5, '#fa5541');
        cloth.addColorStop(1, '#7c3157');
        g.fillStyle = cloth;
        g.beginPath();
        g.moveTo(62, 125);
        g.bezierCurveTo(-119, -42, 263, -42, 82, 125);
        g.fill();
        for (const bend of [-1, 0, 1]) {
          g.beginPath();
          g.moveTo(72 + 7 * bend, 123);
          g.bezierCurveTo(67 + bend * 58, 70, 59 + bend * 53, 20, 72 + bend * 24, 9);
          g.bezierCurveTo(85 + bend * 31, 27, 78 + bend * 42, 70, 72 + 7 * bend, 123);
          g.fillStyle = '#fff8d3e8';
          g.fill();
        }
      } else {
        const wing = (y) => {
          g.beginPath();
          g.moveTo(5, 78 + y);
          g.quadraticCurveTo(34, 49 + y, 72, 79 + y);
          g.quadraticCurveTo(112, 49 + y, 139, 78 + y);
          g.quadraticCurveTo(109, 65 + y, 72, 96 + y);
          g.quadraticCurveTo(35, 65 + y, 5, 78 + y);
          g.fillStyle = y ? '#5b6296' : '#fffbea';
          g.fill();
        };
        wing(8);
        wing(0);
      }
    }),
  );
}

// Shared by the downhill renderer and the village.
export { texture, band, glow, dot };
