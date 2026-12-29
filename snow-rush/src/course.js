import { worldTracks } from './world.js';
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
    events: [
      [52, 'pad', 0, 5.8],
      [177, 'ramp', -2, 7],
      [340, 'pad', 3.4],
      [471, 'pad', -5.5],
      [552, 'ramp', 0.8],
      [703, 'pad', -4.5],
      [842, 'ramp', 3.5],
      [945, 'pad', 0],
      [1134, 'pad', 3.6],
      [1205, 'ramp', -3.1],
      [1372, 'pad', 5.4],
      [1505, 'ramp', -3.5],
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
      [177, 'ramp', 4.7],
      [332, 'pad', -2.8],
      [490, 'pad', -4.2],
      [553, 'ramp', 0],
      [725, 'pad', -0.6],
      [793, 'ramp', 3.6],
      [1010, 'pad', 3.8],
      [1143, 'pad', 0],
      [1210, 'ramp', -2.6],
      [1411, 'pad', -2.3],
      [1478, 'ramp', 2.3],
      [1680, 'pad', 2.8],
      [1852, 'ramp', -1.4],
      [2006, 'pad', 4.5],
      [2120, 'pad', -4.4],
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
      [165, 'ramp', 3.3],
      [298, 'pad', -4.3],
      [402, 'pad', 2.5],
      [515, 'pad', -1.6],
      [623, 'ramp', 4.2],
      [764, 'pad', -3],
      [865, 'pad', 5.1],
      [965, 'ramp', -4.3],
      [1118, 'pad', -0.3],
      [1280, 'pad', -4.7],
      [1378, 'pad', 2.9],
      [1542, 'pad', -1.4],
      [1595, 'ramp', 2.7],
      [1732, 'pad', -3.6],
      [1886, 'pad', -4.2],
      [1946, 'ramp', 2.7],
      [2082, 'pad', 4.7],
      [2185, 'ramp', -3.1],
      [2337, 'pad', 2.1],
      [2489, 'pad', 4],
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
      // Shift launch and pickup lines, preserving each roof's entire width.
      const rand = rng(Math.imul(day, 0x9e3779b1) >>> 0);
      this.phase += (rand() - 0.5) * 3.4;
      const events = base.events.map(([s, type, x, width]) => {
        const roof = this.roof(s);
        const margin = (width || (type === 'pad' ? 5 : 6.2)) * 0.5 + 0.18;
        let side = x + (rand() - 0.5) * (s < 85 ? 1.4 : 3.3);
        if (!this.city && rand() < 0.5) side *= -1;
        const edge = this.width(s) - margin;
        side = roof ? clamp(side, roof.lo + margin, roof.hi - margin) : clamp(side, -edge, edge);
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
      // Longer switchbacks plus tighter S bends. The opening tangent
      // faces the landmark. A city's bend cadence is independent of lighting.
      // prettier-ignore
      const [wide, k1, turn, k2, split, sign] = [
        [30, .0127, 13.5, .023,  1,  1],
        [33, .0114, 14.5, .022, -1, -1],
        [24, .0152, 13.8, .025,  1, -1],
        [34, .0115, 11.6, .024, -1,  1],
        [27, .0138, 14.1, .023,  1,  1],
        [24, .0155, 13.2, .027, -1, -1],
        [29, .012,  14.1, .021,  1, -1],
      ][id-3];
      const right = sign * Math.PI * 0.5;
      this.waves = [
        [wide, k1, right],
        [turn, k2, split * right],
        [2.6, 0.042, -right],
      ];
    }
    this.items = this.data.events.map(([s, type, x, width]) => ({
      s,
      type,
      x,
      width: width || (type === 'pad' ? 5 : 6.2),
      used: false,
    }));
    this.ramps = this.items.filter((o) => o.type === 'ramp');
    this.bridges = this.data.sectors.flatMap(([s, , key], i) =>
      key === 'bridge' ? [[s, this.data.sectors[i + 1][0]]] : [],
    );
    this.gates = [
      { s: 20, kind: 'start', height: this.city ? 11.45 : 8.5 },
      { s: this.length, kind: 'finish', height: this.city ? 12.3 : 11.85 },
    ];
    for (let i = 1; i <= 3; i++) {
      let s = Math.round((this.length * i) / 4);
      if (this.sector(s)[2] === 'ice') s = this.sector(s)[0] - 16;
      // Intermediate arches over jumps need room for a full aerial rotation.
      const overJump = this.ramps.some((r) => r.s + 8 < s && r.s + 80 > s);
      this.gates.push({ s, kind: 'gate', height: overJump ? 11.85 : 8.15 });
    }
    if (this.city) {
      for (const gate of this.gates) {
        if (gate.kind !== 'gate') continue;
        const elevated = this.roofs.some((r) => gate.s >= r.a && gate.s <= r.b + 105);
        gate.height = elevated ? 19.7 : 12.8;
      }
    }
    this.sparkLines();
  }
  roof(s) {
    return this.city ? rooftop(this.roofs, s) : null;
  }
  deck(s, x = 0) {
    const r = this.roof(s);
    return r && x >= r.lo && x <= r.hi ? elevation(r, s, x) : 0;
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
        -s * (0.191 + this.difficulty * 0.014) + 5.75 * Math.sin(s * 0.016 + this.phase) + 1.28 * Math.cos(s * 0.038)
      );
    const p = this.id * 2.3;
    return (
      -s * 0.166 + 5 * Math.sin(s * 0.019 + p) + 1.5 * Math.cos(s * 0.046 - p) + 0.26 * Math.sin(s * 0.09 + 0.2 * p)
    );
  }
  dy(s) {
    if (this.city)
      return (
        -(0.191 + this.difficulty * 0.014) + 0.092 * Math.cos(s * 0.016 + this.phase) - 0.04864 * Math.sin(s * 0.038)
      );
    const p = this.id * 2.3;
    return (
      -0.166 +
      0.095 * Math.cos(s * 0.019 + p) -
      0.069 * Math.sin(s * 0.046 - p) +
      0.0234 * Math.cos(s * 0.09 + 0.2 * p)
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
    return -this.curvature(s) * (this.city ? 3.65 : 5.8);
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
    // Lead the eyes from take-off to the landing roof. Heights are relative
    // to the *local* surface, so one arc spans two eaves and the alley below.
    const add = (s, x, h = 1.05) => this.items.push({ s, x, h, type: 'spark', width: 1.1, used: false });
    let lastX = 0,
      lastS = 0;
    for (const o of this.items.slice()) {
      const gap = o.s - lastS;
      const count = gap > 78 ? 6 : gap > 57 ? 5 : 3;
      for (let k = count; k > 0; k--) {
        const s = o.s - k * 8.1 - 4;
        if (s <= lastS + 5 || s < 14) continue;
        const x = lerp(lastX, o.x, smooth((s - lastS) / (gap - 10)));
        add(s, x, 1.06 + this.ramp(s, x));
      }
      lastX = o.x;
      lastS = o.s;
      if (o.type !== 'ramp') continue;
      const roof = this.roofs.find((r) => r.a > o.s);
      const goal = roof ? (roof.lo + roof.hi) * 0.5 : o.x;
      const rise = this.deck(o.s, o.x) + 1.76;
      const fall = roof ? roof.h : 0;
      const steps = this.city ? (rise > 2 ? 7 : 6) : 5;
      const apex = this.city ? (rise > 2 ? 3.76 : 5.45) : 3.95;
      for (let k = 1; k <= steps; k++) {
        const u = k / (steps + 1);
        const x = lerp(o.x, goal, smooth(u));
        const s = o.s + k * 9;
        const y = lerp(rise, fall, u) + 4 * u * (1 - u) * apex;
        add(s, x, Math.max(1.05, 1.05 + y - this.deck(s, x)));
        lastS = s;
      }
      lastX = goal;
    }
    for (const [s, type, x, width] of this.data.lanes || []) {
      this.items.push({ s, type, x, width, used: false, street: true });
      for (let k = -2; k <= 2; k++) {
        if (!k) continue;
        add(s + 9 * k, x);
        this.items.at(-1).street = true;
      }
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
