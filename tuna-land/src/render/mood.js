// 시간대와 날씨. 단계마다 하루가 흘러간다: 새벽 캠프 → 한낮 시장 → 노을 왕국 → 오로라 밤의 참치랜드. 바다에 나가면 그 바다의 하늘로 바뀐다.
// 값만 바꾸고 빛·재질·패스는 더하지 않는다(셰이더를 다시 짜지 않는다). 해가 옮겨 가면 그림자 방향·물빛·참치 그늘까지 같이 돈다.
// 게임 난수도 물체도 만들지 않는다. 바뀌는 시간은 게임 시계(dt)로만 간다.
import * as THREE from 'three';
import { setShadowDir } from '../fx.js';
import { STAGES } from '../config.js';
import { tunaMaterials } from '../art/tuna.js';
import { MOOD, M_BASE, M_RIM, M_FOG, M_FOGR, M_SHADE, M_SUN, M_LITE, M_DARK, M_LAMP, M_LAMPC, M_POOL, LAMPS, POOLS } from './shade.js';

const { smoothstep } = THREE.MathUtils;

// 색은 '#rrggbb', 수는 수, 방향은 [x, y, z]
//   sun·sunI·dir 해 / sky·ground·hemiI 하늘빛 / env 반사 / deep·mid·shallow·foam 바다 / top·high·low 하늘(위·가운데·지평선)
//   fog·fogK[시작, 끝](카메라 거리의 배수)·fogM / rim·rimI 테두리 빛 / shade·shadeI 그늘 색 / ramp 툰 세기 / glow 등불 재질 / lamp 등불 세기
//   fall 내리는 것 [양, 떨어지는 속도, 흔들림, 비 줄기 길이]·fallC 색·fallS 크기(render/life.js)
//   cloud 구름 그늘 / spark 눈 반짝임 / flat 표식 밝기 / aurora·stars·swell(파도 높이) / lift·gain·sat·con 색보정 / vig 비네트 / bloom
export const MOODS = {
  // 1단계: 새벽이 막 걷힌 아침. 해가 낮고 따뜻하고 그늘은 푸르다
  camp: {
    sun: '#ffd7a1', sunI: 3.0, dir: [-13, 11.5, -4.5], sky: '#c9dcff', ground: '#f2d9d2', hemiI: 1.02, env: 0.2,
    deep: '#1f5f9c', mid: '#3a8fc0', shallow: '#74d0cf', foam: '#fff6ea', top: '#5a97d8', high: '#a9cdea', low: '#ffd9b8',
    fog: '#ffd9bd', fogK: [1.18, 2.7], fogM: 0.55, rim: '#ffe2b0', rimI: 0.95, shade: '#7f9be0', shadeI: 0.1, ramp: 0.45, glow: 1.0, lamp: 0.0,
    cloud: 0.2, spark: 1.0, flat: 1.0, aurora: 0, stars: 0, swell: 0, lift: '#0a0614', gain: '#fffaf2', sat: 1.1, con: 1.05, vig: 0.24, bloom: 0.45,
    fall: [0.42, 0.75, 0.35, 0], fallC: '#ffffff', fallS: 0.062,
  },
  // 2단계: 한낮의 시장. 가장 맑고 밝다
  market: {
    sun: '#fff3d8', sunI: 3.25, dir: [-9, 16, -4], sky: '#cfe6ff', ground: '#fbe9d8', hemiI: 1.12, env: 0.24,
    deep: '#0f63ab', mid: '#219cd0', shallow: '#66e0d6', foam: '#ffffff', top: '#2f86dc', high: '#8ccbf4', low: '#e2f4fb',
    fog: '#d4eefa', fogK: [1.25, 3.0], fogM: 0.45, rim: '#ffffff', rimI: 0.7, shade: '#6f9bff', shadeI: 0.1, ramp: 0.45, glow: 0.9, lamp: 0.0,
    cloud: 0.26, spark: 1.0, flat: 1.0, aurora: 0, stars: 0, swell: 0, lift: '#020610', gain: '#ffffff', sat: 1.14, con: 1.05, vig: 0.2, bloom: 0.4,
    fall: [0.16, 0.35, 0.5, 0], fallC: '#fff6d8', fallS: 0.05,
  },
  // 3단계: 노을 지는 왕국. 금빛 해, 보랏빛 그늘
  kingdom: {
    sun: '#ff9d57', sunI: 3.35, dir: [-14, 9.5, -2], sky: '#c3aef2', ground: '#f4b9a4', hemiI: 0.98, env: 0.22,
    deep: '#2c3f8a', mid: '#5a62b4', shallow: '#e79aa0', foam: '#ffe6cf', top: '#4d58b0', high: '#d98bb0', low: '#ffb574',
    fog: '#ffb48a', fogK: [1.12, 2.5], fogM: 0.6, rim: '#ffc27a', rimI: 1.35, shade: '#7a62d8', shadeI: 0.16, ramp: 0.5, glow: 1.5, lamp: 0.5,
    cloud: 0.18, spark: 0.9, flat: 0.96, aurora: 0, stars: 0.15, swell: 0, lift: '#120618', gain: '#fff3e6', sat: 1.12, con: 1.07, vig: 0.3, bloom: 0.55,
    fall: [0.34, 0.5, 0.7, 0], fallC: '#ffd08a', fallS: 0.07,
  },
  // 4단계: 오로라가 흐르는 밤의 참치랜드. 달빛은 푸르고 등불은 따뜻하다
  park: {
    sun: '#a8c4ff', sunI: 1.5, dir: [-9, 15, -5], sky: '#5f7fd6', ground: '#41508f', hemiI: 0.95, env: 0.12,
    deep: '#0a1f52', mid: '#164a86', shallow: '#2c9aa0', foam: '#c9fff2', top: '#0a1440', high: '#1f3f86', low: '#3f7fa6',
    fog: '#1f3c7c', fogK: [1.15, 2.7], fogM: 0.6, rim: '#7dffd8', rimI: 0.95, shade: '#4a5fd0', shadeI: 0.12, ramp: 0.4, glow: 2.6, lamp: 1.0,
    cloud: 0.0, spark: 1.5, flat: 0.84, aurora: 1, stars: 1, swell: 0, lift: '#04061a', gain: '#f4f8ff', sat: 1.16, con: 1.06, vig: 0.36, bloom: 0.85,
    fall: [0.6, 0.6, 0.45, 0], fallC: '#dcecff', fallS: 0.066,
  },
  // 바다 하나: 햇살 쏟아지는 산호빛 앞바다
  seaSunny: {
    sun: '#fff0cc', sunI: 3.3, dir: [-10, 13, -8], sky: '#bfe4ff', ground: '#8fd6d8', hemiI: 1.15, env: 0.26,
    deep: '#0b6fb0', mid: '#16a4cc', shallow: '#6ff0dc', foam: '#ffffff', top: '#2b86de', high: '#86cdf6', low: '#f2fbff',
    fog: '#d9f3fb', fogK: [1.5, 3.4], fogM: 0.85, rim: '#fff6d0', rimI: 1.0, shade: '#5fb4ff', shadeI: 0.12, ramp: 0.45, glow: 1.0, lamp: 0.0,
    cloud: 0.12, spark: 1.0, flat: 1.0, aurora: 0, stars: 0, swell: 0.16, lift: '#000812', gain: '#ffffff', sat: 1.18, con: 1.05, vig: 0.22, bloom: 0.5,
    fall: [0.1, 0.2, 0.6, 0], fallC: '#ffffff', fallS: 0.05,
  },
  // 바다 둘: 보랏빛 먹구름과 높은 파도
  seaStorm: {
    sun: '#b9c6ff', sunI: 1.75, dir: [-8, 15, -6], sky: '#8a90c8', ground: '#4b6a80', hemiI: 0.98, env: 0.16,
    deep: '#1a2f58', mid: '#2f5a80', shallow: '#5fa3a8', foam: '#e6f4ff', top: '#1c2146', high: '#3c4676', low: '#8590ae',
    fog: '#5a6690', fogK: [1.25, 2.8], fogM: 0.88, rim: '#cfd8ff', rimI: 1.1, shade: '#5a62b0', shadeI: 0.12, ramp: 0.45, glow: 2.0, lamp: 1.0,
    cloud: 0.0, spark: 0.4, flat: 0.95, aurora: 0, stars: 0, swell: 0.46, lift: '#080a1c', gain: '#f2f5ff', sat: 1.02, con: 1.1, vig: 0.42, bloom: 0.6,
    fall: [1, 17, 0.05, 0.42], fallC: '#c8d8ff', fallS: 0.05,
  },
  // 바다 셋: 오로라 아래 거울 같은 밤바다
  seaAurora: {
    sun: '#b4ccff', sunI: 1.6, dir: [-8, 14, -8], sky: '#6a8ce8', ground: '#2f5a9a', hemiI: 1.0, env: 0.14,
    deep: '#071a4c', mid: '#10407e', shallow: '#23a0a4', foam: '#c8fff0', top: '#070e34', high: '#173a80', low: '#3a93ac',
    fog: '#1b4a86', fogK: [1.5, 3.2], fogM: 0.8, rim: '#8dffdc', rimI: 1.25, shade: '#4a6ae0', shadeI: 0.14, ramp: 0.4, glow: 2.6, lamp: 1.0,
    cloud: 0.0, spark: 1.5, flat: 0.9, aurora: 1.25, stars: 1, swell: 0.12, lift: '#02061c', gain: '#f4fbff', sat: 1.2, con: 1.06, vig: 0.38, bloom: 0.9,
    fall: [0.35, -0.35, 0.6, 0], fallC: '#9dffe0', fallS: 0.055,
  },
};

const STAGE_MOOD = { 1: 'camp', 2: 'market', 3: 'kingdom' };
const _c = new THREE.Color();
const flat = (p) => {
  const o = {};
  for (const [k, v] of Object.entries(p)) {
    if (typeof v === 'string') {
      _c.set(v);
      o[k] = [_c.r, _c.g, _c.b];
    } else o[k] = Array.isArray(v) ? v.slice() : [v];
  }
  return o;
};
const FLAT = Object.fromEntries(Object.entries(MOODS).map(([k, v]) => [k, flat(v)]));
const KEYS = Object.keys(MOODS.camp);
// 4단계 밤의 깊이: 문을 연 직후, 친구 하나, 둘, 셋
const NIGHT = [0.15, 0.5, 0.85, 1];
// 가벼운 그림(가장 낮은 화질)에서 켜는 등불 수
const LITE_LAMPS = 3;
const copy = (from) => Object.fromEntries(KEYS.map((k) => [k, from[k].slice()]));

export class Mood {
  constructor(game) {
    this.g = game;
    this.name = 'camp';
    this.stage = 1;
    this.over = null; // 바다에 나가 있는 동안의 하늘
    this.cur = copy(FLAT.camp);
    this.from = copy(FLAT.camp);
    this.to = FLAT.camp;
    this.k = 1;
    this.dur = 1;
    // 등불 자리: { x, y, z, w(세기), r(반경), c: [r, g, b], on() }. 화면 가까운 여덟만 켠다
    this.lamps = [];
    this.lampT = 0;
    this.flash = 0; // 번개(0~1). 저절로 잦아든다
    // 오로라는 상이다: 셋째 친구를 사귈 때까지 어느 하늘에도 켜지 않는다(0). 켜질 때는 천천히 번진다
    this.auroraK = 0;
    this.auroraTo = 0;
    // 개장의 밤: 온 땅의 불이 꺼진 정도(0~1)와 그래도 밝은 둥근 자리 [x, z, 반경, 세기]
    this.dark = 0;
    this.pools = Array.from({ length: POOLS }, () => [0, 0, 0, 0]);
    this.dirty = true;
    // 단계의 문을 열면 그 단계의 하늘로 흐른다(불러오거나 건너뛸 때는 바로)
    game.on('unlock', (id, animate) => {
      const S = STAGES.find((q) => q.door === id);
      if (S && this.stage < S.n) {
        this.stage = S.n;
        if (S.n >= 4) this.setNight(0, animate ? 5 : 0);
        else this.set(STAGE_MOOD[S.n], animate ? 5 : 0);
      }
    });
  }

  // 단계의 하늘. 바다에 나가 있으면 돌아올 때 보인다
  set(name, dur = 3) {
    if (!FLAT[name]) return;
    this.name = name;
    if (!this.over) this.go(name, dur);
  }

  // 4단계 캠프의 밤: 노을에서 밤으로 친구 수만큼 깊어진다(문을 연 직후 0, 친구 1·2·3). 오로라는 셋째 친구부터
  setNight(friends, dur = 4) {
    const n = Math.max(0, Math.min(3, friends | 0));
    const name = `night${n}`;
    if (!FLAT[name]) {
      const w = NIGHT[n];
      const mix = (FLAT[name] = {});
      for (const k of KEYS) mix[k] = FLAT.kingdom[k].map((v, i) => v + (FLAT.park[k][i] - v) * w);
      mix.aurora = FLAT.park.aurora.slice();
    }
    this.stage = 4;
    this.lightAurora(n >= 3, dur);
    this.set(name, dur);
  }

  lightAurora(on, dur = 6) {
    this.auroraTo = Number(on);
    this.auroraV = dur > 0 && !(this.g.ui && this.g.ui.headless) ? 1 / dur : 0;
    if (!this.auroraV) this.auroraK = this.auroraTo;
    this.dirty = true;
  }

  // 바다의 하늘로 덮는다(null이면 단계의 하늘로 돌아온다)
  cover(name, dur = 2.5) {
    this.over = FLAT[name] ? name : null;
    this.go(this.over || this.name, dur);
  }

  go(name, dur) {
    const to = FLAT[name];
    if (this.to === to && (this.k >= 1 || dur > 0)) return;
    if (this.g.ui && this.g.ui.headless) dur = 0;
    for (const k of KEYS) for (let i = 0; i < this.cur[k].length; i++) this.from[k][i] = this.cur[k][i];
    this.to = to;
    this.dur = dur;
    this.k = dur > 0 ? 0 : 1;
    if (!(dur > 0)) this.step(1);
  }

  step(e) {
    for (const k of KEYS) {
      const a = this.from[k];
      const b = this.to[k];
      const c = this.cur[k];
      for (let i = 0; i < c.length; i++) c[i] = a[i] + (b[i] - a[i]) * e;
    }
    this.dirty = true;
  }

  // 등불을 등록한다. 돌려주는 함수를 부르면 뺀다
  addLamp(l) {
    const lamp = { x: 0, y: 2, z: 0, w: 1, r: 5, c: [1, 0.62, 0.26], ...l };
    this.lamps.push(lamp);
    return () => {
      const i = this.lamps.indexOf(lamp);
      if (i >= 0) this.lamps.splice(i, 1);
    };
  }

  // (x, z)에 남은 빛(0~1). 셰이더의 moodLit와 같은 셈이라 등불과 빛무리도 땅과 같이 꺼지고 켜진다
  lit(x, z) {
    if (!this.dark) return 1;
    let lit = 0;
    for (const [px, pz, r, w] of this.pools) if (r > 0) lit = Math.max(lit, w * (1 - smoothstep(Math.hypot(x - px, z - pz), r * 0.66, r)));
    return 1 - this.dark * (1 - lit);
  }

  // 빛을 안 받는 재질(표식)은 자리를 모르니 밝은 자리의 넓이만큼 통째로 밝힌다
  putDark() {
    MOOD[M_DARK] = this.dark;
    let wide = 0;
    this.pools.forEach((q, i) => {
      MOOD.set(q, M_POOL + i * 4);
      wide = Math.max(wide, Math.min(1, q[2] / 50) * q[3]);
    });
    MOOD[M_FOGR + 2] = this.cur.flat[0] * (1 - 0.8 * this.dark * (1 - wide));
  }

  update(dt, t) {
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / this.dur);
      this.step(this.k * this.k * (3 - 2 * this.k));
    }
    if (this.auroraK !== this.auroraTo) {
      const s = Math.sign(this.auroraTo - this.auroraK) * dt * this.auroraV;
      this.auroraK = Math.abs(this.auroraTo - this.auroraK) <= Math.abs(s) ? this.auroraTo : this.auroraK + s;
      this.dirty = true;
    }
    if (this.dirty) this.apply();
    this.putDark();
    MOOD[M_BASE + 2] = t;
    const g = this.g;
    // 후처리를 다 내렸거나 아예 없는 기기는 픽셀마다 드는 셈도 줄인다
    const lite = !g.post || g.lowGeo || g.post.level >= 3;
    if (lite !== this.lite) {
      this.lite = lite;
      MOOD[M_LITE] = lite ? 1 : 0;
      this.dirty = true;
      this.lampT = 0;
    }
    const c = this.cur;
    // 안개는 카메라 거리의 배수다(세로 화면은 카메라가 더 멀다)
    const d = g.camDist * (g.camZoom || 1);
    MOOD[M_FOGR] = d * c.fogK[0];
    MOOD[M_FOGR + 1] = d * c.fogK[1];
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 3.2);
      this.dirty = true;
    }
    this.lampT -= dt;
    if (this.lampT <= 0) {
      this.lampT = 0.12;
      this.pickLamps();
    }
    this.fadeLamps(dt);
  }

  // 화면 가운데에서 가까운 등불부터 여덟. 자리가 바뀌는 칸은 어두워졌다가 새 자리에서 밝아진다(툭 튀지 않게)
  pickLamps() {
    const T = this.g.camTarget;
    const n = this.lite ? LITE_LAMPS : this.g.mobile ? 5 : LAMPS;
    const list = this.lamps;
    for (const l of list) l.d = Math.hypot(l.x - T.x, l.z - T.z) + (l.slot >= 0 ? -1.5 : 0);
    const near = list.filter((l) => l.d < 26 && (!l.on || l.on())).sort((a, b) => a.d - b.d).slice(0, n);
    const S = this.slots || (this.slots = Array.from({ length: LAMPS }, () => ({ lamp: null, next: null, k: 0 })));
    for (const s of S) s.next = s.lamp && near.includes(s.lamp) ? s.lamp : null;
    for (const l of near) {
      if (S.some((s) => s.next === l)) continue;
      const s = S.find((q) => !q.next);
      if (s) s.next = l;
    }
  }

  fadeLamps(dt) {
    const S = this.slots;
    if (!S) return;
    const gain = this.cur.lamp[0];
    let top = 0;
    for (let i = 0; i < LAMPS; i++) {
      const s = S[i];
      if (s.lamp !== s.next) {
        s.k = Math.max(0, s.k - dt * 6);
        if (s.k === 0) {
          if (s.lamp) s.lamp.slot = -1;
          s.lamp = s.next;
          if (s.lamp) s.lamp.slot = i;
        }
      } else if (s.lamp) s.k = Math.min(1, s.k + dt * 5);
      const o = M_LAMP + i * 4;
      const q = M_LAMPC + i * 4;
      const l = s.lamp;
      if (!l) {
        MOOD[o + 3] = 0;
        continue;
      }
      MOOD[o] = l.x;
      MOOD[o + 1] = l.y;
      MOOD[o + 2] = l.z;
      MOOD[o + 3] = l.w * s.k * gain * this.lit(l.x, l.z);
      MOOD[q] = l.c[0];
      MOOD[q + 1] = l.c[1];
      MOOD[q + 2] = l.c[2];
      MOOD[q + 3] = 1 / (l.r * l.r * 1.08);
      if (MOOD[o + 3] > 0.002) top = i + 1;
    }
    MOOD[M_FOGR + 3] = top;
  }

  apply() {
    this.dirty = false;
    const g = this.g;
    const c = this.cur;
    const w = g.world;
    const f = this.flash * this.flash;
    w.sun.color.setRGB(...c.sun);
    w.sun.intensity = c.sunI[0] + f * 2.2;
    w.sunOffset.set(...c.dir);
    w.hemi.color.setRGB(...c.sky);
    w.hemi.groundColor.setRGB(...c.ground);
    w.hemi.intensity = c.hemiI[0] + f * 1.1;
    g.scene.environmentIntensity = c.env[0];
    setShadowDir(w.sunOffset);
    const inv = 1 / Math.hypot(...c.dir);
    const put = (o, rgb, a) => {
      MOOD[o] = rgb[0];
      MOOD[o + 1] = rgb[1];
      MOOD[o + 2] = rgb[2];
      MOOD[o + 3] = a;
    };
    MOOD[M_BASE] = c.ramp[0];
    MOOD[M_BASE + 1] = c.glow[0];
    MOOD[M_BASE + 3] = this.lite ? 0 : c.cloud[0];
    put(M_RIM, c.rim, c.rimI[0]);
    put(M_FOG, c.fog, c.fogM[0]);
    put(M_SHADE, c.shade, c.shadeI[0]);
    MOOD[M_SUN] = c.dir[0] * inv;
    MOOD[M_SUN + 1] = c.dir[1] * inv;
    MOOD[M_SUN + 2] = c.dir[2] * inv;
    MOOD[M_SUN + 3] = c.spark[0];
    const au = c.aurora[0] * this.auroraK;
    if (w.sea) w.sea.setMood(c, f, au);
    if (w.skyDome) w.skyDome.setMood(c, f, au);
    if (g.scene.background && g.scene.background.isColor) g.scene.background.setRGB(...c.fog);
    // 물 위에 비치는 참치 그늘: 해 반대쪽으로 누운 만큼, 색은 짙은 바다
    const T = tunaMaterials(w.env);
    if (T.uniforms && T.uniforms.uShadeDir) T.uniforms.uShadeDir.value.set(-c.dir[0] / c.dir[1], -c.dir[2] / c.dir[1]);
    if (T.shade) T.shade.color.setRGB(c.deep[0] * 0.55, c.deep[1] * 0.55, c.deep[2] * 0.62);
    if (g.post && g.post.setMood) g.post.setMood(c);
  }
}
