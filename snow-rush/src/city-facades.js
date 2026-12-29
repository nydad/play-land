import * as T from 'three';
import { rng } from './course.js';

// A single atlas per city. Each wall contains four by four bays. The mesh
// builder crops by whole bays so short houses never end in half a window.
const shopNames = {
  seoul: [
    ['북촌 다방', 'BUKCHON COFFEE', 'coffee', '#05484c', '#ffeac6'],
    ['소담 공방', 'CERAMICS', 'flower', '#78362b', '#ffe5a7'],
    ['종로 서점', 'BOOK STORE', 'book', '#1c324b', '#fffadb'],
    ['한옥 빵집', 'BAKERY', 'bread', '#ba4c2f', '#fff5dc'],
  ],
  paris: [
    ['BOULANGERIE', 'PAIN AU LEVAIN', 'bread', '#673543', '#ffe8ba'],
    ['Café du Soir', 'SALON DE THÉ', 'coffee', '#204b52', '#ffdea1'],
    ['La Librairie', 'LIVRES  ·  GRAVURES', 'book', '#203765', '#ffdf95'],
    ['FLEURS', 'ATELIER FLORAL', 'flower', '#943d33', '#ffecbc'],
  ],
  busan: [
    ['부산 어시장', 'FRESH FISH', 'fish', '#005d93', '#81ffff'],
    ['달빛 포차', 'SEAFOOD', 'fish', '#c92244', '#ffebad'],
    ['바다 다방', 'OCEAN CAFÉ', 'coffee', '#206b83', '#b8fff1'],
    ['항구 분식', 'STREET FOOD', 'bowl', '#991571', '#ffddba'],
  ],
  moscow: [
    ['КАФЕ', 'ГОРЯЧИЙ ШОКОЛАД', 'coffee', '#075f67', '#ffd082'],
    ['КНИГИ', 'КНИЖНЫЙ МАГАЗИН', 'book', '#7c1732', '#fff5d5'],
    ['ПЕКАРНЯ', 'СВЕЖИЙ ХЛЕБ', 'bread', '#123e59', '#ffe8a5'],
    ['ЦВЕТЫ', 'МОСКВА', 'flower', '#b22538', '#ffdfb6'],
  ],
  london: [
    ['THE FOX', 'TEA ROOM', 'coffee', '#135344', '#f9e19a'],
    ['FISH & CHIPS', 'FRESH FROM THE COAST', 'fish', '#102c51', '#ffe493'],
    ['BOOKS', 'LONDON · EST 1892', 'book', '#703031', '#f2d38f'],
    ['BLOOMS', 'COVENT GARDEN', 'flower', '#273b34', '#fff1bc'],
  ],
  newyork: [
    ['MIDTOWN', 'COFFEE ROASTERS', 'coffee', '#ae1436', '#ffdd78'],
    ['DELI', 'BROADWAY · 24 HOURS', 'bread', '#10635f', '#fffbcb'],
    ['NOODLES', 'NEW YORK CITY', 'bowl', '#161c42', '#fb6795'],
    ['EAST SIDE', 'BOOKS & RECORDS', 'book', '#5e147f', '#a0faff'],
  ],
  sydney: [
    ['SURF CLUB', 'SYDNEY HARBOUR', 'fish', '#035a7d', '#e2fdff'],
    ['BLUE BAY', 'COFFEE · BRUNCH', 'coffee', '#038377', '#ffe299'],
    ['BEACH HUT', 'SOURDOUGH BAKERY', 'bread', '#e74c25', '#fffff6'],
    ['CORAL', 'HARBOURSIDE', 'flower', '#206fb5', '#f6fff8'],
  ],
};
const blades = {
  seoul: ['한옥', '북촌', '만두', '공방', '약국', '찻집', '국수', '여관'],
  busan: ['횟집', '어묵', '포차', '시장', '노래방', '다방', '국밥', '회관'],
  paris: ['CAFÉ', 'HÔTEL', 'ART', 'OPÉRA', 'VINS', 'THÉ', 'BAR', 'JAZZ'],
  moscow: ['КАФЕ', 'ОТЕЛЬ', 'МОСКВА', 'КНИГИ', 'КИНО', 'ЧАЙ', 'ХЛЕБ', 'ЦВЕТЫ'],
  london: ['BAKERY', 'BOOKS', 'HOTEL', 'JAZZ', 'GALLERY', 'TEA', 'TICKETS', 'CAFÉ'],
  newyork: ['DELI', 'SHOW', 'LIVE', 'NYC', 'DINER', 'JAZZ', '24H', 'HOTEL'],
  sydney: ['BEACH', 'CLUB', 'YACHT', 'SURF', 'CAFÉ', 'PORT', 'SAIL', 'TIDE'],
};
const ink = ['#a92427', '#046469', '#da401f', '#293e68', '#25876e', '#702738', '#ac4621', '#314779'];
const neon = ['#ef2956', '#0ee0ff', '#ff7551', '#4bfff3', '#ff52cf', '#8a7dff', '#ffae26', '#4cceff'];
const wallColors = {
  seoul: ['#e9cea1', '#f3e7d1', '#b16a4f', '#a14e3b', '#ce9669', '#d3bf9d', '#d0d6d6', '#e6dccc'],
  paris: ['#ead4b2', '#e3c089', '#ffe6bf', '#dfb8a9', '#efdfc8', '#bfd2cd', '#ddbd9e', '#f7dfc1'],
  busan: ['#d78478', '#3998a5', '#cf8d53', '#7d83ba', '#588fc4', '#c75978', '#74a892', '#b3a194'],
  moscow: ['#b14535', '#cd5641', '#932b2a', '#d7794e', '#f5bc7b', '#ffdaac', '#57aaa0', '#eac892'],
  london: ['#a64735', '#ba6a45', '#863e2f', '#b5835a', '#955035', '#c5a173', '#e6d8ba', '#b65138'],
  newyork: ['#ad6943', '#8e4035', '#b96144', '#b69b87', '#625c82', '#435875', '#364462', '#505277'],
  sydney: ['#efeddc', '#f7da9a', '#d7c3a6', '#fff4d5', '#c4d8dd', '#6fbdde', '#1e6578', '#6ca7bf'],
};

function paint(ctx, rand) {
  const g = ctx;
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function oval(x, y, w, h, c) {
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  }
  function path(points, c, w = 0) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    } else {
      g.closePath();
      g.fillStyle = c;
      g.fill();
    }
  }
  function grad(x, y, w, h, stops, horizontal = false) {
    const f = g.createLinearGradient(x, y, horizontal ? x + w : x, horizontal ? y : y + h);
    for (let i = 0; i < stops.length; i++) f.addColorStop(i / (stops.length - 1), stops[i]);
    rect(x, y, w, h, f);
  }
  function halo(x, y, r, c) {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, c + 'dd');
    s.addColorStop(0.22, c + '78');
    s.addColorStop(0.68, c + '20');
    s.addColorStop(1, c + '00');
    rect(x - r, y - r, 2 * r, 2 * r, s);
  }
  function text(label, x, y, size, w, c, font = 'KR, sans-serif') {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold ' + size + 'px ' + font;
    g.fillStyle = c;
    g.fillText(label, x, y, w);
  }
  function rail(x, y, w, h, elaborate) {
    const edge = '#202336',
      baluster = Math.ceil(w / (h * 0.31));
    rect(x, y, w, h * 0.105, edge);
    rect(x, y + h * 0.15, w, h * 0.046, edge);
    rect(x, y + h * 0.91, w, h * 0.09, edge);
    for (let j = 0; j <= baluster; j++) {
      const a = x + j * (w / baluster);
      rect(a - 1.15, y, 2.3, h, edge);
      if (elaborate && j % 2 === 1) {
        const r = (w / baluster) * 0.84,
          m = y + h * 0.52;
        path([a, y + h * 0.16, a + r, m, a, y + h * 0.91, a - r, m, a, y + h * 0.16], edge, 1.9);
        oval(a, m, r * 0.47, r * 0.5, edge);
      }
    }
    rect(x, y, w, 1.7, '#a99f97');
  }
  function glass(w, h, lit, night = false) {
    const base = lit
      ? rand() > 0.46
        ? ['#e38635', '#fff095', '#ffbd5d']
        : ['#ffc04d', '#fffbd5', '#ffc189']
      : night
        ? ['#081635', '#20406d', '#0e2445']
        : ['#203149', '#467595', '#19334c'];
    grad(0, 0, w, h, base);
    rect(0, 0, w, h * 0.15, '#1c131f47');
    rect(0, 0, w * 0.1, h, '#141c393a');
    const panes = rand() > 0.4;
    if (lit || panes) {
      const x = w * (0.14 + 0.22 * rand());
      path([0, 0, x, 0, x * 0.64, 0.67 * h, x * 1.24, h, 0, h], lit ? '#904d3380' : '#cfedff44');
      path([w, 0, w - x * 0.78, 0, w - x * 0.57, h * 0.66, w - x, h, w, h], lit ? '#c2744a9c' : '#b5e4ff24');
    }
    if (lit) {
      if (rand() < 0.4) {
        rect(w * 0.5, 0, 1, h * 0.29, '#69483b');
        path([w * 0.43, h * 0.22, w * 0.57, h * 0.22, w * 0.7, h * 0.34, w * 0.3, h * 0.34], '#82412f');
        halo(0.5 * w, 0.34 * h, w * 0.58, '#ffff98');
      }
      if (rand() < 0.7) {
        for (let j = 0; j < 5; j++) {
          const b = rand() * h * 0.18;
          rect(rand() * w * 0.87, h - b, w * 0.12, b, '#2e25448c');
        }
      }
    } else {
      path([0, h * 0.65, w * 0.58, h * 0.06, w * 0.92, h * 0.06, w * 0.22, h * 0.91, 0, h * 0.91], '#ceeaff22');
      rect(w * 0.08, h * 0.1, w * 0.84, 1.5, '#e2ffff63');
    }
  }
  return { rect, oval, path, grad, halo, text, rail, glass, g, rand };
}

// One 128-pixel bay, drawn with its origin at the upper left. Reflect
// strips of the harbour or skyline across neighbouring panes of glass.
function curtainWall(p, key, i, j, k) {
  const { rect, grad, path, rand } = p;
  const sunset = key === 'newyork';
  const glass = sunset
    ? i % 2
      ? ['#1a233f', '#363461', '#75445b', '#fe995d']
      : ['#152643', '#3d4f68', '#b66e62', '#ffca82']
    : i % 2
      ? ['#12718b', '#299ebb', '#78ddd7', '#c5f4f1']
      : ['#18587a', '#347ba2', '#65bbd7', '#bbe2ee'];
  const warm = sunset && rand() < 0.34;
  const trim = sunset ? '#34273d' : '#ebf6fd';
  grad(0, 0, 128, 111, warm ? ['#813e21', '#ff944a', '#ffcc66', '#fb8d46'] : glass);
  const shift = (j * 9 + k * 32 + i * 54) % 95;
  path([shift - 16, 0, shift + 29, 0, shift + 4, 110, shift - 35, 110], '#e4fbff27');
  for (let n = 0; n < 4; n++) {
    const h = 14 + rand() * 38;
    rect(n * 32, 110 - h, 33, h, sunset ? '#160c304a' : '#00445d52');
    if (sunset && rand() < 0.45) rect(n * 32 + 4, 120 - h, 23, 2, '#ffce7e87');
  }
  for (const x of [1, 42, 84]) {
    rect(x, 0, 4, 112, '#061d33a9');
    rect(x, 0, 1.8, 112, trim);
  }
  rect(0, 25, 128, 3, '#07223096');
  if (sunset && warm) rect(6, 12, 110, 4, '#fffed4');
  grad(0, 105, 128, 23, sunset ? ['#331f34', '#604055', '#413048'] : ['#c4e7f4', '#5b94ad', '#235577']);
  rect(0, 106, 128, 2, trim);
  if (i % 2 === 0) rect(4, 0, 7, 128, trim);
}

function sash(p, key, i, j, k) {
  const { g, rect, grad, path, oval, rand, glass } = p;
  const london = key === 'london',
    moscow = key === 'moscow';
  const w = london ? 50 : moscow ? 55 : 75;
  const x = (128 - w) / 2;
  const trim = london ? '#fff1d1' : moscow ? '#fff5d7' : '#d3a17e';
  const frame = london ? '#f7f2e3' : moscow ? '#502733' : '#362730';
  const lit = rand() < (moscow ? 0.86 : london ? 0.18 : 0.52);
  // Limestone lintels, stone voussoirs or an ornate Russian arch.
  rect(x - 9, 15, w + 22, 105, '#41223569');
  if (moscow) {
    oval(64, 38, 41, 31, trim);
    oval(64, 40, 35, 26, '#b64338');
    oval(64, 43, 30, 24, trim);
    path([56, 7, 64, 0, 72, 7, 70, 15, 58, 15], '#e5bd62');
    for (const n of [-1, 1]) {
      rect(62 + n * 39, 31, 5, 77, '#ffefb6');
      for (const y of [33, 40, 95, 99]) rect(59 + n * 39, y, 11, 3, trim);
    }
  } else {
    path([x - 13, 8, x + w + 13, 8, x + w + 6, 21, x - 6, 21], trim);
    for (let n = 0; n < 4; n++) rect(x + (w / 4) * n + 5, 8, 1, 13, '#7746398f');
    path([56, 5, 72, 5, 69, 21, 59, 21], '#e4c390');
  }
  rect(x - 6, 20, w + 12, 89, trim);
  rect(x - 3, 23, w + 6, 85, '#39272b');
  g.save();
  g.translate(x, 26);
  glass(w, 77, lit, moscow);
  if (london || moscow) {
    rect(0, 40, w, 4, frame);
    rect(0, 18, w, 1.8, frame);
    rect(0, 60, w, 1.8, frame);
    for (const u of [1 / 3, 2 / 3]) rect(u * w - 1, 0, 2, 77, frame);
  } else {
    for (let n = 1; n <= 4; n++) rect((w * n) / 5, 0, 2.7, 77, frame);
    for (let n = 1; n < 4; n++) rect(0, n * 19, w, 2.4, frame);
  }
  g.restore();
  grad(x - 11, 111, w + 24, 15, ['#22122485', '#22122400']);
  rect(x - 11, 104, w + 22, 7, trim);
  rect(x - 11, 104, w + 22, 2, '#ffffff');
  if (london && j % 2 === 0 && k % 2 === 1) {
    for (let n = 0; n < 8; n++) oval(x + 4 + n * 6, 99 - rand() * 5, 5, 6, rand() < 0.3 ? '#eb4143' : '#406736');
    rect(x, 98, w, 9, '#483337');
  }
  if (london && i % 3 === 1) {
    rect(0, 0, 128, 6, trim);
    rect(0, 6, 128, 3, '#3d222779');
  }
}

function facade(p, key, i) {
  const { g, rand, rect, oval, path, grad, halo, glass, rail } = p;
  const paris = key === 'paris',
    night = key === 'busan',
    hanok = key === 'seoul' && i < 2;
  const glassTower = (key === 'newyork' && i >= 4) || key === 'sydney';
  const oldTown = key === 'london' || key === 'moscow' || key === 'newyork';
  const brick = (key === 'seoul' && i >= 2 && i < 6) || (oldTown && !glassTower && i < 6);
  const paint = wallColors[key][i];
  rect(0, 0, 512, 512, paint);
  // Relief is baked before drawing the windows. Keep the lines uneven so
  // distant filtering gives a fine grain in place of a repeated flat grid.
  if (brick) {
    for (let j = 0; j < 64; j++) {
      const y = j * 8;
      rect(0, y, 512, 1.25, '#fff1d452');
      for (let x = j % 2 ? -10 : 0; x < 512; x += 20) {
        rect(x, y, 1, 8, '#ffe2cd5a');
        rect(x + 1, y + 1, 18.5, 6.5, rand() > 0.5 ? '#4c1e1919' : '#ffc9b213');
      }
    }
  } else if (paris) {
    for (let j = 0; j < 32; j++) {
      const y = j * 16;
      rect(0, y, 512, 1.5, '#af866556');
      rect(0, y + 1.5, 512, 1, '#fffffa88');
      for (let x = j % 2 ? -23 : 0; x < 512; x += 46) {
        rect(x, y, 1, 16, '#77473129');
        rect(x + 1, y + 2, 44, 13, rand() > 0.5 ? '#6137190c' : '#ffffff10');
      }
    }
  } else if (!glassTower) {
    for (let x = 0; x < 512; x += 7) grad(x, 0, 1 + rand() * 8, 512, ['#14366400', '#1f284118', '#26306500']);
  }
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 4; k++) {
      g.save();
      g.translate(k * 128, j * 128);
      if (glassTower) {
        curtainWall(p, key, i, j, k);
      } else if (oldTown) {
        sash(p, key, i, j, k);
      } else if (hanok) {
        rect(0, 0, 128, 128, paint);
        rect(0, 107, 128, 21, '#b2a79a');
        rect(0, 108, 128, 6, '#625749');
        for (let x = 0; x < 3; x++) rect(43 * x + 1, 116, 41, 11, '#908a86');
        rect(0, 0, 128, 15, '#402718');
        rect(0, 13, 128, 6, '#9a5234');
        rect(0, 24, 128, 3, '#60332a');
        rect(0, 90, 128, 11, '#643d2c');
        rect(0, 89, 128, 2, '#c7885f');
        rect(-6, 0, 14, 116, '#6a3624');
        rect(1, 9, 3, 96, '#b86f3e');
        rect(120, 0, 8, 116, '#502216');
        rect(16, 31, 96, 57, '#312126');
        if (i && k % 3 === 0) {
          rect(21, 35, 86, 53, '#fff0cc');
          rect(21, 65, 86, 23, '#e1bc88');
          for (let n = 0; n < 8; n++) rect(25 + 11 * n, 69, 5, 15, '#a46835');
        } else {
          grad(20, 35, 88, 51, rand() < 0.45 ? ['#764b34', '#feb863', '#ffdd90'] : ['#423234', '#99725c', '#e1c59e']);
          for (let x = 0; x <= 12; x++) rect(19 + 7.4 * x, 34, x % 3 === 0 ? 3.3 : 1.4, 53, '#55321f');
          for (let t = 0; t <= 7; t++) rect(20, 35 + 7 * t, 89, 1.4, '#55321f');
        }
        path([0, 0, 128, 0, 128, 42, 0, 63], '#3027394d');
        grad(0, 0, 128, 36, ['#1f102eb0', '#28182b00']);
      } else if (paris) {
        const shutter = i === 3 || i === 0 || i === 5;
        const w = shutter ? 53 : 64,
          x = (128 - w) * 0.5;
        rect(x - 6, 12, w + 14, 100, '#79573f80');
        rect(x - 7, 15, w + 11, 92, '#fff3d7');
        rect(x - 4, 19, w + 8, 88, '#58444a');
        if (shutter)
          for (const side of [-1, 1]) {
            const a = side > 0 ? x + w + 7 : x - 29;
            rect(a + 3, 22, 23, 89, '#53352773');
            rect(a, 19, 22, 86, ['#405961', '#426578', '#594f50'][i % 3]);
            for (let y = 23; y < 104; y += 4) rect(a + 2, y, 18, 1.6, '#f8ffef46');
            rect(a + 1, 58, 20, 3, '#273747');
            rect(a + 1, 61, 20, 1, '#c0aea3');
          }
        g.save();
        g.translate(x, 22);
        const lit = rand() < 0.37;
        glass(w, 80, lit);
        const frame = shutter ? '#fff0ce' : '#2f3641';
        for (let n = 1; n <= 3; n++) rect(0, n * 19, w, 2.1, frame);
        rect(w * 0.5 - 1.9, 0, 3.8, 81, frame);
        if ((i + k) % 3 === 0) {
          path([0, 0, w, 0, w, 12, w * 0.75, 4, w * 0.5, 2, w * 0.25, 4, 0, 12], frame);
        }
        g.restore();
        rect(x - 10, 104, w + 20, 5, '#fff1d5');
        grad(x - 8, 109, w + 19, 11, ['#67403887', '#9e7d6600']);
        if (rand() < 0.23) {
          rect(x + 3, 90, w - 7, 12, '#86514a');
          for (let n = 0; n < 11; n++)
            oval(x + 6 + rand() * (w - 14), 84 + 5 * rand(), 5, 5, rand() > 0.34 ? '#435137' : '#dd3a43');
        }
        rail(x - 5, 76, w + 10, 28, true);
        rect(x - 9, 8, w + 18, 4, '#fff0cc');
        rect(x - 8, 12, w + 16, 2, '#996b51');
        if ((i + k) % 3 === 0) {
          path([x - 9, 9, 64, 1, x + w + 9, 9], '#fff2d6');
          path([x - 4, 8, 64, 3, x + w + 4, 8], '#9b766457');
        } else {
          path([57, 6, 71, 6, 69, 17, 59, 17], '#fdf1d6');
        }
        rect(0, 122, 128, 6, '#f9e6bf');
        rect(0, 120, 128, 1.8, '#63433394');
        grad(0, 0, 128, 12, ['#4823337c', '#48233300']);
      } else {
        const lit = night ? rand() < 0.6 : rand() < 0.15;
        const narrow = i % 3 === 1;
        const w = narrow ? 72 : 90,
          x = (128 - w) * 0.5,
          y = narrow ? 27 : 24,
          h = narrow ? 54 : 65;
        if (night && lit) halo(64, y + h * 0.5, 82, '#ffa446');
        rect(x - 5, y - 5, w + 12, h + 16, '#211a304f');
        rect(x - 4, y - 4, w + 8, h + 8, '#e2deda');
        rect(x - 2, y - 2, w + 4, h + 4, '#203145');
        g.save();
        g.translate(x, y);
        glass(w, h, lit, night);
        for (let m = 1; m < 3; m++) rect((w * m) / 3 - 2, 0, 3, h, '#1e293b');
        rect(0, h * 0.22, w, 2.4, '#253242');
        rect(w * 0.66 - 2, 0, 1.4, h, '#c7c2b9');
        g.restore();
        rect(x - 6, y + h + 3, w + 11, 4, night ? '#8b9fbc' : '#e9e6dc');
        grad(x - 3, y + h + 7, w + 10, 13, ['#18243b99', '#18243b00']);
        if ((i + k) % 3 === 0) rail(x - 3, y + h - 16, w + 6, 21, false);
        if (!brick) {
          rect(0, 3, 128, 4, night ? '#b2d7fa8f' : '#fff8e5a1');
          grad(0, 8, 128, 11, ['#1621416b', '#121e4100']);
        }
        if ((i + k) % 4 === 0) {
          rect(7, 0, 2.6, 128, '#29273c82');
          rect(5, 0, 2.7, 128, night ? '#577893' : '#855342');
          rect(3, 87, 7.5, 3.5, '#352740a8');
        }
        if (night && lit) grad(x - 10, y + h + 13, w + 20, 27, ['#ffad631e', '#fff79500']);
      }
      g.restore();
    }
}

function emblem(p, sign, x, y, r, fill) {
  const { g, oval, path, rect } = p;
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  if (sign === 'fish') {
    oval(-0.13, 0, 0.72, 0.4, fill);
    path([0.44, 0, 0.92, -0.42, 0.85, 0, 0.92, 0.42], fill);
    oval(-0.58, -0.08, 0.076, 0.076, '#172e42');
    path([-0.22, -0.31, -0.03, -0.64, 0.32, -0.24], fill);
  } else if (sign === 'flower') {
    for (let n = 0; n < 5; n++) {
      oval(0, -0.39, 0.23, 0.42, fill);
      g.rotate(Math.PI * 0.4);
    }
    oval(0, 0, 0.22, 0.22, '#864b2d');
  } else if (sign === 'coffee' || sign === 'bowl') {
    path([-0.68, -0.06, 0.68, -0.06, 0.44, 0.55, -0.44, 0.55], fill);
    rect(-0.79, 0.65, 1.58, 0.1, fill);
    if (sign === 'coffee') path([0.59, 0.04, 0.94, 0.04, 0.87, 0.27, 0.51, 0.35], fill, 0.09);
    for (let n = -1; n < 2; n++) path([0.27 * n, -0.22, 0.27 * n - 0.08, -0.48, 0.27 * n + 0.06, -0.74], fill, 0.07);
  } else if (sign === 'bread') {
    g.rotate(-0.43);
    oval(0, 0, 0.92, 0.43, fill);
    for (let n = -1; n <= 1; n++) path([n * 0.4 - 0.16, -0.37, n * 0.4, 0.04], '#9c6438', 0.09);
  } else {
    path([0, 0.54, -0.78, 0.36, -0.78, -0.53, 0, -0.31, 0.78, -0.53, 0.78, 0.36], fill);
    rect(-0.04, -0.3, 0.08, 0.81, '#4b2e23');
  }
  g.restore();
}

function shop(p, key, i) {
  const { rand, rect, oval, path, grad, halo, text } = p;
  const [, , , paint] = shopNames[key][i];
  const night = key === 'busan';
  rect(0, 0, 512, 256, paint);
  const partitions = [22, 123, 210, 296, 399, 492];
  for (let n = 0; n < 5; n++) {
    const x = partitions[n],
      w = partitions[n + 1] - x - 9;
    const door = n === 2,
      h = door ? 190 : 151;
    grad(x, 36, w, h, ['#502f35', '#ffe39b', '#bf5637']);
    for (let a = 0; a < 3; a++) {
      rect(x, 89 + a * 31, w, 4, '#4a2625');
      rect(x, 92 + a * 31, w, 1.6, '#e9b163');
      for (let j = 0; j < 9; j++) {
        const th = 3 + 23 * rand();
        rect(
          x + (j * w) / 9,
          89 + a * 31 - th,
          w / 10,
          th,
          ['#813339', '#e0b358', '#702b38', '#4b494b', '#907953'][Math.floor(rand() * 5)],
        );
      }
    }
    rect(x, 36, w, 34, '#42273794');
    rect(x + w * 0.5, 36, 2, 24, '#493637');
    path([x + w * 0.4, 56, x + w * 0.62, 56, x + w * 0.77, 65, x + w * 0.25, 65], '#8b4629');
    oval(x + w * 0.5, 65, 14, 6, '#fffbc4');
    halo(x + w * 0.5, 66, 55, '#fff799');
    rect(x, 66, w, 3, '#4a2119');
    rect(x + w * 0.49, 66, 3, h - 30, '#483031');
    path([x, 154, x + w, 36, x + w, 68, x, 179], '#e8fdff42');
    rect(x - 3, 38, 3, h, '#ffffff65');
    rect(x, 36 + h, w, 4, '#090e2b85');
    if (door) {
      rect(x + 4, 123, 4, 50, '#ffee8c');
      rect(x + 12, 182, w - 22, 35, paint);
      rect(x + w * 0.15, 81, w * 0.7, 22, '#863536');
      text('OPEN', x + w * 0.5, 92, 14, w * 0.6, '#fff6c8', 'serif');
    } else {
      rect(x, 200, w, 3, '#f8b68286');
      rect(x, 203, w, 24, '#27172f61');
      rect(x + 4, 207, w - 8, 17, paint);
      if (rand() < 0.57) {
        rect(x + 8, 182, w - 16, 13, '#774234');
        for (let n = 0; n < 11; n++)
          oval(x + 11 + rand() * (w - 17), 180 - rand() * 12, 7, 7, rand() > 0.27 ? '#3b5233' : '#c8293c');
      }
    }
  }
  grad(0, 0, 512, 56, ['#12102bcc', '#090f1f00']);
  rect(0, 232, 512, 24, '#746c71');
  rect(0, 234, 512, 3, '#c8b4a2');
  if (night) {
    grad(0, 144, 512, 96, ['#ffb95800', '#ee8b4994']);
    rect(0, 231, 512, 4, '#efbf73');
  }
}
function fascia(p, key, i) {
  const { g, rect, text, halo, grad } = p;
  const [label, sub, symbol, bg, fg] = shopNames[key][i];
  const night = key === 'busan',
    paris = key === 'paris';
  rect(0, 0, 512, 128, bg);
  rect(6, 6, 500, 116, fg);
  rect(9, 9, 494, 110, bg);
  if (night) halo(256, 70, 245, bg);
  grad(0, 0, 512, 128, ['#0107294d', '#ffffff11', '#05042940']);
  emblem(p, symbol, 68, 62, 48, fg);
  rect(124, 23, 2, 80, fg + 'ad');
  if (night) {
    g.shadowColor = fg;
    g.shadowBlur = 11;
  }
  text(label, 310, 53, paris ? 52 : 58, 338, fg, paris ? 'Georgia,serif' : 'KR,sans-serif');
  text(sub, 311, 95, 18, 328, fg, 'Georgia,serif');
  g.shadowBlur = 0;
}
function blade(p, key, i) {
  const { g, rect, grad, text } = p;
  const nights = key === 'busan' || key === 'newyork',
    sideways = ['paris', 'moscow', 'london', 'sydney'].includes(key),
    paper = !nights && (i === 0 || i === 3 || i === 6);
  const bg = paper ? '#fff1cb' : nights ? '#181934' : ink[i],
    fg = paper ? '#461f25' : nights ? neon[i] : '#ffeebb';
  rect(0, 0, 96, 320, bg);
  grad(0, 0, 96, 320, ['#fff5cf34', '#cad8ef00', '#2817334b'], true);
  if (nights) {
    g.shadowBlur = 10;
    g.shadowColor = fg;
  }
  rect(6, 6, 84, 308, fg);
  rect(9, 9, 78, 302, bg);
  const str = blades[key][i],
    n = str.length;
  if (sideways) {
    g.save();
    g.translate(49, 160);
    g.rotate(-Math.PI / 2);
    text(str, 0, 1, 60, 255, fg, 'Georgia,serif');
    g.restore();
  } else {
    for (let j = 0; j < n; j++) text(str[j], 48, 35 + ((j + 0.5) * 250) / n, 62, 66, nights ? '#ffffd8' : fg);
    rect(28, 27, 40, 3, fg);
    rect(28, 290, 40, 3, fg);
  }
}
function roof(p, key) {
  const { rect, grad, path, rand } = p;
  const french = key === 'paris',
    harbor = key === 'busan';
  const base = french ? '#38435e' : harbor ? '#b6bad8' : '#384461';
  rect(0, 0, 512, 256, base);
  for (let n = 0; n < 16; n++) {
    const x = n * 32;
    grad(x, 0, 32, 256, ['#1c173d77', '#d5e6ff2a', '#b3cbef3c', '#14142b6d'], true);
    for (let j = 0; j < 8; j++) {
      const y = j * 32;
      rect(x + 1, y + 1, 30, 30, rand() > 0.51 ? '#3035592f' : '#d7d7ff17');
      if (!harbor) {
        rect(x, y, 32, 1.6, '#f4faef39');
        rect(x, y + 1, 32, 2.4, '#151c336d');
      }
      if (french) path([x + 16, y - 15, x + 16, y + 16, x + 2, y + 16], '#1f1a3036');
    }
    if (!french) grad(x, 0, harbor ? 5 : 11, 256, ['#030e2284', '#d4e9ffa1', '#26315572', '#0e122e92'], true);
  }
}
function equipment(p) {
  const { rect, grad, oval, g, path } = p;
  rect(0, 0, 192, 128, '#cccfd3');
  grad(0, 0, 192, 128, ['#fffbee', '#bdc2ca', '#a2a3a8']);
  oval(67, 63, 55, 54, '#dbdee3');
  oval(67, 63, 51, 51, '#2b3144');
  g.save();
  g.translate(67, 63);
  for (let n = 0; n < 5; n++) {
    oval(21, 9, 15, 26, '#585966');
    g.rotate((Math.PI * 2) / 5);
  }
  for (let j = 0; j < 8; j++) {
    g.strokeStyle = '#a3a8ad';
    g.lineWidth = 1.9;
    g.beginPath();
    g.arc(0, 0, j * 6 + 6, 0, Math.PI * 2);
    g.stroke();
  }
  for (let j = 0; j < 10; j++) {
    rect(1, 1, 1.4, 50, '#e9e9ed');
    g.rotate(Math.PI / 5);
  }
  oval(0, 0, 9, 9, '#cbc7c4');
  g.restore();
  rect(122, 16, 52, 13, '#1f537e');
  rect(145, 31, 29, 6, '#b42c2a');
  for (let y = 0; y < 9; y++) rect(130, 51 + 6 * y, 44, 3, '#676875');
  path([187, 119, 182, 124, 5, 124], '#73788b', 1.4);
}

function dormer(p, night) {
  const { g, rect, oval, glass, grad } = p;
  g.save();
  g.beginPath();
  g.arc(64, 57, 59, Math.PI, 2 * Math.PI);
  g.lineTo(123, 160);
  g.lineTo(5, 160);
  g.closePath();
  g.clip();
  rect(0, 0, 128, 160, '#212844');
  grad(8, 6, 112, 154, ['#d9b294', '#ffe4be', '#dcccbc']);
  rect(17, 43, 94, 107, '#63565c');
  oval(64, 47, 47, 35, '#504d56');
  grad(22, 38, 84, 109, ['#213248', '#ccdceb', '#26516f']);
  oval(64, 48, 42, 31, '#577588');
  g.save();
  g.translate(23, 50);
  glass(82, 90, night);
  g.restore();
  rect(61, 16, 5, 127, '#473334');
  rect(20, 46, 87, 6, '#473334');
  rect(20, 104, 87, 3, '#473334');
  rect(3, 145, 122, 10, '#ffecd2');
  rect(3, 155, 124, 6, '#a5a0a4');
  g.restore();
}
function awning(p, i, city) {
  const { rect, grad } = p;
  const base =
    city === 'busan'
      ? ['#ee303d', '#05a592', '#d34421', '#fa635a'][i]
      : ['#9a3341', '#22595b', '#235568', '#d84332'][i];
  rect(0, 0, 256, 96, base);
  for (let n = 0; n < 12; n++) if (n % 2 === 1) rect((n * 256) / 12, 0, 256 / 12, 96, '#fff5db');
  grad(0, 0, 256, 96, ['#47253281', '#f7f9dd21', '#29224014']);
}
function lantern(p, city) {
  const { rect, oval, grad, halo } = p;
  const glow = city === 'busan';
  oval(48, 62, 38, 53, '#791d24');
  oval(47, 62, 36, 50, glow ? '#f73436' : '#c32b25');
  if (glow) halo(43, 58, 39, '#fff8a4');
  grad(18, 20, 57, 82, ['#3712145c', '#ffffff10', '#5722136f'], true);
  for (let n = 18; n <= 101; n += 9) rect(21, n, 53, 2, '#711d2047');
  rect(31, 4, 33, 11, '#391d1b');
  rect(31, 106, 33, 11, '#512420');
  rect(46, 111, 4, 16, '#e6b146');
}

// Coordinates use a 2048 square working space. Only one raster is retained
// per active renderer. Lower settings still get the same architectural style.
export function makeFacades(city, reduced) {
  const edge = reduced ? 1024 : 1536;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = edge;
  const g = canvas.getContext('2d');
  g.scale(edge / 2048, edge / 2048);
  const p = paint(g, rng(724027));
  const map = {};
  function slot(name, x, y, w, h, draw) {
    map[name] = [x, y, w, h];
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw();
    g.restore();
  }
  for (let i = 0; i < 8; i++) {
    slot('wall' + i, (i % 4) * 512, (i >> 2) * 512, 512, 512, () => facade(p, city, i));
    slot('blade' + i, i * 96, 1280, 96, 320, () => blade(p, city, i));
  }
  for (let i = 0; i < 4; i++) {
    slot('shop' + i, 512 * i, 1024, 512, 256, () => shop(p, city, i));
    slot('fascia' + i, 768 + (i % 2) * 512, 1280 + (i >> 1) * 128, 512, 128, () => fascia(p, city, i));
    slot('awning' + i, i * 256, 1600, 256, 96, () => awning(p, i, city));
  }
  slot('rail', 0, 1712, 512, 97, () => p.rail(4, 6, 504, 85, true));
  slot('roof', 0, 1819, 512, 229, () => roof(p, city));
  slot('ac', 1792, 1280, 192, 128, () => equipment(p));
  slot('lantern', 1812, 1424, 96, 128, () => lantern(p, city));
  for (let n = 0; n < 2; n++) slot('dormer' + n, 530 + n * 135, 1728, 128, 160, () => dormer(p, n));
  slot('blank', 1930, 1430, 115, 115, () => p.rect(0, 0, 115, 115, '#ffffff'));
  slot('glow', 1800, 1570, 244, 244, () => p.halo(122, 122, 122, '#fff8df'));
  // The roof strips of old Korean homes have a dark ceramic cap. Place
  // successive tiles in parallel courses and leave the snow in the gutters.
  slot('giwa', 1796, 1820, 248, 225, () => {
    p.grad(0, 0, 248, 225, ['#a1bde1', '#f1f9fc', '#e4f3ff', '#becfe7']);
    for (let j = 0; j < 7; j++) {
      const t = 6 + 34 * j;
      p.grad(t, 0, 33, 225, ['#b1c6eb', '#ddebfa', '#f8ffff', '#8fa5bd'], true);
      p.grad(t - 4, 0, 8, 225, ['#889bb5', '#536280', '#455878', '#667791'], true);
      for (let a = 0; a < 7; a++) {
        const y = a * 32;
        p.rect(t - 4, y, 8, 2, '#35446a');
        if (p.rand() < 0.54) p.oval(t, y + 9, 6 + p.rand() * 3, 10 + p.rand() * 13, '#e5f4ff');
      }
    }
    p.grad(0, 199, 248, 26, ['#40527600', '#6b80a062', '#f0faffae']);
  });
  slot('swag', 520, 1900, 276, 123, () => {
    const cloth = ['#ffd9a4', '#ef3947', '#67cbc5', '#ee7474', '#ded475', '#136880'];
    p.rect(0, 4, 276, 6, '#2f2631');
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 46;
      p.path([x, 9, x + 41, 9, x + 12, 102], cloth[i]);
      p.path([x + 35, 9, x + 41, 9, x + 12, 102], '#3c32546c');
      p.rect(x, 9, 41, 3, '#262d412e');
    }
  });
  slot('paving', 1024, 1536, 512, 512, () => {
    p.rect(0, 0, 512, 512, '#808797');
    for (let y = 0; y < 512; y += 32)
      for (let x = y % 64 ? -32 : 0; x < 512; x += 64) {
        p.rect(x, y, 64, 32, '#3436476c');
        p.rect(x + 1.8, y + 1.6, 61.2, 29.9, p.rand() > 0.5 ? '#a2a0a4' : '#95989c');
        p.rect(x + 2, y + 2, 59, 2, '#e0e3ef54');
      }
    p.grad(0, 0, 512, 512, ['#1e263b12', '#12203620', '#14203abe']);
  });
  slot('winter', 1544, 1541, 240, 119, () => {
    // Plane tree silhouetted against the shop lights, without a mesh per twig.
    const snow = city !== 'busan';
    p.g.translate(120, 100);
    p.g.scale(1.37, 0.93);
    p.g.translate(-120, -100);
    const grow = (x, y, r, a, w, depth) => {
      const dx = x + Math.cos(a) * r,
        dy = y + Math.sin(a) * r;
      p.path([x, y, dx, dy], city === 'paris' ? '#443439' : '#4c474e', w);
      if (w > 1.6) p.path([x - 0.28 * w, y, dx - 0.28 * w, dy], '#887467', w * 0.23);
      if (snow && depth > 1) p.path([x, y - w * 0.55, dx, dy - w * 0.43], '#e5f5ff', w * 0.38);
      if (depth <= 0) return;
      const dir = Math.min(-0.35, Math.max(-2.75, a + 0.27 * Math.sin(depth * 3.65)));
      for (const side of [-1, 1])
        grow(dx, dy, r * (0.71 + 0.1 * p.rand()), dir + side * (0.22 + p.rand() * 0.45), w * 0.59, depth - 1);
      if (depth === 2 || depth === 4) grow(dx, dy, r * 0.52, a + 0.12, w * 0.46, depth - 1);
      if (depth === 1 && p.rand() < 0.26) p.oval(dx, dy, 1.65, 1.03, snow ? '#e8fbff' : '#869ab5');
    };
    p.path([111, 119, 114, 83, 119, 69, 124, 65, 128, 85, 127, 119], '#473941');
    p.path([123, 119, 121, 78, 124, 72, 125, 83, 126, 119], '#786366');
    for (let k = 0; k < 5; k++) grow(120, 83 - (k % 2) * 4, 21 + p.rand() * 5, -0.67 - k * 0.46, 6, 6);
  });
  slot('water', 1540, 1820, 248, 222, () => {
    const sea = city === 'busan' || city === 'moscow',
      gold = city === 'paris' || city === 'newyork';
    p.grad(
      0,
      0,
      248,
      222,
      sea
        ? ['#0e1d41', '#153771', '#164a87']
        : gold
          ? ['#582f63', '#a35a73', '#fd935d']
          : city === 'sydney'
            ? ['#045276', '#077f9b', '#28ced9']
            : ['#285183', '#5d96c3', '#9ddbee'],
    );
    for (let k = 0; k < 405; k++) {
      const x = p.rand() * 248,
        y = p.rand() * 222;
      p.rect(
        x,
        y,
        p.rand() * 14 + 2,
        p.rand() * 2.25 + 0.53,
        p.rand() < 0.37
          ? '#13204d5a'
          : sea
            ? p.rand() < 0.12
              ? '#29defe8f'
              : '#7ab1e754'
            : gold
              ? '#ffe9b864'
              : '#e4f9ff6d',
      );
    }
  });
  slot('snow', 800, 1712, 220, 320, () => {
    p.rect(-15, -14, 250, 350, '#f8fcff');
    p.grad(0, 0, 220, 320, ['#c1d8f8', '#f3f9ff', '#eff8ff', '#dceeff']);
    for (let n = 0; n < 800; n++)
      p.rect(p.rand() * 220, p.rand() * 320, 1 + p.rand() * 2, 1, p.rand() > 0.4 ? '#c9e5ff52' : '#e3f6ff63');
  });
  slot('cyl', 1540, 1664, 248, 152, () => {
    p.grad(0, 0, 248, 152, ['#dce7f2', '#ffffff', '#cad6ef']);
    for (let y = 13; y < 152; y += 29) p.grad(0, y, 248, 8, ['#8c9abd', '#f7f9ff', '#faeff1', '#7a86a9']);
  });
  districtTiles(city, slot, p);
  const texture = new T.CanvasTexture(canvas);
  texture.anisotropy = reduced ? 1 : 3;
  texture.flipY = false;
  return { texture, map };
}

// The second series has no Hanok roof or Paris dormers. Their tiles are
// reused for local vehicles and billboards without increasing texture size.
function districtTiles(city, slot, p) {
  const { rect, grad, oval, path, text, g } = p;
  if (city === 'london' || city === 'newyork') {
    slot('wheel', 530, 1728, 128, 160, () => {
      g.clearRect(0, 0, 128, 160);
      g.scale(1, 1.25);
      oval(64, 64, 59, 59, '#152035');
      oval(64, 64, 54, 54, '#14191e');
      oval(64, 64, 38, 38, '#d9d9c8');
      oval(64, 64, 35, 35, '#635960');
      oval(64, 64, 19, 19, '#e0dfde');
      g.translate(64, 64);
      for (let k = 0; k < 7; k++) {
        oval(0, 27, 6, 5, '#251f2f');
        g.rotate((Math.PI * 2) / 7);
      }
      oval(0, 0, 7, 7, city === 'london' ? '#b72c31' : '#354061');
    });
  }
  if (city === 'london') {
    slot('phone', 665, 1728, 128, 160, () => {
      g.clearRect(0, 0, 128, 160);
      grad(0, 0, 128, 160, ['#e32b29', '#db1012', '#aa0000'], true);
      rect(8, 8, 112, 24, '#700e20');
      rect(12, 11, 104, 18, '#fff9d2');
      text('TELEPHONE', 64, 21, 14, 94, '#383746', 'serif');
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 3; x++) {
          const a = x * 32 + 18,
            b = 38 + y * 15.5;
          rect(a, b, 27, 13.1, '#280d13');
          rect(a + 1, b + 1, 24, 12, y < 4 ? '#354755' : '#384355');
          rect(a + 1, b + 1, 21, 1, '#b3f7ff');
        }
      path([15, 43, 106, 69, 106, 81, 15, 55], '#ffffff55');
      rect(4, 151, 120, 3, '#6a130f');
    });
    slot('bus', 1796, 1820, 248, 225, () => {
      grad(0, 0, 248, 225, ['#fc5653', '#dc191c', '#ab0012']);
      for (const y of [16, 126]) {
        rect(0, y - 5, 248, 69, '#191a25');
        for (let i = 0; i < 7; i++) {
          const x = 4 + i * 35;
          grad(x, y, 30, 59, ['#132139', '#396786', '#223448']);
          path([x, y, x + 28, y, x, y + 43], '#fbfbfe29');
          rect(x, y + 8, 30, 3, '#071418');
          rect(x, y + 1, 28, 1, '#cef9ff');
        }
      }
      rect(8, 82, 232, 30, '#fcf4d9');
      text('L O N D O N', 124, 98, 24, 222, '#153557', 'serif');
      rect(12, 139, 41, 86, '#1e1827');
      rect(31, 136, 2, 89, '#dcdce5');
      rect(7, 208, 241, 4, '#fcce79');
      rect(15, 149, 36, 52, '#447798');
    });
    slot('route', 520, 1900, 276, 123, () => {
      rect(0, 0, 276, 123, '#101927');
      text('15', 218, 66, 88, 86, '#ffcc59', 'sans-serif');
      text('TOWER', 90, 40, 34, 142, '#fffac9', 'sans-serif');
      text('BRIDGE', 90, 82, 36, 144, '#fffac9', 'sans-serif');
    });
  }
  if (city === 'newyork') {
    slot('taxi', 665, 1728, 128, 160, () => {
      rect(0, 0, 128, 160, '#ffcd18');
      text('TAXI', 64, 81, 58, 110, '#221d32', 'sans-serif');
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 2; j++) rect(i * 16, 11 + j * 18, 16, 18, (i + j) % 2 ? '#1c1935' : '#fff8d0');
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 2; j++) rect(i * 16, 116 + j * 18, 16, 18, (i + j) % 2 ? '#1c1935' : '#fff8d0');
    });
    slot('ad0', 1796, 1820, 248, 110, () => {
      g.scale(1, 110 / 225);
      grad(0, 0, 248, 225, ['#40074e', '#c90f62', '#fd6246']);
      for (let i = 0; i < 12; i++) {
        const s = i * 19;
        path([s, 1, s + 13, 1, s - 20, 100, s - 88, 100], '#5b06ce45');
      }
      oval(115, 107, 88, 88, '#ffc73d');
      oval(115, 107, 81, 81, '#d90455');
      path([129, 3, 55, 122, 113, 122, 74, 205, 195, 78, 138, 78, 193, 3], '#ffec8d');
      g.save();
      g.translate(124, 112);
      g.rotate(-0.19);
      rect(-124, -42, 248, 86, '#280335');
      rect(-124, -42, 248, 4, '#fdf945');
      text('RUSH!', 0, 3, 66, 225, '#fffdf5', 'sans-serif');
      g.restore();
      for (let y = 0; y < 225; y += 5) rect(0, y, 248, 1, '#1607322c');
    });
    slot('ad1', 1796, 1935, 121, 110, () => {
      grad(0, 0, 121, 110, ['#080958', '#0442a1', '#1ca9c6']);
      for (let i = 0; i < 8; i++) {
        const x = 8 + i * 15;
        rect(x, 53 - Math.cos(i * 3.9) * 9, 11, 60, '#091745');
      }
      oval(60, 43, 32, 32, '#2be9ff');
      oval(68, 37, 28, 28, '#133894');
      text('NYC', 61, 57, 44, 91, '#fff9eb', 'sans-serif');
      text('AFTER DARK', 61, 88, 13, 94, '#45fcff', 'sans-serif');
    });
    slot('ad2', 1923, 1935, 121, 110, () => {
      grad(0, 0, 121, 110, ['#650e23', '#d24428', '#fcb456']);
      rect(7, 7, 107, 96, '#330925');
      for (let i = 0; i < 11; i++) {
        for (const y of [13, 97]) oval(13 + i * 9.5, y, 2, 2.4, '#ffeeaa');
      }
      text('LIVE', 61, 44, 44, 91, '#fff4b8', 'serif');
      text('BROADWAY', 61, 76, 16, 90, '#ff973c', 'sans-serif');
    });
    slot('avenue', 520, 1900, 276, 123, () => {
      rect(0, 0, 276, 123, '#006947');
      rect(8, 9, 260, 105, '#e5ffff');
      rect(13, 15, 250, 93, '#056c53');
      text('7 AVE', 138, 65, 77, 224, '#fff7f0', 'sans-serif');
    });
  }
}
