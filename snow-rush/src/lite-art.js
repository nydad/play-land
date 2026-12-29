import { poly, line } from './primitives.js';
import { TAU, rng } from './course.js';
import { createSigns } from './signs.js';
import { paintPB } from './ghost.js';
import { makeFacades } from './city-facades.js';
import { citySigns } from './city2d-art.js';
import { neighborhood } from './city2d-props.js';

export function surface(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  return canvas;
}
export function grad(g, y1, y2, ...stops) {
  const shade = g.createLinearGradient(0, y1, 0, y2);
  for (let [x, value] of stops) shade.addColorStop(x, value);
  return shade;
}
function snowSurface(stage) {
  const random = rng(95114);
  return surface(1024, 768, (g, w, h) => {
    const tone = stage === 1 ? [246, 210, 217] : stage === 2 ? [124, 167, 230] : [220, 238, 253];
    const img = g.createImageData(w, h);
    const row = Array.from({ length: w }, (_, x) => 4 * random() + Math.cos(x * 0.86) * 3.08);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const v = (random() - 0.47) * 21 + row[x] + (random() < 0.005 ? 34 : 0);
        img.data[idx] = tone[0] + v;
        img.data[idx + 1] = tone[1] + v;
        img.data[idx + 2] = tone[2] + v;
        img.data[idx + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    for (let j = 0; j < 4600; j++) {
      const x = random() * w,
        y = random() * h;
      line(
        g,
        random() > 0.34 ? '#4671a80b' : '#f7fcff27',
        random() * 2 + 0.15,
        x,
        y,
        x + random() * 1.8 - 1,
        y + (random() - 0.5) * 156,
      );
    }
    for (let i = 0; i < 22; i++) {
      g.beginPath();
      let phase = random() * 380,
        x = random() * w;
      for (let s = 0; s <= h; s += 8) g.lineTo(x + Math.sin(phase + (s * TAU) / h) * 33, s);
      g.strokeStyle = '#6393c017';
      g.lineWidth = 2.6 + random() * 5;
      g.stroke();
      g.strokeStyle = '#ffffff24';
      g.lineWidth = 1.75;
      g.stroke();
    }
  });
}
function cabin() {
  return surface(480, 388, (g, w, h) => {
    g.fillStyle = '#5c2d29';
    g.fillRect(333, 21, 44, 106);
    g.fillStyle = 'white';
    g.fillRect(327, 17, 57, 11);
    poly(g, '#5a2a2b', 31, 157, 173, 20, 309, 159, 309, 384, 24, 368);
    poly(g, '#7b4337', 309, 159, 448, 124, 448, 354, 309, 384);
    for (let y = 174; y < 375; y += 12) {
      line(g, '#472530', 3, 28, y, 309, y + 16, 448, y - 12);
    }
    poly(g, '#8ba1c4', 176, 20, 341, 15, 464, 118, 311, 162);
    poly(g, grad(g, 0, 161, [0, 'white'], [0.57, '#e7f8ff'], [1, '#8bb8e6']), 171, 19, 338, 11, 470, 107, 313, 149);
    line(g, '#361c2b', 23, 10, 178, 170, 33, 312, 171, 466, 122);
    g.lineJoin = 'round';
    line(g, '#cbdef7', 25, 9, 161, 169, 19, 313, 157, 468, 113);
    line(g, '#fff', 12, 6, 153, 169, 13, 313, 149, 469, 105);
    for (let x of [42, 144, 227, 333, 398]) {
      const shade = grad(g, 120, 360, [0, '#fff4a5'], [1, '#ffab52']);
      for (let y of [174, 271]) {
        const ww = x >= 333 ? 36 : 52;
        g.shadowBlur = 9;
        g.shadowColor = '#ff9b50';
        g.fillStyle = shade;
        g.fillRect(x, y, ww, 57);
        g.shadowBlur = 0;
        g.strokeStyle = '#271b22';
        g.lineWidth = 6;
        g.strokeRect(x, y, ww, 57);
        line(g, '#633224', 4, x + ww * 0.5, y, x + ww * 0.5, y + 55);
        line(g, '#633224', 4, x, y + 27, x + ww, y + 27);
        line(g, '#d3e7ff', 8, x - 7, y + 61, x + ww + 7, y + 61);
      }
    }
    line(g, '#321e24', 19, 14, 246, 315, 257, 460, 237);
    line(g, '#e2f1ff', 8, 14, 236, 315, 247, 460, 227);
    for (let x = 28; x < 306; x += 19) line(g, '#402231', 4, x, 250, x, 216);
    line(g, '#462024', 6, 15, 214, 319, 214);
    poly(g, '#d9edff', 0, 353, 108, 333, 191, 361, 350, 340, 480, 369, 480, 388, 0, 388);
  });
}
function makeCoin() {
  return surface(128, 128, (g, w, h) => {
    let gradient = grad(g, 8, 117, [0, '#fff55d'], [0.6, '#ffdf05'], [1, '#ff7b01']);
    g.shadowBlur = 11;
    g.shadowColor = '#ffdb08';
    g.lineJoin = 'round';
    for (let i = 0; i < 2; i++) {
      const r = 56 - i * 9;
      g.beginPath();
      for (let n = 0; n < 6; n++) g.lineTo(64 + Math.sin((n * TAU) / 6) * r, 64 + Math.cos((n * TAU) / 6) * r);
      g.closePath();
      g.fillStyle = gradient;
      g.fill();
      g.lineWidth = i ? 3.7 : 6;
      g.strokeStyle = i ? '#fff9bd' : '#fc8300';
      g.stroke();
      g.shadowBlur = 0;
    }
    poly(g, '#50220c', 61, 30, 86, 30, 70, 54, 88, 54, 51, 100, 57, 71, 40, 71);
  });
}
function glow(inner, outer, al) {
  return surface(112, 112, (g) => {
    const b = g.createRadialGradient(56, 56, 0, 56, 56, 56);
    b.addColorStop(0, inner);
    b.addColorStop(0.39, outer);
    b.addColorStop(1, al);
    g.fillStyle = b;
    g.fillRect(0, 0, 112, 112);
  });
}
function skiCar() {
  return surface(188, 264, (g) => {
    line(g, '#10192c', 11, 140, 3, 97, 3, 97, 95);
    g.fillStyle = '#172339';
    g.beginPath();
    // Older iOS devices still take the fallback path but predate roundRect.
    const shape = (g.roundRect || g.rect).bind(g);
    shape(12, 91, 162, 162, 28);
    g.fill();
    g.fillStyle = grad(g, 91, 220, [0, '#ff7241'], [1, '#b2091c']);
    g.beginPath();
    shape(8, 82, 171, 160, 34);
    g.fill();
    g.fillStyle = grad(g, 105, 186, [0, '#16568b'], [0.56, '#307fb5'], [1, '#183558']);
    g.fillRect(10, 110, 166, 81);
    for (let x of [12, 57, 129, 173]) line(g, '#1b263b', 6, x, 107, x, 194);
    line(g, '#ffc114', 6, 25, 213, 157, 213);
    line(g, '#ffffff', 9, 30, 86, 154, 86);
  });
}
function tint(image, stage) {
  if (stage === 0) return image;
  return surface(image.width, image.height, (g, w, h) => {
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = stage === 2 ? '#658bc8' : '#f4bfbd';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(image, 0, 0);
  });
}
function makeCaveSheet(stage) {
  return surface(1024, 512, (g, w, h) => {
    const random = rng(66);
    g.fillStyle = grad(g, 0, h, [0, '#0a4683'], [0.68, '#0867a8'], [1, '#112c62']);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 340; i++) {
      const x = random() * w,
        y = random() * h,
        a = random() * 128,
        h1 = random() * 156;
      const edge = random() < 0.32;
      poly(g, edge ? '#0c226643' : '#6ee6ff22', x - a * 0.4, y, x + a * 0.11, y + h1, x + a, y - a * 0.6);
      if (random() < 0.46) line(g, '#78e5ff40', 0.72 + random(), x, y, x + a * 0.11, y + h1, x + a * 0.46, y + a * 0.8);
    }
    if (stage === 2) {
      g.fillStyle = '#2908684d';
      g.fillRect(0, 0, w, h);
    }
  });
}
export function library(c, fir, stone) {
  const signs = createSigns(c),
    images = {};
  for (let [k, v] of Object.entries(signs)) images[k] = v.map.image;
  const common = {
    ...images,
    ...neighborhood(c.data.sky, surface),
    pb: surface(128, 56, paintPB),
    snow: c.data.city ? null : snowSurface(c.zone),
    coin: makeCoin(),
    gold: glow('#fffcec', '#ffb700ab', '#ffab0200'),
    glow: glow('#f2ffff', '#34edffa0', '#38f3ff00'),
    dust: glow('#ffffffdf', '#ecf7ffb0', '#d5eeff00'),
    shadow: glow('#113967dd', '#14377299', '#254e8800'),
  };
  if (c.data.city) {
    const { texture, map } = makeFacades(c.data.city, true);
    const streetscape = texture.image;
    const objects = citySigns(c, streetscape, map, surface);
    texture.dispose();
    for (const k of ['flag0', 'flag1', 'net', 'fence0', 'fence1', 'gate', 'start']) delete common[k];
    streetscape.width = streetscape.height = 1;
    return { ...common, ...objects };
  }
  const trees = tint(fir, c.zone),
    rocks = tint(stone, c.zone);
  const treesLow = surface(768, 512, (g) => g.drawImage(trees, 0, 0, 768, 512));
  const treesSmall = surface(192, 128, (g) => g.drawImage(treesLow, 0, 0, 192, 128));
  const treeShadow = surface(128, 256, (g) => {
    g.drawImage(treesLow, 0, 0, 256, 512, 0, 0, 128, 256);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = c.zone === 2 ? '#163269a1' : '#4970b07e';
    g.fillRect(0, 0, 128, 256);
  });
  return {
    ...common,
    fir: trees,
    treesLow,
    treesSmall,
    treeShadow,
    rocks,
    cave: makeCaveSheet(c.zone),
    cabin: cabin(),
    car: skiCar(),
  };
}
