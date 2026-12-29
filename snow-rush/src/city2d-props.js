// Small course-specific silhouettes. They are only baked for the selected
// race, in the loading pass alongside the normal scenery atlas.
import { line, poly } from './primitives.js';
import { TAU } from './course.js';

const black = '#12223e',
  white = '#f5fcff',
  gold = '#ffce68';
function box(g, c, x, y, w, h) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function oval(g, c, x, y, a, b) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, TAU);
  g.fill();
}
function ramp(g, x, width, ...colors) {
  const c = g.createLinearGradient(x, 0, x + width, 0);
  colors.forEach((q, i) => c.addColorStop(i / (colors.length - 1), q));
  return c;
}
function caption(g, txt, x, y, size, fill = white) {
  g.fillStyle = fill;
  g.textAlign = 'center';
  g.font = '900 ' + size + 'px Arial,sans-serif';
  g.fillText(txt, x, y);
}
function redBus(g) {
  const paint = ramp(g, 22, 139, '#7c101b', '#e3172b', '#fc4931', '#ba1021');
  const glass = ramp(g, 31, 125, '#22537c', '#417fa5', '#172940');
  for (let x of [23, 129, 184]) {
    oval(g, black, x, 234, 16, 20);
    oval(g, '#6b7490', x, 235, 8, 12);
    oval(g, black, x, 235, 6, 9);
  }
  poly(g, '#870717', 153, 19, 203, 61, 203, 229, 153, 243);
  poly(g, '#ffbeb0', 153, 16, 206, 57, 205, 66, 152, 32);
  for (let j of [0, 1])
    for (let i = 0; i < 4; i++) {
      const x = 156 + 12 * i,
        top = 38 + 80 * j + i * (8 - j * 3);
      poly(g, '#0e2644', x, top, x + 11, top + 8, x + 11, top + 54 - 2 * i, x, top + 51 - 2 * i);
      line(g, '#5383aa', 2, x + 2, top + 5, x + 8, top + 10);
    }
  box(g, '#600519', 10, 35, 143, 205);
  oval(g, paint, 82, 32, 73, 26);
  box(g, paint, 9, 29, 146, 206);
  box(g, '#41071b', 14, 32, 136, 65);
  box(g, glass, 16, 36, 132, 56);
  box(g, '#7f0a24', 14, 123, 136, 70);
  box(g, glass, 16, 126, 132, 62);
  for (let y of [37, 126]) {
    for (let x of [17, 79, 143]) box(g, black, x, y, 4, 58);
    poly(g, '#d8ecff47', 54, y, 72, y, 47, y + 54, 29, y + 54);
    poly(g, '#d8ecff2d', 87, y, 130, y, 108, y + 54, 83, y + 54);
    box(g, black, 15, y + 13, 134, 3);
    line(g, '#9dccde', 1, 15, y + 13, 149, y + 13);
  }
  box(g, '#170f24', 17, 98, 130, 23);
  caption(g, '15   TRAFALGAR', 82, 115, 15, '#ffe3a0');
  line(g, '#ffb57e', 3, 9, 195, 156, 195);
  for (let x of [24, 140]) {
    oval(g, black, x, 214, 12, 10);
    oval(g, '#ffcf72', x, 214, 8, 7);
    oval(g, white, x, 213, 5, 4);
    line(g, black, 4, x, 128, x + (x > 110 ? 20 : -20), 120, x + (x > 110 ? 20 : -20), 151);
  }
  box(g, '#310c20', 56, 217, 51, 14);
  caption(g, 'BD15 LDN', 82, 228, 10);
  box(g, black, 10, 231, 145, 8);
  line(g, '#cbb9bc', 3, 12, 232, 153, 232);
  oval(g, white, 82, 10, 70, 9);
  box(g, white, 34, 11, 61, 7);
}
function telephone(g) {
  const red = ramp(g, 12, 101, '#ac0f24', '#ee2a32', '#e63b32', '#aa0d23');
  box(g, '#7d1628', 12, 28, 115, 209);
  box(g, red, 8, 29, 102, 208);
  oval(g, red, 62, 29, 58, 25);
  oval(g, white, 62, 13, 51, 10);
  poly(g, '#dcf4ff', 13, 11, 43, 11, 27, 22, 7, 24);
  box(g, gold, 56, 22, 12, 8);
  box(g, '#6a0c20', 14, 31, 91, 28);
  box(g, '#fff4d3', 16, 34, 87, 21);
  caption(g, 'TELEPHONE', 59, 49, 12, black);
  box(g, '#720821', 17, 64, 86, 155);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 8; j++) {
      const x = 20 + i * 27,
        y = 66 + j * 19;
      box(g, '#254366', x, y, 24, 17);
      poly(g, j < 2 ? '#ffdc77' : '#87c4e3', x, y, x + 19, y, x + 5, y + 14, x, y + 14);
    }
  box(g, black, 5, 233, 121, 9);
}
function tank(g) {
  for (let side of [-1, 1]) {
    const x = 88 + side * 51;
    line(g, black, 7, x, 152, x + side * 7, 239);
    line(g, '#45382c', 5, x, 166, 88 - side * 57, 234);
    line(g, '#796050', 2, x, 166, 88 - side * 57, 234);
  }
  const wood = ramp(g, 21, 134, '#44302b', '#d39b6a', '#a15d43', '#4a3034');
  oval(g, black, 88, 158, 67, 13);
  box(g, wood, 21, 59, 134, 99);
  oval(g, wood, 88, 158, 67, 10);
  for (let x = 25; x < 154; x += 6) line(g, '#38202866', 1.7, x, 62, x, 160);
  for (let y of [71, 101, 136, 152]) {
    g.beginPath();
    g.moveTo(19, y);
    g.quadraticCurveTo(84, y + 17, 157, y);
    g.lineWidth = 4;
    g.strokeStyle = '#291f29';
    g.stroke();
  }
  poly(g, black, 7, 63, 88, 7, 169, 63, 88, 75);
  poly(g, '#a04224', 11, 59, 88, 4, 165, 59, 88, 71);
  poly(g, '#552641', 88, 4, 165, 59, 88, 71);
  poly(g, white, 7, 58, 88, 2, 166, 57, 138, 51, 120, 55, 88, 36, 47, 58);
  for (let x of [149, 165]) line(g, '#171829', 3, x, 65, x, 238);
  for (let j = 69; j < 233; j += 9) line(g, '#83889c', 2, 149, j, 165, j);
}
function broadway(g) {
  box(g, '#181127', 0, 4, 354, 138);
  for (let x of [46, 303]) line(g, black, 12, x, 140, x, 188);
  box(g, '#852154', 6, 9, 342, 125);
  box(g, '#0a1a36', 11, 14, 332, 115);
  for (let x = 13; x < 350; x += 14) for (let y of [24, 118]) oval(g, '#ffce5d', x, y, 3, 3);
  for (let y = 36; y < 110; y += 15) for (let x of [15, 339]) oval(g, '#ffce5d', x, y, 3, 3);
  caption(g, 'BROADWAY', 177, 84, 49, '#fe3991');
  caption(g, 'BROADWAY', 177, 81, 48, '#fff5be');
  caption(g, 'M I D T O W N', 177, 104, 16, '#62f5ff');
  poly(g, white, 0, 4, 141, 0, 302, 3, 353, 2, 354, 10, 192, 7, 96, 9, 0, 13);
}
function cupola(g, w, h, blue) {
  const shade = ramp(g, 12, 166, '#46172b', '#8d202f', '#c04136', '#652644', '#471d33');
  const metal = ramp(g, 11, 169, '#886122', '#fff39f', '#ffae34', '#7c4814', '#bd600b');
  const paint = blue ? ramp(g, 17, 150, '#0b264b', '#26bfcb', '#147597', '#0d254e') : shade;
  box(g, shade, 38, 194, 114, 89);
  for (let x of [60, 95, 130]) {
    oval(g, '#e9e4d5', x, 232, 15, 21);
    box(g, '#e9e4d5', x - 15, 232, 30, 45);
    oval(g, '#5f2430', x, 236, 11, 17);
    box(g, '#5f2430', x - 11, 236, 22, 41);
    oval(g, gold, x, 240, 8, 16);
    box(g, gold, x - 8, 240, 16, 34);
    line(g, '#5b181e', 2, x, 223, x, 273);
  }
  oval(g, '#8f4c23', 95, 197, 73, 12);
  oval(g, white, 95, 190, 76, 9);
  g.save();
  g.beginPath();
  g.moveTo(96, 30);
  g.bezierCurveTo(108, 104, 245, 103, 147, 190);
  g.lineTo(45, 190);
  g.bezierCurveTo(-53, 103, 85, 102, 96, 30);
  g.closePath();
  g.fillStyle = paint;
  g.fill();
  g.clip();
  for (let x = -96; x < 320; x += 29) {
    g.beginPath();
    g.moveTo(96, 41);
    g.bezierCurveTo(x - 121, 77, x + 72, 122, x, 209);
    g.strokeStyle = blue ? metal : '#fff6cf';
    g.lineWidth = 11;
    g.stroke();
  }
  g.restore();
  oval(g, metal, 96, 39, 12, 11);
  line(g, gold, 4, 96, 4, 96, 38);
  line(g, gold, 4, 83, 17, 109, 17);
  box(g, '#f9ebd3', 34, 274, 124, 8);
}

function parasol(g) {
  line(g, black, 6, 125, 4, 125, 189);
  line(g, gold, 2, 124, 15, 124, 188);
  oval(g, black, 125, 185, 30, 7);
  for (let j = 0; j < 8; j++) {
    const x = j * 31.25;
    const colors = ['#ed5b25', '#f3f6ff', '#fdb52b', '#1b98db'];
    poly(g, colors[j % 4], x, 58, 125, 8, x + 31.5, 58, x + 31.5, 74, x + 16, 83, x, 74);
    poly(g, '#1c243d48', x, 59, x + 31.5, 59, x + 31.5, 74, x + 16, 83, x, 74);
    line(g, '#f8f8e4', 2, 125, 8, x, 59);
  }
  oval(g, gold, 125, 8, 6, 6);
}
function gull(g) {
  poly(g, '#536e80', 1, 1, 43, 12, 65, 25, 85, 16, 126, 9, 91, 27, 69, 43, 57, 42, 41, 25);
  poly(g, '#fbfeff', 8, 6, 42, 13, 64, 21, 87, 14, 122, 11, 82, 22, 67, 35, 43, 20);
  oval(g, white, 62, 35, 12, 8);
  poly(g, '#ffaa17', 68, 33, 81, 34, 70, 38);
  oval(g, black, 66, 32, 1.6, 1.6);
}
function torii(g) {
  const color = ramp(g, 0, 440, '#8e1226', '#ea3324', '#fe5233', '#ba142b');
  for (let side of [1, -1]) {
    const x = 220 + side * 139;
    box(g, black, x - 24, 268, 48, 55);
    box(g, '#b0371c', x - 18, 41, 36, 243);
    box(g, ramp(g, x - 13, 24, '#b81c23', '#f45432', '#d22c21'), x - 13, 51, 26, 229);
    box(g, '#331928', x - 22, 264, 44, 12);
    box(g, gold, x - 23, 264, 47, 4);
    line(g, '#e5d39f', 4, x, 123, 220, 143);
    for (let i = 0; i < 4; i++) {
      const a = x - side * (22 + i * 31),
        y = 127 + 4.1 * i;
      poly(g, white, a - 6, y, a + 5, y, a - 2, y + 13, a + 5, y + 22, a - 6, y + 21, a - 11, y + 13);
    }
  }
  box(g, '#5c1f28', 16, 99, 408, 26);
  box(g, color, 12, 97, 416, 21);
  box(g, color, 51, 42, 338, 22);
  box(g, color, 206, 45, 30, 53);
  box(g, gold, 193, 56, 54, 59);
  box(g, '#422133', 197, 60, 46, 51);
  for (let y of [66, 79, 93]) {
    line(g, gold, 3, 208, y, 231, y, 231, y + 7, 208, y + 7);
    line(g, gold, 2, 219, y - 3, 219, y + 10);
  }
  poly(g, '#241b27', 1, 18, 99, 29, 340, 29, 439, 18, 421, 48, 336, 62, 111, 62, 19, 46);
  poly(g, '#fbfcff', 1, 10, 90, 20, 180, 15, 342, 21, 439, 9, 438, 23, 315, 37, 100, 34, 7, 24);
  line(g, '#f96934', 9, 22, 44, 109, 55, 336, 55, 418, 44);
}
function stoneLamp(g) {
  const rock = ramp(g, 0, 128, '#372243', '#776273', '#a88a81', '#523441');
  box(g, rock, 46, 100, 36, 107);
  for (let [x, y, w] of [
    [22, 197, 84],
    [10, 213, 108],
    [27, 101, 74],
    [21, 88, 86],
  ])
    box(g, rock, x, y, w, 19);
  box(g, black, 29, 41, 70, 52);
  box(g, '#ffbe48', 37, 45, 54, 43);
  box(g, '#fff4ae', 42, 53, 44, 31);
  line(g, black, 4, 64, 43, 64, 90);
  line(g, black, 4, 30, 65, 95, 65);
  poly(g, rock, 0, 42, 64, 9, 128, 42, 126, 50, 1, 50);
  poly(g, white, 0, 35, 64, 5, 127, 34, 119, 43, 61, 32, 5, 44);
  oval(g, rock, 64, 10, 9, 9);
}
function stupa(g) {
  const pale = ramp(g, 4, 193, '#8fa4c8', '#fbffff', '#c4d7ed', '#84a7cf');
  const brass = ramp(g, 54, 92, '#9c6314', '#ffe163', '#ffac1d', '#9f6415');
  for (let j = 0; j < 4; j++) {
    const x = 5 + j * 9,
      y = 282 - j * 14,
      w = 190 - j * 18;
    box(g, pale, x, y, w, 18);
    box(g, white, x, y, w, 4);
    box(g, black, x, y + 13, w, 3);
  }
  oval(g, pale, 100, 229, 64, 71);
  box(g, '#ad5427', 48, 230, 104, 12);
  box(g, brass, 61, 129, 78, 59);
  for (let side of [-1, 1]) {
    const x = 100 + side * 17;
    oval(g, white, x, 155, 14, 7);
    oval(g, black, x, 154, 5, 5);
    line(g, '#133463', 4, x - 14, 150, x, 145, x + 14, 150);
  }
  oval(g, '#f63212', 100, 145, 4, 4);
  for (let i = 0; i < 12; i++) {
    const a = 6 + 3.3 * i;
    box(g, brass, 100 - a, 34 + i * 8, 2 * a, 9);
    line(g, '#82451a', 1.7, 100 - a, 42 + i * 8, 100 + a, 42 + i * 8);
  }
  line(g, '#e9a528', 5, 100, 4, 100, 40);
  oval(g, '#ffdd67', 100, 23, 18, 7);
}
function flags(g) {
  const y = (x) => 11 + 61 * (1 - (x / 304 - 1) ** 2);
  for (let i = 0; i < 21; i++) {
    let a = (608 * i) / 21,
      b = a + 28;
    let c = ['#1859a8', white, '#ef4135', '#139965', '#ffc733'][i % 5];
    const z = 28 + 6 * Math.sin(i * 1.67);
    line(g, black, 2.5, a, y(a), b + 3, y(b + 3));
    poly(g, c, a, y(a), b, y(b), b - 7, y(b) + z + 3, a - 4, y(a) + z);
    for (let j = 0; j < 5; j++) line(g, '#28324d59', 1.5, a + 5 - j, y(a) + 7 + j * 3, b - 4 - j, y(b) + 7 + j * 3);
  }
}
const decor = {
  london: { doubleDecker: [211, 255, redBus], phoneBox: [128, 245, telephone] },
  moscow: { redSpire: [190, 282, cupola], blueSpire: [190, 282, (g, w, h) => cupola(g, w, h, true)] },
  newyork: { reservoir: [178, 241, tank], theater: [354, 188, broadway] },
  sydney: { sunshade: [250, 192, parasol], gull: [128, 47, gull] },
  fuji: { torii: [440, 323, torii], stoneLamp: [128, 233, stoneLamp] },
  himalaya: { stupa: [200, 300, stupa], bunting: [608, 122, flags] },
};
export function neighborhood(key, surface) {
  const images = {};
  for (const [name, [w, h, draw]] of Object.entries(decor[key] || {})) images[name] = surface(w, h, draw);
  return images;
}
