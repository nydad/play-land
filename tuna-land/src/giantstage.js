// 거인과 이야기 장면이 함께 쓰는 무대: 한 번 지은 그림의 곳간, 셈(giantcore.js)에 그림을 입히는 틀, 화면 잡기, 왕관.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RING } from './config/giants.js';
import { clamp } from './sailcore.js';
import { makeMotherWhale, makeOctopus, makeRibbon } from './art/giants.js';
import { makeWhale } from './art/whale.js';
import { crownMesh } from './art/kingdom.js';
import { MARK, tint } from './render/ropefx.js';
import { aside } from './fx.js';

const TAU = Math.PI * 2;
export const C = {
  heart: tint('#ff8fb0', 1.3),
  gold: tint('#ffd257', 1.35),
  foam: tint('#eafcff', 1.05),
  shade: tint('#04204a', 0.8),
  ink: tint('#1a0f33', 1),
  silver: tint('#bfe6ff', 1.15),
};

// ───────────── 곳간 ─────────────
// 거인은 처음 부를 때 한 번 짓고 항해마다 되풀이해 쓴다
const BUILD = {
  whale: makeMotherWhale,
  octo: buildOcto,
  ribbon: makeRibbon,
  baby: () => aside(makeWhale),
};

// 왕관은 문어 머리에서도 읽히게 크게 짓는다. 금과 보석을 꼭짓점 색으로 구워 한 번에 그리고, 어두운 폭풍 속에서도 금빛으로 읽히게 스스로 조금 빛난다
function buildCrown() {
  const g = crownMesh(0.92, 0.62);
  g.updateMatrixWorld(true);
  const parts = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const q = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const n = q.attributes.position.count;
    const c = o.material.color;
    q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
    parts.push(q);
  });
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, emissive: '#ffb52e', emissiveIntensity: 0.42 }));
  m.castShadow = true;
  return m;
}

function buildOcto() {
  const o = makeOctopus();
  o.crown = aside(buildCrown);
  o.crownSlot.add(o.crown);
  return o;
}

export function model(S, key) {
  const cast = S.kit.cast;
  if (!cast.has(key)) {
    const m = BUILD[key]();
    m.root.visible = false;
    S.game.scene.add(m.root);
    cast.set(key, m);
  }
  return cast.get(key);
}

// 셰이더까지 미리 짓게 바다 밑에서 두 프레임 그린다(화면 안이지만 물에 가려 보이지 않는다)
export function prepare(S, ...keys) {
  const { game } = S;
  const dir = game.camera.getWorldDirection(new THREE.Vector3());
  S.warm = keys.map((key) => {
    const m = model(S, key);
    m.root.position.set(S.boat.x, 0, S.boat.z).addScaledVector(dir, 26);
    m.root.visible = true;
    if (m.update) m.update(0, 0);
    return m.root;
  });
}

// ───────────── 셈 도구 ─────────────
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, k) => a + (b - a) * k;
// 열쇠 자리 [[초, 값], …] 사이를 부드럽게 잇는다
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    const [t0, v0] = keys[i - 1];
    if (t < t1) return v0 + (v1 - v0) * smooth(t0, t1, t);
  }
  return keys[keys.length - 1][1];
}

// ───────────── 왕관 ─────────────
// 왕관이 문어에게 있는 동안 사람 머리의 것을 감춘다. 땅에 있을 때도 부르는 쪽이 이어서 불러야 한다(첫 폭풍 항해 뒤부터 먹돌이가 친구가 될 때까지)
export function setCrown(game, taken) {
  const c = game.kingdom && game.kingdom.playerCrown;
  if (c) c.visible = !taken;
}

const _c = new THREE.Vector3();
// 사람이 왕관을 쓰는 자리(월드)
export function crownSpot(game, out) {
  const c = game.kingdom && game.kingdom.playerCrown;
  if (c) return c.getWorldPosition(out);
  return out.copy(game.player.root.position).add(_c.set(0, 1.35, 0));
}

// ───────────── 틀 ─────────────
// Core를 이어받아 프레임마다 paint(dt)를 부른다. on(이름)은 on_이름으로 나눠 준다. 화면이 없으면(헤드리스) 셈만 돈다
export const staged = (Core) =>
  class extends Core {
    constructor(S, key, art = key) {
      super(S, key);
      this.S = S;
      this.g = S.game;
      this.art = model(S, art);
      this.root = this.art.root;
      this.root.rotation.set(0, 0, 0, 'YXZ');
      this.root.scale.setScalar(1);
      this.now = 0;
      this.eye = new THREE.Vector3();
      this.art.eyes.look(this.eye);
      this.ringK = 0;
      this.fullT = 0;
    }

    on(name, d) {
      const fn = this[`on_${name}`];
      if (fn) fn.call(this, d);
    }

    // 이 상태가 되고 sec초가 되는 프레임에 한 번 true
    once(sec) {
      return this.t >= sec && this.t - this.dt < sec;
    }

    update(dt) {
      super.update(dt);
      // 친구가 되는 장면은 배가 천천히 흐르며 본다
      if (this.state === 'friend') this.S.slow(0.32, 0.15);
      this.draw(dt);
    }

    draw(dt) {
      if (this.g.ui.headless) return;
      this.now += dt;
      const b = this.S.boat;
      this.eye.set(b.x, 0.9, b.z);
      this.root.visible = true;
      this.paint(dt);
      this.art.update(dt, this.now);
      this.fullT -= dt;
      if (this.fullT > 0) {
        const p = this.labelAt();
        this.S.hud.tag('full', p.x, p.y, p.z, `<i style="width:${Math.round(this.fullK * 100)}%"></i>`, 'full');
      }
    }

    // 배가 떠난 뒤: 잠깐 배웅하다가 가라앉는다. 다 끝나면 false
    part(dt) {
      if (this.state !== 'leave') this.go('leave');
      this.dt = dt;
      this.t += dt;
      this.draw(dt);
      return this.t < 3.4;
    }

    dispose() {
      this.root.visible = false;
      this.art.eyes.look(null);
    }

    feel(name, speed) {
      if (this.felt === name) return;
      this.felt = name;
      this.art.eyes.mood(name, speed);
    }

    // ── 물 위의 표식 ──
    // 빛나는 자리의 둘레: 지난 쪽의 점이 금빛으로 켜진 채 남고, 아직인 점은 돌 방향을 따라 물결친다
    marks(M) {
      const S = this.spot;
      if (!S) {
        this.ringK = 0;
        return;
      }
      this.ringK = Math.min(1, this.ringK + 0.06);
      const t = this.now;
      const left = this.window - this.t;
      const a = this.ringK * (left < 2 ? 0.72 + 0.28 * Math.sin(t * 13) : 1);
      const r = S.r + 1.45;
      M.put(MARK.glow, S.x, S.z, { r: r * 1.35, a: (0.5 + 0.12 * Math.sin(t * 4)) * this.ringK, c: C.heart });
      for (let i = 0; i < RING.n; i++) {
        const h = ((i + 0.5) / RING.n) * TAU;
        const on = this.lit[i];
        const run = Math.max(0, Math.sin(h * 2 - t * 3.4)) ** 3;
        M.put(MARK.dot, S.x + Math.sin(h) * r, S.z + Math.cos(h) * r, { r: (on ? 0.3 : 0.17 + 0.1 * run) * this.ringK, a, c: on ? C.gold : C.heart });
      }
    }

    // ── 화면 ──
    // pts: [x, z, 높이, 반지름] 기둥이 발치부터 꼭대기까지 모두 들어오게 잡는다. 다 못 담으면 배를 먼저 지킨다
    fit(pts) {
      const g = this.g;
      const R = g.camRight;
      const F = g.camForward;
      const dir = g.camera.getWorldDirection(_c);
      const sin = -dir.y;
      // 높이 1이 화면 위로 올라가는 몫(땅에서 잰 칸). 솟은 것은 카메라에 가까워 그만큼 더 크게 보인다
      const tall = (Math.sqrt(1 - sin * sin) / sin) * 1.25;
      const half = g.camDist * Math.tan((g.camera.fov * Math.PI) / 360);
      const hw = half * g.camera.aspect;
      const hh = half / sin;
      let r0 = 1e9;
      let r1 = -1e9;
      let u0 = 1e9;
      let u1 = -1e9;
      const at = (x, z) => [x * R.x + z * R.z, x * F.x + z * F.z];
      for (const [x, z, y, r] of pts) {
        const [a, u] = at(x, z);
        r0 = Math.min(r0, a - r);
        r1 = Math.max(r1, a + r);
        u0 = Math.min(u0, u - r);
        u1 = Math.max(u1, u + y * tall + r * 0.6);
      }
      const k = g.view.k;
      const lo = mix(1.28, 1.42, k);
      const far = this.reach();
      const hi = mix(far[0], far[1], k);
      // 위쪽은 시계와 하트, 아래쪽은 한 줄 말이 앉는 자리라 조금 비운다
      u1 += mix(0.16, 0.2, k) * hh * lo;
      u0 -= mix(0.16, 0.24, k) * hh * lo;
      const zoom = clamp(Math.max((r1 - r0) / 2 / hw, (u1 - u0) / 2 / hh), lo, hi);
      let a = (r0 + r1) / 2;
      let u = (u0 + u1) / 2;
      const [ba, bu] = at(this.S.boat.x, this.S.boat.z);
      const pw = Math.max(0.5, hw * zoom - 2.4);
      const ph = Math.max(0.5, hh * zoom * 0.72 - 2);
      a = clamp(a, ba - pw, ba + pw);
      u = clamp(u, bu - ph, bu + ph);
      return { x: a * R.x + u * F.x, z: a * R.z + u * F.z, zoom, rate: this.g.reduceMotion ? 2 : 3.2, zoomRate: 2.4 };
    }

    // 가장 멀리 물러나는 배율 [가로, 세로]
    reach() {
      return [1.66, 1.9];
    }

    camera() {
      const b = this.S.boat;
      return this.fit([[b.x + b.vx * 0.3, b.z + b.vz * 0.3, 0.8, 2.6], ...this.frame()]);
    }

    // ── 함께 쓰는 반응 ──
    on_snack(k) {
      this.fullT = 1.8;
      this.fullK = k;
      this.lickT = 0.3;
      if (k >= 1) this.S.say('배불러요! 지금이에요', 2);
    }

    on_weak({ fed }) {
      this.S.sound.open();
      this.S.freeze(0.05, 0.03);
      if (!fed) this.S.teach('ring', '빛나는 곳을 한 바퀴 둘러요', 3.4);
    }

    on_miss() {
      this.S.teach('miss', '괜찮아요 · 금방 또 빛나요', 2.6);
    }

    // 점을 다 켜서 얻은 하트: 묶은 것과 똑같이 축하한다
    on_ringed(w) {
      const poly = Array.from({ length: 28 }, (_, i) => ({ x: w.x + Math.sin((i / 28) * TAU) * (w.r + 1.4), z: w.z + Math.cos((i / 28) * TAU) * (w.r + 1.4) }));
      this.S.v.cut();
      this.S.kit.loop.show(poly, 1, '#ffd257');
      this.S.heartWon(w);
    }

    // 몸이 물을 치고 나오는 자리의 큰 물보라
    burst(x, z, k = 1) {
      const S = this.S;
      S.sound.slam(Math.min(1.2, k));
      S.kit.drops.crown(x, z, Math.round(16 + 12 * k), 3 * k, 5 + 2 * k, 0.15 + 0.05 * k);
      S.ring(x, z, 3.2 * k, 0.9);
      S.ring(x, z, 2 * k, 0.6);
      S.jolt(0.25 * k);
    }

    tip() {
      const [key] = Object.entries(this.hitBy).sort((p, q) => q[1] - p[1])[0] || [];
      return TIPS[key] || '빛나는 곳을 한 바퀴 둘러요';
    }
  };

// 다음에 만날 때를 위한 한 줄: 가장 자주 맞은 것
const TIPS = {
  sigh: '물결은 빈틈으로 지나가요',
  tail: '꼬리가 오면 옆으로 비켜요',
  yawn: '하품할 때는 멀리 가 있어요',
  arm: '다리가 오면 옆으로 비켜요',
  skip: '은비가 뛸 때 밑으로 지나가요',
  wrap: '열린 쪽으로 빠져나가요',
};
