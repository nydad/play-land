// 그물 윈치: 발판을 밟고 있으면 그물 테가 바다로 날아가 참치 떼를 한꺼번에 퍼 담고,
// 가시 롤러와 밧줄 드럼이 끌어올려 나무 생선 상자에 쏟는다. 레일은 상자에서 하나씩 끌어간다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y, ECON, inZone } from './config.js';
import { makeRope } from './models.js';
import { makeTuna } from './art/tunaProxy.js';
import { makeNetWinch, makeNetHoop, makeFootButton, pressFootButton } from './art/machines.js';
import { ease, aside } from './fx.js';
import { mergeStatic, mergePBR } from './art/merge.js';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _p = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0);
// 물에 떠 있는 그물 테의 높이(테는 수면에 걸치고 그물 자루는 물속)
const REST_Y = 0.02;
// 쉬는 자세에서 테가 누운 각도(수평 0 → 수직 π/2). 살짝 바다 쪽으로 기운다.
const REST_TILT = 1.22;

export { makeFootButton as makeButton, pressFootButton as pressButton };

// 얼음 채운 나무 생선 상자
export class FishTub {
  constructor(game, pos, animate) {
    this.game = game;
    this.root = new THREE.Group();
    this.root.position.set(pos[0], DECK_Y, pos[1]);
    game.scene.add(this.root);
    const wood = new THREE.MeshStandardMaterial({ color: '#c7906a', roughness: 0.75 });
    const dark = new THREE.MeshStandardMaterial({ color: '#8f5f47', roughness: 0.8 });
    const W = 2.1;
    const D = 1.35;
    const Hh = 0.62;
    const floor = new THREE.Mesh(new RoundedBoxGeometry(W, 0.1, D, 2, 0.03), dark);
    floor.position.y = 0.05;
    floor.receiveShadow = true;
    this.root.add(floor);
    for (const [w, d, x, z] of [[W, 0.1, 0, D / 2], [W, 0.1, 0, -D / 2], [0.1, D, W / 2, 0], [0.1, D, -W / 2, 0]]) {
      for (let k = 0; k < 2; k++) {
        const p = new THREE.Mesh(new RoundedBoxGeometry(w, Hh / 2 - 0.03, d, 2, 0.03), k ? wood : dark);
        p.position.set(x, 0.1 + (k + 0.5) * (Hh / 2), z);
        p.castShadow = p.receiveShadow = true;
        this.root.add(p);
      }
    }
    const ice = new THREE.Mesh(new RoundedBoxGeometry(W - 0.15, 0.12, D - 0.15, 2, 0.04), new THREE.MeshStandardMaterial({ color: '#e6f6fc', roughness: 0.15, metalness: 0.1 }));
    ice.position.y = 0.32;
    ice.receiveShadow = true;
    this.root.add(ice);
    const cube = new THREE.BoxGeometry(0.18, 0.12, 0.18);
    const iceMat = new THREE.MeshStandardMaterial({ color: '#d6f0fa', roughness: 0.1, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Mesh(cube, iceMat);
      c.position.set((Math.random() - 0.5) * (W - 0.4), 0.42, (Math.random() - 0.5) * (D - 0.4));
      c.rotation.set(Math.random(), Math.random() * 3, Math.random());
      this.root.add(c);
    }
    mergeStatic(this.root);
    // 바닥·짙은 나무·밝은 나무(그림자를 드리우고 받는 것)는 색·거칠기째 한 덩어리로(그리기 하나 덜기, art/merge.js mergePBR, aside 난수)
    aside(() => mergePBR(this.root));
    this.fish = [];
    game.obstacles.push({ x0: pos[0] - W / 2 - 0.05, x1: pos[0] + W / 2 + 0.05, z0: pos[1] - D / 2 - 0.05, z1: pos[1] + D / 2 + 0.05 });
    if (animate) game.popIn(this.root);
  }

  get count() {
    return this.fish.length;
  }

  space() {
    return ECON.tubCap - this.fish.length;
  }

  // instant: 저장에서 되살릴 때(날아오지 않고 바로 그 칸에 놓인다)
  addFish(m, delay = 0, instant = false) {
    const i = this.fish.length;
    this.fish.push(m);
    this.root.attach(m);
    const row = i % 4;
    const layer = Math.floor(i / 4);
    const to = new THREE.Vector3(0.05 + (layer % 2) * 0.08, 0.5 + layer * 0.2, -0.45 + row * 0.3);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (layer % 2) * Math.PI + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.25));
    m.scale.setScalar(m.userData.scale * 0.56);
    if (instant) {
      m.position.copy(to);
      m.quaternion.copy(q);
      return;
    }
    this.game.tweens.fly(m, to, { dur: 0.45, arc: 1.2, delay, toQuat: q });
  }

  takeFish() {
    const m = this.fish.pop();
    this.game.tweens.cancel(m);
    m.scale.setScalar(m.userData.scale);
    this.game.scene.attach(m);
    return m;
  }

  update(dt, t) {
    for (let i = 0; i < this.fish.length; i++) this.fish[i].userData.tail.rotation.y = Math.sin(t * 9 + i) * 0.35;
  }
}

export class NetWinch {
  constructor(game, line, animate = true) {
    this.game = game;
    this.line = line;
    const cfg = line.net;
    this.mx = cfg.machine[0];
    this.mz = cfg.machine[1];
    const out = cfg.out || [0, -1];
    this.yaw = Math.atan2(-out[0], -out[1]);
    this.base = new THREE.Vector3(this.mx, 0, this.mz);
    this.zone = { x: cfg.button[0], z: cfg.button[1], r: 0.9 };
    this.tub = this.makeTub(cfg, animate);
    if (line.hoist) line.hoist.tub = this.tub;
    this.speed = 1;
    // 발판 없이 도는 그물(3단계 정어리 배)
    this.auto = false;

    // 기계: 롤러 축이 바다와 나란하게(앞 = 기계 기준 -z)
    const w = makeNetWinch();
    this.w = w;
    this.root = w.root;
    this.root.position.set(this.mx, DECK_Y, this.mz);
    this.root.rotation.y = this.yaw;
    game.scene.add(this.root);
    const side = Math.abs(Math.sin(this.yaw)) > 0.5;
    const ex = side ? 0.85 : 1.65;
    const ez = side ? 1.65 : 0.85;
    game.obstacles.push({ x0: this.mx - ex, x1: this.mx + ex, z0: this.mz - ez, z1: this.mz + ez });

    // 그물 테
    const hoop = makeNetHoop(1.3);
    this.net = hoop.root;
    this.load = new THREE.Group();
    this.load.position.y = -0.45;
    this.net.add(this.load);
    game.scene.add(this.net);
    this.ropes = [makeRope('#ecd7a4', 0.05), makeRope('#ecd7a4', 0.05)];
    for (const r of this.ropes) game.scene.add(r);

    this.btn = makeFootButton();
    this.btn.position.set(cfg.button[0], DECK_Y, cfg.button[1]);
    game.scene.add(this.btn);

    // 쉬는 자세: 테를 거의 곧게 세워(REST_TILT) 기계 바다 쪽 턱에 걸쳐 놓는다. 테 아래쪽이 받침 턱에 닿고
    // 그물 자루는 바다 쪽으로 불룩하다(허공에 떠 있지 않게 접점을 계산해서 놓는다).
    this.reach = cfg.reach || [6.0, 7.0];
    this.out = out;
    this.camLead = cfg.cam || 0;
    const R = 1.3;
    const lip = { y: 0.47, z: -0.8 }; // 받침 턱(기계 기준)
    this.restRot = new THREE.Euler(REST_TILT, this.yaw, 0, 'YXZ');
    this.restPos = this.local(-0.3, DECK_Y + lip.y + R * Math.sin(REST_TILT), lip.z - R * Math.cos(REST_TILT), new THREE.Vector3());
    this.net.rotation.order = 'YXZ';
    this.net.position.copy(this.restPos);
    this.net.rotation.copy(this.restRot);
    this.state = 'idle';
    this.k = 0;
    this.from = new THREE.Vector3();
    this.to = new THREE.Vector3();
    this.caught = [];
    // 쏟는 박자(한 마리씩 0.07초)와 이번에 쏟은 황금 참치 수
    this.dumpT = 0;
    this.dumpGold = 0;
    this.tx = cfg.tub[0];
    this.tz = cfg.tub[1];
    if (animate) {
      game.popIn(this.root);
      game.popIn(this.net);
      game.popIn(this.btn);
    }
  }

  setTurbo(on) {
    this.speed = on ? ECON.turboMult : 1;
  }

  // 3단계 황금 그물: 테와 그물을 금빛으로(이 그물의 재질만 따로 떼어 칠한다). 한 번만
  setGoldNet() {
    if (this.goldNet) return;
    this.goldNet = true;
    const gold = new THREE.Color('#f2c14e');
    this.net.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      o.material = o.material.clone();
      o.material.color.lerp(gold, 0.75);
      o.material.metalness = Math.max(o.material.metalness || 0, 0.5);
    });
  }

  // ── 3단계 정어리 그물(kingdom.js)이 바꿔 끼우는 갈고리. 1단계 그물은 아래 그대로다 ──
  // 잡은 것을 쏟을 상자
  makeTub(cfg, animate) {
    return new FishTub(this.game, cfg.tub, animate);
  }

  // 한 번에 퍼 담는 수(황금 그물을 사면 큰 그물 둘이 더 많이)
  catchN() {
    return this.game.unlocked && this.game.unlocked.has('goldnet') ? ECON.kingdom.goldnet.catch : ECON.netCatch;
  }

  // 그물 안에 채울 i번째 물고기(황금 확률 chance)
  makeFish(i, chance) {
    const g = this.game;
    const gold = Math.random() < chance;
    // 물때가 몰고 온 황금 참치를 센다(끝날 때 '황금 참치 n마리')
    if (gold && g.tide) g.tide.onGold();
    return makeTuna(0.62 + Math.random() * 0.08, gold);
  }

  // 쏟은 한 마리를 상자에(황금은 한 마리마다 음이 올라가고 상자 위에 금빛이 튄다)
  dumpFish(f) {
    const g = this.game;
    this.tub.addFish(f);
    g.onCatch(f, true);
    g.audio.pop(this.mx, this.mz);
    if (f.userData.gold) {
      g.audio.goldNote(this.dumpGold++, this.mx, this.mz);
      g.particles.emit(_p.set(this.tx, DECK_Y + 0.9, this.tz), { count: 6, colors: ['#ffd04a', '#fff0a6', '#ffffff'], speed: 2.4, up: 3.4, size: 0.07, life: 0.6, gravity: -7 });
    }
  }

  // 기계 기준 좌표(앞쪽 = -z) → 월드
  local(lx, y, lz, out) {
    out.set(lx, 0, lz).applyAxisAngle(_Y, this.yaw).add(this.base);
    out.y = y;
    return out;
  }

  get pressed() {
    const p = this.game.player;
    return inZone(this.zone, p.x, p.z);
  }

  go(state, to) {
    this.state = state;
    this.k = 0;
    this.from.copy(this.net.position);
    if (to) this.to.copy(to);
  }

  update(dt, t) {
    const g = this.game;
    // 발판을 밟았거나 발판 없이 도는 그물(정어리 배)
    const press = this.pressed;
    // 3단계 황금 그물(goldNet, 황금 그물을 산 큰 그물에만): 금빛 물결 동안에는 혼자 던진다(물결 동안 던진 그물은 끝나도 상자에 다 쏟고 돌아온다).
    // 물결이 오면 발판을 떠나 물속에 멈춰 있던 그물도 이어서 돈다. 물결이 끝난 뒤에는 쉬는 자리로 돌아와서야 푼다
    if (this.goldNet) {
      if (this.game.tide && this.game.tide.active) this.tideRun = true;
      else if (this.state === 'idle') this.tideRun = false;
    }
    const on = press || this.auto || !!this.tideRun;
    pressFootButton(this.btn, press, dt, t);
    this.tub.update(dt, t);
    // 밟고 있어야 돈다. 다만 그물이 허공에 멈춰 떠 있지는 않게 한다:
    // 던지는 중·쏟는 중이면 끝까지 가고, 끌어올리는 중이면 물로 도로 미끄러진다(물속에서는 그 자리에서 기다린다).
    const run = on ? dt * this.speed : 0;
    const free = dt * this.speed;
    let spin = 0;
    switch (this.state) {
      case 'idle': {
        this.net.position.lerp(this.restPos, Math.min(1, dt * 6));
        this.net.rotation.x += (REST_TILT - this.net.rotation.x) * Math.min(1, dt * 6);
        this.net.rotation.z *= 0.8;
        if (on) {
          if (this.tub.space() >= this.catchN()) {
            this.throwN = this.catchN();
            this.go('out', this.local(0.5 + (Math.random() - 0.5) * 2.2, REST_Y, -(this.reach[0] + Math.random() * (this.reach[1] - this.reach[0])), _p));
            g.audio.whoosh();
            if (press) g.player.avatar.play('throw', 1.2);
          } else if (press) {
            g.ui.bubble(`net-${this.line.id}`, _p.set(this.mx, DECK_Y + 2.6, this.mz), '상자가 꽉 찼어요', 'warn');
          }
        }
        break;
      }
      case 'out': {
        // 테가 넘어가며 참치 떼 한가운데로 날아가 펼쳐진다
        this.k = Math.min(1, this.k + free / 0.85);
        const e = ease.inOutCubic(this.k);
        this.net.position.lerpVectors(this.from, this.to, e);
        this.net.position.y += Math.sin(this.k * Math.PI) * 1.6;
        this.net.rotation.x = REST_TILT * (1 - e);
        spin = -free * 8;
        if (this.k >= 1) {
          g.splash(this.to.x, this.to.z, 1.7);
          this.go('scoop');
          // 그물 안에 물고기를 채운다. 황금 확률은 game이 정한다(금빛 물결 동안 높아진다)
          const chance = g.goldChanceNet();
          const n = this.throwN || this.catchN();
          for (let i = 0; i < n; i++) {
            const f = this.makeFish(i, chance);
            const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
            const r = 0.25 + Math.random() * 0.4;
            f.position.set(Math.cos(a) * r, -0.08 * (i % 3), Math.sin(a) * r);
            f.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * 6.28, (Math.random() - 0.5) * 0.8);
            f.userData.id = i;
            this.load.add(f);
            this.caught.push(f);
          }
          // 참치 나라(nation.js)가 netCatch를 받아 참치 떼가 몰릴 때 큰 그물에 참치를 더 담는다.
          if (g.emit) g.emit('netCatch', this, n, chance);
        }
        break;
      }
      case 'scoop':
        this.k = Math.min(1, this.k + run / 0.55);
        this.net.rotation.x = 0;
        this.net.position.y = REST_Y - 0.06 - Math.sin(this.k * Math.PI) * 0.35;
        if (Math.random() < run * 20) g.particles.emit(_p.copy(this.net.position).setY(0.05), { count: 3, colors: ['#ffffff', '#cdeffa'], speed: 1.8, up: 3.2, size: 0.09, life: 0.6, spread: 4 });
        if (this.k >= 1) {
          g.splash(this.net.position.x, this.net.position.z, 1.4);
          this.go('haul', this.local(-0.3, DECK_Y + 2.4, -1.3, _p));
          g.audio.reel(this.mx, this.mz);
        }
        break;
      case 'haul': {
        // 물 위를 끌려오다가 부두 턱 앞에서 들어 올려진다
        // 발판에서 내려오면 허공에 멈추지 않고 밧줄이 풀려 물로 도로 미끄러진다
        if (on) this.k = Math.min(1, this.k + run / 1.7);
        else this.k = Math.max(0, this.k - dt * 0.4);
        const e = ease.inOutCubic(this.k);
        this.net.position.lerpVectors(this.from, this.to, e);
        const lift = THREE.MathUtils.smoothstep(this.k, 0.15, 0.82);
        this.net.position.y = this.from.y + (this.to.y - this.from.y) * lift;
        spin = run * 10;
        if (this.k < 0.5 && Math.random() < run * 30) g.particles.emit(_p.copy(this.net.position).setY(Math.max(0.05, this.net.position.y - 0.7)), { count: 3, colors: ['#ffffff', '#cdeffa'], speed: 0.8, up: 0.5, size: 0.08, life: 0.6, spread: 6 });
        if (on && Math.random() < dt * 6) g.audio.reel();
        if (this.k >= 1) {
          this.go('dump');
          this.dumpT = 0;
          this.dumpGold = 0;
        }
        break;
      }
      case 'dump':
        this.k = Math.min(1, this.k + free / 0.55);
        this.net.rotation.z = Math.sin(this.k * Math.PI) * 0.7;
        // 한 마리씩 0.07초 간격으로 쏟는다(한 프레임에 하나씩이면 소리 한 번으로 뭉쳐 황금이 몇 마리인지 알 수 없다)
        this.dumpT -= free;
        if (this.caught.length && this.k > 0.25 && this.dumpT <= 0) {
          this.dumpT = 0.07;
          this.dumpFish(this.caught.pop());
          if (!this.caught.length && this.dumpGold >= 2) g.ui.floatText(_p.set(this.tx, DECK_Y + 2.0, this.tz), `황금 ×${this.dumpGold}`, 'money tip big');
        }
        if (this.k >= 1 && !this.caught.length) this.go('back', this.restPos);
        break;
      case 'back': {
        // 빈 그물을 다시 세워 기계 턱에 걸쳐 놓는다
        this.k = Math.min(1, this.k + Math.max(run, dt * 0.6) / 0.5);
        const e = ease.inOutCubic(this.k);
        this.net.position.lerpVectors(this.from, this.to, e);
        this.net.rotation.x = REST_TILT * e;
        this.net.rotation.z *= 0.8;
        if (this.k >= 1) this.state = 'idle';
        break;
      }
      default:
        break;
    }
    for (const f of this.caught) f.userData.tail.rotation.y = Math.sin(t * 24 + f.userData.id) * 0.7;
    this.w.drum.rotation.x += spin;
    this.w.gear.rotation.x += spin * 0.5;
    for (const r of this.w.rollers) r.rotation.x -= spin * 1.4;
    // 드럼 양끝에서 그물 테까지 밧줄
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      this.local(1.12 + s * 0.3, DECK_Y + 0.8, 0, _a);
      _b.set(1.3 * s, 0, 0).applyEuler(this.net.rotation).add(this.net.position);
      this.ropes[i].userData.span(_a, _b);
    }
  }
}
