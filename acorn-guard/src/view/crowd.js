// 5.1.0 떼를 보는 눈 (docs/V5-GROWTH.md §4 카메라, 떼). 순수한 셈만 있고 three를 모른다. 옛 캠페인은 여기를 부르지 않는다.
import { V5_GROW } from '../data/v5/grow.js';

const V = V5_GROW.view, clamp01 = v => Math.max(0, Math.min(1, v));
// 떼로 오는 작은 놈: 길 가로로 흩어져 걷고, 맞은 쪽 반대로 튕겨 죽는다.
export const SMALL = new Set(Object.keys(V5_GROW.small.hp));
// 가로 자리 (±side): id의 황금비 해시로 고르게 채워 대여섯이 나란히 온다. 앞뒤와 가로를 조금 더 흩어야 자로 그은 줄로 안 보인다.
// sim은 모르는 그림의 자리다 (맞는 것은 길 가운데로 센다).
const noise = (id, k) => { const v = Math.sin(id * k) * 43758.5453; return v - Math.floor(v) - 0.5; };
export const hordeLane = id => Math.max(-1, Math.min(1, ((id * 0.61803398875 % 1) - 0.5) * 1.7 + noise(id, 12.9898) * 0.5)) * V5_GROW.horde.side;
export const hordeAlong = id => noise(id, 78.233) * 1.2;
// 떼 안에서 한 마리씩 갈리게: 털의 밝기를 id로 다섯 단. 다섯째 판의 길은 족제비와 같은 색이라 족제비를 더 짙은 밤색으로 민다.
const COATS = [1, 0.95, 0.89, 0.83, 0.77], hex = (r, g, b) => (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255);
const PLAIN = COATS.map(k => hex(k, k, k)), CHESTNUT = COATS.map(k => hex(k * 0.86, k * 0.66, k * 0.54));
export const coatOf = (e, stage) => (stage === 5 && e.type === 'weasel' ? CHESTNUT : PLAIN)[(e.id * 7 >>> 0) % 5];
// 이 숫자를 보일까: 60보다 큰 것과 왕관, 보스만.
export const showsNumber = (value, elite, boss) => !!boss || !!elite || value >= V.numberMin;

// 튕겨 나는 몸의 자리. u: 0..1. 앞은 빠르고 뒤는 느리다 (바람을 가르는 공). n: 0..1 해시.
export function tossAt(u, n, out) {
  const k = 1 - (1 - u) ** 1.7;
  out.far = (1.8 + 1.7 * n) * k;
  out.up = 4 * u * (1 - u) * (0.95 + 1.15 * (n * 7.31 % 1));
  out.spin = (5.5 + 4 * (n * 3.77 % 1)) * k;
  // 끝의 3할에서 먼지 속으로 작아진다.
  out.size = u < 0.7 ? 1 : Math.max(0.05, 1 - (u - 0.7) / 0.3);
  return out;
}

// 물러나는 카메라. k 0..1은 물러난 몫, x·z는 떼 가운데로 기운 몫(m). 손가락이 닿아 있으면 그 자리에 멈춰 있다.
export class CrowdEye {
  constructor() { this.reset(); }
  reset() { this.k = this.x = this.z = 0; this.want = 0; this.tx = this.tz = 0; this.near = 0; }
  // mouth: 떼가 나올 굴이나 막 쏟아지는 굴 ({x, z}). 굴 앞에서 다 죽어 나가면 가까이에 열다섯이 안 차니, 그쪽으로 먼저 기운다.
  update(s, dt, thumb, calm = false, mouth = null) {
    let n = 0, sx = 0, sz = 0;
    const h = s.hero, reach = V.near ** 2;
    for (const e of s.enemies) {
      if (e.home || (e.hidden && !e.revealed)) continue;
      const dx = e.x - h.x, dz = e.z - h.z;
      if (dx * dx + dz * dz > reach) continue;
      n++; sx += dx; sz += dz;
    }
    this.near = n;
    if (thumb) return this;
    // 열다섯에서 시작해 마흔이면 다 물러난다. 다시 다가오는 데는 더 적어야 한다.
    const on = n > (this.want > 0 ? V.crowd * 0.6 : V.crowd);
    this.want = on ? clamp01(0.45 + 0.55 * (n - V.crowd) / 25) : 0;
    if (on) { const m = Math.hypot(sx, sz) / n || 1, lean = Math.min(V.lean, m * 0.55) / m; this.tx = sx / n * lean; this.tz = sz / n * lean; } else this.tx = this.tz = 0;
    const mx = mouth ? mouth.x - h.x : 0, mz = mouth ? mouth.z - h.z : 0, far = Math.hypot(mx, mz);
    if (mouth && far < 26) { const lean = Math.min(V.lean, far * 0.55) / (far || 1); this.want = Math.max(this.want, 0.7); if (!on) { this.tx = mx * lean; this.tz = mz * lean; } }
    // 물러나기는 1초쯤, 다가오기는 2초쯤. 줄이기 설정이면 그 반의 빠르기로 (흔들림이 아니라 자리라서 남긴다).
    const f = 1 - Math.exp(-dt * (this.want > this.k ? 1.6 : 0.8) * (calm ? 0.5 : 1));
    this.k += (this.want - this.k) * f; this.x += (this.tx - this.x) * f; this.z += (this.tz - this.z) * f;
    return this;
  }
  // 폭 (m): 14.5에서 17.5까지. 4·5판은 1.5m 넓게 시작한다. 카메라의 폭 15에 곱할 몫이 아니라 폭 그대로다.
  width(stage) { return V.camera[0] + (V.camera[1] - V.camera[0]) * this.k + (stage >= 4 ? V.wide : 0); }
}
