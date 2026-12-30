// All downhill surfaces are baked on demand. The software sampler shares
// the same mip pyramid, local facades and snow tiles as the village.
import { seed, surface, pixels, texture, band, glow, dot, villageInk, skyDetail } from './village-canvas-art.js';
import { winterTree, lighthouse, finial, waterTower, sail } from './village-canvas-town.js';
import { line, poly } from './primitives.js';

const frost = ['#e3e3ff', '#ffefe5', '#e9fbff', '#ebe2fe', '#fef5eb', '#ffefe3', '#edffff', '#fcffff'];
const shade = ['#7f9ac6', '#987da8', '#6ca8bf', '#897bc9', '#7890bc', '#ac80ac', '#81b8c6', '#83a4c6'];
const sides = (g, w, h, dark, light, stripe) => {
  for (const sign of [-1, 1]) {
    g.save();
    if (sign > 0) {
      g.translate(w, 0);
      g.scale(-1, 1);
    }
    g.fillStyle = dark;
    g.fillRect(0, 0, stripe, h);
    g.fillStyle = light;
    g.fillRect(4, 0, stripe * 0.52, h);
    g.fillStyle = '#fffc';
    g.fillRect(4, 0, 2, h);
    g.fillStyle = '#14223d75';
    g.fillRect(stripe, 0, 3, h);
    for (let y = 24; y < h; y += 32) {
      dot(g, stripe * 0.5 + 1, y, 2.4, dark);
      dot(g, stripe * 0.5 + 1, y - 1.1, 1.35, light);
    }
    g.restore();
  }
};

function snow(g, w, h, theme, amount) {
  const r = seed(121 + theme),
    white = frost[theme],
    blue = shade[theme];
  g.save();
  g.globalAlpha = amount;
  for (let j = 0; j < 16; j++) {
    const x = r() * w,
      y = r() * h;
    glow(g, x, y, w * (0.035 + r() * 0.14), h * (0.08 + r() * 0.21), white + 'f0', white + '6c');
  }
  for (let i = 0; i < 1700; i++) {
    const x = r() * w,
      y = r() * h;
    g.fillStyle = r() < 0.82 ? white + '72' : blue + '40';
    g.fillRect(x, y, 0.5 + r() * 1.9, 0.6 + r() * 2.8);
  }
  for (let y = 0; y < h; y += 2) {
    const d = 2 + r() * 5;
    g.fillStyle = white;
    g.fillRect(0, y, d, 2);
    g.fillRect(w - d, y, d, 2);
  }
  g.restore();
}

// The pattern flows in the local travel direction. Wide ribs and seams
// remain legible in the mip levels used by the fast part of a descent.
function cloth(g, w, h, teal) {
  const stripes = teal ? 6 : 10,
    step = w / stripes;
  const dark = teal ? '#087785' : '#952d4e',
    bright = teal ? '#23cabb' : '#ed5055';
  for (let i = 0; i < stripes; i++) {
    const x = i * step;
    const color = g.createLinearGradient(x, 0, x + step, 0);
    color.addColorStop(0, i % 2 ? '#bbcad6' : dark);
    color.addColorStop(0.23, i % 2 ? '#fff4d8' : bright);
    color.addColorStop(0.77, i % 2 ? '#fff3cd' : teal ? '#24bbb5' : '#de3d49');
    color.addColorStop(1, i % 2 ? '#d8c6bf' : dark);
    g.fillStyle = color;
    g.fillRect(x, 0, step + 1, h);
    g.setLineDash([4, 4]);
    line(g, '#fff9df99', 1, x + 4, 0, x + 4, h);
    g.setLineDash([]);
  }
  for (let y = 0; y < h; y += 5) line(g, '#172c5721', 1, 0, y, w, y);
  if (teal) {
    line(g, '#0a566d5c', 7, 0, 0, w, h);
    line(g, '#ffffef', 3, 0, 0, w, h);
    line(g, '#0a566d5c', 7, 0, h, w, 0);
    line(g, '#ffffef', 3, 0, h, w, 0);
    dot(g, w * 0.5, h * 0.5, 19, '#fffaf0');
    dot(g, w * 0.5, h * 0.5, 13, '#fbac33');
    dot(g, w * 0.5, h * 0.5, 8, '#263d65');
    sides(g, w, h, '#08495f', '#68e6d6', 14);
  }
}
function stone(g, w, h, grey) {
  const r = seed(643);
  g.fillStyle = grey ? '#756476' : '#938388';
  g.fillRect(0, 0, w, h);
  const row = grey ? 42 : 32,
    span = grey ? 73 : 59;
  for (let y = 0; y < h; y += row) {
    for (let x = (y / row) % 2 ? -span * 0.5 : 0; x < w; x += span) {
      band(
        g,
        x,
        y,
        span - 1.5,
        row - 2,
        grey ? '#a78f8e' : '#ddcbbc',
        grey ? '#d1a486' : '#f2e7d9',
        grey ? '#ba876b' : '#d6b9a4',
      );
      g.fillStyle = r() > 0.5 ? '#fdfdff24' : '#43285212';
      g.fillRect(x, y, span - 1.5, row - 2);
      line(g, '#fffacbbd', 1.7, x + 1, y + 2, x + span - 2, y + 2);
    }
  }
  sides(g, w, h, grey ? '#7c5060' : '#9a8080', grey ? '#f0c295' : '#fff9d9', 23);
}
function bridge(g, w, h) {
  const r = seed(16221);
  for (let y = 0; y < h; y += 20) {
    band(g, 0, y, w, 20, '#dc9854', '#bf7945', '#b16943', '#693b39', '#4b3337');
    for (let j = 0; j < 25; j++) {
      const x = r() * w,
        b = y + 2 + r() * 11;
      line(g, r() > 0.5 ? '#54201f48' : '#ffc5774c', 0.4 + r(), x, b, x + 3 + 45 * r(), b + (r() - 0.5));
    }
    for (let x = 28; x < w; x += 100) dot(g, x, y + 8, 1.9, '#4f2c35');
  }
  sides(g, w, h, '#563236', '#efb258', 15);
  for (const u of [0.18, 0.82]) {
    g.fillStyle = '#573a3555';
    g.fillRect(u * w - 4, 0, 8, h);
    g.fillStyle = '#ffc58a';
    g.fillRect(u * w - 2, 0, 2, h);
  }
}

// Narrow facets on the vault make a span read as an arch, even at the
// lowest mip level. Closed shutters distinguish the solid collision side.
function arcade(g, w, h, timber) {
  if (timber) {
    band(g, 0, 0, w, h, '#332133', '#553134', '#894939', '#542631');
    for (let y = 0; y < h; y += 8) {
      line(g, '#301d2c', 2, 0, y, w, y);
      line(g, '#fda75067', 1, 0, y + 1.5, w, y + 1.5);
    }
    for (let i = 0; i < 2; i++) {
      const beam = (a, b) => {
        line(g, '#362238', 17, a, 12, b, h - 9);
        line(g, '#965443', 12, a, 10, b, h - 11);
        line(g, '#e7955d', 2, a, 4, b, h - 17);
      };
      const x = (i * w) / 2;
      beam(x, x + w / 2);
      beam(x + w / 2, x);
      band(g, x - 6, 0, 13, h, '#592c35', '#d08045', '#4b2335');
      for (const y of [12, h - 16]) dot(g, x + 6, y, 2.3, '#141f3a');
    }
  } else {
    stone(g, w, h, true);
    const mid = h * 0.69;
    for (let x = w * 0.25; x < w; x += w * 0.5) {
      dot(g, x, mid, 52, '#563140', 58);
      g.fillStyle = '#563140';
      g.fillRect(x - 52, mid, 104, h - mid);
      dot(g, x, mid, 45, '#173053', 47);
      band(g, x - 45, mid, 90, h - mid, '#173053', '#35507a', '#374361');
      g.save();
      g.translate(x, mid);
      for (let j = 0; j < 11; j++) {
        g.rotate(j ? Math.PI / 11 : (-5 * Math.PI) / 11);
        band(g, -6, -59, 12, 16, '#f5d297', '#ce9268', '#875262');
      }
      g.restore();
      for (let i = -3; i <= 3; i++) {
        const x0 = i * 11;
        line(g, '#172037', 3.9, x + x0, mid - Math.sqrt(1890 - x0 * x0), x + x0, h);
      }
      line(g, '#232238', 4, x - 45, mid, x + 45, mid);
      glow(g, x, mid, 32, 34, '#f7bf5873', '#f3a13b42');
      dot(g, x, mid - 13, 4.8, '#ffe783', 7.1);
    }
  }
  band(g, 0, 0, w, 13, '#44243d', '#d87644', '#ffbf5e', '#642d32');
  sides(g, w, h, '#492537', '#b47b60', 12);
}
function stall(g, w, h, sail) {
  band(g, 0, 0, w, h, '#1c223b', '#5c3650', '#c77443', '#603747');
  const r = seed(6843);
  if (sail) {
    for (let i = 0; i < 4; i++) {
      const x = (i * w) / 4 + w / 8;
      dot(g, x, 73, 21, '#1e1d36');
      dot(g, x, 73, 17, '#c99662');
      dot(g, x, 73, 14, '#283b57');
      dot(g, x - 4, 68, 6, '#87c3d9');
    }
  } else {
    for (let x = 18; x < w; x += 33) {
      band(g, x - 7, 10, 14, 23, '#ab302e', '#fcbb33', '#962336');
      glow(g, x, 29, 29, 44, '#fff4b5', '#ff9e3236');
    }
    for (let x = 0; x < w; x += 49) {
      const red = ['#dd3b2d', '#ffbc39', '#8cac3b', '#d75e3a', '#9bba50'][Math.floor(r() * 5)];
      for (let i = 0; i < 22; i++) {
        const tx = x + 6 + r() * 35,
          ty = 68 + r() * 18 - Math.sin((tx - x) * 0.069) * 14;
        dot(g, tx, ty, 6, '#683541');
        dot(g, tx, ty, 4.9, red);
        dot(g, tx - 1.2, ty - 2, 1.5, '#fff6ccbc');
      }
    }
    for (let y = 83; y < h; y += 14) band(g, 0, y, w, 14, '#d5944b', '#a9502d', '#612c38');
  }
  for (const x of [0, 82, 166, w - 11]) band(g, x, 0, 11, h, '#352339', '#95503c', '#3c2842');
  for (let i = 0; i < 10; i++) {
    const col = i % 2 ? '#fdecbd' : sail ? '#14acac' : '#d52a47';
    const x = ((i + 0.5) * w) / 10;
    dot(g, x, 13, w / 20, col, 13);
    g.fillStyle = col;
    g.fillRect(x - w / 20, 0, w / 10 + 0.2, 13);
  }
}
function train(g, w, h) {
  band(g, 0, 0, w, h, '#40506b', '#8698b4', '#8194a6', '#475e83');
  for (let x = 0; x < w; x += 9) {
    line(g, '#303f6166', 3, x, 0, x, h);
    line(g, '#d4f0ff9c', 1, x + 0.6, 0, x + 0.6, h);
  }
  for (let y = 36; y < h - 35; y += 122) {
    band(g, 64, y, w - 128, 73, '#fefbdf', '#91a8b8', '#566882', '#1f395c');
    g.fillStyle = '#314761';
    g.fillRect(78, y + 11, w - 156, 49);
    for (let k = 0; k < 8; k++) band(g, 80, y + 11 + k * 6, w - 160, 4, '#aab3c7', '#617994');
  }
  band(g, 0, 0, w, 15, '#141e33', '#5b6c84', '#1b203b', '#d8e2fa');
  sides(g, w, h, '#982d36', '#ff4b33', 23);
}
function carriage(g, w, h, face) {
  band(g, 0, 0, w, h, '#671d37', '#f83e29', '#ff5736', '#dc2224', '#911939');
  band(g, 0, h * 0.69, w, h * 0.22, '#fcfae6', '#e8e4d6', '#cee1ea', '#657698', '#2d3955');
  band(g, 0, h * 0.91, w, h * 0.09, '#3e465d', '#20233c', '#0e1430');
  const count = face ? 2 : 6,
    step = w / count;
  for (let i = 0; i < count; i++) {
    const x = i * step + (i ? 6 : 12),
      sw = step - (i && i !== count - 1 ? 10 : 18),
      y = h * 0.15,
      sh = h * 0.42;
    g.fillStyle = '#242940';
    g.fillRect(x - 3, y - 3, sw + 6, sh + 6);
    const warm = !face && i % 4 !== 2;
    if (warm) band(g, x, y, sw, sh, '#e88f3c', '#ffec95', '#ffb62d');
    else band(g, x, y, sw, sh, '#152235', '#3a657c', '#77adb5');
    poly(g, '#edfeff59', x, y, x + sw * 0.6, y, x + sw * 0.1, y + sh, x, y + sh);
    if (face) {
      dot(g, x + sw * 0.5, h * 0.74, 11, '#142236');
      dot(g, x + sw * 0.5, h * 0.74, 8, '#fffde3');
      glow(g, x + sw * 0.5, h * 0.74, 53, 45, '#fff9d7', '#ffae3378');
    } else {
      line(g, '#3a2a45', 3, x + sw * 0.53, y, x + sw * 0.53, y + sh);
      if (!i || i === count - 1) line(g, '#482133', 4, x + sw + 2, 0, x + sw + 2, h * 0.9);
    }
  }
}
function glass(g, w, h) {
  g.fillStyle = '#1b4165';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64)
    for (let x = 0; x < w; x += 64) {
      band(g, x + 2, y + 2, 60, 60, '#337b9a', '#69d4de', '#afe6f4', '#4486a4');
      poly(g, '#e4ffff6a', x + 2, y + 2, x + 29, y + 2, x + 62, y + 37, x + 62, y + 60, x + 46, y + 60, x + 2, y + 13);
      line(g, '#fffbe3', 1.8, x + 1, y + 1, x + 62, y + 1);
      if ((x / 64) % 2 === 0) line(g, '#174064', 6, x, y, x, y + 64);
    }
  line(g, '#284873', 9, 0, 1, w, 1);
  line(g, '#96d4ea', 2, 0, 5, w, 5);
  sides(g, w, h, '#294469', '#67d3d8', 15);
}
function ramp(g, w, h) {
  band(g, 0, 0, w, h, '#b6b9d2', '#fbefc1', '#eec370', '#c6773d');
  for (let x = 0; x < w; x += 21) line(g, '#3d49644c', 1.6, x, 0, x, h);
  for (let y = 0; y < h; y += 14) line(g, '#44273924', 2, 0, y, w, y);
  for (let y = 33; y < h; y += 64) {
    const arrow = (dy, c, wd) => line(g, c, wd, 58, y + dy - 21, w * 0.5, y + dy + 16, w - 58, y + dy - 21);
    arrow(3, '#c77924', 28);
    arrow(0, '#fff9d6', 24);
    arrow(0, '#ffaa15', 14);
  }
  sides(g, w, h, '#ad5622', '#ffbe1d', 24);
}

function water(g, w, h) {
  const r = seed(118);
  g.fillStyle = '#0d94bc';
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < 1050; j++) {
    const x = r() * w,
      y = r() * h;
    g.fillStyle = r() > 0.4 ? '#a6faff70' : '#164e92a1';
    g.fillRect(x, y, r() * 24 + 2, 0.65 + r() * 1.25);
  }
}
function chequer(g, w, h) {
  band(g, 0, 0, w, h, '#fffac2', '#f19b20', '#b36019', '#ffcf33');
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 3; j++) {
      g.fillStyle = (i + j) % 2 ? '#202b54' : '#fffadd';
      g.fillRect((i * w) / 16, h * 0.125 + j * h * 0.25, w / 16, h * 0.25);
    }
}
function crystal() {
  const c = surface(128, 160, (g) => {
    glow(g, 64, 79, 64, 78, '#e2ffff', '#00e1fb70');
    const diamond = (fill, w, h) => poly(g, fill, 64, 80 - h, 64 + w, 76, 64, 80 + h, 64 - w, 76);
    diamond('#073a69', 35, 55);
    diamond('#6af8fc', 31, 49);
    poly(g, '#1195d2', 64, 34, 93, 76, 64, 70);
    poly(g, '#1973bc', 64, 123, 93, 76, 64, 70);
    poly(g, '#29fcfa', 64, 123, 35, 76, 64, 70);
    poly(g, '#f6ffff', 64, 34, 64, 70, 35, 76);
    poly(g, '#aeffff', 64, 70, 77, 78, 64, 95, 51, 78);
    glow(g, 58, 62, 32, 32, '#fbffff', '#e5ffee75');
  });
  return pixels(c);
}
function finishBadge() {
  return pixels(
    surface(160, 160, (g) => {
      glow(g, 80, 80, 80, 80, '#ffeb79', '#ffba3c66');
      for (let i = 0; i < 3; i++) {
        const radius = [66, 58, 50][i];
        dot(g, 80, 80, radius, ['#593348', '#ffad19', '#283c71'][i]);
      }
      g.translate(80, 80);
      const star = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((k) => {
        const a = k * Math.PI * 0.2,
          s = k % 2 ? 25 : 47;
        return [Math.sin(a) * s, -Math.cos(a) * s];
      });
      poly(g, '#fff5ac', ...star);
      g.scale(0.82, 0.82);
      poly(g, '#ffcb22', ...star);
      glow(g, 0, -12, 23, 27, '#ffffc2', '#fff54d64');
    }),
  );
}
function lantern() {
  return pixels(
    surface(72, 144, (g, w, h) => {
      glow(g, 36, 66, 36, 68, '#ffaf3c', '#ff821b66');
      line(g, '#3c2133', 3, 36, 0, 36, 131);
      dot(g, 36, 58, 17, '#81212b', 33);
      dot(g, 36, 57, 15, '#f3442a', 31);
      glow(g, 36, 56, 16, 28, '#ffed9b', '#ff8e2f');
      for (let y = 35; y < 82; y += 10) line(g, '#811a234c', 2, 23, y, 49, y);
      for (let i = 0; i < 2; i++) band(g, 26, 22 + 65 * i, 20, 8, '#ffcb54', '#453045');
      line(g, '#ffaf1c', 5, 36, 94, 36, 118);
    }),
  );
}
const make = (size, density, draw) => texture(size, size, density, draw);
export function descentInk(theme, trees) {
  const city = villageInk({ theme, houses: [] });
  const paint = (fn, size = 256, f = 0.43) =>
    make(size, Math.round(size / 9), (g, w, h) => {
      fn(g, w, h);
      snow(g, w, h, theme, f);
    });
  return {
    ...city,
    deck: {
      awning: paint((g, w, h) => cloth(g, w, h, false), 256, 0.3),
      sail: paint((g, w, h) => cloth(g, w, h, true), 256, 0.25),
      bridge: paint(bridge, 256, 0.57),
      arch: paint((g, w, h) => stone(g, w, h, true), 256, 0.57),
      terrace: paint((g, w, h) => stone(g, w, h, false), 256, 0.72),
      glass: paint(glass, 256, 0.36),
      train: paint(train, 256, 0.54),
      ramp: paint(ramp, 256, 0.26),
    },
    viaduct: texture(256, 128, 28, (g, w, h) => arcade(g, w, h, false)),
    trestle: texture(256, 128, 28, (g, w, h) => arcade(g, w, h, true)),
    bazaar: texture(256, 128, 28, (g, w, h) => stall(g, w, h, false)),
    launch: texture(256, 128, 28, (g, w, h) => stall(g, w, h, true)),
    trainEnd: texture(256, 128, 30, (g, w, h) => carriage(g, w, h, true)),
    trainSide: texture(512, 128, 32, (g, w, h) => carriage(g, w, h, false)),
    sign: texture(256, 64, 13, chequer),
    post: texture(32, 256, 16, (g, w, h) => {
      band(g, 0, 0, w, h, '#102240', '#334d75', '#131e42');
      for (let y = 6; y < h; y += 39) band(g, 0, y, w, 9, '#fff89b', '#e4a120', '#ac690f');
      sides(g, w, h, '#0a1836', '#659dda', 5);
    }),
    star: finishBadge(),
    crystal: crystal(),
    lamp: lantern(),
    sea: theme === 2 || theme === 6 ? make(256, 12, water) : null,
    boat: theme === 2 || theme === 6 ? sail() : null,
    peak: theme === 5 ? waterTower() : theme === 3 ? finial() : theme === 2 ? lighthouse() : null,
    trees: [0, 1, 2].map((i) => winterTree(trees, theme, i)),
    air: skyDetail([0, 1, 2, 0, 2, 2, 2, 2][theme]),
  };
}
