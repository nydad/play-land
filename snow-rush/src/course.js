import { worldTracks } from './world.js';
import { obstacle } from './obstacles.js';
import { cityTracks, elevation, rooftop } from './rooftops.js';
const ALPINE = 3;
// Every object, AI route and surface sample shares distance s (metres downhill)
// and lateral offset x. The rendered world runs towards negative Z.
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const TAU = Math.PI * 2;
export const COURSE = [
  {
    name: '화이트 피크',
    en: 'WHITE PEAK',
    length: 1800,
    id: 0,
    sky: 'peak',
    level: '초급',
    width: 11.8,
    seed: 1296,
    color: '#54efff',
    air: '#bcdfff',
    sun: '#fff9eb',
    light: '#e0f1ff',
    fog: '#bcdeff',
    shade: '#628ecd',
    snow: '#e2f2ff',
    shadeSide: 1,
    sectors: [
      [0, '알파인 스타트', 'start'],
      [190, '소나무 숲', 'woods'],
      [465, '구름다리', 'bridge'],
      [675, '빙하 협곡', 'canyon'],
      [865, '크리스털 터널', 'ice'],
      [1010, '산장 마을', 'village'],
      [1235, '하이랜드', 'ridge'],
      [1450, '스노우 파크', 'park'],
      [1630, '파이널 런', 'finish'],
    ],
    // Ordered obstacles are authored in groups. Rails are jumpable, boulders are solid.
    events: [
      [52, 'pad', 0, 5.8],
      [118, 'fence', 5.6, 7.4],
      [177, 'ramp', -2, 7],
      [275, 'rock', -4.7, 5.2],
      [340, 'pad', 3.4],
      [394, 'fence', 0, 7],
      [471, 'pad', -5.5],
      [552, 'ramp', 0.8],
      [647, 'rock', 5, 6],
      [703, 'pad', -4.5],
      [776, 'fence', -2.3, 8],
      [842, 'ramp', 3.5],
      [945, 'pad', 0],
      [1000, 'fence', 3.2, 9],
      [1073, 'rock', -5.3, 4.8],
      [1134, 'pad', 3.6],
      [1205, 'ramp', -3.1],
      [1304, 'fence', -1.1, 9.8],
      [1372, 'pad', 5.4],
      [1432, 'rock', 3.7, 5.5],
      [1505, 'ramp', -3.5],
      [1597, 'fence', -4.7, 9.5],
      [1660, 'pad', 3],
      [1736, 'ramp', 0, 8],
    ],
  },
  {
    name: '선셋 캐니언',
    en: 'SUNSET CANYON',
    length: 2300,
    id: 1,
    sky: 'sunset',
    level: '중급',
    width: 10.5,
    seed: 45,
    color: '#ff9163',
    air: '#fcaa9c',
    sun: '#ffc487',
    light: '#e3b2de',
    fog: '#fbafad',
    shade: '#7879b9',
    snow: '#ffdedc',
    shadeSide: -1,
    sectors: [
      [0, '선셋 베이스', 'start'],
      [185, '노을 고개', 'ridge'],
      [375, '벼랑길', 'canyon'],
      [595, '레드 브리지', 'bridge'],
      [800, '파우더 숲', 'woods'],
      [1030, '빙벽 터널', 'ice'],
      [1170, '캐니언 점프', 'park'],
      [1425, '톱니바위 능선', 'ridge'],
      [1630, '선셋 빌리지', 'village'],
      [1845, '골든 게이트', 'bridge'],
      [2100, '파이널 런', 'finish'],
    ],
    events: [
      [48, 'pad', 0],
      [123, 'fence', -2.2, 7],
      [177, 'ramp', 4.7],
      [266, 'rock', 4.7, 5],
      [332, 'pad', -2.8],
      [381, 'rock', -4.4, 4.8],
      [435, 'fence', 2.8, 8],
      [490, 'pad', -4.2],
      [553, 'ramp', 0],
      [649, 'fence', -4.6, 7],
      [649, 'rock', 6, 4],
      [725, 'pad', -0.6],
      [793, 'ramp', 3.6],
      [888, 'rock', 1.8, 5.4],
      [956, 'fence', -3.6, 8],
      [1010, 'pad', 3.8],
      [1085, 'rock', -4, 5],
      [1143, 'pad', 0],
      [1210, 'ramp', -2.6],
      [1305, 'fence', -3, 9],
      [1360, 'rock', 5.5, 5.4],
      [1411, 'pad', -2.3],
      [1478, 'ramp', 2.3],
      [1570, 'fence', 0.4, 10],
      [1626, 'rock', -5.5, 5],
      [1680, 'pad', 2.8],
      [1739, 'rock', -2.2, 5.3],
      [1798, 'fence', 4.8, 6],
      [1852, 'ramp', -1.4],
      [1954, 'fence', -2.1, 9],
      [2006, 'pad', 4.5],
      [2060, 'rock', 3.8, 5],
      [2120, 'pad', -4.4],
      [2173, 'fence', 2.5, 10],
      [2237, 'ramp', 0, 7],
    ],
  },
  {
    name: '오로라 리지',
    en: 'AURORA RIDGE',
    length: 2800,
    id: 2,
    sky: 'night',
    level: '상급',
    width: 9.6,
    seed: 68129,
    color: '#40fbd9',
    air: '#124b94',
    sun: '#86dbff',
    light: '#a6c4ff',
    fog: '#396eac',
    shade: '#3b5693',
    snow: '#91bbf2',
    shadeSide: 1,
    sectors: [
      [0, '문라이트 베이스', 'start'],
      [175, '서리숲', 'woods'],
      [360, '블루 아이스', 'ice'],
      [540, '별빛 고개', 'ridge'],
      [765, '달빛 다리', 'bridge'],
      [990, '오로라 마을', 'village'],
      [1180, '얼음 미로', 'canyon'],
      [1400, '빛의 터널', 'ice'],
      [1590, '폴라 파크', 'park'],
      [1840, '검은 숲', 'woods'],
      [2030, '스카이 브리지', 'bridge'],
      [2260, '빙하 낭떠러지', 'ridge'],
      [2570, '파이널 런', 'finish'],
    ],
    events: [
      [52, 'pad', 0],
      [110, 'rock', -2.1, 5],
      [165, 'ramp', 3.3],
      [252, 'fence', 1.8, 8],
      [298, 'pad', -4.3],
      [352, 'rock', -2.8, 5],
      [402, 'pad', 2.5],
      [452, 'rock', 4.9, 4.7],
      [452, 'fence', -5.7, 5],
      [515, 'pad', -1.6],
      [570, 'fence', -1, 9],
      [623, 'ramp', 4.2],
      [713, 'rock', 3.4, 5.3],
      [764, 'pad', -3],
      [811, 'fence', -4.6, 7],
      [865, 'pad', 5.1],
      [918, 'rock', 0.4, 5.4],
      [965, 'ramp', -4.3],
      [1064, 'rock', -4.4, 4.9],
      [1064, 'fence', 4.8, 6],
      [1118, 'pad', -0.3],
      [1172, 'rock', -1.5, 5.2],
      [1225, 'fence', 3.1, 7.7],
      [1280, 'pad', -4.7],
      [1330, 'rock', -4.7, 5.4],
      [1378, 'pad', 2.9],
      [1433, 'fence', 0.5, 10],
      [1485, 'rock', 4.9, 4.3],
      [1542, 'pad', -1.4],
      [1595, 'ramp', 2.7],
      [1682, 'rock', 3.4, 5.2],
      [1732, 'pad', -3.6],
      [1784, 'fence', -3.8, 8.7],
      [1832, 'rock', 1.7, 5.2],
      [1886, 'pad', -4.2],
      [1946, 'ramp', 2.7],
      [2033, 'rock', -1.5, 5],
      [2082, 'pad', 4.7],
      [2131, 'fence', 4, 8],
      [2185, 'ramp', -3.1],
      [2282, 'fence', -3.6, 8.5],
      [2282, 'rock', 5.7, 4.3],
      [2337, 'pad', 2.1],
      [2390, 'rock', 3, 5.5],
      [2440, 'rock', -3.2, 5],
      [2489, 'pad', 4],
      [2547, 'fence', 1, 7.7],
      [2600, 'rock', -4.1, 4.8],
      [2660, 'pad', 2.4],
      [2722, 'ramp', 0, 7],
    ],
  },
];
COURSE.push(...cityTracks(COURSE), ...worldTracks(COURSE));
export const MAP_ORDER = [3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2];
// Curves use analytic derivatives. The bank, speed model, camera and snow mesh
// all follow the same line, even on adjacent changes in curvature.
export class Course {
  constructor(id = 0, day = 0) {
    this.id = id;
    this.day = day;
    this.key = id + '-' + day;
    const base = COURSE[id];
    this.data = base;
    this.roofs = base.roofs || [];
    this.city = !!base.city;
    this.zone = base.zone ?? id % ALPINE;
    this.difficulty = base.difficulty ?? id % ALPINE;
    this.length = base.length;
    this.phase = id * 2.7 - 0.6;
    if (day) {
      // Keep landmark and launch distances. Move approach lines and obstacles
      // as a unit for paired features, so a clear corridor always remains.
      const rand = rng(Math.imul(day, 0x9e3779b1) >>> 0);
      this.phase += (rand() - 0.5) * 3.4;
      let prev = -1,
        scale = 1;
      const events = base.events.map(([s, type, x, width]) => {
        if (s !== prev) {
          prev = s;
          scale = (rand() < 0.5 ? -1 : 1) * (0.88 + 0.165 * rand());
        }
        const paired = base.events.some(([z, k]) => s === z && k !== type);
        const move = s < 55 || paired ? 0 : (rand() - 0.5) * 2.6;
        const side = paired
          ? Math.sign(x * scale) * Math.min(5.65, width * 0.5 + 2.07 + rand() * 0.39)
          : clamp(x * scale + move, -5.65, 5.65);
        if (this.city) {
          // Move a daily feature within its own roof so there is always room for its full footprint.
          const roof = this.roof(s),
            margin = (width || (type === 'pad' ? 5 : 6.2)) * 0.5 + 0.18;
          if (roof) return [s, type, clamp(side, roof.lo + margin, roof.hi - margin), width];
        }
        return [s, type, side, width];
      });
      this.data = { ...base, events, seed: base.seed + day };
    }
    const a = [1, 1.15, 1.24][this.difficulty];
    const turnKey = id < 3 ? id : id === 10 ? 1.84 : 2.12;
    this.waves = [
      [19 * a, 0.011 + turnKey * 0.00062, 0.4 + this.phase],
      [9, 0.024 + turnKey * 0.002, 1.3 + this.phase],
      [3.3, 0.043 + turnKey * 0.003, 2.45 + this.phase],
    ];
    if (this.city) {
      this.waves = [
        [16, 0.0104 + this.zone * 0.001, 0.2 + this.phase],
        [5.6, 0.024 + 0.002 * this.zone, 2 + this.phase],
        [2.8, 0.037 - 0.002 * this.zone, 1.3 + this.phase],
      ];
      // Start with the landmark ahead as the target and bend into the next street.
      this.waves[0][2] = Math.PI * 0.5;
      this.waves[1][2] = this.zone === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
      this.waves[2][2] = Math.PI * 0.5;
      if (id >= 6) {
        const m = id - 6,
          bend = [0.99, 1.16, 1.36, 0.92][m];
        this.waves[1][0] = [5, 6, 7.6, 8.1][m];
        this.waves[0][0] = [23, 16, 12, 19][m];
        for (let i = 0; i < 3; i++) this.waves[i][1] *= bend;
        if (m % 2 === 0) this.waves[0][2] *= -1;
      }
    }
    this.items = this.data.events.map(([s, type, x, width]) => ({
      s,
      type,
      x,
      width: width || (type === 'pad' ? 5 : 6.2),
      used: false,
    }));
    this.obstacles = this.items
      .filter((o) => o.type === 'rock' || o.type === 'fence')
      .map((o) => obstacle(o, this.city));
    this.ramps = this.items.filter((o) => o.type === 'ramp');
    this.bridges = this.data.sectors.flatMap(([s, , key], i) =>
      key === 'bridge' ? [[s, this.data.sectors[i + 1][0]]] : [],
    );
    this.gates = [
      { s: 20, kind: 'start', height: 7.42 },
      { s: this.length, kind: 'finish', height: 9.16 },
    ];
    for (let i = 1; i <= 3; i++) {
      let s = Math.round((this.length * i) / 4);
      if (this.sector(s)[2] === 'ice') s = this.sector(s)[0] - 16;
      // Intermediate arches over jumps need room for a full aerial rotation.
      const overJump = this.ramps.some((r) => r.s + 8 < s && r.s + 80 > s);
      this.gates.push({ s, kind: 'gate', height: overJump ? 11.85 : 8.15 });
    }
    if (this.city)
      for (const gate of this.gates) gate.height += this.deck(gate.s, 0) + (gate.kind === 'gate' ? 4.8 : 0);
    this.sparkLines();
  }
  roof(s) {
    return this.city ? rooftop(this.roofs, s) : null;
  }
  deck(s, x = 0) {
    const r = this.roof(s);
    return r && x >= r.lo && x <= r.hi ? elevation(r, s) : 0;
  }
  floor(s, x = 0) {
    return this.y(s, x) + this.deck(s, x);
  }
  center(s) {
    let c = 0;
    for (let i = 0; i < 3; i++) {
      const a = this.waves[i];
      c += a[0] * Math.sin(s * a[1] + a[2]);
    }
    return c;
  }
  dx(s) {
    let d = 0;
    for (let i = 0; i < 3; i++) {
      const a = this.waves[i];
      d += a[0] * a[1] * Math.cos(s * a[1] + a[2]);
    }
    return d;
  }
  curvature(s) {
    let d = 0;
    for (let i = 0; i < 3; i++) {
      const a = this.waves[i];
      d -= a[0] * a[1] * a[1] * Math.sin(s * a[1] + a[2]);
    }
    return d;
  }
  base(s) {
    if (this.city)
      return (
        -s * (0.126 + this.difficulty * 0.011) + 2.6 * Math.sin(s * 0.016 + this.phase) + 0.77 * Math.cos(s * 0.038)
      );
    const p = this.id * 2.3;
    return (
      -s * 0.166 + 5 * Math.sin(s * 0.019 + p) + 1.5 * Math.cos(s * 0.046 - p) + 0.26 * Math.sin(s * 0.09 + 0.2 * p)
    );
  }
  dy(s) {
    if (this.city)
      return (
        -(0.126 + this.difficulty * 0.011) + 0.0416 * Math.cos(s * 0.016 + this.phase) - 0.02926 * Math.sin(s * 0.038)
      );
    const p = this.id * 2.3;
    return (
      -0.166 + 0.095 * Math.cos(s * 0.019 + p) - 0.069 * Math.sin(s * 0.046 - p) + 0.0234 * Math.cos(s * 0.09 + 0.2 * p)
    );
  }
  width(s) {
    if (this.city) return this.data.width;
    return (
      this.data.width +
      1.2 * Math.sin(s * 0.013 + this.phase) +
      0.6 * Math.cos(s * 0.032) +
      clamp((120 - s) / 120) * 1.8
    );
  }
  bank(s) {
    return -this.curvature(s) * (this.city ? 1.2 : 5.8);
  }
  y(s, x = 0) {
    if (this.city) return this.base(s) + x * this.bank(s);
    let side = clamp((Math.abs(x) - this.width(s) * 0.81) / 4);
    return (
      this.base(s) +
      x * this.bank(s) +
      0.53 * side * side +
      0.045 * Math.sin(x * 0.74 + s * 0.21) * Math.cos(0.4 * x - s * 0.095)
    );
  }
  drop(s) {
    for (let i = 0; i < this.bridges.length; i++) {
      const [a, b] = this.bridges[i];
      if (s > a - 29 && s < b + 45) return smooth(Math.min((s - a + 29) / 29, (b + 45 - s) / 45));
    }
    return 0;
  }
  sector(s) {
    const a = this.data.sectors;
    for (let i = a.length - 1; i > 0; i--) if (s >= a[i][0]) return a[i];
    return a[0];
  }
  // Short cut ramps have a continuous approach tangent, with a steeper lip.
  ramp(s, x) {
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (s < r.s - 11) return 0;
      if (s <= r.s && Math.abs(x - r.x) <= r.width * 0.5) return rampY((s - r.s + 11) / 11);
    }
    return 0;
  }
  sparkLines() {
    // Each chain leads to an opening, launch pad or jump. Alternate routes
    // remain passable without following the chain.
    const add = (s, x, h = 1) => this.items.push({ s, x, h, type: 'spark', width: 1.1, used: false });
    let lastX = 0,
      lastS = 0;
    for (const o of this.items.slice()) {
      if (o.s <= lastS) continue;
      const same = this.items.find((q) => q.s === o.s && q !== o);
      let x = o.x;
      if (o.type === 'fence' || o.type === 'rock') {
        let edge = o.x - (Math.sign(o.x) || 1) * (o.width * 0.5 + 2.6);
        x = clamp(edge, -this.width(o.s) + 1.4, this.width(o.s) - 1.4);
        if (same) x = (same.x + o.x) / 2;
      }
      const gaps = o.s - lastS;
      const count = gaps > 78 ? 5 : gaps > 57 ? 4 : 3;
      for (let k = 0; k < count; k++) {
        const s = o.s - (count - k) * 8.1 - 4;
        if (s <= lastS + 6) continue;
        const u = smooth((s - lastS) / (gaps - 9));
        add(s, lerp(lastX, x, u), 1.06 + this.ramp(s, lerp(lastX, x, u)));
      }
      if (o.type === 'ramp') {
        for (let i = 1; i <= 4; i++)
          add(o.s + i * 9, o.x, 2.2 + 3.7 * Math.sin(i * 0.69) + this.deck(o.s, o.x) - this.deck(o.s + i * 9, o.x));
      }
      lastX = x;
      lastS = o.s;
    }
    this.items.sort((a, b) => a.s - b.s);
  }
}
export const rampY = (t) => clamp(t) ** 1.65 * 1.76;
export const km = (metres) => String(metres / 1000) + ' km';
export const centiseconds = (time) => Math.floor(time * 100 + 0.00001);
export const timeText = (time) => {
  if (!Number.isFinite(time)) return '--:--.--';
  const cs = centiseconds(time);
  return [Math.floor(cs / 6000), Math.floor((cs % 6000) / 100), cs % 100]
    .map((v, i) => (i === 1 ? ':' : i === 2 ? '.' : '') + String(v).padStart(2, '0'))
    .join('');
};
