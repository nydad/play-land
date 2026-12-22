// 레이저 링 손질대: 레일 끝에 매달린 참치를 파란 구슬 고리 속으로 내리며 한 토막씩 썬다.
// 썬 스테이크는 라인 곁 패드에 탑으로 쌓인다(플레이어가 와서 줍는다).
// 레이저는 제 라인 더미만 채운다. 더미가 차면 넘기지 않고 그 라인이 멈춘다(작은 불편으로 남긴다). 4단계 문부터 더미는 작다. 더미 사이 고르기는
// 나눔 일꾼(hauler.js)과 대왕 참치 해체 고기(giant.js spillPlan: 모자란 더미로)가 맡는다
import * as THREE from 'three';
import { DECK_Y, ECON, CAMERA, HEAP_PAD } from './config.js';
import { TUNA_FULL, HERO_LEN, disposeTuna } from './art/tunaProxy.js';
import { makeLaserStation, makeHook, LASER_RING_Y } from './art/machines.js';
import { Stack, layouts } from './stack.js';
import { STEAK_H } from './art/items.js';
import { ease } from './fx.js';

const RING_Y = DECK_Y + LASER_RING_Y;
const _p = new THREE.Vector3();

export class LaserStation {
  constructor(game, line, animate = false) {
    this.game = game;
    this.line = line;
    this.hoist = line.hoist;
    const [x, z] = line.rail.end;
    this.x = x;
    this.z = z;
    const st = makeLaserStation();
    this.st = st;
    this.root = st.root;
    this.root.position.set(x, DECK_Y, z);
    this.root.rotation.y = CAMERA.yaw + Math.PI / 2;
    game.scene.add(this.root);
    // 막는 자리는 모델을 따라 구슬 고리(반지름 0.78 + 구슬)와 양쪽 기둥 둘로 나눈다. 반지름 1.2 원 하나로 막으면
    // 2번 레이저와 얼음 통 사이 틈이 캐릭터 폭보다 좁아져 남쪽 마당을 동쪽으로만 돌아가야 한다.
    game.obstacles.push({ x, z, r: 0.9 });
    const yaw = CAMERA.yaw + Math.PI / 2;
    for (const s of [-1, 1]) game.obstacles.push({ x: x + s * 1.05 * Math.cos(yaw), z: z - s * 1.05 * Math.sin(yaw), r: 0.25 });
    // 스테이크 탑 패드: 썬 스테이크가 날아가 탑으로 쌓인다(플레이어는 패드 둘레에서 집는다)
    const [hx, hz] = line.heap;
    const P = HEAP_PAD;
    this.floor = game.addDecal(hx, hz, P.hx * 2 + 0.3, P.hz * 2 + 0.3, { color: 'rgba(255,255,255,0.95)', fill: 'rgba(120,84,66,0.3)', dash: false });
    game.obstacles.push({ x0: hx - P.hx, x1: hx + P.hx, z0: hz - P.hz, z1: hz + P.hz });
    this.heapRoot = new THREE.Group();
    this.heapRoot.position.set(hx, DECK_Y + STEAK_H / 2, hz);
    game.scene.add(this.heapRoot);
    // 4단계 문(참치 파티)부터는 더미가 작다(ECON.party.heapCap: 파티 모듈 capHeaps가 이미 선 더미도 줄인다)
    const cap = game.unlocked.has('partygate') ? Math.min(ECON.heapCap, ECON.party.heapCap) : ECON.heapCap;
    this.heap = new Stack(game, this.heapRoot, layouts.towers(P.cols, P.rows, P.gap, P.gap, STEAK_H, P.perTower, CAMERA.yaw), cap);
    // 내려오는 갈고리와 줄
    this.hook = makeHook();
    this.hook.visible = false;
    game.scene.add(this.hook);
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), new THREE.MeshStandardMaterial({ color: '#2b3442', roughness: 0.5 }));
    this.cable.visible = false;
    game.scene.add(this.cable);
    this.pivot = new THREE.Group();
    game.scene.add(this.pivot);
    this.state = 'idle';
    this.fish = null;
    this.speed = 1;
    // 기계 터보: 써는 단계만 빨라진다(내리기·쉬기는 그대로)
    this.cutMult = 1;
    this.flash = 0;
    this.t = 0;
    this.k = 0;
    this.cuts = 0;
    // 꽉 찼다는 소리는 탑이 한참 비워졌다가 다시 찰 때만 낸다(일꾼이 몇 개 집어 갈 때마다 울리지 않게)
    this.fullArmed = false;
    this.capCol = new THREE.Color('#7fd4ff');
    if (animate) {
      game.popIn(this.root);
      game.popIn(this.floor);
    }
  }

  setFast(on) {
    this.speed = on ? ECON.laserMult : 1;
    const c = on ? '#ff7ad9' : '#b78bff';
    this.st.glow.material.color.set(c);
    this.st.sheet.material.color.set(on ? '#ffb0ea' : '#d8a8ff');
    this.capCol.set(on ? '#ff9be6' : '#7fd4ff');
  }

  setTurbo(on) {
    this.cutMult = on ? ECON.turboLaser : 1;
  }

  // 3단계 플라즈마 레이저: 한 번 더 빨라지고 빛이 초록빛 도는 하늘색으로
  setPlasma(on) {
    this.plasma = on ? ECON.kingdom.laserMult : 1;
    if (!on) return;
    this.st.glow.material.color.set('#5dffb1');
    this.st.sheet.material.color.set('#b7ffe0');
    this.capCol.set('#7dffc8');
  }

  setGold(on) {
    this.st.ring.material.color.set(on ? '#f2c14e' : '#2d7fc8');
    this.st.ring.material.metalness = on ? 0.8 : 0.4;
  }

  get supplyRoom() {
    const party = this.game.mods.party;
    const limit = party && !party.partyTime?.preparing ? ECON.party.stock.heap : this.heap.capacity;
    return Math.max(0, Math.min(limit, this.heap.capacity) - this.heap.count);
  }

  update(dt, t) {
    const g = this.game;
    const full = this.heap.full;
    if (this.heap.count <= this.heap.capacity - 12) this.fullArmed = true;
    else if (full && this.fullArmed) {
      this.fullArmed = false;
      g.audio.full();
    }
    const st = this.st;
    this.flash = Math.max(0, this.flash - dt * 6);
    const cutting = this.state === 'cut';
    st.sheet.material.opacity = this.flash * 0.55 + (cutting ? 0.12 : 0);
    st.beam.material.opacity = this.flash * 0.95;
    st.glow.material.opacity = this.flash * 0.5 + (cutting ? 0.15 + Math.sin(t * 30) * 0.05 : 0);
    // 셋 다 더하기 섞기라 투명도 0이면 보이지 않는다: 쉬는 동안은 숨겨 그리기 호출을 줄인다(양면 막은 앞뒤 두 번 그린다)
    st.sheet.visible = st.sheet.material.opacity > 0;
    st.beam.visible = st.beam.material.opacity > 0;
    st.glow.visible = st.glow.material.opacity > 0;
    st.beam.rotation.y = st.glow.rotation.y = t * (cutting ? 7 : 0.5);
    for (const c of st.caps) {
      c.material.emissive.copy(this.capCol);
      c.material.emissiveIntensity = full ? 0.3 + Math.abs(Math.sin(t * 5)) * 0.8 : 0.7 + this.flash * 1.6;
    }
    // 구슬 고리는 레이저가 빨라진 만큼(레이저 강화·터보·플라즈마) 빨리 돈다(보이는 성장: 그림만, 너무 빠르면 흐려 보여 2.6배까지).
    // 산 순간에는 잠깐 더 빨리 돈다(spinUp: showoff.js가 1로 놓으면 1초쯤에 걸쳐 0으로)
    const fast = Math.min(2.6, this.speed * this.cutMult * (this.plasma || 1));
    if (this.spinUp > 0) this.spinUp = Math.max(0, this.spinUp - dt);
    st.ring.rotation.y += dt * (cutting ? 2.2 : 0.3) * fast * (1 + 5 * (this.spinUp || 0));

    switch (this.state) {
      case 'idle':
        if (this.hoist.frontReady() && this.supplyRoom >= (g.unlocked.has('partygate') ? ECON.steaksPerTuna : 1)) {
          const fish = this.hoist.takeFront();
          this.fish = fish;
          // 꼬리 매단 점에 회전축을 두고, 축을 아래로 내리며 고리에 밀어 넣는다
          const top = new THREE.Vector3(this.x, this.hoist.b.y - 0.5, this.z);
          this.pivot.position.copy(top);
          this.pivot.scale.set(1, 1, 1);
          this.pivot.updateMatrixWorld(true);
          this.pivot.attach(fish);
          this.len = TUNA_FULL * fish.userData.scale;
          this.travel = this.len + 0.16 * HERO_LEN * fish.userData.scale;
          this.top0 = top.y;
          this.state = 'drop';
          this.k = 0;
          this.hook.visible = true;
          this.cable.visible = true;
        }
        break;
      case 'drop': {
        // 주둥이가 고리에 닿을 때까지 내린다
        this.k = Math.min(1, this.k + dt / 0.4);
        const e = ease.inOutCubic(this.k);
        const target = RING_Y + this.len;
        this.pivot.position.y = this.top0 + (target - this.top0) * e;
        if (this.k >= 1) {
          this.state = 'cut';
          this.t = 0;
          this.cuts = 0;
          this.fish.userData.body.userData.tuna.clipY = RING_Y - 0.03;
        }
        break;
      }
      case 'cut': {
        if (full && !g.unlocked.has('partygate')) {
          g.ui.bubble(`laser-${this.line.id}`, _p.set(this.x, DECK_Y + 3.0, this.z), '더미가 꽉 찼어요', 'warn');
          break;
        }
        this.t += dt * this.speed * this.cutMult * (this.plasma || 1);
        const n = ECON.steaksPerTuna;
        // 한 토막 두께만큼씩 고리 속으로 내려간다. 고리 아래는 그려지지 않는다.
        const p = this.cuts + ease.inOutCubic(Math.min(1, this.t / ECON.cutInterval));
        this.pivot.position.y = RING_Y + this.len - this.travel * (p / n);
        this.fish.userData.tail.rotation.y = Math.sin(t * 18) * 0.25;
        if (this.t >= ECON.cutInterval) {
          this.t -= ECON.cutInterval;
          this.cuts++;
          this.spawnSteak(this.fish.userData.gold);
          this.flash = 1;
          g.audio.zap(this.x, this.z);
          g.audio.chop(this.x, this.z);
          _p.set(this.x, RING_Y, this.z);
          g.juice.star(this.x, RING_Y, this.z, 0.9, this.fish.userData.gold ? '#ffd66b' : '#d9b8ff', { dur: 0.16, a: 0.8 });
          g.juice.glow(this.x, DECK_Y, this.z, 1.9, this.fish.userData.gold ? '#ffb52e' : '#a46bff', { dur: 0.22, a: 0.5 });
          g.particles.emit(_p, { count: 12, colors: ['#e9d4ff', '#b78bff', '#ffffff'], speed: 3.6, up: 1.6, size: 0.05, life: 0.35, gravity: -5 });
          g.particles.emit(_p, { count: 5, colors: ['#ff8f6b', '#ffb184'], speed: 2, up: 1.5, size: 0.07, life: 0.5 });
          if (this.cuts >= n) {
            disposeTuna(this.fish);
            this.fish = null;
            this.state = 'rest';
            this.k = 0;
          }
        }
        break;
      }
      case 'rest':
        this.k += dt;
        if (this.k > 0.25) {
          this.state = 'idle';
          this.hook.visible = false;
          this.cable.visible = false;
          this.pivot.scale.set(1, 1, 1);
        }
        break;
      default:
        break;
    }
    if (this.hook.visible) {
      this.hook.position.set(this.x, this.pivot.position.y + 0.5, this.z);
      const top = this.hoist.b.y;
      const len = Math.max(0.05, top - this.hook.position.y);
      this.cable.scale.y = len;
      this.cable.position.set(this.x, this.hook.position.y + len / 2, this.z);
    }
  }

  spawnSteak(gold) {
    const g = this.game;
    if (this.heap.full && g.unlocked.has('partygate')) {
      g.mods.party?.sellSteakOverflow(g.steakOverflowValue(gold));
      return;
    }
    const s = g.pools.steak(gold);
    const a = Math.random() * Math.PI * 2;
    s.position.set(this.x + Math.cos(a) * 0.5, RING_Y - 0.1, this.z + Math.sin(a) * 0.5);
    g.scene.add(s);
    this.heap.add(s, { dur: 0.55, arc: 1.6 });
  }
}
