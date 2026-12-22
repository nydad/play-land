// 「개장의 밤」. 세 친구가 다 모인 밤, 참치랜드가 문을 연다(약 80초, 바다 놀이 빼고).
//
//   불이 꺼진다 → 손님들의 불빛 → 세 친구의 대답 → 은비가 태우러 온다 → 바다(host.sea) → 달님이가 떠올라
//   깜깜한 온 땅 위를 난다. 하늘에 뜬 글자 참·치·랜·드를 하나 만날 때마다 땅 한 쪽이 밝아진다 → 간판과 온 땅의 불, 놀이기구 셋, 불꽃
//
//   const night = new GrandNight(park, host)
//     host.sea(onDone)  바다 놀이(항해 엔진). 플레이어는 캠프 앞바다(SEA)에 떠 있다. 스스로 조종을 잡고, 끝나면 조종을 놓고 onDone()을 부른다.
//                       못 떠나면 false를, 도중에 접을 수 있으면 접는 함수를 돌려준다. 없으면 바로 하늘로 간다
//     host.photo()      온 땅이 다 밝아진 순간(완성 카드에 넣을 사진)
//   night.start(onDone) 시작했으면 true. 끝나면(건너뛰어도) onDone()을 꼭 한 번 부른다
//   night.skip()        다음 큰 장면으로: 불꽃 앞이면 불꽃으로, 불꽃 중이면 끝으로
//   night.settle()      이미 문을 연 판을 불러왔을 때
//
// 실패가 없다. 시간은 게임 시계(dt)로만 흘러 메뉴를 열면 같이 멈춘다. 저장은 하지 않는다: 도중에 새로 고치면 부르는 쪽이 다시 시작하거나 settle한다.
import * as THREE from 'three';
import { DECK_Y } from './config.js';
import { aside, quiet } from './fx.js';
import { seaHeight } from './render/sea.js';
import { FIRE, SkyFire } from './render/skyfire.js';
import { TunaBatch } from './art/tuna.js';
import { Path } from './track.js';
import { BULB, LETTERS, PARK, kitMesh, letterKit } from './art/park.js';
import { FOG, RailRide, Sequence, portrait, put } from './rides.js';

const DEG = Math.PI / 180;
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const { clamp, lerp } = THREE.MathUtils;
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-dt * rate));
const smooth = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

// 불이 꺼진 땅의 어두움
const DARK = 0.95;
// 글자마다 밝히는 땅 [x, z, 반경]: 왕국 섬, 캠프, 시장과 항구, 놀이동산
const QUARTER = [[-31, -1.5, 17], [-3, 3.5, 17], [20, -6, 19], [3, 27, 25]];
// 글자를 만날 때의 화음
const CHORD = [[261.63, 329.63], [349.23, 440], [392, 493.88], [523.25, 659.25, 783.99]];
const STICKS = 64;
// 글자판 가운데의 높이(art/park.js letterKit)
const SIGN_Y = 3.2;
const GLOW = ['#ffd76a', '#ff8fb8', '#7fe6ff', '#9dffb4', '#ffb27a'];
const SHELL = [['#ffd34d', '#ff6a3d'], ['#ff6f8f', '#ffd0a0'], ['#5fd1ff', '#8f7bff'], ['#7dffb0', '#ffe27a'], ['#ff8fe0', '#7fd8ff'], ['#ffffff', '#ffd34d']];
// 온 땅이 보이는 마지막 장면. dark초는 깜깜하고, 글자가 beat초마다 하나씩, lights에 온 땅이 켜진다
const HERO = { dark: 1.3, beat: 0.5, lights: 3.6, spread: 1.6, photo: 8, end: 19 };
const HERO_FOG = [70, 210];
// 달님이가 떠오르는 앞바다
const SEA = [-23, -33.5];

// 만들 때를 늦추는 조각: 앞 조각이 끝난 자리에서 길을 정한다
const later = (make) => ({
  start() {
    this.it = make();
    this.it.start();
  },
  drive(dt, t, iv) {
    this.it.drive(dt, t, iv);
  },
  camera(dt) {
    return this.it.camera(dt);
  },
  goal() {
    return this.it.goal();
  },
  pick() {
    return this.it.pick ? this.it.pick() : null;
  },
  theme() {
    return ['stars', 0.6];
  },
  get over() {
    return !!this.it && this.it.over;
  },
});

export class GrandNight {
  constructor(park, host = {}) {
    this.park = park;
    this.g = park.g;
    this.host = host;
    this.on = false;
    this.sea = null; // 바다 놀이에 맡긴 동안
    this.reach = [0, 0, 0, 0, 0]; // 밝은 자리(mood.pools)마다 자라날 반경
    this.eye = { at: new THREE.Vector3(), look: new THREE.Vector3(), on: false };
    park.night = this; // 공원이 매 프레임 update를 부른다
  }

  start(onDone = null) {
    const { park, g } = this;
    if (this.on || park.busy() || !park.rail) return false;
    this.on = true;
    this.done = onDone;
    this.fire = this.fire || new SkyFire(g.scene);
    this.eye.on = false;
    document.body.classList.add('grandnight');
    this.makeChip();
    this.sticks = [];
    this.lit = this.idle = 0;
    const p = g.player.root.position;
    // 플레이어의 등불과, 하늘에서 터지는 불꽃이 땅에 던지는 빛
    this.lamps = [g.mood.addLamp({ x: p.x, y: 1.7, z: p.z, w: 0.9, r: 5, c: [1, 0.72, 0.36], halo: 1.2 }), g.mood.addLamp({ x: 2, y: 16, z: 22, w: 0, r: 60, halo: 0 })];
    [this.lantern, this.flash] = g.mood.lamps.slice(-2);
    const ashore = [new Dim(this), new Sticks(this), new Answer(this), new Swoop(this), later(() => this.north())];
    if (this.host.sea) this.play(ashore, () => this.sail());
    else this.play([...ashore, ...this.homeward()], () => this.finish());
    return true;
  }

  play(steps, next) {
    this.g.setPilot(new Sequence(this.park, steps, next));
  }

  homeward() {
    return [new Surface(this), later(() => this.flight()), new Hero(this)];
  }

  // 바다는 항해 엔진의 것이다. 조종을 놓고도 끝났다고 말하지 않거나 너무 오래 걸리면 이쪽에서 이어 간다(update)
  sail() {
    const P = this.g.player;
    this.sea = { t: 0, cancel: null };
    this.idle = 0;
    this.setDark(0);
    // 이동이 끝나면 땅에 내려 주므로 다시 바다 위에 세운다
    put(P, _v.set(SEA[0], 1.2, SEA[1]), 0);
    [P.x, P.z] = SEA;
    const back = () => this.ashore();
    let r = false;
    try {
      r = this.host.sea(back);
    } catch (e) {
      console.error('개장의 밤: 바다 놀이', e);
    }
    if (r === false) back();
    else if (this.sea && typeof r === 'function') this.sea.cancel = r;
  }

  ashore() {
    if (!this.sea) return;
    this.sea = null;
    this.setDark(DARK);
    this.eye.on = false;
    this.play(this.homeward(), () => this.finish());
  }

  skip() {
    if (!this.on) return;
    if (this.hero) {
      this.hero.over = true;
      return;
    }
    const cancel = this.sea && this.sea.cancel;
    this.sea = null;
    if (cancel) cancel();
    this.tidy();
    this.lit = Infinity;
    this.play([new Hero(this)], () => this.finish());
  }

  // 하늘에 남은 것과 데리고 나간 친구들을 제자리로
  tidy() {
    const { park, g } = this;
    park.lanterns.clear();
    park.away.delete(1);
    park.away.delete(3);
    for (const S of park.shows) S.hail = 0;
    for (const H of park.hearts) {
      H.act = null;
      H.heed = true;
    }
    if (this.river) this.river.dispose();
    this.river = null;
    for (const L of this.letters || []) {
      for (const b of [L.halo, ...L.dots.map((d) => d.id)]) park.bulbs.drop(b);
      L.mesh.removeFromParent();
      L.mesh.geometry.dispose();
      L.mesh.material.dispose();
    }
    this.letters = null;
    if (g.shake) g.shake = 0;
  }

  finish() {
    const { park } = this;
    this.tidy();
    this.on = false;
    if (this.hero) this.g.mood.lightAurora(this.hero.sky, 3);
    this.hero = null;
    this.setDark(0);
    this.reach.fill(0);
    for (const s of this.sticks) park.bulbs.drop(s.id);
    this.sticks = [];
    for (const off of this.lamps) off();
    park.fog = FOG;
    park.waits = [4, 14, 24];
    document.body.classList.remove('grandnight');
    if (this.chip) this.chip.remove();
    this.settle();
    const done = this.done;
    this.done = null;
    if (done) done();
  }

  settle() {
    this.park.setLetters(LETTERS.length);
  }

  makeChip() {
    if (this.g.ui.headless) return;
    const b = (this.chip = document.createElement('button'));
    b.type = 'button';
    b.className = 'skip-night';
    b.textContent = '건너뛰기';
    b.addEventListener('click', () => this.skip());
    document.getElementById('hud').append(b);
  }

  // ───────────── 어둠과 불빛 ─────────────
  setDark(k) {
    this.g.mood.dark = k;
  }

  // 밝은 자리 i. 0은 플레이어를 따라다니고 1~4는 친구들과 글자가 밝힌 땅이다
  pool(i, x, z, r, w = 1) {
    this.g.mood.pools[i] = [x, z, r, w];
    this.reach[i] = r;
  }

  grow(i, x, z, r) {
    this.pool(i, x, z, 0.5);
    this.reach[i] = r;
  }

  // 손님마다 불빛 하나. 플레이어 곁에서부터 멀어지며 켜진다
  handOut() {
    const { park, g } = this;
    const p = g.player.root.position;
    const all = [...park.people()].filter((a) => a.root && a.root !== g.player.avatar.root);
    const far = (a) => (a.root.position.x - p.x) ** 2 + (a.root.position.z - p.z) ** 2;
    this.sticks = all
      .sort((a, b) => far(a) - far(b))
      .slice(0, STICKS)
      .map((a, i) => ({ a, i, id: park.bulbs.add({ x: 0, y: -50, z: 0, r: 0.001, c: GLOW[i % GLOW.length], on: 0 }), k: 0 }));
  }

  update(dt, t) {
    const { park, g } = this;
    if (this.fire) {
      this.fire.update(dt, g.renderer);
      if (this.on) {
        const L = this.fire.light;
        this.flash.w = g.reduceMotion ? 0 : L.k * 0.8;
        this.flash.c = L.c;
      }
    }
    if (!this.on) return;
    this.reach.forEach((r, i) => (g.mood.pools[i][2] = i ? damp(g.mood.pools[i][2], r, 2.6, dt) : r));
    this.sticks.forEach((s) => {
      const on = s.i < this.lit && s.a.visible;
      s.k = damp(s.k, on ? 1 : 0, 7, dt);
      const q = s.a.root.position;
      const w = Math.sin(t * 2.6 + s.i * 0.8);
      park.bulbs.move(s.id, q.x + w * 0.24, q.y + 1.72 + Math.abs(w) * 0.05, q.z + 0.1, 0.085 * s.k + 0.0001);
      park.bulbs.setOn(s.id, s.k > 0.02 ? 1.9 : 0);
    });
    // 조종을 잡은 이가 없다: 바다 놀이였으면 하늘로 넘어가고, 땅의 장면이 끊긴 것이면 마무리한다
    this.idle = g.pilot ? 0 : this.idle + dt;
    if (this.sea) {
      this.sea.t += dt;
      if (this.idle > 3 || this.sea.t > 180) this.ashore();
    } else if (this.idle > 1) this.finish();
  }

  // ───────────── 화면 ─────────────
  // 눈이 한 자리에서 다음 자리로 미끄러진다(조각이 바뀌어도 튀지 않는다)
  watch(dt, at, look, rate, o) {
    const E = this.eye;
    const k = E.on ? 1 - Math.exp(-dt * rate) : 1;
    E.on = true;
    E.at.lerp(at, k);
    E.look.lerp(look, k);
    return { ...o, eye: E.at, look: E.look };
  }

  // 등 뒤에서 따라 난다
  follow(dt, r, p, { back, high, ahead, side = 0, drop = 0 }) {
    const up = portrait(this.g);
    const b = back * (up ? 1.28 : 1);
    const at = _v.set(p.x - r.d.x * b + r.r.x * side, Math.max(3.6, p.y + high - r.d.y * back * 0.35), p.z - r.d.z * b + r.r.z * side);
    const look = _w.set(p.x + r.d.x * ahead, p.y - drop + r.d.y * ahead * 0.6, p.z + r.d.z * ahead);
    return this.watch(dt, at, look, 5, { x: p.x, z: p.z, y: p.y, zoom: 1.5, fov: up ? 64 : 52, roll: -r.roll * 0.4 });
  }

  // 달님이의 비행: 비스듬히 뒤 위에서 등과 아래의 땅을 같이 본다. 마지막에는 공원 앞바다로 뛰어드는 옆모습을 땅에서 올려다본다
  chase(dt, r, L) {
    const up = portrait(this.g);
    const p = r.p;
    const k = smooth((r.s - L + 25) / 13);
    // 공원 위에서는 남쪽으로 건너간다: 뛰어드는 옆모습까지 달님이를 가로지르지 않고 이어진다
    this.side = 1 - 2 * smooth((r.s - L + 56) / 20);
    const side = (up ? 3.5 : 8) * this.side;
    const back = up ? 21 : 17.5;
    const at = _v.set(p.x - r.d.x * back + r.r.x * side, Math.max(5, p.y + 9.4), p.z - r.d.z * back + r.r.z * side);
    const look = _w.set(p.x + r.d.x * 10 + r.r.x * 1.5 * this.side, p.y - (up ? 0.5 : 0.8), p.z + r.d.z * 10 + r.r.z * 1.5 * this.side);
    at.lerp(DIVE.at, k);
    look.lerp(DIVE.look, k);
    return this.watch(dt, at, look, 5, { x: p.x, z: p.z, y: p.y, zoom: 1.5, fov: up ? 64 : 52, roll: -r.roll * 0.3 * (1 - k) });
  }

  // ───────────── 은비를 타고 바다로 ─────────────
  north() {
    const { park, g } = this;
    const R = park.giants.ribbon;
    const h = park.trail.log[0];
    // 글자 사이로 공원을 나가 캠프를 넘고, 바다에서 크게 돌아 깜깜한 땅을 마주 본다
    const way = [[-2.6, 4.8, 15.5], [-3.4, 8.4, 6], [-3.8, 11, -4], [-4.6, 9.8, -16], [-6.4, 6, -28], [-10, 4.6, -37], [-16, 4.4, -42], [-21.4, 4.2, -40], [SEA[0], 4, SEA[1]]];
    const path = new Path([[...h], [h[0] - 0.5, 2.7, h[2] - 4.5], ...way.filter((p) => p[2] < h[2] - 8)]);
    const L = path.length;
    return new RailRide(park, {
      path,
      text: '은비가 태우러 왔어요',
      speed: (s) => Math.min(7 + s * 0.5, 14, 2.5 + (L - s) * 0.9),
      side: 2.2,
      ease: 2,
      // 바다 위를 도는 동안 스틱을 비껴 보는 별 등
      stars: [0.58, 0.66, 0.74, 0.82, 0.9].map((k, i) => [k, [1.4, 1.8, 0, -1.8, -1.4][i], 1.6]),
      place: (r, dt, t) => {
        park.ribbonAt(r.p, dt, t);
        this.pool(0, r.p.x, r.p.z, 5 + r.p.y * 0.5, 0.75);
        this.lead(r.p);
        if (dt) park.sparkle(r.p, dt);
      },
      seat: (r, out) => R.seat(0, out),
      camera: (r, dt) => {
        if (g.reduceMotion) return { x: r.p.x, y: DECK_Y + r.p.y * 0.8, z: r.p.z, zoom: 1.6 };
        return this.follow(dt, r, g.player.root.position, { back: 8.4, high: 3.6, ahead: 9, side: 2 });
      },
    });
  }

  // 플레이어의 등불이 p를 따라간다
  lead(p) {
    this.lantern.x = p.x;
    this.lantern.y = p.y + 1.6;
    this.lantern.z = p.z;
  }

  // ───────────── 달님이의 비행 ─────────────
  flight() {
    const { park, g } = this;
    const W = park.giants.whale;
    const H = park.hearts[0];
    const { x: x0, z: z0 } = W.root.position;
    // 물에서 솟아 왕국 섬, 캠프, 시장을 지나 놀이동산을 돌고 제 바다로 뛰어든다
    const path = new Path([[x0, 0, z0], [x0 - 0.3, 0, z0 + 6], [x0 - 0.8, -0.9, z0 + 11], [lerp(x0, -25, 0.6), 4.8, lerp(z0 + 11, -13, 0.52)], [-26.5, 11.5, -12], [-29.5, 14, -3], [-25.5, 14, 5.5], [-13, 13.6, 7], [0, 13.4, 1], [12, 13.8, -4.5], [23, 14.2, -4], [29.5, 14.2, 3], [25.5, 14, 11.5], [14, 13.4, 15.5], [2, 13, 15.5], [-9, 12.2, 14.8], [-15.6, 9.4, 18], [-17.4, 4.4, 22.8], [PARK.whale[0], 0, PARK.whale[1]]]);
    const L = path.length;
    const near = (x, z) => {
      let best = 0;
      let bd = Infinity;
      for (let s = 0; s < L; s += 1) {
        path.at(s, _v);
        const d = (_v.x - x) ** 2 + (_v.z - z) ** 2;
        if (d < bd && _v.y > 3) [bd, best] = [d, s];
      }
      return best;
    };
    this.letters = [near(-27, -9), near(-15, 7), near(11, -4.5), near(16, 15.2)].map((s, i) => this.makeLetter(i, path, s, i % 2 ? -1.6 : 1.6));
    this.river = new River(g, path);
    this.side = 1;
    // 길잡이 별 등: 글자와 글자 사이를 물결처럼 잇는다
    const stars = [];
    for (let i = 0; i < 3; i++) for (let k = 1; k <= 5; k++) stars.push([lerp(this.letters[i].s, this.letters[i + 1].s, k / 6) / L, Math.sin(k * 1.05) * (i % 2 ? -3.2 : 3.2), 4.6]);
    let wet = true;
    let flap = 0;
    return new RailRide(park, {
      path,
      text: '하늘의 글자를 만나러 가요',
      speed: (s, r) => Math.min(8 + 6.5 * smooth((s - 8) / 14), 12.2) - (r && r.p.y > 10 && s < 60 ? 1.4 : 0),
      side: (s) => 3.8 * smooth((s - 6) / 8) * (1 - smooth((s - L + 22) / 8)),
      ease: 2.4,
      stars,
      place: (r, dt, t) => {
        const air = smooth(r.p.y / 3);
        flap += dt * (2 + r.v * 0.16);
        W.root.position.set(r.p.x, r.p.y + Math.sin(flap) * 0.35 * air + seaHeight(r.p.x, r.p.z) * (1 - air), r.p.z);
        W.root.rotation.set(-r.pitch * 0.62, r.yaw, r.roll * 0.8, 'YXZ');
        W.setPose({ tail: Math.sin(flap - 1) * 0.5, arch: air * (0.12 + Math.sin(flap) * 0.1) - r.pitch * 0.35, fin: air * (0.55 + 0.45 * Math.sin(flap)), mouth: air * 0.35, breath: 0, chin: 0, turn: r.roll * 1.2 });
        H.act = 'happy';
        W.root.updateMatrixWorld();
        W.update(dt, t);
        if (r.p.y < 1.2 !== wet) {
          wet = !wet;
          this.plunge(r.p.x, r.p.z);
        }
        if (wet && dt) park.wake(r.p, r.d, dt);
        // 달님이가 지나는 땅은 어슴푸레 보인다
        this.pool(0, r.p.x + r.d.x * 5 * air, r.p.z + r.d.z * 5 * air, 9 + 3 * air, lerp(1, 0.4, air));
        this.lead(g.player.root.position);
        this.escort(r, dt, t);
        this.river.update(r.s, t);
        this.meet(r, dt, t);
      },
      seat: (r, out) => out.copy(W.spots.ride).applyMatrix4(W.root.matrixWorld),
      camera: (r, dt) => {
        if (g.reduceMotion) return { x: r.p.x + r.d.x * 3, y: DECK_Y + r.p.y * 0.8, z: r.p.z + r.d.z * 3, zoom: 2 };
        return this.chase(dt, r, L);
      },
    });
  }

  plunge(x, z) {
    const g = this.g;
    g.splash(x, z, 2.6);
    for (let i = 0; i < 6; i++) g.splash(x + Math.cos(i * 1.05) * 3.4, z + Math.sin(i * 1.05) * 3.8, 1.7);
    if (!g.reduceMotion) g.shake = 0.5;
    quiet(() => g.audio.noise({ dur: 1.1, gain: 0.22, freq: 900, to: 260, q: 0.5, type: 'lowpass' }));
  }

  // 은비가 곁에서 난다. 멀리 있으면 따라붙는다
  escort(r, dt, t) {
    const { park } = this;
    const h = park.trail.log[0];
    // 늘 화면 반대쪽에서 난다. 자리를 바꿀 때는 달님이의 머리 위를 넘는다
    const out = (7.5 + Math.sin(t * 0.7) * 1.2) * this.side;
    _v.set(r.p.x + r.d.x * 5 - r.r.x * out, Math.max(1.4, r.p.y + 2.2 + (1 - Math.abs(this.side)) * 6 + Math.sin(t * 1.1) * 1.5), r.p.z + r.d.z * 5 - r.r.z * out);
    const d = Math.hypot(_v.x - h[0], _v.y - h[1], _v.z - h[2]);
    const k = d > 0.01 ? Math.min(1, ((r.v + 7) * dt) / d) : 1;
    _v.set(lerp(h[0], _v.x, k), lerp(h[1], _v.y, k), lerp(h[2], _v.z, k));
    park.ribbonAt(_v, dt, t);
    if (dt) park.sparkle(_v, dt);
  }

  // 하늘에 뜬 글자 등
  makeLetter(i, path, s, side) {
    const o = { x: 0, y: 0, z: 0 };
    path.dir(s, o, 2);
    const l = Math.hypot(o.x, o.z) || 1;
    const [dx, dz] = [o.x / l, o.z / l];
    path.at(s, o);
    const kit = aside(() => letterKit(i, true));
    const mesh = aside(() => {
      // 기둥은 두고 글자판만 띄운다
      kit.geos.splice(0, 3);
      const m = kitMesh(kit);
      m.geometry.translate(0, -SIGN_Y, 0);
      // 스스로 빛나는 등이라 제 색을 진하게 띄운다
      const c = m.geometry.attributes.color;
      for (let k = 0; k < c.array.length; k++) c.array[k] *= 1.7;
      m.castShadow = false;
      this.g.scene.add(m);
      return m;
    });
    // 글자의 획을 따라 박힌 전구
    const dots = kit.bulbs.filter((b) => b.mode === BULB.steady).map((b) => ({ at: new THREE.Vector3(b.x, b.y - SIGN_Y, b.z), r: b.r, id: this.park.bulbs.add({ ...b, y: -50, r: 0.001, on: 1 }) }));
    const home = new THREE.Vector3(o.x - dz * side, o.y + 5.2, o.z + dx * side);
    mesh.position.copy(home);
    const halo = this.park.bulbs.add({ ...home, r: 0.9, c: '#ffb04a', mode: BULB.halo, on: 1.8 });
    return { i, s, mesh, dots, home, halo, got: 0, k: 0 };
  }

  // 글자에 다가가면 글자가 마중 나온다: 놓치는 일이 없다
  meet(r, dt, t) {
    const { park, g } = this;
    const p = g.player.root.position;
    for (const L of this.letters) {
      const M = L.mesh;
      if (!L.got) {
        L.k = clamp((r.s - (L.s - 11)) / 10, 0, 1);
        M.position.lerpVectors(L.home, _w.set(p.x, p.y + 3, p.z), L.k * L.k);
        M.position.y += Math.sin(t * 1.8 + L.i) * 0.25 * (1 - L.k);
        // 글자는 늘 보는 쪽을 향한다: 뒤따라 날 때는 플레이어 쪽, 내려다보는 화면에서는 카메라 쪽
        const yaw = g.reduceMotion ? -20 * DEG : Math.atan2(p.x - M.position.x, p.z - M.position.z);
        M.rotation.set(g.reduceMotion ? -0.4 : 0.3, yaw + Math.sin(t * 0.9 + L.i) * 0.28, Math.sin(t * 1.3 + L.i) * 0.07, 'YXZ');
        M.scale.setScalar(lerp(1.75, 1.15, L.k));
        if (L.k >= 1) {
          L.got = 1e-6;
          this.light(L.i);
          park.burst(M.position, 40);
        }
      } else {
        L.got += dt;
        const u = Math.min(1, L.got / 0.7);
        M.position.y += dt * 9 * u;
        M.rotation.y += dt * 14 * u;
        M.scale.setScalar(Math.max(0.001, 1.15 * (1 + u * 0.8) * (1 - u * u)));
      }
      M.updateMatrixWorld();
      for (const b of L.dots) {
        _w.copy(b.at).applyMatrix4(M.matrixWorld);
        park.bulbs.move(b.id, _w.x, _w.y, _w.z, b.r * M.scale.x);
      }
      park.bulbs.move(L.halo, M.position.x, M.position.y, M.position.z, 0.9 * (L.got ? Math.max(0, 1 - L.got / 0.5) : 1));
    }
  }

  // 땅 한 쪽의 불이 켜진다
  light(i) {
    const { g } = this;
    this.grow(i + 1, ...QUARTER[i]);
    quiet(() => {
      CHORD[i].forEach((f, k) => {
        g.audio.tone({ freq: f, type: 'triangle', dur: 1.1, gain: 0.13, delay: k * 0.06 });
        g.audio.tone({ freq: f * 2, type: 'sine', dur: 1.4, gain: 0.05, delay: 0.08 + k * 0.06 });
      });
      g.audio.tone({ freq: 65, type: 'sine', dur: 0.5, gain: 0.26, slide: -20 });
      g.audio.crowd(0.5, 0.2);
    });
    g.buzz(30);
  }

  // ───────────── 불꽃 ─────────────
  // (x, y): 화면에서 -1~1. 가운데가 간판 위 하늘이다
  shoot(x, y, o = {}) {
    const g = this.g;
    const up = portrait(g);
    const wide = up ? 11 : 27;
    const depth = quiet(() => (Math.random() - 0.5) * 16);
    const tx = 2 + g.camRight.x * x * wide - g.camForward.x * depth;
    const tz = 14 + g.camRight.z * x * wide - g.camForward.z * depth;
    const [a, b] = SHELL[quiet(() => Math.floor(Math.random() * SHELL.length))];
    this.fire.launch({
      x: tx,
      y: up ? 26 + y * 9 : 21.5 + y * 5.5,
      z: tz,
      from: [lerp(tx, 3, 0.45), DECK_Y, lerp(tz, 20, 0.45)],
      a,
      b,
      size: 8.5,
      onBurst: () => {
        g.audio.firework();
        g.audio.tone({ freq: 74, type: 'sine', dur: 0.32, gain: 0.2, slide: -30 });
      },
      ...o,
    });
    quiet(() => g.audio.tone({ freq: 620, type: 'sine', dur: 0.7, gain: 0.018, slide: 620 }));
  }
}

// ───────────── 땅에서 ─────────────
// 조각들의 바탕: 플레이어는 제자리에 서서 화면 쪽을 본다
class Scene {
  constructor(night) {
    this.n = night;
    this.g = night.g;
    this.park = night.park;
    this.t = 0;
  }

  start() {
    this.t = 0;
  }

  stand(dt, up = false) {
    const P = this.g.player;
    const yaw = P.root.rotation.y;
    put(P, _v.set(P.root.position.x, DECK_Y, P.root.position.z), yaw + Math.atan2(Math.sin(-20 * DEG - yaw), Math.cos(-20 * DEG - yaw)) * (1 - Math.exp(-dt * 5)));
    P.avatar.update(dt, 0, up);
  }

  theme() {
    return ['stars', 0];
  }

  goal() {
    return null;
  }
}

// 불이 바깥에서부터 꺼져 들어온다. 플레이어의 등불 하나만 남는다
class Dim extends Scene {
  start() {
    super.start();
    const { n, g } = this;
    const p = g.player.root.position;
    // 먹돌이의 팔 밑이면 빈 바닥으로 몇 걸음 비켜선다
    this.to = Math.hypot(p.x - PARK.swing[0], p.z - PARK.swing[1]) < 7.5 ? _v.set(-1.3, DECK_Y, 25.4).clone() : null;
    n.pool(0, p.x, p.z, 80);
    n.setDark(DARK);
    n.handOut();
    this.click = 0;
    g.audio.duck(5, 0.25);
  }

  drive(dt) {
    const { n, g } = this;
    this.t += dt;
    const p = g.player.root.position;
    const k = smooth(this.t / 4);
    n.pool(0, p.x, p.z, lerp(80, 3.4, 1 - (1 - k) ** 2));
    n.lead(p);
    // 딸깍, 딸깍: 등이 하나씩 꺼진다
    if (this.click < 9 && this.t > 0.3 + this.click * 0.42) {
      const f = 660 * 2 ** (-this.click++ / 5);
      quiet(() => g.audio.tone({ freq: f, type: 'triangle', dur: 0.09, gain: 0.07 }));
    }
    if (this.to && this.t > 0.6) this.walk(dt);
    else this.stand(dt);
    this.over = this.t > 5;
  }

  walk(dt) {
    const P = this.g.player;
    const p = P.root.position;
    _w.subVectors(this.to, p).setY(0);
    const d = _w.length();
    if (d < 0.05) {
      this.to = null;
      return;
    }
    p.addScaledVector(_w, Math.min(1, (2.6 * dt) / d));
    put(P, p, Math.atan2(_w.x, _w.z));
    P.avatar.update(dt, 2.6, false);
  }

  camera() {
    const p = this.g.player.root.position;
    const k = smooth(this.t / 4.4);
    return { x: p.x, z: p.z - lerp(4, 0, k), y: DECK_Y + 0.8 * k, zoom: lerp(1.7, 1.02, k), zoomRate: 3 };
  }

  goal() {
    return ['불이 하나씩 꺼져요', null, true];
  }
}

// 손님 하나가 불을 든다. 열이 들고, 모두가 든다
class Sticks extends Scene {
  drive(dt) {
    const { n, g } = this;
    this.t += dt;
    const was = n.lit;
    n.lit = this.t < 0.5 ? 0 : this.t < 1.5 ? 1 : Math.floor(1 + ((this.t - 1.5) / 2.3) ** 2 * STICKS);
    if (n.lit !== was && was < STICKS) quiet(() => g.audio.tone({ freq: 523.25 * 2 ** ([0, 4, 7, 12, 16, 19][n.lit % 6] / 12), type: 'sine', dur: 0.5, gain: 0.045 }));
    this.stand(dt, this.t > 3 ? 'up' : false);
    this.over = this.t > 4.2;
  }

  camera() {
    const p = this.g.player.root.position;
    const k = smooth((this.t - 0.6) / 3);
    return { x: p.x + k, z: p.z + k * 1.5, y: DECK_Y + 0.8, zoom: lerp(1.02, 1.5, k), zoomRate: 3 };
  }

  goal() {
    return ['손님들이 불을 들었어요', null, true];
  }
}

// 세 친구가 차례로 대답한다: 물기둥, 여덟 팔, 은빛 옆줄
const CALLS = [
  { at: 0.2, x: PARK.whale[0], z: PARK.whale[1] + 1, r: 10, see: [-13.5, 28.5], tones: [[98, 'sine', 1.3, 0.26, 60], [147, 'sine', 1.3, 0.12, 90]] },
  { at: 1.7, x: PARK.swing[0], z: PARK.swing[1], r: 9.5, see: [4, 26], tones: [[131, 'square', 0.16, 0.05, 0], [165, 'square', 0.16, 0.05, 0], [131, 'square', 0.16, 0.05, 0], [196, 'square', 0.3, 0.05, 0]] },
  { at: 3.2, x: 0, z: 37, r: 9.5, see: [1, 36], tones: [[1047, 'triangle', 0.2, 0.07, 0], [1319, 'triangle', 0.2, 0.07, 0], [1568, 'triangle', 0.2, 0.07, 0], [2093, 'triangle', 0.6, 0.07, 0]] },
];
class Answer extends Scene {
  start() {
    super.start();
    this.i = 0;
  }

  drive(dt) {
    const { n, g, park } = this;
    this.t += dt;
    if (this.i < 3 && this.t > CALLS[this.i].at) {
      const C = CALLS[this.i];
      n.grow(this.i + 1, C.x, C.z, C.r);
      park.hearts[this.i].joy = 6;
      quiet(() => {
        C.tones.forEach(([freq, type, dur, gain, slide], k) => g.audio.tone({ freq, type, dur, gain, slide, delay: k * (C.tones.length > 2 ? 0.13 : 0) }));
        g.audio.tone({ freq: 72, type: 'sine', dur: 0.4, gain: 0.26, slide: -26 });
      });
      g.buzz(20);
      this.i++;
    }
    park.shows.forEach((S, i) => (S.hail = damp(S.hail, i < this.i ? 1 : 0, 3, dt)));
    this.stand(dt, 'up');
    this.over = this.t > 5.2;
  }

  // 가로 화면은 셋을 한눈에, 세로 화면은 대답하는 친구에게 고개를 돌린다
  camera() {
    if (!portrait(this.g)) return { x: -4, y: DECK_Y + 2, z: 29.5, zoom: 2.05, rate: 3 };
    const [x, z] = CALLS[Math.max(0, this.i - 1)].see;
    return { x, y: DECK_Y + 1.5, z, zoom: 1.75, rate: 3 };
  }

  goal() {
    return ['친구들이 대답해요', null, true];
  }
}

// 은비가 레일에서 떠올라 하늘을 한 바퀴 돌아 플레이어 곁을 스친다. 옆줄의 빛이 지나는 땅을 비춘다
class Swoop extends Scene {
  start() {
    super.start();
    const { park, g } = this;
    const S = park.shows[2];
    if (S.on) park.clear(S);
    S.s = S.s || 0;
    S.place(0, g.t);
    const body = [];
    for (let i = 0; i < S.body.length; i += 3) body.push([S.body[i], S.body[i + 1], S.body[i + 2]]);
    park.away.add(3);
    park.hearts[2].heed = false;
    park.hearts[2].act = 'happy';
    park.trail.reset(body);
    const p = g.player.root.position;
    const [hx, hy, hz] = body[0];
    // 광장 오른쪽은 먹돌이의 팔이 지나니 왼쪽으로 스친다
    const by = p.x + (p.x > -4 ? -1.4 : 1.4);
    this.path = new Path([[hx, hy, hz], [hx + 5, hy + 2.6, hz + 0.8], [hx + 6.5, 6.4, hz + 6.5], [hx + 1, 8, hz + 10.5], [-3.6, 7.6, 45], [-4.6, 6.6, 38], [lerp(-4.5, by, 0.55), 4.6, p.z + 7], [by, 1.7, p.z + 1.5], [by, 1.5, p.z - 2.6]]);
    this.s = 0;
    quiet(() => g.audio.whoosh(hx, hz));
  }

  drive(dt, t) {
    const { n, park } = this;
    this.t += dt;
    const left = this.path.length - this.s;
    this.s += Math.min(3 + this.t * 9, 17, 5 + left * 1.2) * dt;
    this.path.at(this.s, _w);
    park.ribbonAt(_w, dt, t);
    if (dt) park.sparkle(_w, dt);
    n.pool(3, _w.x, _w.z, 7.5);
    park.shows.forEach((S, i) => (S.hail = damp(S.hail, i < 2 ? 0.5 : 0, 2, dt)));
    this.stand(dt, 'up');
    this.over = this.s >= this.path.length - 0.1;
    if (this.over) n.grow(3, _w.x, _w.z, 0);
  }

  camera() {
    const k = smooth(this.s / this.path.length);
    const p = this.g.player.root.position;
    return { x: lerp(4, p.x, k), y: DECK_Y + 1.5, z: lerp(37, p.z, k), zoom: lerp(1.75, 1.3, k), rate: 3 };
  }
}

// 달님이가 플레이어 발밑에서 떠오른다
class Surface extends Scene {
  start() {
    super.start();
    const { park, g } = this;
    const p = g.player.root.position;
    // 바다 놀이가 먼 물에서 끝났으면 캠프 앞바다로 데려온다
    if (p.z > -28 || p.z < -75 || Math.abs(p.x) > 45) put(g.player, _v.set(SEA[0], 1.2, SEA[1]), 0);
    park.away.add(1);
    park.away.add(3);
    park.hearts[0].heed = park.hearts[2].heed = false;
    this.from = p.y;
    this.x = p.x;
    this.z = p.z;
    if (Math.hypot(park.trail.log[0][0] - p.x, park.trail.log[0][2] - p.z) > 25) park.trail.reset(Array.from({ length: 60 }, (_, i) => [p.x + 7, 3, p.z - 4 - i * 0.34]));
    this.n.river = null;
    this.up = false;
    this.seat = new THREE.Vector3();
  }

  drive(dt, t) {
    const { park, g, n } = this;
    const W = park.giants.whale;
    this.t += dt;
    const k = smooth(this.t / 1.7);
    W.root.position.set(this.x, lerp(-9, 0, k) + Math.sin(k * Math.PI) * 0.7, this.z - W.spots.ride.z);
    W.root.rotation.set(-0.25 * Math.sin(k * Math.PI), 0, 0, 'YXZ');
    W.setPose({ tail: 0.2, arch: 0.2 * (1 - k), fin: 0.6 * (1 - k), mouth: 0, breath: 0, chin: 0, turn: 0 });
    park.hearts[0].act = 'happy';
    W.root.updateMatrixWorld();
    W.update(dt, t);
    if (!this.up && this.t > 0.7) {
      this.up = true;
      n.plunge(this.x, this.z);
    }
    this.seat.copy(W.spots.ride).applyMatrix4(W.root.matrixWorld);
    const y = Math.max(lerp(this.from, 0.6, smooth(this.t / 0.9)), this.seat.y);
    const P = g.player;
    put(P, _v.set(this.x, y, this.z), P.root.rotation.y * Math.exp(-dt * 4));
    P.avatar.update(dt, 0, 'up');
    n.lead(_v);
    n.pool(0, this.x, this.z, 10, 0.5);
    // 은비는 옆으로 비켜 돈다
    const a = this.t * 0.9;
    const h = park.trail.log[0];
    _w.set(this.x + Math.cos(a) * 8, 2.6 + Math.sin(a * 2) * 0.5, this.z + Math.sin(a) * 8);
    const d = Math.hypot(_w.x - h[0], _w.y - h[1], _w.z - h[2]) || 1;
    const q = Math.min(1, (10 * dt) / d);
    park.ribbonAt(_w.set(lerp(h[0], _w.x, q), lerp(h[1], _w.y, q), lerp(h[2], _w.z, q)), dt, t);
    this.over = this.t > 2.1;
  }

  camera(dt) {
    const { n, g } = this;
    if (g.reduceMotion) return { x: this.x, z: this.z, zoom: 1.7 };
    const up = portrait(g) ? 1.28 : 1;
    return n.watch(dt, _v.set(this.x + 3, 8.6, this.z - 17 * up), _w.set(this.x - 1, 2, this.z + 9), 2.6, { x: this.x, z: this.z, zoom: 1.5, fov: portrait(g) ? 64 : 52 });
  }

  goal() {
    return ['달님이 등을 타고 날아요', null, true];
  }

  theme() {
    return ['stars', 0.3];
  }
}

// 달님이가 뛰어드는 것을 보는 자리
const DIVE = { at: new THREE.Vector3(-2, 8.5, 40), look: new THREE.Vector3(-16.5, 4, 25) };

// 황금 참치의 강: 달님이가 지난 길을 뛰어오르며 따라온다
class River {
  constructor(g, path) {
    this.g = g;
    this.path = path;
    this.batch = quiet(() => new TunaBatch(g.scene, 46, { detail: 0.3, shadow: false, gold: true, waterShade: false }));
    this.fish = quiet(() =>
      Array.from({ length: 46 }, (_, i) => {
        const o = this.batch.add(1.5 + ((i * 7) % 5) * 0.16, { speed: 8, amp: 0.9 });
        o.rotation.order = 'YXZ';
        g.scene.add(o);
        return o;
      }),
    );
    this.hook = () => this.batch.update(true);
    g.drawHooks.push(this.hook);
  }

  update(s, t) {
    this.fish.forEach((o, i) => {
      const at = s - 7 - i * 0.62;
      o.visible = at > 1;
      if (!o.visible) return;
      this.path.at(at, _v);
      this.path.dir(at, _w, 1.4);
      const l = Math.hypot(_w.x, _w.z) || 1;
      const side = Math.sin(i * 2.4) * (1.7 + 0.5 * Math.sin(t + i));
      const a = t * 3.2 + i * 0.75;
      o.position.set(_v.x - (_w.z / l) * side, _v.y - 0.6 + Math.sin(a) * 0.8, _v.z + (_w.x / l) * side);
      o.rotation.set(-Math.atan2(_w.y, l) - Math.cos(a) * 0.4, Math.atan2(_w.x, _w.z), 0);
    });
  }

  dispose() {
    const { g, batch } = this;
    const i = g.drawHooks.indexOf(this.hook);
    if (i >= 0) g.drawHooks.splice(i, 1);
    for (const o of this.fish) batch.remove(o);
    batch.mesh.removeFromParent();
    batch.mesh.geometry.dispose();
  }
}

// ───────────── 문이 열린다 ─────────────
// 온 땅이 보이는 자리. 깜깜한 가운데 간판 글자가 하나씩, 그리고 온 땅과 놀이기구와 하늘이 한꺼번에 켜진다. 스틱을 밀면 그쪽 하늘에 불꽃
class Hero extends Scene {
  start() {
    super.start();
    const { n, g, park } = this;
    n.hero = this;
    n.tidy();
    n.setDark(DARK);
    n.pool(0, 0, 0, 0);
    n.eye.on = n.eye.on && !g.reduceMotion;
    park.fog = HERO_FOG;
    // 친구들이 제자리로 간 뒤라 플레이어는 나루에 선다
    this.from = g.player.root.position.clone();
    this.sky = g.mood.auroraTo;
    g.mood.lightAurora(this.sky * 0.3, 2); // 불꽃이 돋보이게 오로라가 잦아든다
    this.beat = 0;
    this.auto = 0;
    this.hand = 0;
    this.wave = 0;
    this.eye = new THREE.Vector3();
    this.look = new THREE.Vector3();
  }

  drive(dt, t, iv) {
    const { n, g, park } = this;
    this.t += dt;
    const T = this.t;
    const j = smooth(T / 0.8);
    const P = g.player;
    _v.set(PARK.jetty.x1 - 0.8, DECK_Y + 0.09, PARK.whale[1]);
    _v.lerpVectors(this.from, _v, j);
    _v.y += Math.sin(j * Math.PI) * 1.5;
    put(P, _v, 150 * DEG);
    P.avatar.update(dt, 0, T > HERO.dark ? 'up' : false);
    n.lead(P.root.position);
    // 달님이가 뛰어든 물결과 함께 모든 불이 스르르 꺼졌다가
    if (!this.beat) for (const q of g.mood.pools) q[3] = Math.min(q[3], 1 - smooth(T / 0.7));
    // 참, 치, 랜, 드
    while (this.beat < 4 && T > HERO.dark + this.beat * HERO.beat) {
      const i = this.beat++;
      if (i === 3) park.setLetters(4, true);
      n.grow(i + 1, ...PARK.letters[i], 2.6);
      quiet(() => {
        g.audio.tone({ freq: 62, type: 'sine', dur: 0.45, gain: 0.32, slide: -22 });
        for (const f of CHORD[i]) g.audio.tone({ freq: f, type: 'triangle', dur: 0.5, gain: 0.1 });
      });
      g.buzz(25);
    }
    if (T > HERO.lights) this.open(dt, iv);
    this.over = this.over || T > HERO.end;
  }

  open(dt, iv) {
    const { n, g, park } = this;
    const T = this.t - HERO.lights;
    if (!this.lit) {
      this.lit = true;
      n.lit = STICKS;
      g.audio.fanfare();
      g.buzz(60);
      if (!g.reduceMotion) g.shake = 0.35;
      park.shows.forEach((S, i) => {
        if (S.on) return;
        const riders = park.queue(i + 1, S.seats - 1);
        if (riders.length) S.begin(riders, false);
      });
      for (const H of park.hearts) H.joy = 30;
      for (let i = 0; i < 5; i++) g.after(0.15 + i * 0.16, () => n.shoot(i / 2 - 1, 0.1 + (i % 2) * 0.5));
      g.after(1.7, () => n.shoot(0.05, 0.6, { kind: FIRE.tuna, size: 12, a: '#ffd34d', b: '#ff9a3d' }));
    }
    // 간판에서부터 빛이 온 땅으로 번진다
    const k = smooth(T / HERO.spread);
    n.pool(0, -2, 17, 3 + k * 100);
    n.setDark(DARK * (1 - smooth((T - HERO.spread * 0.7) / 0.6)));
    // 밀고 있는 쪽 하늘에 불꽃. 가만히 있으면 저절로 드문드문 핀다
    this.hand -= dt;
    this.auto -= dt;
    this.wave -= dt;
    const push = iv && Math.hypot(iv.x, iv.y) > 0.35;
    const r = () => quiet(() => Math.random() - 0.5);
    if (push && this.hand <= 0 && T > 1) {
      this.hand = 0.27;
      this.auto = 1.6;
      n.shoot(clamp(iv.x + r() * 0.3, -1.1, 1.1), clamp(iv.y + r() * 0.4, -0.9, 1.1), { rise: 0.55, kind: quiet(() => Math.floor(Math.random() * 4)) });
    } else if (this.auto <= 0 && T > 2.4) {
      this.auto = T < 7 ? 0.5 : 0.8;
      this.turn = (this.turn || 0) + 1;
      n.shoot(r() * 1.9, r() * 1.4, { kind: [FIRE.ball, FIRE.star, FIRE.ball, FIRE.heart, FIRE.ring, FIRE.ball, FIRE.tuna][this.turn % 7] });
    }
    if (this.wave <= 0) {
      this.wave = 2.2;
      park.wave(3, 24, 22);
      quiet(() => g.audio.crowd(0.6));
    }
    if (!this.shot && this.t > HERO.photo) {
      this.shot = true;
      if (n.host.photo) n.host.photo();
    }
  }

  // 봇도 불꽃을 쏜다
  pick() {
    return this.t > HERO.lights + 3 ? { x: Math.sin(this.t * 1.3), y: Math.cos(this.t * 0.9) * 0.6 } : null;
  }

  camera(dt) {
    const { n, g } = this;
    const up = portrait(g);
    // 간판 앞에서 글자가 켜지는 것을 보다가, 온 땅의 불과 함께 뒤로 솟아오른다. 그 뒤로는 아주 천천히 옆으로 흐른다
    const calm = g.reduceMotion;
    const k = calm ? 1 : smooth((this.t - HERO.lights + 0.15) / 2.8);
    const drift = calm ? 0 : lerp(-3, 5, smooth(this.t / HERO.end));
    const dist = lerp(up ? 22 : 15.5, up ? 57 : 47, k);
    const yaw = (-20 + drift * k) * DEG;
    this.look.set(lerp(-2.6, up ? -3.2 : 0.5, k), lerp(3.9, up ? 13.5 : 10, k), lerp(17.2, 20, k));
    this.eye.set(this.look.x + Math.sin(yaw) * dist, lerp(up ? 8 : 6.6, up ? 23 : 18.5, k), this.look.z + Math.cos(yaw) * dist);
    return n.watch(dt, this.eye, this.look, this.t < 1.6 ? 3.2 : 9, { x: 2, y: DECK_Y, z: 24, zoom: 1.8, fov: up ? 62 : lerp(52, 47, k) });
  }

  goal() {
    const T = this.t - HERO.lights;
    return T > 1.8 ? ['스틱을 밀면 그쪽 하늘에 불꽃이 피어요', null, T < 8] : null;
  }

  theme() {
    return this.t > HERO.lights ? ['park', 1] : ['stars', 0];
  }
}
