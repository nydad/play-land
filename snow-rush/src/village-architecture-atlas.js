import * as T from 'three';
import { rng, TAU } from './course.js';

// One canvas keeps every wall, shutter, lantern, and piece of carved wood
// in the same draw. Coordinates use a 256 px square per ~3 m architectural bay.
const walls = [
  ['#dfbb9a', '#ead4b7', '#b6a7a2', '#d49d7c', '#cb967a', '#dbc5aa'],
  ['#eec695', '#f4d5b4', '#edafa0', '#d7c5be', '#f1c6a9', '#eeb693'],
  ['#ffd490', '#7fd2cd', '#ed897a', '#85b4dd', '#fdac88', '#dca5bd'],
  ['#c94439', '#71ac9e', '#c76658', '#db844f', '#66a393', '#be5362'],
  ['#993b32', '#b35a3e', '#9d3f30', '#ad5040', '#934135', '#c06e53'],
  ['#523e5c', '#37607b', '#ab5548', '#3f5874', '#ab605d', '#46536b'],
  ['#aee5df', '#ffe3b9', '#ffab87', '#a5d3fa', '#f5c0d6', '#ffd27d'],
  ['#fff8df', '#e9d6bb', '#f3ecdb', '#f5dbc6', '#efceb1', '#e6e0cf'],
];
const paint = [
  ['#803c2d', '#784333', '#56302b', '#8c3731', '#512d28', '#6a3830'],
  ['#195565', '#75343c', '#39405f', '#813950', '#3b6265', '#7b3e43'],
  ['#1a6581', '#a85942', '#127172', '#37538b', '#bd4f30', '#784284'],
  ['#125351', '#753630', '#5e3440', '#693429', '#8b3e41', '#14838a'],
  ['#15433c', '#5b2027', '#27344d', '#73141e', '#1b3635', '#522733'],
  ['#312f40', '#20233f', '#35323e', '#233457', '#37253e', '#283f5e'],
  ['#14667d', '#257f85', '#b94f47', '#467299', '#964c68', '#20897f'],
  ['#892c23', '#6b2e28', '#994129', '#7e1d1a', '#852223', '#843735'],
];

export function houseAtlas(theme, lean) {
  const rand = rng(31 + theme * 743);
  const canvas = document.createElement('canvas');
  canvas.width = lean ? 1024 : 2048;
  canvas.height = canvas.width / 2;
  const g = canvas.getContext('2d');
  const ink = '#27243a',
    snow = ['#c0dcff', '#fff1db', '#f1ffff', '#f1dfff', '#f5f5f6', '#eeeaff', '#ffffff', '#f3fbff'][theme];
  const east = theme === 0 || theme === 7,
    west = theme === 1 || theme === 4,
    square = theme === 3,
    brick = theme === 4,
    loft = theme === 5,
    veranda = theme === 6,
    flags = theme === 7;
  const factor = canvas.width / 2048;
  const pick = (n) => Math.floor(rand() * n);
  function cell(i, h = 256) {
    g.setTransform(factor, 0, 0, factor, (i % 8) * 256 * factor, Math.floor(i / 8) * 256 * factor);
    g.save();
    g.beginPath();
    g.rect(0, 0, 256, h);
    g.clip();
  }
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const ramp = (x, y, w, h, colors, vertical = true) => {
    const a = g.createLinearGradient(x, y, x + (vertical ? 0 : w), y + (vertical ? h : 0));
    colors.forEach((c, i) => a.addColorStop(i / (colors.length - 1), c));
    rect(x, y, w, h, a);
  };
  const line = (c, w, x1, y1, x2, y2) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  };
  const disc = (x, y, w, h, c) => {
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, TAU);
    g.fillStyle = c;
    g.fill();
  };
  function grain(n, strength = 1.8) {
    for (let k = 0; k < n; k++)
      rect(
        rand() * 256,
        rand() * 256,
        rand() * 2.8 * strength,
        rand() * strength,
        rand() < 0.5 ? '#fff5d935' : '#10122c22',
      );
  }
  function plaster(color, trim, masonry) {
    rect(0, 0, 256, 256, color);
    if (brick || (loft && (color === '#ab5548' || color === '#ab605d'))) {
      for (let y = 0; y < 256; y += 12) {
        for (let x = -(y % 24 ? 18 : 0); x < 256; x += 36) {
          rect(x, y, 34, 10, ['#240d2131', '#ffde911c', '#8a251b39', '#550c0c0f', '#34112416'][pick(5)]);
          rect(x, y, 36, 1.55, '#ffceb277');
          rect(x, y, 1.33, 12, '#ffceaa62');
        }
      }
      rect(0, 6, 256, 6, '#542229');
      rect(0, 12, 256, 4, '#fbd7b1');
    } else if (loft) {
      for (let x = 1; x < 256; x += 32) rect(x, 0, 1, 256, '#b6ddfc47');
      rect(0, 0, 256, 14, '#c0cfdf');
      rect(0, 16, 256, 8, '#333649');
      rect(0, 229, 256, 7, '#9aaac3');
      rect(0, 238, 256, 15, '#353652');
    } else if (square) {
      for (let y = 9; y < 256; y += 26) {
        rect(0, y, 256, 1.35, '#4316314a');
        rect(0, y + 2, 256, 1.38, '#fcebc34c');
      }
      for (let x of [0, 237]) {
        rect(x, 0, 19, 256, '#ffe5bb');
        for (let y = 13; y < 256; y += 26) rect(x, y, 19, 3, '#a87260');
      }
      rect(0, 6, 256, 18, '#fff3cb');
      rect(0, 17, 256, 3, '#d2a46e');
      rect(0, 219, 256, 8, '#fff0c4');
    } else if (east) {
      rect(0, 0, 256, 23, trim);
      rect(0, 222, 256, 38, trim);
      rect(0, 174, 256, 7, trim);
      for (let x of [0, 242]) {
        rect(x, 0, 14, 256, trim);
        rect(x + 1, 0, 3, 256, '#ffe4b443');
        rect(x + 11, 0, 3, 256, '#28152577');
      }
      for (let y of [197, 220, 234]) {
        rect(0, y, 256, 2.3, '#321f27a0');
        rect(0, y + 3, 256, 2, '#fff8cd4a');
      }
    } else {
      const size = masonry ? 16 : west ? 34 : veranda ? 13 : 23;
      for (let j = 0; j < 260; j += size) {
        const start = ((j / size) % 2) * 54;
        for (let k = start - 108; k < 256; k += 108) {
          rect(k, j, 107, size - 2, rand() < 0.5 ? '#fff7e710' : '#2804130b');
          if (west || masonry) rect(k, j, 1.7, size, '#54293842');
        }
        rect(0, j, 256, 1.7, '#593c473d');
        rect(0, j + 2, 256, 1.5, '#fffadb50');
      }
      if (west) {
        rect(0, 0, 256, 10, '#4b30305e');
        rect(0, 227, 256, 5, '#fff3d9b3');
        rect(0, 232, 256, 8, '#7344443f');
        rect(0, 241, 256, 9, '#fff3de95');
        rect(0, 250, 256, 6, '#3c202f59');
      }
    }
    if (flags) {
      rect(0, 3, 256, 25, '#9f2819');
      for (let i = 0; i < 256; i += 16) {
        rect(i, 5, 12, 14, '#723417');
        rect(i + 1, 5, 10, 5, '#feb157');
      }
      rect(0, 30, 256, 4, '#15484e');
      rect(0, 36, 256, 3, '#eda432');
      rect(0, 222, 256, 8, '#feac31');
    }
    grain(580);
    ramp(0, 0, 256, 60, ['#140d2d9e', '#140d2d35', '#140d2d00']);
    ramp(0, 201, 256, 55, ['#140d2d00', '#140d2d1a', '#140d2d60']);
  }
  function sash(left, top, w, h, light, wood, seed) {
    const x = left,
      y = top;
    rect(x - 5, y - 5, w + 10, h + 10, '#271932');
    const glass = light
      ? [seed % 3 ? '#ff8e49' : '#ffb750', '#ffe997', '#ffda7b', '#fc8b3f']
      : ['#5ea7d5', '#365583', '#343955', '#73565f'];
    ramp(x, y, w, h, glass);
    if (light) {
      // A lamp, curtains, plants and silhouettes give individual rooms depth.
      if (!east && seed % 2) {
        line('#7e452a', 1.7, x + w * 0.68, y, x + w * 0.68, y + h * 0.21);
        disc(x + w * 0.68, y + h * 0.22, w * 0.11, 10, '#fff8be');
        for (const a of [-1, 1]) {
          const xx = a < 0 ? x : x + w;
          g.beginPath();
          g.moveTo(xx, y);
          g.lineTo(xx - a * w * 0.27, y);
          g.quadraticCurveTo(xx - a * w * 0.22, y + h * 0.47, xx - a * 5, y + h * 0.64);
          g.lineTo(xx - a * 19, y + h);
          g.lineTo(xx, y + h);
          g.fillStyle = '#a3453ca1';
          g.fill();
        }
      }
      const px = x + (seed % 3 === 0 ? 0.69 : 0.22) * w;
      if (seed % 4) {
        rect(px - 10, y + h - 13, 22, 15, '#723932b0');
        for (let i = 0; i < 7; i++) {
          const dx = (rand() - 0.5) * 38;
          const py = y + h - 10 - rand() * 22;
          line('#775038ac', 3, px, y + h - 10, px + dx, py);
          disc(px + dx, py, 5, 6, '#583c3d88');
        }
      } else for (let i = 0; i < 7; i++) rect(x + w * 0.17 + i * 8.6, y + h, 7, -6 - rand() * 28, '#673d38a0');
    } else {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      for (const dx of [-9, 9]) line('#9adcf940', dx === 9 ? 5 : 14, x + w + dx, y, x + dx, y + h);
      g.restore();
    }
    ramp(x, y, w, h, ['#291e4d77', '#22224400', '#351b3d2d']);
    if (loft || brick) {
      const cols = brick ? 3 : 4;
      const muntin = brick ? '#fff1d2' : wood;
      for (let i = 1; i < cols; i++) rect(x + (i * w) / cols - 1.5, y, 3, h, muntin);
      for (let i = 1; i < 4; i++) rect(x, y + (i * h) / 4 - 1.5, w, i === 2 ? 6 : 2.5, muntin);
      if (loft) {
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        for (let i = 0; i < 3; i++) line('#c0f4ff21', i ? 7 : 34, x + w - 50 + i * 32, y, x - 9 + i * 32, y + h);
        rect(x, y, w, 11, '#33214e61');
        g.restore();
      }
    } else if (east) {
      for (let i = 1; i < (flags ? 6 : 10); i++) {
        const cx = x + (w * i) / (flags ? 6 : 10);
        rect(cx - 1.25, y, 2.5, h, '#67362fd0');
      }
      for (const f of [0.11, 0.21, 0.48, 0.78, 0.9]) rect(x, y + h * f, w, 2.6, '#6f4133e6');
      rect(x + w / 2 - 5, y, 10, h, wood);
      rect(x + w / 2, y, 2, h, '#ffc079a3');
    } else {
      const center = x + w * 0.5;
      rect(center - 3, y, 6, h, wood);
      rect(x, y + h * 0.29, w, 6, wood);
      rect(x, y + h * 0.64, w, 3, wood);
      rect(center + 2, y, 1.5, h, '#fff0b498');
    }
    if (light) {
      const center = x + w * 0.5;
      const glow = g.createRadialGradient(center, y + h / 2, 0, center, y + h / 2, w * 0.9);
      glow.addColorStop(0, '#fff58952');
      glow.addColorStop(0.64, '#ffc86d24');
      glow.addColorStop(1, '#ff5f2c00');
      rect(0, 0, 256, 256, glow);
    }
  }
  for (let i = 0; i < 18; i++) {
    cell(i);
    const id = i % 6,
      wall = walls[theme][id],
      wood = paint[theme][id];
    const door = i >= 12,
      lit = i < 6 || door;
    plaster(wall, wood);
    const side = loft ? 21 : veranda ? 49 : east ? 31 : west ? 66 : 62;
    const top = loft ? 33 : square ? 73 : east ? 57 : west ? 47 : 61;
    const height = loft ? 175 : square ? 117 : east ? 106 : west ? 137 : 111;
    if (!door) {
      if (square) {
        disc(128, top - 3, 86, 43, '#9b594b');
        disc(128, top - 7, 82, 43, '#ffefd1');
        disc(128, top - 5, 65, 32, wood);
        disc(128, top - 1, 54, 26, lit ? '#ffcc58' : '#3d4f87');
        for (let i = 1; i < 6; i++) {
          const theta = (i * Math.PI) / 6;
          line(wood, 3, 128, top, 128 + 61 * Math.cos(theta), top - 28 * Math.sin(theta));
        }
        for (let x of [42, 204]) {
          rect(x, top - 13, 12, height + 28, '#ffefc9');
          rect(x - 2, top + 3, 16, 6, '#f3bb58');
        }
      } else if (brick) {
        for (let j = 0; j < 9; j++) {
          rect(52 + j * 17, top - 21, 16, 13, '#ead4b9');
          rect(52 + j * 17, top - 21, 16, 3, '#fff0d3');
        }
        rect(119, top - 27, 18, 24, '#fff3db');
      } else if (west && id % 3) {
        disc(128, top - 8, 70, 25, '#5f4254');
        disc(128, top - 10, 64, 20, '#ffecd0');
        disc(128, top - 9, 52, 15, wood);
        rect(118, top - 33, 20, 27, '#ffdfbc');
      }
      rect(side - 8, top - 11, 272 - side * 2, height + 25, ink);
      rect(side - 7, top - 10, 270 - side * 2, height + 20, west ? '#ffe9ce' : wood);
      rect(side - 7, top - 13, 270 - side * 2, 4, '#fffcdb96');
      if (!east && !brick && !loft && !square && !veranda && (!west || id % 2)) {
        for (const x of [16, 202]) {
          rect(x, top, 39, height, ink);
          rect(x + 2, top, 36, height - 2, wood);
          for (let y = top + 4; y < top + height - 2; y += 8) rect(x + 4, y, 30, 3.8, '#ffefc450');
        }
      }
      sash(side + 4, top + 1, 248 - 2 * side, height, lit, wood, id);
      const sy = top + height + 9;
      rect(side - 14, sy, 284 - 2 * side, 9, '#463341');
      rect(side - 14, sy, 284 - 2 * side, 5, snow);
      ramp(side - 14, sy + 9, 284 - 2 * side, 14, ['#260f2947', '#381a2900']);
      if (!east && !loft && id % 3 === 0) {
        for (let i = 0; i < 47; i++) {
          const x = 62 + rand() * 130;
          disc(x, sy - 3 - rand() * 13, 5, 5, ['#386c54', '#9e2347', snow][pick(3)]);
        }
        rect(56, sy, 144, 11, wood);
      }
      if (flags) {
        for (let y of [43, 170]) {
          rect(14, y, 228, 9, wood);
          rect(16, y, 224, 3, '#ffcd5f');
        }
        for (let x of [15, 225]) rect(x, 49, 12, 124, '#562620');
      }
      if (veranda) {
        for (let x of [9, 216]) {
          rect(x, top - 7, 31, height + 15, wood);
          for (let y = top - 5; y < top + height + 8; y += 8) rect(x + 2, y, 27, 4, '#fffdeb54');
        }
        rect(side - 15, top - 17, 286 - side * 2, 9, '#fffbed');
        rect(side - 5, top - 8, 5, height + 13, '#fffbed');
        rect(255 - side, top - 8, 5, height + 13, '#fffbed');
      }
    } else {
      const wide = east ? 147 : west ? 118 : 103;
      const left = 128 - wide * 0.5;
      rect(left - 15, 24, wide + 30, 232, '#553248');
      rect(left - 10, 27, wide + 20, 229, west ? '#ffdfb9' : '#9f563a');
      rect(left, 33, wide, 224, wood);
      sash(left + 11, 44, wide - 22, east ? 119 : 59, true, wood, id);
      for (const sign of [-1, 1]) {
        const x = 128 + sign * (wide / 4);
        const y = east ? 178 : 120;
        rect(x - wide * 0.18, y, wide * 0.36, 236 - y, '#18203175');
        rect(x - wide * 0.18 + 3, y + 3, wide * 0.36 - 6, 231 - y, '#fff3c945');
        rect(x - wide * 0.18 + 6, y + 5, wide * 0.36 - 11, 225 - y, wood);
        disc(128 + sign * 11, east ? 161 : 149, 4, 5, '#ffce5f');
      }
      if (brick) {
        rect(left - 6, 24, wide + 12, 11, '#fff6e3');
        rect(left + 15, 133, wide - 30, 10, '#34222b');
        rect(left + 15, 130, wide - 30, 5, '#d9a25b');
      }
      rect(127, 34, 2, 222, ink);
      rect(0, 249, 256, 8, '#2f1e36');
    }
    g.restore();
  }
  for (let i = 0; i < 6; i++) {
    cell(18 + i);
    plaster(walls[theme][i], paint[theme][i], true);
    g.restore();
  }
  // The final row is made up of railings, strips of eave detail, and props.
  cell(24);
  for (const y of [48, 63, 211, 229]) rect(0, y, 256, 9, ink);
  rect(0, 34, 256, 16, snow);
  for (let j = 0; j < 6; j++) {
    const x = j * 43;
    rect(x, 54, east ? 11 : 5, 174, ink);
    if (west) {
      for (const y of [107, 172]) {
        disc(x + 23, y, 22, 33, ink);
        g.globalCompositeOperation = 'destination-out';
        disc(x + 23, y, 16, 25, 'white');
        g.globalCompositeOperation = 'source-over';
      }
    } else line(ink, 6, x, 87, x + 45, 197);
  }
  g.restore();
  cell(25);
  rect(0, 0, 256, 256, east ? '#3a2738' : '#292538');
  ramp(0, 0, 256, 89, [snow, '#97a8cb', '#485178']);
  const beam = square
    ? '#317c6d'
    : loft
      ? '#393753'
      : flags
        ? '#91281f'
        : east
          ? '#684337'
          : west
            ? '#785262'
            : '#31718a';
  rect(0, 130, 256, 96, beam);
  rect(0, 150, 256, 8, east ? '#f0a55a' : '#dbc5b4');
  rect(0, 219, 256, 12, '#382632');
  for (let i = 0; i < 7; i++) {
    const x = 18 + i * 36.6;
    disc(x, 97, 18, 51, '#142340');
    disc(x + 1, 91, 14.5, 45, '#495373');
    disc(x + 2, 96, 11, 37, '#2d3850');
    if (east) {
      disc(x, 190, 12, 24, '#28384d');
      disc(x, 188, 8, 19, '#3d9b9a');
      disc(x + 1, 187, 3, 12, '#f0bf81');
    }
  }
  if (brick || loft || square || veranda) {
    rect(0, 74, 256, 166, loft ? '#272939' : square ? '#265f75' : '#513c43');
    rect(0, 94, 256, 28, square ? '#ffc562' : snow);
    for (let x = 8; x < 256; x += 24) rect(x, 132, 16, 59, square ? '#ffe5be' : loft ? '#56618a' : '#d6c8b4');
    rect(0, 192, 256, 22, loft ? '#759ecd' : '#fff0d9');
  }
  if (flags) {
    rect(0, 73, 256, 124, '#782735');
    for (let x = 0; x < 256; x += 23) {
      rect(x, 77, 20, 98, '#ae4617');
      rect(x, 84, 20, 23, '#ffaf35');
    }
    rect(0, 181, 256, 16, '#fcd340');
    rect(0, 207, 256, 21, '#1790a4');
  }
  for (let k = 0; k < 130; k++) {
    const x = rand() * 256;
    disc(x, 33, 10 + rand() * 12, 26 + rand() * 50, snow);
  }
  grain(300);
  g.restore();
  cell(26);
  rect(0, 0, 256, 256, '#413146');
  const outer = east ? '#9f3c2f' : '#eec286';
  for (let k = 0; k <= 7; k++) rect(k * 39, 10, 11, 246, outer);
  for (const y of [16, 105, 202, 221]) rect(0, y, 256, 9, outer);
  disc(128, 129, 89, 116, '#422337');
  disc(128, 121, 81, 109, outer);
  disc(128, 121, 73, 98, '#36223d');
  disc(128, 121, 65, 92, '#ffb450');
  disc(128, 113, 56, 79, '#ffe08a');
  for (const x of [104, 144]) rect(x, 22, 8, 193, ink);
  for (const y of [91, 146]) rect(61, y, 132, 10, ink);
  g.restore();
  cell(27);
  const frame = west ? '#53444a' : '#733534';
  rect(108, 0, 40, 255, frame);
  if (!east) rect(54, 54, 148, 155, '#ffd276');
  disc(128, 129, 94, 89, east ? '#b82733' : '#db743e');
  disc(128, 119, 76, 77, east ? '#ff5a2d' : '#ffca69');
  disc(128, 116, 65, 67, east ? '#ff9151' : '#fff8af');
  disc(128, 108, 49, 53, east ? '#ffdb70' : '#ffffcb');
  for (let y = 76; y < 190; y += 19) rect(47, y, 162, 3, '#b72c263d');
  rect(82, 34, 92, 14, ink);
  rect(84, 209, 88, 15, ink);
  if (!east) for (const x of [52, 117, 194]) rect(x, 51, 9, 154, ink);
  g.restore();
  cell(28);
  for (let j = 0; j < 9; j++) {
    const x = (j * 256) / 9;
    const color = j % 2 ? '#fbe4c4' : veranda ? '#009ea8' : '#a32735';
    rect(x, 0, 30, 216, color);
    disc(x + 14, 209, 15.4, 41, color);
  }
  ramp(0, 0, 256, 218, ['#1f133475', '#1f133400', '#100a3028']);
  rect(0, 0, 256, 19, snow);
  rect(0, 197, 256, 6, '#fbe2b7');
  g.restore();
  cell(29);
  for (let i = 0; i < 8; i++) {
    const x = 18 + i * 32,
      y = 94 + 37 * Math.sin(((i + 0.5) / 8) * Math.PI);
    if (i) line(ink, 4, x - 32, 94 + 37 * Math.sin(((i - 0.5) / 8) * Math.PI), x, y);
    if (flags) {
      const dye = ['#225fde', '#fff7df', '#de3b28', '#03a680', '#ffbf13'][i % 5];
      rect(x - 15, y, 28, 89, dye);
      rect(x - 15, y, 28, 5, '#55252791');
      for (let n = 0; n < 4; n++) rect(x - 13, y + 8 + n * 17, 24, 3, '#ffdbbf54');
      continue;
    }
    rect(x - 3, y, 6, 24, ink);
    disc(x, y + 30, 9, 18, ['#ffd979', '#ff7b49', '#78ede2', '#fffbd5'][i % 4]);
  }
  g.restore();
  cell(30);
  for (let i = 0; i < 12; i++) {
    const x = i * 22,
      drop = 66 + rand() * 184;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 19, 0);
    g.lineTo(x + 7, drop);
    g.fillStyle = '#d3ebff';
    g.fill();
    line('#fffafa', 2, x + 6, 11, x + 8, drop * 0.83);
  }
  g.restore();
  cell(31);
  // Four small swatches share the final cell.
  rect(0, 0, 128, 128, '#5d4c54');
  for (let y = 0; y < 8; y++)
    for (let x = -1; x <= 4; x++) {
      const left = (x + (y % 2) * 0.5) * 32;
      rect(left, y * 16, 30, 14, ['#a66a5b', '#ce8c67', '#a85f52', '#af7359', '#b58970'][pick(5)]);
      rect(left, y * 16, 30, 2, '#f6dbb044');
    }
  rect(128, 0, 128, 128, '#ffffff');
  g.save();
  g.translate(128, 128);
  rect(0, 0, 128, 128, '#ece9e3');
  ramp(0, 0, 128, 128, ['#09081522', '#ffffff33', '#0c0b214d', '#12153200'], false);
  for (const x of [12, 114]) rect(x, 0, 2, 128, '#36394c91');
  for (const y of [16, 104]) rect(8, y, 112, 3, '#422e3f99');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      dx = Math.cos(a),
      dy = Math.sin(a) * 0.59;
    const x = 64 + dx * 19,
      y = 62 + dy * 19;
    line('#342439', 4.7, 64, 62, 64 + dx * 42, 62 + dy * 42);
    line('#342439', 4.2, x, y, x + dx * 5 + dy * 24, y + dy * 5 - dx * 8);
    line('#342439', 4.2, x, y, x + dx * 5 - dy * 24, y + dy * 5 + dx * 8);
  }
  g.restore();
  for (let i = 0; i < 136; i++) {
    const a = rand() * TAU,
      r = 35 + rand() * 14;
    const x = 64 + Math.cos(a) * r,
      y = 190 + Math.sin(a) * r;
    disc(x, y, 7 + rand() * 6, 5 + rand() * 7, ['#17523e', '#297458', '#2c584b', '#488350'][pick(4)]);
    if (i % 8 === 0) disc(x, y, 4, 4, i % 3 ? '#ea5a4f' : '#fcd95d');
  }
  disc(48, 231, 17, 10, '#b22533');
  disc(80, 231, 17, 10, '#eb4453');
  disc(64, 231, 10, 10, '#fa6b46');
  g.restore();
  const map = new T.CanvasTexture(canvas);
  map.flipY = false;
  map.anisotropy = lean ? 1 : 4;
  return map;
}
