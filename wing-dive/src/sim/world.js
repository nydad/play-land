// World coordinates in metres. X east, Y above sea level, Z south.
// Bearings clockwise from north. Map data below uses northings (-Z).
import { smooth } from '../math.js';
import { elevation } from './topography.js';

// Fictional sites. Each landing meadow has its own surveyed position and
// surrounding water level. Changing the weather never moves the landscape.
const sites = [
  // Summit, region, exit altitude, vertical drop, LZ east & north, water level, easterly drift and northward drift.
  ['벨루아 첨봉', '서알프스', 2700, 1260, 62, 2993, 1389, 0.35, 0.76],
  ['코퍼 메사', '미국 남서부', 2250, 1190, 13, 2787, 1021, -0.52, 0.45],
  ['솔비크 피오르', '노르웨이 서해안', 1402, 1390, 3, 3384, 0, 0.59, 0.63],
  ['시티 크레스트', '북미 서부', 2180, 1300, -68, 3083, 862, -0.38, 0.24],
  ['루마 설봉', '동히말라야', 3210, 1460, 68, 3512, 1717, 0.15, 0.38],
  ['코랄 헤드', '호주 남동부', 1288, 1280, -2, 3092, 0, -0.62, 0.82],
  ['아카네 능선', '일본 중부', 2450, 1210, -27, 2825, 1214, 0.48, 0.27],
  ['노르달 빙벽', '북극권', 2390, 1410, 12, 3411, 963, -0.59, 0.62],
];
export const SITES = sites.map(([name, origin, altitude, drop], theme) => ({ name, origin, theme, altitude, drop }));

export class World {
  constructor(index = 0) {
    this.theme = Number.isInteger(index) && SITES[index] ? index : 0;
    this.site = SITES[this.theme];
    const [, , altitude, drop, x, n, water, drift, tail] = sites[this.theme];
    this.exit = { x: 0, y: altitude, z: 0, yaw: 0 };
    this.lz = { x, y: altitude - drop, z: -n, r: this.theme === 3 ? 90 : 110 };
    this.water = water;
    this.drift = drift;
    this.tail = tail;
  }

  // The terrain compiler samples solid ground. At runtime bindRelief
  // replaces this method with the renderer's triangle interpolation.
  ground(x, z) {
    return elevation(this, x, -z);
  }

  height(x, z) {
    return Math.max(this.water, this.ground(x, z));
  }

  wet(x, z) {
    return this.ground(x, z) < this.water;
  }

  // A moving pressure wave and a slower crosswind. The rock shields
  // take-off from most of the gust. Friction damps it on final approach.
  wind(x, y, z, t, out = {}) {
    const phase = x * 0.0027 - z * 0.0031 + y * 0.0039 + t * 0.14 + this.theme * 41;
    const puff = 0.22 * Math.sin(phase);
    const free = 0.16 + 0.84 * smooth((y - this.lz.y) / 82);
    const flow = free * (0.3 + 0.7 * smooth(-z / 155));
    out.x = flow * (this.drift + puff);
    out.y = flow * (0.065 * Math.sin(phase * 2.17 - 0.006 * z) + 0.07 * Math.cos(phase * 0.73));
    out.z = flow * (-this.tail + puff - 0.1 * Math.cos(0.18 * t + z * 0.0017));
    return out;
  }
}
