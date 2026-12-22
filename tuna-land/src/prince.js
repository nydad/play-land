// 꼬마 왕자: 왕실 행차 때 임금님의 어린 아들이 썰매에서 뛰어내려 광장을 돌아다닌다(kingdom.js RoyalDirector가 돌린다).
// off(썰매가 없다) → seated(썰매에 앉았다) → loose(뛰어다닌다) → carried(목말) → home(발판에 선 어깨 위에서 황금 대뱃살을 바친다) → seated
// back은 데려다주기 전에 행차가 끝났을 때다: 제 발로 썰매로 돌아간다.
// 다가가면 까르르 웃으며 정한 횟수만 달아나고, 그다음에는 서서 잡혀 준다. 내버려 두면 제가 달려와 목말을 탄다.
// 밖에 있는 동안(out)은 발판을 비워도 대뱃살이 왕에게 간다(RoyalDirector.tended): 데리러 다니느라 접시를 잃는 일이 없다.
// 장인 전에는 플레이어가 해체 발판에서 직접 썰어야 하니 썰매에 얌전히 앉아 있는다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DECK_Y, KINGDOM } from './config.js';
import { H } from './art/palette.js';
import { Survivor, look, HEAD_TOP, HIP_Y } from './art/survivor.js';
import { crownMesh } from './art/kingdom.js';
import { quiet, aside, turn } from './fx.js';

// first: 첫 행차에서 썰매가 선 뒤 뛰어내리기까지(초). 발판이 무엇인지 먼저 겪게 한다
// later: 그 뒤로는 오는 썰매에서 이만큼 만에 먼저 뛰어내린다(행차는 짧으면 10초다). left: 이만큼은 남아 있어야 내려온다
// near: 이 안으로 다가가면 달아난다(뛰어내리고 calm초는 봐준다). dodges: 처음과 그 뒤에 달아나는 횟수. touch: 잡히는 거리. give: 이만큼 지나면 제가 온다
const PRINCE = { first: 6, later: 2.4, left: 25, walk: 3.6, dash: 8.5, near: 2.2, calm: 1.2, dodges: [1, 2], touch: 1.0, rest: 2.5, give: 14, plates: 3, gap: 0.25, size: 0.68 * H };
// 쉬어 가는 자리. 어느 둘 사이든 곧게 뚫려 있고, 패드(강화 패드까지)·발판에서 떨어져 있다: 쫓아가다 엉뚱한 것을 사지 않게.
// 내리면 늘 첫 자리로 간다: 폰에서는 발판에 선 채로 여기만 보인다
export const SPOTS = [[-28.4, -3.2], [-30.4, -4.3], [-27.7, 0.6], [-26.2, 3.2], [-25.4, -1.6]];
// 썰매에서 뛰어내려 서는 자리와 앉는 자리(썰매 기준. 지붕 남쪽 모서리에 걸터앉는다: 안쪽은 지붕에, 동쪽 끝은 발판 말풍선에 가린다),
// 목말 자리(플레이어 기준)
const LAND = [2.3, -1.4];
const SEAT = [-0.95, 1.78, 0.6];
const SEAT_YAW = -0.2;
const SHOULDER = [0, 1.08, -0.1];
// 파란 코트(왕의 붉은 코트를 입히면 목말을 태웠을 때 플레이어의 빨간 파카에 묻힌다)에 붉은 모자(금빛 모자 위에서는 왕관이 안 보인다)
const LOOK = { coat: '#2f6fd0', hat: '#b3263a', pants: '#f4efe6' };
// 왕관이 앉는 높이(아바타 모델 높이)와 기운 각
const CROWN_Y = HEAD_TOP - 0.045;
const TILT = 0.3;
const _p = new THREE.Vector3();
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// 머리보다 큰 왕관. 금과 보석을 꼭짓점 색으로 구워 한 번에 그린다
function bigCrown() {
  const g = crownMesh(0.17, 0.13);
  g.updateMatrixWorld(true);
  const parts = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const q = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const { r, g: gr, b } = o.material.color;
    q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).map((_, i) => [r, gr, b][i % 3]), 3));
    parts.push(q);
  });
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, emissive: '#ffb52e', emissiveIntensity: 0.25 }));
  m.castShadow = true;
  return m;
}

export class Prince {
  constructor(game, royal) {
    this.game = game;
    this.royal = royal;
    this.state = 'off';
    // 지금 상태로 지낸 시간(초)
    this.t = 0;
    this.position = new THREE.Vector3();
    this.yaw = 0;
    this.goal = [0, 0];
    this.spot = 0;
    this.speed = 0;
    this.pause = 0;
    this.dodges = 0;
    this.left = 0;
    this.given = 0;
    // 이번 행차에 이미 다녀왔다
    this.done = false;
    this.air = { k: 1, dur: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), yaw: 0 };
    const civ = game.people.batches.civ;
    // 손님 묶음이 꽉 찼으면 이 판에는 왕자가 없다
    this.avatar = civ.actors.length < civ.capacity ? quiet(() => new Survivor(civ, look(LOOK), { size: PRINCE.size })) : null;
    if (!this.avatar) return;
    this.crown = aside(bigCrown);
    this.avatar.root.add(this.crown);
    this.avatar.root.rotation.order = 'YXZ';
    this.reset();
  }

  // 썰매 밖에 있다(뛰어다니거나 목말을 탔다)
  get out() {
    return this.state === 'loose' || this.state === 'carried';
  }

  // 데리러 갈 수 있다
  get loose() {
    return this.state === 'loose';
  }

  // 아직 한 번도 데려다준 적이 없다
  get fresh() {
    return !this.game.firsts.has('prince1');
  }

  get flying() {
    return this.air.k < 1;
  }

  set(state) {
    this.state = state;
    this.t = 0;
  }

  // 지금 자리에서 parent 위의 at(parent 기준)으로 깡충 뛰어 옮겨 간다
  hop(parent, at, yaw, dur = 0.45) {
    const r = this.avatar.root;
    const A = this.air;
    r.getWorldPosition(A.from);
    parent.worldToLocal(A.from);
    this.yaw += r.parent.rotation.y - parent.rotation.y;
    parent.add(r);
    A.to.set(...at);
    A.yaw = yaw;
    A.k = 0;
    A.dur = dur;
  }

  // 곧바로 썰매에 앉힌다: 배·놀이기구를 타러 갈 때와 썰매가 떠난 뒤
  reset() {
    if (!this.avatar) return;
    const { sled } = this.royal;
    sled.add(this.avatar.root);
    this.avatar.root.position.set(...SEAT);
    this.avatar.root.rotation.set(0, SEAT_YAW, 0);
    this.yaw = SEAT_YAW;
    this.air.k = 1;
    this.avatar.visible = sled.visible;
    this.set(sled.visible ? 'seated' : 'off');
  }

  update(dt, t) {
    if (!this.avatar) return;
    const g = this.game;
    const R = this.royal;
    this.t += dt;
    let speed = 0;
    if (this.state === 'off') {
      if (!R.sled.visible) return;
      this.done = false;
      this.reset();
    } else if (!R.sled.visible) {
      this.reset();
      return;
    }
    const here = g.player.x <= KINGDOM.floor.x1 + 1;
    if (this.out && (!R.live || !here)) this.leave();
    if (this.flying) this.fly(dt);
    else if (this.state === 'seated') {
      const bar = R.kingdom.bar;
      const debut = R.visits === 1;
      // 곧 끝날 행차에는 내리지 않는다(내리자마자 돌아가면 헛것을 본 것 같다)
      const ok = R.state === 'come' ? !debut : R.live && R.tLeft >= PRINCE.left && R.need - R.got > PRINCE.plates;
      if (this.done || !here || !ok || !bar || !bar.cutterHired) this.t = 0;
      else if (this.t >= (debut ? PRINCE.first : PRINCE.later)) this.jump();
    } else if (this.state === 'loose') speed = this.play(dt);
    else if (this.state === 'carried') {
      this.avatar.cheer(0.2);
      if (R.onPad && R.wants()) this.home();
    } else if (this.state === 'home') this.offer(dt);
    else if (this.state === 'back') {
      speed = PRINCE.dash;
      if (this.run(this.beside(), speed, dt)) this.board();
    }
    // 썰매 곁을 벗어난 뒤에 띄운다(왕의 말풍선과 겹치지 않게)
    if (this.state === 'loose' && this.fresh && this.t > PRINCE.calm) g.ui.bubble('prince', _p.set(this.position.x, DECK_Y + 1.75, this.position.z), '꼬마 왕자를 데려와요', 'now');
    this.avatar.update(dt, speed, false);
    this.draw(t);
  }

  // 썰매 곁
  beside() {
    const s = this.royal.sled.position;
    return [s.x + LAND[0], s.z + LAND[1]];
  }

  // 썰매에 오른다
  board() {
    this.hop(this.royal.sled, SEAT, SEAT_YAW);
    this.set('seated');
  }

  // ── 썰매에서 내려 뛰어논다 ──
  jump() {
    this.dodges = PRINCE.dodges[this.fresh ? 0 : 1];
    this.spot = 0;
    this.goal = SPOTS[0];
    this.speed = PRINCE.walk;
    this.pause = 0;
    this.set('loose');
    const [x, z] = this.beside();
    this.position.set(x, DECK_Y, z);
    this.hop(this.game.scene, [x, DECK_Y, z], Math.PI / 2, 0.5);
    this.giggle();
  }

  // 돌려주는 값은 이번 프레임의 걸음 속도
  play(dt) {
    const p = this.game.player;
    const q = this.position;
    const near = Math.hypot(p.x - q.x, p.z - q.z);
    const dashing = this.speed === PRINCE.dash;
    if (this.t > PRINCE.give && !dashing) this.dodges = 0;
    // 다 달아났으면 서서 웃으며 기다린다. 너무 오래 걸리면 제가 달려간다(카운터 뒤에 있어 길이 막혔으면 혼자 썰매로 가서 바친다)
    if (!this.dodges && !dashing) {
      if (near < PRINCE.touch) {
        this.lift();
        return 0;
      }
      if (this.t > PRINCE.give) {
        const see = this.clear(q.x, q.z, p.x, p.z);
        if (this.run(see ? [p.x, p.z] : this.beside(), PRINCE.dash, dt) && !see) this.home();
        return PRINCE.dash;
      }
      this.look(p.x, p.z, dt);
      this.avatar.cheer(0.2);
      return 0;
    }
    if (this.dodges && !dashing && near < PRINCE.near && this.t > PRINCE.calm) this.dodge();
    if (this.pause > 0) {
      this.pause -= dt;
      this.look(p.x, p.z, dt);
      this.avatar.cheer(0.2);
      return 0;
    }
    const v = this.speed;
    if (this.run(this.goal, v, dt)) {
      this.speed = PRINCE.walk;
      this.pause = PRINCE.rest;
      // 행차마다 다른 차례로 돈다
      this.spot = (this.spot + 1 + (this.royal.visits % 4)) % SPOTS.length;
      this.goal = SPOTS[this.spot];
    }
    return v;
  }

  // 까르르 웃으며 플레이어에게서 가장 먼 자리나 그다음 자리(행차마다 번갈아)로 달아난다
  dodge() {
    const g = this.game;
    const p = g.player;
    const far = ([x, z]) => Math.hypot(x - p.x, z - p.z);
    this.goal = [...SPOTS].sort((a, b) => far(b) - far(a))[this.royal.visits % 2];
    this.spot = SPOTS.indexOf(this.goal);
    this.speed = PRINCE.dash;
    this.pause = 0;
    this.dodges--;
    this.giggle();
    this.say('까르르!');
    g.juice.puffs(this.position.x, DECK_Y + 0.1, this.position.z, { n: 6, r: 0.2, size: 0.22, dur: 0.45 });
  }

  // 목말
  lift() {
    const g = this.game;
    const p = g.player;
    this.set('carried');
    this.hop(p.root, SHOULDER, 0, 0.35);
    this.say('목말!');
    g.firsts.add('prince1');
    g.juice.ring(p.x, DECK_Y + 0.05, p.z, 1.1, '#ffe08a');
    g.audio.pop(p.x, p.z);
    g.audio.whoosh(p.x, p.z);
    g.buzz(20);
    p.avatar.play('yes');
  }

  // ── 접시 바치기 ──
  home() {
    this.left = PRINCE.plates;
    this.given = 0;
    this.pause = 0;
    this.set('home');
  }

  // 황금 대뱃살을 하나씩 바친다. 마지막 접시를 받는 순간 receive 안에서 행차가 끝날 수 있어 접시마다 wants()를 다시 묻는다
  offer(dt) {
    const g = this.game;
    const R = this.royal;
    this.pause -= dt;
    this.avatar.cheer(0.2);
    if (this.pause > 0) return;
    if (this.left > 0 && R.wants()) {
      this.pause = PRINCE.gap;
      this.left--;
      this.given++;
      const dish = g.pools.otoro(true);
      this.avatar.root.getWorldPosition(dish.position);
      dish.position.y += 0.9;
      g.scene.add(dish);
      this.avatar.play('interact', 2);
      R.receive(dish);
      return;
    }
    if (this.given) {
      // 왕과 발판의 말풍선 오른쪽 옆에 띄운다(접시 수를 가리지 않게)
      const p = g.player;
      this.position.set(p.x + 2.4, DECK_Y, p.z);
      this.say(`+${this.given}접시`);
    }
    this.avatar.cheer(1.2);
    this.done = true;
    this.board();
  }

  // 데려다주기 전에 행차가 끝났거나 플레이어가 섬을 떠났다
  leave() {
    const p = this.game.player;
    if (this.state === 'carried') {
      this.position.set(p.x, DECK_Y, p.z);
      this.hop(this.game.scene, [p.x, DECK_Y, p.z], p.root.rotation.y, 0.25);
    }
    this.set('back');
  }

  // ── 몸 ──
  // at 쪽으로 speed로 달린다. 다 왔으면 true
  run(at, speed, dt) {
    const q = this.position;
    const dx = at[0] - q.x;
    const dz = at[1] - q.z;
    const d = Math.hypot(dx, dz);
    const k = Math.min(1, (speed * dt) / Math.max(d, 1e-6));
    q.x += dx * k;
    q.z += dz * k;
    if (d > 0.05) this.look(at[0], at[1], dt);
    return k >= 1;
  }

  look(x, z, dt) {
    const q = this.position;
    this.yaw = turn(this.yaw, Math.atan2(x - q.x, z - q.z), Math.min(1, dt * 12));
  }

  // 곧게 뚫렸나
  clear(x0, z0, x1, z1) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25);
    for (let i = 1; i < n; i++) if (!this.game.walkable(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.3)) return false;
    return true;
  }

  fly(dt) {
    const A = this.air;
    const r = this.avatar.root;
    A.k = Math.min(1, A.k + dt / A.dur);
    this.yaw = turn(this.yaw, A.yaw, A.k);
    r.position.lerpVectors(A.from, A.to, A.k);
    r.position.y += 0.7 * 4 * A.k * (1 - A.k);
  }

  giggle() {
    const { audio } = this.game;
    const k = audio.near(this.position.x, this.position.z);
    [700, 820, 960, 1100].forEach((freq, i) => audio.tone({ freq, type: 'triangle', dur: 0.05, gain: 0.1 * k, slide: 120, delay: i * 0.075 }));
  }

  say(text) {
    this.game.ui.floatText(_p.set(this.position.x, DECK_Y + 2.3, this.position.z), text, 'tip');
  }

  draw(t) {
    const a = this.avatar;
    const r = a.root;
    r.rotation.y = this.yaw;
    r.rotation.x = 0;
    if (!this.flying) {
      if (r.parent === this.game.scene) {
        r.position.copy(this.position);
        // 서 있는 동안 깡충깡충
        if (this.state === 'loose' && a.cheerHold > 0 && !this.game.reduceMotion) r.position.y += Math.abs(Math.sin(t * 8)) * 0.16;
      } else if (r.parent === this.game.player.root) {
        // 플레이어가 달리며 숙이는 만큼 같이 숙인다
        const { walk: w, lean: back } = this.game.player.avatar;
        const lean = back + 0.045 * clamp01(w) + 0.13 * clamp01(w - 1);
        r.position.set(SHOULDER[0], SHOULDER[1], SHOULDER[2] + Math.sin(lean) * 0.7);
        r.rotation.x = lean;
      }
    }
    // 왕관은 머리에 헐렁하게 얹혀 몸짓을 따라 흔들린다(art/survivor.js 자세의 숙임·통통만 따른다)
    const walk = clamp01(a.walk);
    const lean = 0.045 * walk + 0.13 * clamp01(a.walk - 1);
    const up = CROWN_Y - HIP_Y;
    const bob = Math.abs(Math.sin(a.phase)) * 0.035 * walk + a.cheerW * Math.max(0, Math.sin(a.t * 10)) * 0.05;
    this.crown.position.set(0, (HIP_Y + up * Math.cos(lean) + bob) * a.size, up * Math.sin(lean) * a.size);
    this.crown.rotation.set(lean - 0.08, 0, TILT + Math.sin(a.phase) * 0.06 * walk + Math.sin(a.t * 10) * 0.05 * a.cheerW);
  }
}
