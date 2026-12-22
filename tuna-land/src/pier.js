// 출항 부두: 판자 부두와 배 타는 발판, 깊은 바다 기록판, 그리고 문을 산 순간의 장면(눈더미에서 배가 튀어나와 바다에 앉는다).
//   new Pier(game, { onBoard })   onBoard(): 발판에 잠깐 서면 부른다
//   build(animate)                세운다. animate면 Launch 장면을 돌린다(머리 없는 판은 바로 세운다)
//   record(m)                     기록판의 깊이(m). 0이면 '아직이에요'
import * as THREE from 'three';
import { DECK_Y } from './config.js';
import { SEA } from './config/sail.js';
import { PIER, makePierSet } from './art/boat.js';
import { RidePads } from './art/park.js';
import { seaHeight } from './render/sea.js';
import { seaKit, moorBoat } from './sail.js';
import { aside, quiet } from './fx.js';

const cx = (PIER.x0 + PIER.x1) / 2;
// 배 타는 발판과 내려서는 자리. 내려선 자리에서는 발판에 닿지 않는다
export const BOARD = { x: cx, z: PIER.z0 + 1.05, r: 0.8, dwell: 0.4 };
export const SHORE = { x: cx, z: PIER.z1 - 0.7 };
const HEAP = { x: -8.9, z: -6.6 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => ((v = clamp01(v)), v * v * (3 - 2 * v));
const _v = new THREE.Vector3();

export class Pier {
  constructor(game, { onBoard }) {
    this.g = game;
    this.onBoard = onBoard;
    this.on = false;
    this.stand = 0;
    this.armed = true;
  }

  build(animate) {
    if (this.set) return;
    const g = this.g;
    aside(() => {
      this.set = makePierSet();
      g.scene.add(this.set.root);
      this.pads = new RidePads(this.set.root, 1);
    });
    for (const l of this.set.lamps) g.mood.addLamp({ w: 0.8, r: 6, c: [1, 0.68, 0.32], x: l.x, y: l.y, z: l.z });
    g.walkRects.push([PIER.x0, PIER.x1, PIER.z0, PIER.z1]);
    if (animate && !g.ui.headless && !g.pilot) g.setPilot(new Launch(this));
    else this.open();
  }

  // 배가 묶이고 발판이 켜진다
  open() {
    this.on = true;
    this.set.burst(1);
    this.set.grow(1);
    this.pads.set(0, BOARD.x, DECK_Y + 0.03, BOARD.z, 0.78, '#5cc4ff');
    moorBoat(this.g, true);
  }

  record(m) {
    if (this.set) this.set.setBoard('가장 깊은 바다', m > 0 ? `${Math.round(m)}m` : '아직이에요');
  }

  // 발판에 멈춰 서면 배에 오른다. 돌아와 내린 뒤에는 한 번 벗어나야 다시 탄다
  update(dt) {
    if (!this.on) return;
    const g = this.g;
    const p = g.player;
    const d = Math.hypot(p.x - BOARD.x, p.z - BOARD.z);
    if (g.pilot) {
      this.stand = 0;
      this.armed = false;
    } else if (d > BOARD.r) {
      this.stand = 0;
      this.armed = true;
    } else if (this.armed) {
      this.stand += dt;
      if (this.stand >= BOARD.dwell) {
        this.armed = false;
        this.stand = 0;
        this.onBoard();
      }
    }
    this.pads.charge(0, clamp01(this.stand / BOARD.dwell));
  }
}

// ───────────── 눈더미에서 배가 나온다 ─────────────
// 눈더미가 봉긋 솟고 → 들썩이다 → 배가 튀어나와 크게 돌며 바다에 앉고 → 부두가 물가에서부터 돋는다. 4초 남짓이고 손을 대지 않아도 된다
const T = { rise: 0.45, shake: 1.25, fly: 2.3, grow: 3.4, end: 4.3 };

class Launch {
  constructor(pier) {
    this.pier = pier;
    this.g = pier.g;
    this.quiet = true;
    this.t = 0;
    const p = this.g.player;
    this.from = p.root.position.clone();
    this.to = new THREE.Vector3(-7.4, this.from.y, -3.6);
    this.boat = seaKit(this.g).boat;
    pier.set.burst(0);
    pier.set.grow(0);
    pier.set.heap.scale.setScalar(0.01);
    this.g.audio.thunk();
  }

  drive(dt) {
    const g = this.g;
    const was = this.t;
    this.t += dt;
    const t = this.t;
    const at = (x) => was < x && t >= x;
    const S = this.pier.set;
    // 주인공은 폴짝 물러나 배를 본다
    const p = g.player;
    const k = smooth(t / 0.42);
    _v.lerpVectors(this.from, this.to, k);
    p.x = _v.x;
    p.z = _v.z;
    p.root.position.set(_v.x, _v.y + Math.sin(k * Math.PI) * 0.8, _v.z);
    const look = t < T.shake ? HEAP : this.boat.root.position;
    const want = Math.atan2(look.x - p.x, look.z - p.z);
    p.root.rotation.y += Math.atan2(Math.sin(want - p.root.rotation.y), Math.cos(want - p.root.rotation.y)) * Math.min(1, dt * 9);
    p.avatar.update(dt, 0, k < 1 ? 'up' : false);
    if (p.sled) p.updateSled(true);

    // 눈더미: 솟고, 점점 세게 들썩인다
    const s = t < T.rise ? 1.12 * smooth(t / T.rise) : 1;
    const tremble = t > T.rise && t < T.shake ? (t - T.rise) / (T.shake - T.rise) : 0;
    S.heap.scale.set(s, s * (1 + 0.14 * tremble * Math.abs(Math.sin(t * 21))), s);
    if (tremble) S.burst(0.3 * tremble);
    if (at(0.6) || at(0.95)) {
      quiet(() => g.particles.emit(_v.set(HEAP.x, DECK_Y + 1.2, HEAP.z), { count: 10, colors: ['#ffffff', '#dfeeff'], speed: 1.8, up: 2, size: 0.12, life: 0.7, gravity: -7 }));
      g.buzz(12);
    }
    if (at(T.shake)) {
      g.punch(0.08, 0.04);
      if (!g.reduceMotion) g.shake = 0.7;
      g.buzz([30, 30, 50]);
      quiet(() => {
        g.audio.unlock(2);
        g.particles.emit(_v.set(HEAP.x, DECK_Y + 0.8, HEAP.z), { count: 60, colors: ['#ffffff', '#dfeeff', '#bfe0ff'], speed: 5, up: 5.5, size: 0.2, life: 1.1, gravity: -11, floor: DECK_Y });
      });
    }
    if (t >= T.shake) S.burst(Math.min(1, 0.3 + (t - T.shake) / 0.7));

    // 배: 솟구쳐 한 바퀴 돌고 바다에 앉는다
    const f = clamp01((t - T.shake) / (T.fly - T.shake));
    const B = this.boat;
    B.root.visible = t >= T.shake;
    if (t >= T.shake && t < T.fly) {
      const e = smooth(f);
      const { x, z } = SEA.dock;
      B.root.position.set(HEAP.x + (x - HEAP.x) * e, DECK_Y + 0.4 + (seaHeight(x, z) - DECK_Y - 0.4) * e + Math.sin(f * Math.PI) * 3.6, HEAP.z + (z - HEAP.z) * e);
      B.root.rotation.set(-0.5 * Math.sin(f * Math.PI * 2), Math.PI + (1 - e) * Math.PI * 2, 0.2 * Math.sin(f * Math.PI));
      B.root.scale.setScalar(0.5 + 0.5 * Math.min(1, f * 2.4));
      B.update(dt, g.t);
    }
    if (at(T.fly)) {
      B.root.scale.setScalar(1);
      moorBoat(g, true);
      g.juice.spray(SEA.dock.x, SEA.dock.z, 1.5);
      g.juice.ring(SEA.dock.x, 0.05, SEA.dock.z, 3.4, '#eafcff', { dur: 0.7 });
      quiet(() => {
        g.audio.splash(1);
        g.particles.emit(_v.set(SEA.dock.x, 0.2, SEA.dock.z), { count: 46, colors: ['#ffffff', '#cfefff', '#8fd8f5'], speed: 4, up: 6, size: 0.16, life: 1, gravity: -12 });
      });
      if (!g.reduceMotion) g.shake = 0.45;
    }
    // 부두가 돋는다
    if (t > T.fly - 0.3) S.grow(smooth((t - T.fly + 0.3) / (T.grow - T.fly + 0.3)));
    if (at(T.fly + 0.15) || at(T.fly + 0.5) || at(T.fly + 0.85)) g.audio.nail(1 + Math.floor((t - T.fly) / 0.35));
    if (t < T.end) return;
    g.player.x = this.to.x;
    g.player.z = this.to.z;
    g.player.root.position.copy(this.to);
    this.pier.open();
    g.setPilot(null);
  }

  camera() {
    const k = smooth((this.t - T.shake) / 0.9);
    return { x: -8.4, z: -6.6 - 3.4 * k, zoom: 1, rate: 4 };
  }

  goal() {
    const text = this.t < T.shake ? '어? 눈더미가 들썩여요' : '배가 나왔어요!';
    this.g.ui.setGoal(text, 0, 0, text, false);
    this.g.ui.setGoalProgress(null);
  }
}
