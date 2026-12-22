// 세 거인의 겉모습: giantcore.js의 셈에 자세·표정·화면·소리·말을 입힌다. 공격이 언제 어디에 닿는지는 셈이 정하고, 여기서는 그 일이 보이고 들리게만 한다.
// 거인은 아무도 악당이 아니다: 달님이는 졸린 엄마, 먹돌이는 반짝이는 것을 좋아하는 장난꾸러기, 은비는 겁 많은 자랑꾼이다.
import * as THREE from 'three';
import { Whale, Octo, Ribbon, DOWN } from './giantcore.js';
import { wrap, clamp } from './sailcore.js';
import { ribbonLine, RIBBON_POINTS } from './art/giants.js';
import { MARK, rnd, spread } from './render/ropefx.js';
import { seaHeight } from './render/sea.js';
import { staged, model, prepare, smooth, mix, track, setCrown, crownSpot, C } from './giantstage.js';
import { IslandScene, TheftScene, Companions } from './seascenes.js';
import { Curtain } from './render/curtain.js';

export { Companions };

const TAU = Math.PI * 2;
const { sin, cos } = Math;
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const ease = (dt, k) => 1 - Math.exp(-dt * k);

// ───────────── 달님이 ─────────────
class WhaleFight extends staged(Whale) {
  static prepare(S) {
    prepare(S, 'whale', 'baby');
  }

  constructor(S, key) {
    super(S, key);
    this.P = { tail: 0.2, mouth: 0, chin: 0, spout: 0, breath: 0, arch: 0, fin: 0, rear: 0, y: -8, back: 0 };
    this.art.setIsland(0);
    this.art.setPose({ turn: 0 });
    this.baby = model(S, 'baby');
    this.iceOff = this.hearts;
  }

  // 배경이 되는 자세. rate는 다가가는 빠르기다
  want() {
    const t = this.now;
    const T = this.t;
    const o = { tail: 0.2, mouth: 0, chin: 0, spout: 0, breath: 0, arch: 0, fin: 0.1, rear: 0, y: 0, back: 0, rate: 6 };
    const S = this.state;
    if (S === 'enter') {
      o.y = track(T, [[0.3, -8], [1.7, 0.7], [2.4, 0]]);
      o.spout = T > 1.5 && T < 2.5 ? 1.1 : 0;
      o.tail = track(T, [[0.6, 0.2], [1.6, 0.9], [2.6, 0.2]]);
      o.rate = 14;
    } else if (S === 'attack') {
      const W = this.wave;
      if (W) {
        // 한껏 들이쉬었다가 푸우 내쉰다
        if (!W.done) Object.assign(o, { breath: smooth(0, 0.9, W.k), arch: -0.35 * W.k, mouth: 0.1 });
        else Object.assign(o, { mouth: 0.55, spout: track(W.t - W.dur, [[0, 1.3], [0.8, 0.9], [1.3, 0]]), rate: 11 });
      }
      if (this.pose === 'raise') Object.assign(o, { tail: 1, fin: 0.35, rate: 5 });
      else if (this.pose === 'slap') Object.assign(o, { tail: -0.14, rate: 30 });
      else if (this.pose === 'yawn') Object.assign(o, { mouth: 1, breath: 0.7, chin: 0.25, arch: -0.3, rate: 5 });
    } else if (S === 'weak') {
      if (this.kind === 'stand') Object.assign(o, { rear: 1.36, y: -3.1, back: 1.5, tail: 0.32 + 0.2 * sin(t * 7.5), rate: 7 });
      else Object.assign(o, { rear: -0.5, y: -1.1 + 0.14 * sin(t * 1.7), back: 2.6, mouth: 0.1 + 0.08 * sin(t * 1.7), rate: 4 });
    } else if (S === 'heart') Object.assign(o, { tail: 0.55 + 0.4 * sin(t * 9), mouth: 0.6, fin: 0.5, spout: T > 0.35 && T < 1.4 ? 1.2 : 0, rate: 9 });
    else if (S === 'bye') Object.assign(o, { tail: 0.7 + 0.3 * sin(t * 7), fin: 0.4, rate: 7 });
    else if (S === 'leave') Object.assign(o, { tail: 0.8 + 0.2 * sin(t * 7), y: track(T, [[1.2, 0], [3.2, -8.5]]), rate: 9 });
    else if (S === 'stay') Object.assign(o, { tail: 0.3 + 0.15 * sin(t * 2), mouth: 0.1 });
    return o;
  }

  paint(dt) {
    if (this.state === 'friend' && this.leap(dt)) return;
    const P = this.P;
    const W = this.want();
    const e = ease(dt, W.rate);
    for (const k in P) P[k] += (W[k] - P[k]) * e;
    this.root.position.set(this.c.x - sin(this.yaw) * P.back, P.y, this.c.z - cos(this.yaw) * P.back);
    this.root.rotation.set(P.rear, this.yaw, 0);
    this.art.setPose(P);
    this.art.foam.visible = Math.abs(P.rear) < 0.12;
    for (let i = 0; i < 3; i++) {
      const gone = i === 2 ? this.iceOff > 0 : this.iceOff > 1;
      const hot = this.state === 'weak' && (i === 2) === (this.kind === 'stand');
      this.art.setIce(i, gone ? 0 : 1, hot ? 1 : 0);
    }
    this.faces();
    this.froth(dt);
  }

  faces() {
    const S = this.state;
    if (S === 'enter') this.feel(this.t < 1.5 ? 'asleep' : 'open', 7);
    else if (S === 'weak') this.feel(this.kind === 'doze' ? 'asleep' : 'dizzy');
    else if (S === 'attack') this.feel(this.pose === 'yawn' ? 'asleep' : this.pose === 'raise' ? 'focus' : this.wave && !this.wave.done ? 'surprised' : 'open');
    else this.feel('happy');
  }

  // 물에 잠긴 몸 둘레의 거품, 하품에 빨려 드는 물방울, 졸 때의 숨
  froth(dt) {
    const S = this.S;
    const G = this.gulp;
    this.puffT = (this.puffT || 0) - dt;
    if (G && this.puffT <= 0) {
      this.puffT = 0.03;
      const a = rnd() * TAU;
      const r = spread(4, 9);
      const x = G.x + sin(a) * r;
      const z = G.z + cos(a) * r;
      S.kit.drops.add(x, 0.15, z, (G.x - x) * 1.5, spread(0.6, 1.6), (G.z - z) * 1.5, spread(0.07, 0.15), 0.6, '#e8fbff', 3);
    }
    if (this.state === 'weak' && this.kind === 'doze' && this.once(0.9 + 2.2 * Math.floor((this.t - 0.9) / 2.2))) {
      _v.copy(this.art.spots.head).applyMatrix4(this.root.matrixWorld);
      S.pop(_v.x + 2.6, _v.y + 1.4, _v.z, '<span>쿨…</span>', 't1', 1.6);
      S.sound.whale(-40, 96, 1.2);
    }
    if (this.state === 'weak' && this.kind === 'stand' && this.puffT <= 0) {
      this.puffT = 0.12;
      S.kit.drops.crown(this.c.x + spread(-1.6, 1.6), this.c.z + spread(-1.6, 1.6), 3, 1, 2.6, 0.1);
    }
  }

  marks(M) {
    super.marks(M);
    const t = this.now;
    const P = this.P;
    const { x, z } = this.c;
    // 비스듬히 선 몸이 물을 가르는 자리
    if (Math.abs(P.rear) > 0.12) {
      const r = P.rear > 0 ? 2.1 : 3.9;
      for (let i = 0; i < 2; i++) M.put(MARK.ripple, x, z, { r: r + i * 0.5, w: 1.3, k: 0.86 + 0.06 * sin(t * 3 + i), a: 0.8 - i * 0.3, c: C.foam, s: i + 0.2 });
    }
    const G = this.gulp;
    if (G) {
      M.put(MARK.glow, G.x, G.z, { r: 3.2, a: 0.55, c: C.shade });
      for (let i = 0; i < 4; i++) {
        const k = 1 - ((t * 0.9 + i / 4) % 1);
        M.put(MARK.ripple, G.x, G.z, { r: 2 + k * 8, w: 0.9, k: 0.6, a: 0.55 * sin(k * Math.PI), c: C.foam, s: i * 0.3 });
      }
    }
    if (this.shade) M.put(MARK.glow, this.shade.x, this.shade.z, { r: this.shade.r, a: this.shade.a, c: C.shade });
  }

  // 물이 고요한 동안 미리 물러나, 뛰어넘는 온몸이 들어올 하늘을 비워 둔다
  camera() {
    const o = super.camera();
    return this.state === 'friend' && this.t > 1.1 && this.t < 5.5 ? { ...o, zoom: mix(1.95, 2.3, this.g.view.k), zoomRate: 2.6 } : o;
  }

  reach() {
    return [1.9, 2.05];
  }

  labelAt() {
    return { x: this.c.x + sin(this.yaw) * 4, y: 6.6, z: this.c.z + cos(this.yaw) * 4 };
  }

  frame() {
    const { x, z } = this.c;
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    if (this.state === 'friend') return this.leapFrame();
    if (this.state === 'weak') return this.kind === 'stand' ? [[x, z, 3.4, 3.6]] : [[x, z, 3, 5]];
    return [[x + s * 6, z + c * 6, 2, 2], [x - s * 6.4, z - c * 6.4, 1.5 + this.P.tail * 2.5, 1.6]];
  }

  // ── 친구가 되는 장면: 잠수 → 고요 → 배를 뛰어넘는다 → 아기 고래와 나란히 떠오른다 ──
  // 잠수하고 뛰는 동안은 이쪽이 자리를 정한다(true). 다시 떠오르면 보통 자세로 돌아간다
  leap(dt) {
    const T = this.t;
    const S = this.S;
    const b = S.boat;
    const A = 2.7;
    const B = 5.3;
    if (!this.at) {
      this.at = { x: b.x, z: b.z };
      // 가로 화면은 비스듬히 가로질러, 세로 화면은 위에서 아래로 넘는다
      this.way = DOWN + (wrap(this.yaw - DOWN) < 0 ? -1 : 1) * mix(1.0, 0.42, this.g.view.k);
      S.sound.whale(70, 170, 1);
    }
    if (T < A) {
      const k = ease(dt, 2.2);
      this.at.x += (b.x - this.at.x) * k;
      this.at.z += (b.z - this.at.z) * k;
    }
    const { x, z } = this.at;
    const s = sin(this.way);
    const c = cos(this.way);
    if (T < 1.5) {
      this.shade = null;
      this.feel('happy');
      const P = this.P;
      const e = ease(dt, 6);
      const W = { tail: 0.9, mouth: 0.1, chin: 0, spout: 0, breath: 0, arch: 0.5, fin: 0.2, rear: track(T, [[0.3, 0], [1.2, 0.7]]), y: track(T, [[0.3, 0], [1.4, -11]]), back: 0 };
      for (const q in P) P[q] += (W[q] - P[q]) * e;
      this.root.position.set(this.c.x, P.y, this.c.z);
      this.root.rotation.set(P.rear, this.yaw, 0);
      this.art.setPose(P);
      this.art.foam.visible = false;
      if (this.once(0.9)) this.burst(this.c.x, this.c.z, 1.5);
      return true;
    }
    if (T < A) {
      // 배 밑으로 큰 그림자가 온다
      const k = (T - 1.5) / (A - 1.5);
      this.root.visible = false;
      this.shade = { x: x - s * 13 * (1 - k * 0.2), z: z - c * 13 * (1 - k * 0.2), r: 4.5 + k, a: 0.55 * smooth(0, 0.4, k) };
      if (this.once(1.7)) S.say('어? 어디로 갔을까요', 1.4);
      if (this.once(1.9)) S.sound.rumble(1);
      return true;
    }
    if (T < B) {
      const u = (T - A) / (B - A);
      const L = 25;
      const along = (u - 0.5) * L;
      const high = 12.6;
      const y = -5.2 + high * 4 * u * (1 - u);
      const up = ((high * 4 * (1 - 2 * u)) / L) * 0.82;
      if (this.once(A)) {
        this.burst(x - s * 9, z - c * 9, 2);
        S.sound.whale(110, 190, 1.8);
        S.v.cut();
        if (!this.g.reduceMotion) S.slowmo = 2.6;
      }
      this.feel('happy');
      this.root.position.set(x + s * along, y, z + c * along);
      this.root.rotation.set(-Math.atan(up), this.way, 0);
      this.art.setPose({ tail: 0.35 - 0.3 * u, mouth: 0.25, arch: 0.75, fin: 0.8, spout: 0, breath: 0, chin: 0 });
      this.art.foam.visible = false;
      this.shade = { x: x + s * along, z: z + c * along, r: 6.5, a: 0.5 };
      if (rnd() < 0.6) S.kit.drops.add(x + s * (along - 4) + spread(-2, 2), y + spread(-1, 1), z + c * (along - 4) + spread(-2, 2), spread(-1, 1), 0, spread(-1, 1), spread(0.08, 0.2), 1.1);
      return true;
    }
    if (this.once(B)) {
      this.burst(x + s * 11, z + c * 11, 2.6);
      this.g.buzz(40);
      this.shade = null;
      // 배 앞쪽에 나란히 떠오른다
      this.c.x = b.x - sin(DOWN) * 9.4;
      this.c.z = b.z - cos(DOWN) * 9.4;
      this.yaw = this.aim = DOWN + (wrap(this.way - DOWN) < 0 ? 1 : -1) * 0.95;
      Object.assign(this.P, { y: -8, rear: 0, back: 0 });
      this.babyAt = { x: b.x + cos(DOWN) * 4.6 * (wrap(this.yaw - DOWN) < 0 ? 1 : -1), z: b.z - sin(DOWN) * 4.6 * (wrap(this.yaw - DOWN) < 0 ? 1 : -1) };
    }
    const P = this.P;
    const q = T - B;
    P.y = track(q, [[0.2, -8], [1.2, 0.5], [1.7, 0]]);
    if (this.once(B + 0.9)) this.burst(this.c.x, this.c.z, 1.2);
    if (this.once(B + 1.1)) S.say('대왕 고래는 아기였어요!', 2.6);
    this.kid(dt, q);
    return false;
  }

  // 아기(3단계의 대왕 고래)가 곁에서 폴짝 뛴다
  kid(dt, q) {
    const B = this.baby;
    const A = this.babyAt;
    if (!A) return;
    const hop = (q - 0.9) % 1.5;
    const u = clamp(hop / 0.9, 0, 1);
    const y = q < 0.9 ? -2 : -0.35 + 2.4 * 4 * u * (1 - u) * (u < 1 ? 1 : 0);
    if (q > 0.9 && hop - dt < 0) {
      this.S.fx.splash(A.x, A.z, 1.3);
      this.S.sound.whale(130, 300, 0.4);
    }
    B.root.visible = q > 0.8;
    B.root.position.set(A.x, y + seaHeight(A.x, A.z) * 0.5, A.z);
    B.root.rotation.set(-0.55 * cos(u * Math.PI) * (u < 1 ? 1 : 0), this.yaw + 0.5, 0, 'YXZ');
    B.tail.rotation.x = 0.35 * sin(this.now * 9);
  }

  leapFrame() {
    if (this.t < 1.1) return [[this.c.x, this.c.z, 1.5, 6]];
    const at = this.at || this.c; // 그림이 아직 자리를 정하지 않았으면(그리지 않는 판) 거인의 자리
    if (this.t < 5.5) return [[at.x, at.z, 9, 4]];
    const s = sin(this.yaw);
    const c = cos(this.yaw);
    return [[this.c.x + s * 6, this.c.z + c * 6, 2, 2], [this.c.x - s * 5.5, this.c.z - c * 5.5, 2, 1.5], [(this.babyAt || at).x, (this.babyAt || at).z, 1.5, 2]];
  }

  dispose() {
    super.dispose();
    this.baby.root.visible = false;
  }

  // ── 일어난 일 ──
  on_state(s) {
    const S = this.S;
    if (s === 'enter') {
      S.say(this.hearts ? '달님이가 또 왔어요!' : '달님이가 놀러 왔어요!', 2.6);
      S.ring(this.c.x, this.c.z, 7, 1.5);
    } else if (s === 'bye') S.say('재밌었어요 · 또 놀아요', 2.4);
    else if (s === 'stay') this.S.say('엄마 고래와 친구가 됐어요!', 3);
    if (s === 'bye' || s === 'leave') S.sound.whale(-50, 180, 1.2);
  }

  on_attack(name) {
    const S = this.S;
    if (name === 'sigh') S.teach('sigh', '물결은 빈틈으로 지나가요', 2.4);
    else if (name === 'tail') S.teach('tail', '꼬리가 와요 · 옆으로 비켜요', 2.4);
    else S.teach('yawn', '하품이에요 · 멀리 가요', 2.4);
    S.sound.whale(name === 'yawn' ? 90 : 40, name === 'tail' ? 130 : 110, name === 'yawn' ? 1.8 : 1);
  }

  on_sigh() {
    this.S.sound.noise({ dur: 1, gain: 0.16, freq: 500, to: 1600, q: 0.7, attack: 0.15 });
    this.burst(this.c.x + sin(this.yaw) * 3, this.c.z + cos(this.yaw) * 3, 0.8);
  }

  on_slap(p) {
    this.burst(p.x, p.z, 2);
    this.S.freeze(0.05);
    for (const k of [0.6, 1, 1.5]) this.S.ring(p.x, p.z, 4 * k, 0.7 + k * 0.3);
  }

  on_sneeze(M) {
    this.S.sound.whale(260, 240, 0.35);
    this.burst(M.x, M.z, 1.6);
    this.S.pop(M.x, 4.4, M.z, '<span>에취!</span>', 't1', 1.2);
  }

  on_chomp(M) {
    this.S.fx.splash(M.x, M.z, 1.5);
    this.S.sound.tone({ freq: 120, dur: 0.12, gain: 0.2, slide: -40 });
  }

  on_weak(d) {
    super.on_weak(d);
    if (d.kind === 'stand') {
      this.burst(this.c.x, this.c.z, 1.6);
      this.S.teach('stand', '물구나무를 섰어요!', 1.8);
    }
  }

  // 얼음이 튀며 녹는다
  win() {
    super.win();
    const S = this.S;
    this.iceOff = this.hearts;
    if (this.g.ui.headless) return;
    const D = S.kit.drops;
    for (const i of this.hearts === 1 ? [2] : [0, 1]) {
      const p = _w.copy(this.art.spots.ice[i]).applyMatrix4(this.root.matrixWorld);
      for (let k = 0; k < 16; k++) {
        const a = rnd() * TAU;
        const v = spread(2, 5);
        D.add(p.x, Math.max(0.6, p.y), p.z, sin(a) * v, spread(3, 7), cos(a) * v, spread(0.14, 0.34), 1.1, k % 3 ? '#a8ecff' : '#ffffff');
      }
    }
    S.sound.crack();
    S.sound.whale(140, 200, 0.7);
    S.pop(this.c.x, 5, this.c.z, `<span>${this.hearts < this.need ? '얼음이 녹았어요!' : '얼음이 다 녹았어요!'}</span>`, 't1', 1.5);
  }
}

// ───────────── 먹돌이 ─────────────
const REACH = 7.4; // 다리 끝이 닿는 거리
class OctoFight extends staged(Octo) {
  static prepare(S) {
    prepare(S, 'octo');
  }

  constructor(S, key) {
    super(S, key);
    this.H = { y: -9, squash: 1, tilt: 0, lean: 0, turn: DOWN };
    this.crowned = true;
    setCrown(this.g, true);
    this.hold(true);
  }

  // 왕관을 머리에 쓴다(false면 감춘다)
  hold(on) {
    const c = this.art.crown;
    this.art.crownSlot.add(c);
    c.position.set(0, 0, 0);
    c.quaternion.identity();
    c.scale.setScalar(1);
    c.visible = on;
  }

  paint(dt) {
    const A = this.art;
    const p = A.poses;
    const S = this.state;
    const T = this.t;
    const t = this.now;
    const b = this.S.boat;
    const look = clamp(wrap(Math.atan2(b.x - this.c.x, b.z - this.c.z) - DOWN), -1.1, 1.1);
    const H = { y: 0, squash: 1, tilt: -0.16, lean: 0, turn: DOWN + look * 0.42 };
    this.root.position.set(this.c.x, 0, this.c.z);
    let mood = 'open';
    if (S === 'enter') {
      H.y = track(T, [[0.5, -9], [1.7, 0.6], [2.2, 0]]);
      p.rest(-1, 4);
      // 물에 비친 제 모습을 본다
      if (T > 1.9) Object.assign(H, { tilt: -0.05, lean: 0.16 * sin(t * 5) });
      mood = 'happy';
    } else if (S === 'attack') mood = this.press(H);
    else if (S === 'weak') mood = this.dizzy(H);
    else if (S === 'heart') {
      p.dance(t);
      mood = 'happy';
      H.squash = 1 + 0.09 * sin(t * 11);
    } else if (S === 'friend') mood = this.finale(H);
    else {
      // 배웅
      p.rest(-1, 4);
      p.wave(1, t);
      mood = 'happy';
      H.lean = 0.12 * sin(t * 4);
      if (S === 'leave') H.y = track(T, [[1.2, 0], [3.2, -9.5]]);
    }
    if (this.lickT > 0) {
      this.lickT -= dt;
      H.squash += 0.1;
    }
    const e = ease(dt, 7);
    for (const k in H) this.H[k] += (H[k] - this.H[k]) * e;
    A.setHead(this.H);
    this.root.position.y = S === 'leave' ? Math.min(0, H.y * 0.5) : 0;
    this.feel(mood);
  }

  // 다리 하나를 든 만큼(예고)·내려친 만큼으로 자세를 정한다
  limb(q, glow = 0) {
    const N = this.N.slam;
    const k = q.hit ? 1 + Math.min(1, (q.late = (q.late || 0) + this.dt) / 0.7) * (this.state === 'weak' ? 1 : 0) : 0.6 * smooth(0, 0.8, q.t / N.tell) + 0.4 * smooth(0.84, 1, q.t / N.tell);
    this.art.poses.slam(q.i, sin(q.a) * REACH, cos(q.a) * REACH, k, glow);
  }

  press(H) {
    const p = this.art.poses;
    p.rest(-1, 4);
    let raised = 0;
    for (const q of this.slams) {
      if (q.t < 0) continue;
      this.limb(q);
      if (!q.hit) raised = 1;
    }
    if (raised) H.squash = 1.07;
    const B = this.blobs;
    if (B) {
      const k = B[0].k;
      H.squash = track(k, [[0, 1], [0.34, 0.76], [0.42, 1.18], [0.7, 1]]);
      H.tilt = track(k, [[0, -0.16], [0.3, -0.34], [0.42, 0.2], [0.7, -0.16]]);
      if (k >= 0.38 && !this.spat) {
        this.spat = true;
        this.spit(B, (1 - k) * B[0].dur);
      }
      return 'focus';
    }
    this.spat = false;
    return raised ? 'focus' : 'open';
  }

  // 볼에 머금은 먹물이 세 덩이로 날아간다
  spit(list, sec) {
    const D = this.S.kit.drops;
    const f = this.H.turn;
    const x = this.c.x + sin(f) * 2.4;
    const z = this.c.z + cos(f) * 2.4;
    for (const q of list) {
      for (let i = 0; i < 7; i++) D.add(x, 1.8, z, (q.x - x) / sec + spread(-0.6, 0.6), 13 * 0.5 * sec - 1.8 / sec + spread(-0.4, 0.4), (q.z - z) / sec + spread(-0.6, 0.6), i ? spread(0.12, 0.22) : 0.42, sec, '#2a1a4a');
    }
    this.S.sound.bloop(3, 160);
  }

  // 어질어질: 뻗은 다리는 뒤집혀 빛나고, 나머지는 축 늘어진다. 셋째에는 다리 하나가 시곗바늘처럼 돈다
  dizzy(H) {
    const p = this.art.poses;
    const t = this.now;
    if (this.kind === 'arm') {
      p.flop(5);
      this.limb(this.arm, 0.75 + 0.25 * sin(t * 6));
      Object.assign(H, { squash: 0.93 + 0.03 * sin(t * 4), lean: 0.16 * sin(t * 2.6) });
      return 'dizzy';
    }
    const h = this.hand;
    p.rest(-1, 3);
    if (!h) return 'happy'; // 틈이 난 첫 프레임: 다리는 다음 프레임부터 돈다
    const a = h.a;
    const out = smooth(0, 1, h.k);
    const drag = h.side * 0.24;
    this.art.arm(0, {
      base: _v.set(sin(a) * 1.5, -0.3, cos(a) * 1.5).clone(),
      mid: new THREE.Vector3(sin(a - drag * 0.4) * 3.9, mix(3.2, 0.75, out), cos(a - drag * 0.4) * 3.9),
      tip: new THREE.Vector3(sin(a - drag) * 7, mix(6, 0.3, out), cos(a - drag) * 7),
      curl: 0.25,
      roll: 0,
      life: 0.3,
      glow: 0,
      ease: 0,
    });
    Object.assign(H, { turn: DOWN + 0.5 * sin(h.turn), lean: 0.14 * sin(t * 3.2), squash: 1 + 0.04 * sin(t * 6.4) });
    return 'happy';
  }

  // ── 친구가 되는 장면: 춤 → 왕관을 벗어 던져 준다 → 여덟 다리와 손뼉 ──
  finale(H) {
    const T = this.t;
    const A = this.art;
    const p = A.poses;
    const S = this.S;
    const b = S.boat;
    const t = this.now;
    if (T < 1.3) {
      p.dance(t);
      return 'happy';
    }
    if (T < 4.2) {
      // 앞다리 하나가 왕관을 집어 높이 던진다
      p.rest(-1, 5);
      const slot = _v.copy(A.crownSlot.position);
      const k = track(T, [[1.3, 0], [2, 1], [2.25, 1], [2.6, 0]]);
      p.reach(6, slot.x + 0.3, slot.y + 0.5 + track(T, [[2, 0], [2.3, 1.8]]), slot.z + 0.5, k, 12);
      H.tilt = track(T, [[1.9, -0.16], [2.2, -0.36], [2.5, -0.1]]);
      if (this.once(1.4)) S.say('어? 왕관을 벗어요', 1.6);
      if (this.once(2.2)) {
        const c = A.crown;
        A.crownSlot.localToWorld(this.fly = c.position.clone());
        this.g.scene.add(c);
        this.crowned = false;
        S.sound.near();
      }
      if (T > 2.2) this.toss((T - 2.2) / 1.45);
      return 'happy';
    }
    // 배 둘레에 다리 여덟이 솟아 손뼉을 친다
    p.dance(t * 0.8, 6);
    const k = track(T, [[4.3, 0], [4.9, 1], [6.1, 1], [6.8, 0]]);
    if (k > 0) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.4;
        const x = b.x + sin(a) * 2.5 - this.c.x;
        const z = b.z + cos(a) * 2.5 - this.c.z;
        const base = new THREE.Vector3(x + sin(a) * 1.7, -1.2, z + cos(a) * 1.7);
        const lean = 0.35 * Math.max(0, sin(T * 9 + i * 0.4));
        A.arm(i, {
          base,
          mid: new THREE.Vector3(x + sin(a) * 1.5, mix(-1, 1.9, k), z + cos(a) * 1.5),
          tip: new THREE.Vector3(x + sin(a) * (0.5 - lean), mix(-1.4, 3.1, k), z + cos(a) * (0.5 - lean)),
          curl: 0.5,
          roll: 0,
          life: 0.2,
          glow: 0,
          ease: 9,
        });
      }
      if (this.once(5)) {
        for (let i = 0; i < 8; i++) S.fx.splash(b.x + sin((i / 8) * TAU + 0.4) * 3.6, b.z + cos((i / 8) * TAU + 0.4) * 3.6, 0.9);
        S.sound.gift();
        this.g.buzz(30);
        S.puff(b.x, 2.6, b.z, 10, 0.9);
      }
    }
    if (this.once(6.2)) S.say('먹돌이와 친구가 됐어요!', 3);
    return 'happy';
  }

  // 왕관이 빙글 돌며 사람 머리로 날아간다
  toss(k) {
    const c = this.art.crown;
    if (!c.visible) return;
    const to = crownSpot(this.g, _w);
    if (k >= 1) {
      c.visible = false;
      setCrown(this.g, false);
      const p = this.S.boat;
      this.S.sound.bell();
      this.S.lightRing(p.x, p.z, 5, '#ffd257');
      this.S.kit.drops.crown(p.x, p.z, 14, 2.4, 6, 0.13, '#ffd257');
      this.S.freeze(0.08, 0.05);
      this.S.say('먹돌이가 왕관을 돌려줬어요!', 2.6);
      this.hold(false);
      return;
    }
    const f = this.fly;
    c.position.set(mix(f.x, to.x, k), mix(f.y, to.y, k) + 2.4 * 4 * k * (1 - k), mix(f.z, to.z, k));
    c.rotation.set(k * TAU, k * 9, 0);
    // 가까워질수록 사람에게 맞는 크기로 줄어든다
    c.scale.setScalar(mix(1, 0.5, smooth(0.4, 1, k)));
    if (rnd() < 0.7) this.S.kit.drops.add(c.position.x, c.position.y, c.position.z, spread(-0.6, 0.6), 0.4, spread(-0.6, 0.6), 0.09, 0.7, '#ffd257', 2);
  }

  marks(M) {
    super.marks(M);
    const t = this.now;
    for (const p of this.puddles) {
      const k = track(p.t, [[0, 0.2], [0.25, 1], [4.8, 1], [6, 0.35]]);
      M.put(MARK.ink, p.x, p.z, { r: p.r, hx: p.r * 1.5, hz: p.r * 1.5, k, a: Math.min(1, (6 - p.t) * 1.5), c: C.ink, s: p.x * 0.37 });
    }
    if (this.hand) {
      // 도는 다리가 끌고 가는 물결
      const h = this.hand;
      for (const r of [3.6, 5.2, 6.8]) M.put(MARK.ripple, this.c.x + sin(h.a - h.side * 0.2) * r, this.c.z + cos(h.a - h.side * 0.2) * r, { r: 1.3, w: 0.8, k: 0.7 + 0.1 * sin(t * 9 + r), a: 0.6, c: C.foam, s: r });
    }
    if (this.state === 'enter' && this.t < 1.2) M.put(MARK.glow, this.c.x, this.c.z, { r: 3 + this.t * 3, a: 0.6, c: C.shade });
  }

  labelAt() {
    return { x: this.c.x, y: 9.6, z: this.c.z };
  }

  frame() {
    const { x, z } = this.c;
    const list = [[x, z, 6.4, 3.4]];
    if (this.spot) list.push([this.spot.x, this.spot.z, 0, this.spot.r + 2]);
    for (const q of this.slams) if (q.t > 0 && !q.hit) list.push([x + sin(q.a) * 6, z + cos(q.a) * 6, 0, 1]);
    return list;
  }

  reach() {
    return [1.7, 2.15];
  }

  dispose() {
    super.dispose();
    this.hold(true);
  }

  on_state(s) {
    const S = this.S;
    if (s === 'enter') {
      S.say(this.hearts ? '먹돌이가 또 놀자고 해요' : '왕관이 마음에 드나 봐요', 2.8);
      S.sound.bloop(4, 150);
      S.ring(this.c.x, this.c.z, 7, 1.4);
    } else if (s === 'bye') S.say('재밌었어요 · 또 놀아요', 2.4);
    if (s === 'heart') S.sound.bloop(5, 260);
    // 왕관이 날아오는 사이에 돌아가면 그 자리에 걸려 남지 않게 문어에게 되돌린다(캠프에 닿으면 왕관은 플레이어의 것이다)
    if (s === 'leave' && this.art.crown.parent === this.g.scene) this.hold(true);
  }

  on_attack(name) {
    const S = this.S;
    if (name === 'ink') S.teach('ink', '먹물 웅덩이는 돌아서 가요', 2.4);
    else S.teach('arm', '다리가 와요 · 옆으로 비켜요', 2.4);
    S.sound.bloop(2, 190);
  }

  on_smack(q) {
    for (const r of [3, 5.2, 7.2]) {
      const x = this.c.x + sin(q.a) * r;
      const z = this.c.z + cos(q.a) * r;
      this.S.kit.drops.crown(x, z, 9, 2.6, 5, 0.15);
      this.S.ring(x, z, 1.8, 0.7);
    }
    this.S.sound.slam(0.9);
    this.S.jolt(0.3);
  }

  on_splat(list) {
    for (const q of list) this.S.kit.drops.crown(q.x, q.z, 12, 2.2, 3.4, 0.16, '#2a1a4a');
    this.S.sound.noise({ dur: 0.3, gain: 0.12, freq: 420, to: 180, q: 1 });
  }

  on_inked() {
    this.S.sound.bloop(1, 120);
    this.S.teach('inked', '먹물에서는 줄이 녹아요', 2.2);
  }

  on_weak(d) {
    super.on_weak(d);
    if (d.kind === 'spin') this.S.say('다리보다 앞서 한 바퀴!', 2.6);
  }

  on_shoved() {
    this.S.sound.near();
    this.S.fx.splash(this.S.boat.x, this.S.boat.z, 0.8);
  }
}

// ───────────── 은비 ─────────────
const LINE = new Float32Array(RIBBON_POINTS * 3);
class RibbonFight extends staged(Ribbon) {
  static prepare(S) {
    prepare(S, 'ribbon');
  }

  constructor(S, key) {
    super(S, key);
    this.pts = new Float32Array(RIBBON_POINTS * 3);
    this.from = new Float32Array(RIBBON_POINTS * 3);
    this.blend = 0;
    this.up = 0;
    this.curtain = new Curtain(this.g.scene);
  }

  // 지나온 길(trail)을 몸의 점으로 고르게 옮긴다
  trace(out) {
    const T = this.trail;
    for (let i = 0; i < RIBBON_POINTS; i++) {
      const s = (i / (RIBBON_POINTS - 1)) * (T.length - 1);
      const j = Math.min(T.length - 2, Math.floor(s));
      const f = s - j;
      const a = T[j];
      const b = T[j + 1];
      out[i * 3] = mix(a.x, b.x, f);
      out[i * 3 + 1] = mix(a.y, b.y, f);
      out[i * 3 + 2] = mix(a.z, b.z, f);
    }
  }

  // 몸의 꼴을 바꾼다: 지금 꼴에서 스르르 넘어간다
  shift() {
    this.from.set(this.pts);
    this.blend = 1;
  }

  paint(dt) {
    const A = this.art;
    const t = this.now;
    this.root.position.set(0, 0, 0);
    if (this.body !== this.was) {
      if (this.was) this.shift();
      this.was = this.body;
    }
    const S = this.spot || this.won;
    if (this.state === 'friend') this.soar(dt);
    else if (this.body === 'swim' || !S) this.trace(this.pts);
    else {
      const wig = 0.12 * sin(t * 5);
      const L = ribbonLine(this.body, { x: S.x, y: this.body === 'curl' ? 0.35 : 0.3 + 0.1 * sin(t * 3), z: S.z, dir: DOWN + wig, r: this.body === 'curl' ? 2.3 : 1.9 });
      this.pts.set(L);
    }
    if (this.blend > 0) {
      this.blend = Math.max(0, this.blend - dt * 1.9);
      const k = smooth(0, 1, this.blend);
      for (let i = 0; i < this.pts.length; i++) this.pts[i] += (this.from[i] - this.pts[i]) * k;
    }
    LINE.set(this.pts);
    A.setPath(LINE, RIBBON_POINTS);
    const hot = this.state === 'weak' || this.state === 'heart' || this.state === 'friend';
    A.glow += ((hot ? 1.3 : this.act ? 0.95 : 0.5) - A.glow) * ease(dt, 5);
    A.crest += ((this.body === 'swim' ? 1 : 0.35) - A.crest) * ease(dt, 6);
    A.life = this.body === 'swim' ? 1 : 0.25;
    if (this.state === 'weak') this.feel(this.kind === 'chase' && this.body === 'swim' ? 'happy' : this.body === 'curl' ? 'sleepy' : 'dizzy');
    else if (this.state === 'attack') this.feel(this.act ? 'focus' : 'open');
    else this.feel('happy');
    if (this.state === 'enter') this.measure();
    this.curtain.update(dt, t);
    if (this.state === 'leave') for (let i = 0; i < 3; i++) this.sink(dt);
  }

  // 배 밑을 지나가며 길이를 잰다: 10m… 20m… 40m!
  measure() {
    const b = this.S.boat;
    const steps = [[1.0, '10m…'], [1.6, '20m…'], [2.3, '40m!']];
    for (const [sec, text] of steps) if (this.once(sec)) {
      this.S.pop(b.x, 2.6, b.z, `<span>${text}</span>`, sec > 2 ? 't2' : 't1', 0.9);
      this.S.sound.glass(sec > 2 ? 5 : 2);
    }
  }

  sink(dt) {
    const H = this.head;
    this.lead(H.x + sin(H.h) * 7 * (dt / 3), H.y + ((this.t < 1.2 ? 0.2 : -3) - H.y) * Math.min(1, dt), H.z + cos(H.h) * 7 * (dt / 3));
  }

  // ── 친구가 되는 장면: 배 둘레를 돌다 → 물속으로 → 배를 안고 하늘로 → 꼬리 뒤로 오로라가 펼쳐진다 → 살며시 내려온다 ──
  soar(dt) {
    const T = this.t;
    const S = this.S;
    const b = S.boat;
    if (this.ang === undefined) {
      this.shift();
      this.ang = Math.atan2(this.head.x - b.x, this.head.z - b.z);
    }
    this.up = track(T, [[2, 0], [2.7, 0.5], [5.2, 8.5], [7, 8.8], [9.1, 0]]);
    // 몸은 배 밑에서 감아 오르는 나선: 머리가 뱃머리 앞에서 하늘을 본다
    const rise = smooth(1.7, 3.2, T);
    this.ang += dt * mix(2.2, 1.5, rise);
    for (let i = 0; i < RIBBON_POINTS; i++) {
      const v = i / (RIBBON_POINTS - 1);
      const a = this.ang - v * mix(4.6, 7.4, rise);
      const r = mix(4.2, 1.9 + v * 2.6, rise);
      const dive = -2.6 * smooth(1.1, 1.8, T) * (1 - rise);
      const y = mix(0.3 + dive, Math.max(-3, this.up + 0.35 - 0.7 * smooth(0, 0.12, v) - v * 10.5), rise);
      this.pts[i * 3] = b.x + sin(a) * r;
      this.pts[i * 3 + 1] = y;
      this.pts[i * 3 + 2] = b.z + cos(a) * r;
    }
    if (this.once(1.5)) S.say('어? 물이 부풀어요', 1.6);
    if (this.once(1.6)) S.sound.rumble(1.4);
    if (this.once(2.4)) {
      this.burst(b.x, b.z, 1.6);
      S.sound.glass(6);
      this.g.mood.lightAurora(true, 3.6);
    }
    if (this.up > 0.4) S.v.cut();
    if (T > 2.6 && T < 8.4) {
      const j = (RIBBON_POINTS - 1) * 3;
      this.curtain.add(this.pts[j], Math.max(0.4, this.pts[j + 1] + 1.4), this.pts[j + 2]);
      if (rnd() < 0.7) S.kit.drops.add(b.x + spread(-3, 3), this.up * rnd(), b.z + spread(-3, 3), 0, spread(1, 2.4), 0, spread(0.05, 0.11), 1.3, rnd() < 0.5 ? '#9affd8' : '#d8b8ff', -0.6);
    }
    if (this.once(4)) S.say('은비가 오로라를 데려왔어요!', 3);
    if (this.once(7.4)) S.say('은비와 친구가 됐어요!', 2.6);
    if (this.once(9.05)) S.fx.splash(b.x, b.z, 1.8);
    if (T > 9) {
      // 장면이 끝나면 몸을 길로 돌려준다
      this.lay(this.pts[0], 0.2, this.pts[2], this.ang + Math.PI / 2);
    }
  }

  lift(x, z) {
    return this.state === 'friend' ? this.up : super.lift(x, z);
  }

  camera() {
    const o = super.camera();
    // 떠오르는 배를 따라 화면도 올라가되, 멀어지는 바다가 보이게 조금 덜 따라간다
    if (this.state === 'friend') Object.assign(o, { y: 0.3 + this.up * 0.72, zoom: mix(1.4, 1.62, this.g.view.k), rate: 5, x: this.S.boat.x, z: this.S.boat.z });
    return o;
  }

  marks(M) {
    super.marks(M);
    // 물속을 지나는 몸은 은빛 줄로 비친다
    const P = this.pts;
    for (let i = 0; i < RIBBON_POINTS; i += 5) {
      const y = P[i * 3 + 1];
      if (y > -0.15) continue;
      M.put(MARK.glow, P[i * 3], P[i * 3 + 2], { r: 1.25, a: 0.62 * clamp(1 + (y + 0.6) / 3.2, 0, 1), c: C.silver });
    }
    if (this.up <= 0.05) return;
    // 부풀어 오른 물의 빛과, 떠오른 배의 그림자
    const b = this.S.boat;
    M.put(MARK.glow, b.x, b.z, { r: 5, a: 0.5 * smooth(0, 0.6, this.up) * (1 - smooth(3, 7, this.up)), c: C.silver });
    M.put(MARK.glow, b.x, b.z, { r: 2.6 + this.up * 0.16, a: 0.8 * smooth(0.6, 2.4, this.up), c: C.shade });
  }

  labelAt() {
    return { x: this.head.x, y: 2.6, z: this.head.z };
  }

  frame() {
    if (this.spot) return [[this.spot.x, this.spot.z, 0.8, this.spot.r + 2.4]];
    const H = this.head;
    // 길을 스칠 때는 화면을 흔들지 않는다: 배 둘레를 넓게 잡고 기다린다
    if (this.act) return [[this.S.boat.x, this.S.boat.z, 0, 8.5]];
    return [[H.x, H.z, 0.5, 1.5]];
  }

  dispose() {
    super.dispose();
    this.curtain.dispose();
  }

  on_state(s) {
    const S = this.S;
    if (s === 'enter') {
      S.say(this.hearts ? '은비가 또 놀러 왔어요' : '배 밑으로 뭔가 지나가요', 2.6);
      S.sound.glass(4);
    } else if (s === 'bye') S.say('재밌었어요 · 또 놀아요', 2.4);
    if (s === 'heart') S.sound.glass(8);
  }

  on_attack(name) {
    const S = this.S;
    if (name === 'skip') S.teach('skip', '튀어 오를 때 밑은 비어요', 2.4);
    else S.teach('wrap', '열린 쪽으로 빠져나가요', 2.4);
    S.sound.glass(3);
  }

  on_touch(p) {
    this.S.fx.splash(p.x, p.z, 1.1);
    this.S.sound.rise(0.1);
  }

  on_skip() {
    this.S.sound.noise({ dur: 1.1, gain: 0.13, freq: 900, to: 2600, q: 0.8, attack: 0.2 });
  }

  on_under() {
    this.S.pop(this.S.boat.x, 3.8, this.S.boat.z, '<span>밑으로 쏙!</span>', 't1', 1);
  }

  on_slipped() {
    this.S.sound.near();
    this.S.teach('slip', '은비가 엉켜 버렸어요', 2);
  }

  on_hug(o) {
    this.S.puff(o.x, 2, o.z, 4, 0.7);
  }

  on_weak(d) {
    super.on_weak(d);
    if (d.kind === 'chase') this.S.say('꼬리잡기! 빙글 돌아요', 2.8);
  }

  on_tag() {
    this.S.pop(this.S.boat.x, 3.2, this.S.boat.z, '<span>잡았다!</span>', 't0', 0.9);
    this.S.sound.glass(2);
    this.S.fx.splash(this.S.boat.x, this.S.boat.z, 0.8);
  }

  on_curl() {
    this.S.say('숨차서 쉬고 있어요', 2);
  }
}

// 바다가 부르는 이름 → 배역
export const CAST = { whale: WhaleFight, octo: OctoFight, ribbon: RibbonFight, reveal: IslandScene, theft: TheftScene };
