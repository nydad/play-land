// The same hand-drawn shop lettering, windows and roof tiles as the
// 3D district. Bake each style into a small set of complete elevation sheets
// once per load, keeping object count and overdraw low on the racing frame.
import { rng, TAU } from './course.js';
import { poly, line } from './primitives.js';

const colors = [
  {
    snow: '#edf7ff',
    reflect: '#a9d0e3',
    road: '#acccda',
    dark: '#162f49',
    eave: '#4d2633',
    paint: '#00a7b5',
    tint: '#07356522',
  },
  {
    snow: '#fff0e4',
    reflect: '#dfbbc6',
    road: '#c699a4',
    dark: '#312745',
    eave: '#423b51',
    paint: '#ff9b17',
    tint: '#eb711a26',
  },
  {
    snow: '#abc9f1',
    reflect: '#669ade',
    road: '#30588f',
    dark: '#081e42',
    eave: '#4e426f',
    paint: '#2cecff',
    tint: '#0928854d',
  },
];
function strip(g, x, y, w, h, cs, vertical = true) {
  const ramp = g.createLinearGradient(x, y, vertical ? x : x + w, vertical ? y + h : y);
  cs.forEach((c, i) => ramp.addColorStop(i / (cs.length - 1), c));
  g.fillStyle = ramp;
  g.fillRect(x, y, w, h);
}
function noise(g, rng, n, w, h) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rng() < 0.65 ? '#ffffff50' : '#00428930';
    g.fillRect(rng() * w, rng() * h, 0.3 + rng() * 1.8, 0.25 + rng() * 1.65);
  }
}
function banner(g, w, h) {
  // A thin feather flag keeps the skyline and jump trajectory open.
  strip(g, 63, 18, 8, h - 18, ['#0b2448', '#84d2ea', '#0a1d3f'], false);
  strip(g, 46, h - 17, w - 46, 17, ['#123255', '#42dffd', '#103854']);
  g.save();
  g.beginPath();
  g.moveTo(68, 23);
  g.quadraticCurveTo(46, -4, 12, 5);
  g.lineTo(6, h * 0.82);
  g.lineTo(66, h * 0.89);
  g.closePath();
  g.clip();
  strip(g, 0, 0, w, h, ['#79fbff', '#0dbfff', '#1268ee', '#062357']);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? '#f4fdff' : '#0a1633';
      g.fillRect(6 + j * 15, i * 15, 15.4, 15.4);
    }
  for (let i = 0; i < 3; i++) {
    const y = 153 + i * 29;
    poly(g, '#ffffff', 12, y + 18, 36, y, 60, y + 18, 60, y + 31, 36, y + 13, 12, y + 31);
  }
  strip(g, 0, 0, w, h, ['#0a258544', '#ffffff16', '#0a278c32'], false);
  g.restore();
}
function antenna(g) {
  line(g, '#263c55', 3, 67, 193, 69, 13);
  line(g, '#8baaca', 1, 68, 191, 70, 16);
  for (let k = 0; k < 4; k++) {
    const y = 26 + k * 16;
    line(g, '#18294b', 2.5, 12 + k * 7, y, 117 - k * 6, y + 8);
    line(g, '#f0f8ff', 1.3, 12 + k * 7, y - 1.1, 117 - k * 6, y + 6.9);
  }
  line(g, '#293c4e', 2, 61, 27, 64, 110, 43, 192);
  g.fillStyle = '#ef583b';
  g.beginPath();
  g.arc(69, 11, 4, 0, TAU);
  g.fill();
}
function smokestack(g, p) {
  strip(g, 13, 42, 66, 100, [p.dark, p.eave, '#bc6647', '#743734'], false);
  strip(g, 80, 21, 40, 121, [p.dark, '#d9915c', '#673a43'], false);
  for (let [x, y, w] of [
    [5, 41, 80],
    [78, 20, 46],
  ]) {
    g.fillStyle = p.dark;
    g.fillRect(x, y, w, 10);
    g.fillStyle = p.snow;
    g.fillRect(x, y - 5, w, 6);
    g.fillStyle = p.reflect;
    g.fillRect(x, y, w, 3);
  }
  for (let i = 0; i < 7; i++) line(g, '#4d1b302e', 2, 13, 58 + i * 12, 79, 58 + i * 12);
  strip(g, 7, 128, 117, 10, [p.dark, p.snow]);
}
function lanternPost(g, p, fr) {
  const brass = fr ? '#eeb34a' : '#bad8f6';
  strip(g, 41, 53, 10, 231, [p.dark, brass, p.dark, p.dark], false);
  strip(g, 35, 236, 22, 51, [p.dark, '#5f7289', p.dark, p.dark], false);
  for (let h of [80, 101, 225]) strip(g, 36, h, 20, 6, [p.dark, brass, p.dark], false);
  g.fillStyle = p.dark;
  g.fillRect(25, 280, 41, 7);
  poly(g, p.dark, 19, 29, 74, 29, 61, 75, 32, 75);
  strip(g, 30, 34, 32, 31, ['#ffee6a', '#fff9e6', '#f5ab32']);
  line(g, p.dark, 3, 37, 28, 42, 75);
  line(g, p.dark, 3, 56, 28, 51, 75);
  poly(g, p.dark, 11, 30, 45, 6, 80, 30);
  poly(g, p.snow, 11, 28, 45, 3, 78, 28, 56, 22, 41, 20, 32, 24);
  line(g, p.dark, 2, 45, 1, 45, 10);
  if (fr)
    for (const s of [1, -1]) {
      g.beginPath();
      g.moveTo(46, 112);
      g.quadraticCurveTo(46 + 32 * s, 94, 46 + 13 * s, 74);
      g.lineWidth = 4;
      g.strokeStyle = p.dark;
      g.stroke();
    }
  const halo = g.createRadialGradient(46, 50, 1, 46, 50, 46);
  halo.addColorStop(0, '#fffecaa8');
  halo.addColorStop(1, '#ffb05200');
  g.fillStyle = halo;
  g.fillRect(0, 5, 92, 92);
}
function snowRoad(g, w, h, p, r, level) {
  // A street visible below the rooftops. Tyre grooves, slush at the kerb,
  // lane paint and zebra crossings are part of the moving ground texture.
  strip(g, 0, 0, w, h, [p.dark, p.road, p.reflect, p.road, p.road, p.reflect, p.road, p.dark], false);
  for (const sign of [-1, 1]) {
    for (const d of [0.19, 0.33]) {
      const x = w * (0.5 + d * sign);
      g.fillStyle = '#1f2f6335';
      g.fillRect(x - 7, 0, 14, h);
      g.fillStyle = '#e7f8fb54';
      g.fillRect(x - 5, 0, 3, h);
      g.fillRect(x + 2, 0, 1.7, h);
    }
    g.fillStyle = '#fffce1a8';
    g.fillRect(w * (0.5 + 0.26 * sign), 50, 5, h * 0.25);
    g.fillRect(w * (0.5 + 0.26 * sign), h * 0.65, 5, h * 0.22);
    g.fillStyle = '#ffd334';
    g.fillRect(w * 0.5 + sign * 5, 0, 3, h);
  }
  for (let i = 0; i < 19; i++) {
    g.fillStyle = '#f8fbfebd';
    g.fillRect(23 + i * 25, 9, 14, 47);
  }
  for (let i = 0; i < 660; i++) {
    g.fillStyle = r() > 0.6 ? '#eef8fe69' : '#11254c11';
    g.fillRect(w * r(), r() * h, r() * 3.7, r() * 37);
  }
  g.fillStyle = p.tint;
  g.fillRect(0, 0, w, h);
  // Lines of colour reflected in the slush below the lit storefronts.
  if (level) {
    for (let j = 0; j < 12; j++) {
      const x = (j * 0.083 + 0.062) * w,
        y = r() * h;
      g.save();
      g.translate(x, y);
      g.scale(1, 7);
      const light = g.createRadialGradient(0, 0, 0, 0, 0, 17);
      const color = level === 1 ? '#ffec99' : ['#18fcff', '#d62ed0', '#ffdf4c'][j % 3];
      light.addColorStop(0, color + '78');
      light.addColorStop(1, color + '00');
      g.fillStyle = light;
      g.fillRect(-17, -17, 34, 34);
      g.restore();
      for (let i = 0; i < 32; i++) {
        g.fillStyle = color + '38';
        g.fillRect(x + r() * 12 - 6, y + r() * 114 - 57, 1, 1 + r() * 9);
      }
    }
  }
  // Snow pushed up beside the kerb, with a polished lane down the middle.
  for (let i = 0; i < 2; i++) {
    g.save();
    if (i) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    strip(g, 0, 0, w * 0.27, h, [p.snow + 'bd', p.reflect + '45', p.reflect + '00'], false);
    for (let j = 0; j < 240; j++) {
      const x = r() ** 2 * w * 0.17;
      g.fillStyle = j % 4 ? p.snow + '70' : '#ffffff48';
      g.beginPath();
      g.ellipse(x, r() * h, r() * 5, r() * 17 + 3, 0.09, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  for (let j = 0; j < 240; j++) {
    const x = w * r(),
      y = h * r();
    line(g, j % 3 === 0 ? '#c8ecff42' : '#0a2f6e16', 0.42 + r() * 1.5, x, y, x + r() - 0.5, y + 66 * r());
  }
  noise(g, r, 4700, w, h);
}
// Hand-painted tile, zinc and terracotta courses. The same texels sit
// under the rider's tracks and on each half of a pitched roof. Use a
// periodic snowline so ridges and drifts meet at the ends of each repeat.
function roofDeck(g, w, h, p, r, theme, style, sun) {
  const clay = style === 0,
    zinc = style === 1;
  const shades = clay
    ? ['#58263b', '#ba5735', '#ee935b', '#7d3440']
    : zinc
      ? ['#21344e', '#8295a6', '#b6d6e0', '#5e6d8b']
      : ['#1d284a', '#49617d', '#8ca0b9', '#2f3959'];
  const rw = h / (zinc ? 6 : clay ? 25 : 30),
    cw = w / (zinc ? 16 : clay ? 30 : 34);
  strip(g, 0, 0, w, h, [shades[0], shades[1]], false);
  for (let i = 0; i < w / cw; i++) {
    const x = i * cw;
    strip(g, x, 0, cw + 0.5, h, shades, false);
    if (zinc) {
      strip(g, x, 0, 3, h, ['#233655', '#d1edfd', '#3f5468'], false);
      g.fillStyle = '#cce0f222';
      g.fillRect(x + 3, 0, cw - 4, h);
    }
    for (let j = 0; j < h / rw; j++) {
      const y = j * rw;
      g.fillStyle = r() > 0.4 ? '#57283922' : '#fae1b522';
      g.fillRect(x, y, cw, rw);
      line(g, '#20203b7a', 1.85, x, y, x + cw * 0.32, y + 1.3, x + cw, y + 0.2);
      line(g, shades[2] + 'a7', 0.9, x, y + rw - 1, x + cw * 0.42, y + rw, x + cw, y + rw - 1);
      if (r() < 0.31) line(g, p.snow + 'cc', 1 + r() * 2, x, y, x + cw * r(), y - 0.5);
    }
  }
  g.fillStyle = p.tint;
  g.fillRect(0, 0, w, h);
  // Snow coverage varies with tile type and orientation. The central
  // ridge stays bright, catching the light above the shaded roof face.
  for (let sign of [-1, 1]) {
    const left = sign < 0;
    const lit = sign === sun;
    const edge = left ? 0 : w;
    const center = w * 0.5;
    g.save();
    g.beginPath();
    g.moveTo(center, -1);
    for (let y = -1; y <= h + 2; y += 3) {
      const phase = (TAU * y) / h;
      const wave =
        0.17 +
        0.036 * Math.sin(phase * 2 + sign) +
        0.031 * Math.sin(phase * 6) +
        0.025 * Math.sin(phase * 3 + style) +
        r() * 0.029;
      g.lineTo(edge - sign * w * (wave - (zinc ? 0.04 : 0)), y);
    }
    g.lineTo(center, h + 2);
    g.closePath();
    g.clip();
    const snow = g.createLinearGradient(edge, 0, center, 0);
    snow.addColorStop(0, p.reflect + '7c');
    snow.addColorStop(0.41, p.snow + 'af');
    snow.addColorStop(0.69, p.snow + 'eb');
    snow.addColorStop(1, p.snow + 'f4');
    g.fillStyle = snow;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      const x = center + sign * w * 0.5 * r(),
        y = r() * h;
      g.fillStyle = i % 6 ? p.snow + 'a2' : '#f4ffffcc';
      g.beginPath();
      g.ellipse(x, y, r() * 4 + 1, r() * 21 + 2, r() * 0.13, 0, TAU);
      g.fill();
    }
    g.restore();
    strip(
      g,
      Math.min(center, edge),
      0,
      w * 0.5,
      h,
      lit ? ['#fffdf506', '#fff8c428'] : ['#0425573b', '#456da146'],
      false,
    );
    const lip = left ? 0 : w - 6;
    strip(g, lip, 0, 6, h, [p.dark, p.reflect, p.snow], false);
    for (let i = 0; i < 12; i++) {
      const y = (i * h) / 12;
      g.fillStyle = i % 3 ? p.snow : '#ffdd7b';
      g.fillRect(lip + 1, y, 4, h / 16);
      if (i % 3 === 1) {
        // Reflected traces on the seam distinguish a ledge from the street.
        const dx = left ? 8 : w - 8;
        line(g, '#fff7a9b0', 2, dx, y, dx, y + 13);
      }
    }
  }
  for (let j = 0; j < 85; j++) {
    const x = w * (0.15 + r() * 0.7),
      y = r() * h;
    line(g, r() < 0.8 ? '#ffffff63' : '#45699f26', 0.6 + r() * 1.5, x, y, x + r() - 0.5, y + r() * 71);
  }
  strip(g, w * 0.5 - 8, 0, 16, h, ['#5880ae28', '#b6d9edaa', '#fffefaeb', '#ddefff94', '#4768975c'], false);
  for (let y = 0; y < h; y += rw) {
    g.fillStyle = '#e6fafcce';
    g.fillRect(w * 0.5 - 4, y, 8, rw * 0.8);
    g.fillStyle = '#4e5a8435';
    g.fillRect(w * 0.5 - 4, y, 8, 1.35);
  }
  noise(g, r, 3800, w, h);
}

// One storefront, three upper levels and the roof cornice. Each is shared
// between the elevations facing the alley and those turned into a crossroad.
function block(g, w, h, p, r, theme, i, icon, city) {
  const tall = city === 'paris',
    night = theme === 2,
    temple = city === 'seoul' && (i === 0 || i === 2);
  const tower = city === 'newyork';
  const wall = temple ? i / 2 : tower ? [0, 4, 6, 7][i] : i + 2;
  const upper = tall ? 110 : temple ? 86 : 48;
  g.fillStyle = p.dark;
  g.fillRect(0, 0, w, h);
  if (tower) {
    icon(g, 'wall' + wall, 0, upper, w, 143);
    icon(g, 'wall' + wall, 0, upper + 143, w, 153);
    strip(g, 0, upper + 139, w, 7, [p.dark, '#673a39', p.snow]);
  } else icon(g, 'wall' + wall, 0, upper, w, 345 - upper, 0, 0, 1, 0.75);
  icon(g, 'shop' + i, 0, 357, w, h - 357);
  if (tall || night) icon(g, 'rail', 0, 239, w, 27);
  icon(g, 'fascia' + i, 0, 322, w, 68);
  icon(g, 'awning' + i, 0, 383, w, 30);
  strip(g, 0, 411, w, 45, ['#2d123f70', '#452a3200']);
  if (tall || temple) {
    icon(g, 'roof', 0, 0, w, upper);
    if (tall) {
      for (let k = 0; k < 4; k++) icon(g, 'dormer' + ((i + k) % 2), (k * w) / 4 + 13, 21, w / 4 - 28, 81);
    } else {
      // Curved hanok eaves. Snow lies in little caps on the ridge tiles.
      for (let k = 0; k < 26; k++) {
        let x = ((k + 0.5) * w) / 26;
        g.fillStyle = '#14243e';
        g.beginPath();
        g.arc(x, 75, 8, 0, TAU);
        g.fill();
        g.fillStyle = '#a0c1da';
        g.beginPath();
        g.arc(x, 75, 4, 0, TAU);
        g.fill();
        line(g, '#f8feff', 6, x - 2, 76, x - 2, 45 - r() * 27);
      }
      icon(g, 'lantern', 6, upper, 40, 64);
      icon(g, 'lantern', 336, upper, 40, 64);
    }
  } else {
    strip(g, 0, 0, w, 41, [p.reflect, p.eave, p.dark]);
    line(g, p.paint, 5, 0, 31, w, 31);
    icon(g, 'rail', 0, 7, w, 32);
    if (i % 2) icon(g, 'rail', 2, 214, w - 4, 26);
  }
  strip(g, 0, upper - 4, w, 9, [p.dark, p.reflect]);
  strip(g, 0, upper + 5, w, 24, ['#1a103d9e', '#1a103d00']);
  strip(g, 0, 0, w, 17, [p.snow, p.snow, p.reflect]);
  strip(g, 0, 0, w, h, ['#19224150', '#00071800', '#141e370b', '#0f193b66'], false);
  strip(g, 0, h - 66, w, 66, ['#0a1c3100', '#1b1324aa']);
  if (night) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    const col = ['#0ae4fa', '#fb206b', '#ffb80b', '#512aff'][i];
    strip(g, 0, 0, w, 82, [col + '7c', col + '00']);
    strip(g, 0, 286, w, 148, [col + '00', col + '47', col + '00']);
    g.restore();
  }
  g.fillStyle = p.tint;
  g.fillRect(0, 0, w, h);
}
function roadside(g, w, h, p, icon) {
  g.fillStyle = p.road;
  g.fillRect(0, 0, w, h);
  icon(g, 'paving', 0, 0, w, h);
  strip(g, 0, 0, w, h, [p.reflect + 'dc', p.reflect + '46', p.snow + '7a', p.dark + 'c4'], false);
  g.fillStyle = p.snow;
  g.fillRect(0, 0, w * 0.19, h);
  for (let j = 0; j < h; j += 37) {
    g.fillStyle = p.reflect;
    g.fillRect(0, j, 17, 2);
  }
}
function outsideWall(g, w, h, p, icon, city) {
  icon(g, 'wall' + (city === 'seoul' ? 0 : 4), 0, 0, w, h, 0, 0, 1, 0.5);
  strip(g, 0, 0, w, h, ['#18193a9c', '#19293828', '#07163f8e']);
  icon(g, 'roof', 0, 0, w, 32);
  strip(g, 0, 0, w, 7, [p.snow, p.reflect]);
  g.fillStyle = p.paint;
  g.fillRect(0, 34, w, 4);
  for (let i = 0; i < 4; i++) {
    const x = i * w * 0.25;
    line(g, '#18375294', 7, x, 35, x, h);
    if (city === 'seoul' && i % 2 === 1) icon(g, 'lantern', x + 3, h * 0.58, 21, 29);
  }
}
function rotor(g) {
  g.save();
  g.translate(64, 64);
  for (let i = 0; i < 4; i++) {
    poly(g, ['#f51d38', '#ffcc10', '#00aef0', '#03be79'][i], -3, 0, 0, -56, 38, -42, 5, 4);
    poly(g, '#ffffffa8', -3, 0, 38, -42, 4, -6);
    poly(g, '#17202168', -3, 0, -1, -56, 9, -32, 6, 3);
    g.rotate(Math.PI * 0.5);
  }
  g.restore();
  g.fillStyle = '#ffdc50';
  g.beginPath();
  g.arc(64, 64, 10, 0, TAU);
  g.fill();
}
function bulbs(g, w, h, p, theme, icon, city) {
  const colors = ['#ff5b38', '#ffe17b', '#59fff0', '#fd4aba'];
  const v = w * 0.05;
  for (let j = 0; j <= 16; j++) {
    let x = ((j + 0.5) * w) / 17,
      y = (1 - ((2 * x) / w - 1) ** 2) * h * 0.55 + 8;
    if (j) {
      const u = x - w / 17;
      line(g, p.dark, 2, u, (1 - ((2 * u) / w - 1) ** 2) * h * 0.55 + 8, x, y);
    }
    if (city === 'seoul' && j % 2 === 0) {
      icon(g, 'lantern', x - v * 0.24, y, v * 0.48, v * 0.64);
    } else {
      const c = theme === 1 ? '#ffcf70' : colors[j % 4];
      let halo = g.createRadialGradient(x, y + 9, 1, x, y + 9, 22);
      halo.addColorStop(0, c + 'cb');
      halo.addColorStop(1, c + '00');
      g.fillStyle = halo;
      g.fillRect(x - 22, y - 13, 44, 44);
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y + 9, 6.7, 0, TAU);
      g.fill();
      g.fillStyle = '#fffbe2';
      g.beginPath();
      g.arc(x, y + 9, 3.6, 0, TAU);
      g.fill();
    }
  }
}
export function citySigns(c, atlas, map, surface) {
  const theme = c.zone;
  const tint = {
    moscow: { snow: '#d7e5ff', reflect: '#92add6', road: '#576891', tint: '#1d235424', paint: '#fdb852' },
    london: { snow: '#eaf1f7', reflect: '#a5bacb', road: '#8c99af', tint: '#29274c24', paint: '#e23232' },
    newyork: { snow: '#ffe6e2', reflect: '#cca8c3', road: '#ac7d84', tint: '#ff901522', paint: '#ffb81e' },
    sydney: { snow: '#f4ffff', reflect: '#a5dce8', road: '#779db1', tint: '#2ad5e00f', paint: '#2ebdcd' },
  };
  const p = { ...colors[theme], ...tint[c.data.city] },
    r = rng(9284);
  const art = {};
  const icon = (g, key, x, y, w, h, cx = 0, cy = 0, cw = 1, ch = 1) => {
    const [u, v, a, b] = map[key];
    g.drawImage(atlas, (u + cx * a) * 0.5, (v + cy * b) * 0.5, a * cw * 0.5, b * ch * 0.5, x, y, w, h);
  };
  for (let n = 0; n < 4; n++) {
    art['block' + n] = surface(384, 512, (g, w, h) => block(g, w, h, p, r, theme, n, icon, c.data.city));
    art['blade' + n] = surface(96, 320, (g) => icon(g, 'blade' + ((n * 2 + theme) % 8), 0, 0, 96, 320));
  }
  art.road = surface(512, 512, (g, w, h) => snowRoad(g, w, h, p, r, theme));
  for (let style = 0; style < 3; style++)
    art['roof' + style] = surface(448, 384, (g, w, h) => roofDeck(g, w, h, p, r, theme, style, c.data.shadeSide));
  art.sidewalk = surface(112, 384, (g, w, h) => roadside(g, w, h, p, icon));
  art.terrace = surface(384, 192, (g, w, h) => outsideWall(g, w, h, p, icon, c.data.city));
  art.banner = surface(76, 320, banner);
  art.antenna = surface(128, 192, antenna);
  art.stack = surface(128, 144, (g) => smokestack(g, p));
  art.lamp = surface(92, 288, (g) => lanternPost(g, p, theme === 1));
  art.lantern = surface(96, 128, (g) => icon(g, 'lantern', 0, 0, 96, 128));
  art.rotor = surface(128, 128, rotor);
  art.glint = surface(48, 48, glint);
  art.wire = surface(850, 111, (g, w, h) => bulbs(g, w, h, p, theme, icon, c.data.city));
  art.dormer = surface(128, 160, (g) => icon(g, 'dormer0', 0, 0, 128, 160));
  return art;
}

// The skyline is static. Composite the sun, moon and their optical halos
// once at load, so even at full resolution they add no cost on a race frame.
export function cityLight(g, w, h, city) {
  if (city === 'london' || city === 'sydney' || city === 'newyork') return;
  const theme = { seoul: 0, paris: 1, busan: 2, moscow: 2, newyork: 1, sydney: 0 }[city];
  const night = theme === 2,
    sunset = theme === 1;
  const x = w * (city === 'moscow' ? 0.423 : [0.594, 0.163, 0.558][theme]),
    y = h * [0.232, 0.457, 0.207][theme];
  const r = h * [0.021, 0.017, 0.023][theme];
  g.save();
  g.translate(x, y);
  g.globalCompositeOperation = 'lighter';
  function halo(ax, ay, diameter, rgb, amount) {
    const v = g.createRadialGradient(ax, ay, 0, ax, ay, diameter * 0.5);
    for (const [u, a] of [
      [0, 1],
      [0.19, 0.56],
      [0.44, 0.23],
      [0.71, 0.082],
      [1, 0],
    ]) {
      v.addColorStop(u, 'rgba(' + rgb + ',' + a * amount + ')');
    }
    g.fillStyle = v;
    g.fillRect(ax - diameter * 0.5, ay - diameter * 0.5, diameter, diameter);
  }
  if (night) {
    halo(0, 0, r * 18, '122,195,255', 0.48);
    halo(0, 0, r * 5, '183,225,255', 0.68);
  } else {
    halo(0, 0, r * 37, '255,185,79', sunset ? 0.59 : 0.44);
    halo(0, 0, r * 14, '255,233,178', 0.91);
    for (let i = 0; i < 12; i++) {
      const d = r * (i % 3 === 0 ? 5.3 : 3.42);
      const v = g.createLinearGradient(0, 0, d, 0);
      v.addColorStop(0, '#fffdcdcd');
      v.addColorStop(1, '#ffeeb000');
      poly(g, v, 0, -r * 0.14, d, 0, 0, r * 0.14);
      g.rotate(Math.PI / 6);
    }
  }
  g.fillStyle = night ? '#d2e8ff' : '#fffbe5';
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();
  if (!night) {
    // The source panorama's setting sun is normally outside a tall
    // phone's field of view. Carry some of its light across the sky.
    if (sunset) halo(w * 0.227, -h * 0.146, r * 61, '255,129,31', 0.26);
    else halo(-r * 29, r * 4, r * 18, '177,226,255', 0.135);
  } else {
    const random = rng(721);
    g.fillStyle = '#daf6ff';
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 380; i++) {
      g.globalAlpha = random() * 0.74;
      const size = 0.4 + random() * 1.95;
      g.fillRect(w * random() - x, h * 0.34 * random() - y, size, size);
    }
    for (let i = 0; i < 24; i++) {
      g.globalAlpha = random() * 0.16;
      g.fillStyle = '#345792';
      g.beginPath();
      g.arc((random() - 0.5) * r * 1.38, (random() - 0.5) * r * 1.36, random() * r * 0.24, 0, TAU);
      g.fill();
    }
  }
  g.restore();
}

function glint(g) {
  const v = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  v.addColorStop(0, '#ffffff');
  v.addColorStop(0.14, '#fffde8ad');
  v.addColorStop(0.34, '#ecffff61');
  v.addColorStop(1, '#cbffff00');
  g.fillStyle = v;
  g.fillRect(0, 0, 48, 48);
  poly(g, '#fffef9f4', 24, 1, 26, 22, 43, 24, 26, 26, 24, 47, 22, 26, 5, 24, 22, 22);
}
