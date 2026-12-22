// 낮잠 물범: 캠프를 비운 사이 두둑한 돈더미 위에서 자고 있다. 돈을 챙기면 깨서 배로 미끄러져 달아나며 동전을 흘린다.
// 돈더미의 돈은 늘 그대로 다 플레이어 것이고, 동전은 덤이다. 저장하지 않는다(자던 물범과 못 주운 동전은 판을 닫으면 없던 일이다).
// 난수를 쓰지 않는다: 생김새는 찾아온 차례로, 길은 돈더미 자리와 목표 화살표로 정한다. 머리 없는 판에서는 그림·소리·글만 건너뛴다
import * as THREE from 'three';
import { CAMERA, DECK_Y, terrainSdf } from './config.js';
import { makeSeal, makeTrailCoins } from './art/critters.js';
import { BILL } from './art/items.js';
import { aside, ease, turn } from './fx.js';
import { SIZE } from './pads.js';

// share·min: 더미가 분당 매출의 이만큼(적어도 $min)이면 올라온다. far·away: 플레이어가 far 밖에 away초 떨어져 있을 때만.
// every: 앞 물범이 간 뒤 쉬는 초. slide·coins: 동전 coins닢을 slide에 걸쳐 고르게 흘리고 past만큼 더 가서 앉는다(마지막 동전을 주운 플레이어의 짐에 가리지 않게). speed: 미끄러지는 빠르기.
// pick: 이만큼 다가가면 줍는다. stay: 동전이 기다리는 초. pay: 동전 값의 합(더미의 몫, 분당 매출의 cap까지). wake·clap·leave: 놀라고 · 손뼉 치고 · 떠나는 초
const SEAL = { share: 0.15, min: 60, far: 10, away: 3, every: 55, slide: 6.6, past: 1.6, coins: 6, speed: 7.5, pick: 1.0, stay: 15, pay: 0.1, cap: 0.08, wake: 0.65, clap: 1.2, leave: 0.8 };
const STEP = 0.1;
const TAU = Math.PI * 2;
// 두 방향 사이의 각(0~π)
const between = (a, b) => Math.abs(turn(0, a - b, 1));
// 패드 위인가(가장자리에 조금 여유를 둔다)
const onPad = (p, x, z) => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) < SIZE / 2 + 0.15;

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();

export class Seal {
  constructor(game) {
    this.game = game;
    // 찾아온 차례(0부터): 셋마다 배로 자는 물범 · 누워 자는 물범 · 아기 물범
    this.n = -1;
    this.rest = 0;
    this.zz = 0;
    this.art = null;
    this.reset();
  }

  // 배·놀이기구를 타거나 판을 새로 놓을 때: 하던 것을 치운다
  reset() {
    this.state = 'off';
    this.t = 0;
    this.near = null;
    this.nearT = 0;
    this.pile = null;
    this.coins = [];
    this.pads = [];
    this.gain = 0;
    if (this.art) this.art.seal.mesh.visible = this.art.coins.visible = false;
  }

  // 봇과 안내가 갈 동전 하나({ x, z }) 또는 null
  target() {
    const p = this.game.player;
    let best = null;
    let bd = Infinity;
    for (const c of this.coins) {
      const d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2;
      if (c.end === null && d < bd) [best, bd] = [c, d];
    }
    return best;
  }

  // 물범이 설 수 있는 판인가: 큰 사건 동안과 4단계에는 오지 않는다
  get calm() {
    return !this.game.isLate() && this.game.eventLive() === null;
  }

  // 플레이어를 보는 각. 화면에 등만 보이지 않게 카메라에서 1.1 넘게는 돌리지 않는다
  gaze() {
    const p = this.game.player;
    const a = turn(0, Math.atan2(p.x - this.x, p.z - this.z) - CAMERA.yaw, 1);
    return CAMERA.yaw + Math.max(-1.1, Math.min(1.1, a));
  }

  go(state) {
    this.state = state;
    this.t = 0;
  }

  update(dt, t) {
    const g = this.game;
    this.t += dt;
    if (this.state === 'off') this.look(dt);
    else if (this.state === 'sleep') this.sleep(dt);
    else if (this.state === 'slide') this.slide(dt);
    else if (this.state === 'sit' || this.state === 'bye') {
      // 앉아서도 손뼉을 치면서도 플레이어를 본다
      this.yaw = turn(this.yaw, this.gaze(), 1 - Math.exp(-dt * 9));
      if (!this.calm || (this.state === 'bye' && this.t >= SEAL.clap)) this.away();
      else if (this.state === 'sit' && !this.target()) this.bye();
    } else if (this.state === 'leave' && this.t >= SEAL.leave) {
      if (this.exit.wet && !g.ui.headless) aside(() => g.splash(this.exit.x, this.exit.z, 0.8 * this.size));
      this.go('off');
      this.rest = SEAL.every;
    }
    this.pickUp(dt);
    if (!g.ui.headless) aside(() => this.draw(dt, t));
  }

  // ───────────── 돈더미 고르기 ─────────────
  // 0.5초마다 플레이어가 멀리 있는 가장 두둑한 돈더미를 본다. 같은 더미가 away초 이어지면 올라가 잔다
  look(dt) {
    const g = this.game;
    this.rest -= dt;
    if (this.t < 0.5) return;
    this.t = 0;
    const rate = g.rate();
    let best = null;
    let most = Math.max(SEAL.min, SEAL.share * rate);
    const open = this.rest <= 0 && rate !== null && g.unlocked.has('market') && this.calm && (!g.giant || g.giant.state === 'off') && (!g.tide || g.tide.state === 'off');
    if (open) {
      for (const cp of g.cashPiles()) {
        const { x, z } = cp.group.position;
        if (cp.auto || Math.hypot(x - g.player.x, z - g.player.z) <= SEAL.far) continue;
        const v = cp.total;
        if (v >= most) [best, most] = [cp, v];
      }
    }
    this.nearT = best && best === this.near ? this.nearT + 0.5 : 0;
    this.near = best;
    if (!best || this.nearT < SEAL.away) return;
    this.near = null;
    this.pile = best;
    this.n++;
    this.back = this.n % 3 === 1;
    this.size = this.n % 3 === 2 ? 0.8 : 1.15;
    this.x = best.group.position.x;
    this.z = best.group.position.z;
    this.y = this.top();
    // 얼굴이 화면 쪽을 보게 눕는다(누워 자는 물범은 머리가 화면 위쪽으로)
    this.yaw = CAMERA.yaw + (this.back ? Math.PI - 0.5 : 0.55);
    this.worth = most;
    this.go('sleep');
  }

  // 돈더미 꼭대기의 높이
  top() {
    return this.pile.group.position.y + (Math.ceil(this.pile.stack.count / 6) - 0.5) * BILL.h * 1.03;
  }

  sleep(dt) {
    const cp = this.pile;
    this.y += (this.top() - this.y) * Math.min(1, dt * 12);
    // 돈을 챙기기 시작했다
    if (cp.got > 0) return this.wake();
    if (!this.calm || cp.auto || cp.total === 0) return this.away();
    this.worth = cp.total;
    return undefined;
  }

  // ───────────── 깨서 미끄러진다 ─────────────
  wake() {
    const g = this.game;
    this.path = this.trail();
    this.s = 0;
    this.head = this.path[0].a;
    // 깬 순간에 본 쪽만 본다(플레이어는 곧 발밑을 지나간다). 누워 자던 물범은 그대로 튀어 오른다
    this.eye = this.back ? this.yaw : this.gaze();
    this.gain = 0;
    this.teach = !g.firsts.has('seal1');
    g.firsts.add('seal1');
    const sum = Math.min(Math.round(SEAL.pay * this.worth), Math.floor(SEAL.cap * g.rate(false)));
    const each = Math.floor(sum / SEAL.coins);
    this.pay = Array.from({ length: SEAL.coins }, (_, i) => (i < SEAL.coins - 1 ? each : sum - each * i));
    this.dropped = 0;
    this.got = 0;
    this.go('slide');
    if (g.ui.headless) return;
    const k = 0.09 * g.audio.near(this.x, this.z);
    const f = this.size < 1 ? 450 : 300;
    for (const i of [0, 1]) g.audio.tone({ freq: f * (1 + 0.4 * i), slide: f * 0.12, type: 'triangle', dur: 0.12, gain: k, delay: i * 0.13, lp: 1800 });
  }

  // 물범이 지나갈 수 있는 자리인가. 살 패드는 비켜 간다: 동전을 줍다 뜻 없이 돈을 내지 않게
  clear(x, z) {
    return this.game.walkable(x, z, 0.45) && !this.pads.some((p) => onPad(p, x, z));
  }

  // (x, z)에서 a 쪽으로 몇 칸이나 트였나(9칸까지)
  free(x, z, a) {
    let d = 0;
    while (d < 9 && this.clear(x + Math.sin(a) * (d + STEP), z + Math.cos(a) * (d + STEP))) d += STEP;
    return d;
  }

  // 스물네 방향 가운데 점수 rate(방향, 트인 칸)가 가장 높은 쪽
  freest(x, z, rate) {
    let best = -Infinity;
    let to = 0;
    for (let k = 0; k < 24; k++) {
      const a = (k * TAU) / 24;
      const v = rate(a, this.free(x, z, a));
      if (v > best) [best, to] = [v, a];
    }
    return to;
  }

  // 돈더미에서 미끄러질 길: 5칸 반 넘게 트인 쪽 가운데 목표 화살표(화살표가 이 더미면 다음 패드)에 가장 가까운 쪽으로. 없으면 가장 트인 쪽으로
  trail() {
    const g = this.game;
    let { x, z } = this;
    let goal = g.arrow.visible ? g.arrow.position : null;
    if (!goal || Math.hypot(goal.x - x, goal.z - z) < 2) goal = g.goalPad;
    const want = goal && Math.atan2(goal.x - x, goal.z - z);
    this.pads = g.allPads.filter((p) => p.visible && !p.done && !onPad(p, x, z));
    const me = Math.atan2(g.player.x - x, g.player.z - z);
    // 되도록 플레이어 발밑으로는 지나가지 않는다
    let a = this.freest(x, z, (b, d) => (d < 5.5 ? d - 100 : (goal ? -between(b, want) : d) - (between(b, me) < 0.6 ? 2 : 0)));
    const path = [{ x, z, a }];
    while (path.length * STEP < SEAL.slide + SEAL.past) {
      if (this.free(x, z, a) === 0) {
        // 막히면 조금만 꺾어 간다. 되돌아오는 길밖에 없으면 거기 앉는다
        const from = a;
        a = this.freest(x, z, (b, d) => Math.min(d, 3) - between(b, from) * 0.8);
        if (this.free(x, z, a) < 0.3 || between(a, from) > 2) break;
      }
      x += Math.sin(a) * STEP;
      z += Math.cos(a) * STEP;
      path.push({ x, z, a });
    }
    return path;
  }

  slide(dt) {
    const g = this.game;
    const k = Math.min(1, this.t / SEAL.wake);
    const P = this.path;
    if (k < 1) {
      // 깜짝 놀라 튀어 오르고, 이내 갈 쪽으로 돈다
      const top = this.pile.stack.count ? this.top() : DECK_Y;
      this.y += (top - this.y) * Math.min(1, dt * 12);
      const to = k < 0.6 ? this.eye : P[0].a;
      this.yaw = turn(this.yaw, to, 1 - Math.exp(-dt * 16));
      return;
    }
    if (this.s === 0 && !g.ui.headless) aside(() => g.audio.whoosh(this.x, this.z));
    this.y += (DECK_Y - this.y) * Math.min(1, dt * 14);
    const len = (P.length - 1) * STEP;
    this.s = Math.min(len, this.s + dt * Math.min(SEAL.speed, 0.6 + Math.sqrt(40 * (len - this.s))));
    const i = Math.min(P.length - 1, Math.floor(this.s / STEP));
    const at = P[i];
    const on = P[Math.min(P.length - 1, i + 1)];
    const f = this.s / STEP - i;
    if (!g.ui.headless) {
      // 막혀서 꺾는 순간 통 튕긴다. 지나간 자리에는 눈가루
      if (between(this.yaw, at.a) > 0.5 && at.a !== this.head) g.audio.pop(this.x, this.z);
      g.juice.puffs(this.x, DECK_Y, this.z, { n: 1, r: 0.3, size: 0.3 * this.size, out: 0.8, dur: 0.45 });
    }
    this.head = at.a;
    this.x = at.x + (on.x - at.x) * f;
    this.z = at.z + (on.z - at.z) * f;
    this.yaw = turn(this.yaw, at.a, 1 - Math.exp(-dt * 16));
    // 동전은 길에 고르게, 꼬리가 지나간 자리에 떨어진다. 길이 짧으면 그만큼 촘촘히
    const gap = Math.max(0, len - SEAL.past) / SEAL.coins;
    while (this.dropped < SEAL.coins && this.s >= Math.min(len, gap * (this.dropped + 1) + 0.65) - 1e-6) {
      const c = P[Math.min(P.length - 1, Math.round((gap * (this.dropped + 1)) / STEP))];
      this.coins.push({ x: c.x, z: c.z, i: this.dropped, v: this.pay[this.dropped], age: 0, end: null, got: false });
      this.dropped++;
    }
    if (this.s >= len) this.go('sit');
  }

  // ───────────── 동전 ─────────────
  // 다가가면 주워지고, stay초가 지나면 사라진다. 마지막 동전이 없어질 때 주운 돈을 한 번에 띄운다
  pickUp(dt) {
    if (!this.coins.length) return;
    const g = this.game;
    const p = g.player;
    let left = 0;
    for (const c of this.coins) {
      c.age += dt;
      if (c.end !== null) continue;
      if (c.age > 0.25 && Math.hypot(c.x - p.x, c.z - p.z) < SEAL.pick) {
        c.end = c.age;
        c.got = true;
        this.got++;
        this.gain += c.v;
        g.addRevenue(c.v);
        g.emit('sale', 'steak', c.v, 0);
        g.addMoney(c.v);
        g.audio.coin(c.x, c.z, this.got * 2);
      } else if (c.age >= SEAL.stay) c.end = c.age;
      else left++;
    }
    if (left || this.state === 'slide') return;
    if (this.gain > 0) {
      g.ui.floatText(_v.set(p.x, DECK_Y + 2.3, p.z), `+$${this.gain.toLocaleString('en-US')}`, 'tip');
      this.gain = 0;
    }
    if (this.coins.every((c) => c.age > c.end + 0.4)) this.coins.length = 0;
  }

  // ───────────── 손뼉과 작별 ─────────────
  // 여섯을 다 주웠으면 손뼉, 아니면 손만 흔들고 간다
  bye() {
    const g = this.game;
    this.go('bye');
    this.happy = this.got === SEAL.coins;
    if (!this.happy || g.ui.headless) return;
    for (const i of [0, 1, 2]) g.after(i * 0.28, () => g.audio.pop(this.x, this.z));
    if (!g.reduceMotion) g.juice.ring(this.x, DECK_Y, this.z, 1.7, '#ffe08a', { dur: 0.6 });
  }

  // 가까운 바다로 폴짝 뛰어든다. 바다가 멀면 플레이어를 피해 트인 쪽으로 미끄러지며 사라진다
  away() {
    const g = this.game;
    const from = { x0: this.x, y0: this.y, z0: this.z };
    let out = null;
    for (let d = 1; d < 7 && !out; d += 0.25) {
      for (let k = 0; k < 24 && !out; k++) {
        const x = this.x + Math.sin((k * TAU) / 24) * d;
        const z = this.z + Math.cos((k * TAU) / 24) * d;
        if (terrainSdf(x, z) > 1 && !g.inUnion(x, z)) out = { ...from, x, z, wet: true };
      }
    }
    if (!out) {
      const me = Math.atan2(g.player.x - this.x, g.player.z - this.z);
      const a = this.freest(this.x, this.z, (b, d) => Math.min(d, 2.4) + between(b, me));
      out = { ...from, x: this.x + Math.sin(a) * 2.4, z: this.z + Math.cos(a) * 2.4, wet: false };
    }
    this.exit = out;
    this.go('leave');
    if (!g.ui.headless) aside(() => g.audio.whoosh(this.x, this.z));
  }

  // ───────────── 그림 ─────────────
  // 물범 머리 위의 한마디(말풍선 하나가 물범을 따라다닌다). 쿨쿨은 다가온 동안 4초에 한 번만 잠깐, '돈이 가득 찼어요'가 뜬 더미에서는 참는다
  words(dt) {
    const p = this.game.player;
    this.zz = this.state === 'sleep' && !this.pile.full && Math.hypot(this.x - p.x, this.z - p.z) < 9 ? this.zz + dt : 0;
    if (this.zz % 4 > 0.2 && this.zz % 4 < 1.5) return '쿨쿨';
    if (this.state === 'slide' && this.t < SEAL.wake) return '뿌?';
    if (this.state === 'bye' && this.happy) return '짝짝짝!';
    return this.teach && this.target() && (this.state === 'slide' || this.state === 'sit') ? '동전을 따라가요' : null;
  }

  draw(dt, t) {
    const g = this.game;
    if (this.state === 'off' && !this.coins.length) {
      if (this.art) this.art.seal.mesh.visible = this.art.coins.visible = false;
      return;
    }
    if (!this.art) {
      this.art = { seal: makeSeal(), coins: makeTrailCoins(SEAL.coins) };
      g.scene.add(this.art.seal.mesh, this.art.coins);
    }
    this.drawSeal(dt, t);
    this.drawCoins(t);
  }

  drawSeal(dt, t) {
    const g = this.game;
    const { mesh, pose } = this.art.seal;
    mesh.visible = this.state !== 'off';
    if (!mesh.visible) return;
    const still = g.reduceMotion;
    let { x, y, z, yaw } = this;
    let pitch = 0;
    let roll = 0;
    let tall = 1;
    let k = this.size;
    if (this.state === 'sleep') {
      // 숨 쉬는 배. 처음에는 폴짝 올라앉듯 커진다
      pose(this.back ? 'nap' : 'sleep');
      tall = 1 + Math.sin(t * 2.4) * 0.06;
      k *= ease.outBack(Math.min(1, this.t / 0.35));
    } else if (this.state === 'slide') {
      pose(this.back ? 'flip' : 'slide');
      const w = Math.min(1, this.t / SEAL.wake);
      if (w < 1) y += Math.sin(w * Math.PI) * (still ? 0 : 0.7);
      else if (!still) {
        // 배로 가면 뒤뚱거리고, 누워서 가면 뱅글뱅글 돈다
        if (this.back) yaw += ease.outQuad(this.s / ((this.path.length - 1) * STEP)) * TAU;
        else roll = Math.sin(t * 17) * 0.13;
      }
    } else if (this.state === 'leave') {
      const E = this.exit;
      const w = Math.min(1, this.t / SEAL.leave);
      pose('slide');
      yaw = Math.atan2(E.x - E.x0, E.z - E.z0);
      x = E.x0 + (E.x - E.x0) * w;
      z = E.z0 + (E.z - E.z0) * w;
      y = E.wet ? E.y0 + (-0.5 - E.y0) * w * w + Math.sin(w * Math.PI) * 1.5 : E.y0 + (DECK_Y - E.y0) * w;
      if (E.wet) pitch = -0.7 + w * 1.9;
      else k *= Math.min(1, (1 - w) * 2);
    } else {
      // 앉은 순간 한 번 출렁이고, 기다리는 동안 숨을 쉰다
      if (this.state === 'sit' && !still) tall = 1 + Math.sin(this.t * 14) * 0.14 * Math.exp(-this.t * 5) + Math.sin(this.t * 3) * 0.03;
      const beat = Math.floor(this.t / 0.14) % 2 === 1;
      pose(this.state === 'sit' ? 'sit' : this.happy ? (beat ? 'clap' : 'apart') : beat ? 'sit' : 'wave');
    }
    mesh.position.set(x, y, z);
    mesh.rotation.set(pitch, yaw, roll);
    mesh.scale.set(k * (1.5 - tall / 2), k * tall, k * (1.5 - tall / 2));
    const words = this.words(dt);
    if (words) g.ui.bubble('seal', _v.set(x, y + 1.75 * this.size, z), words);
  }

  drawCoins(t) {
    const g = this.game;
    const mesh = this.art.coins;
    let n = 0;
    for (const c of this.coins) {
      // 톡 튀어나와 떨어지고, 주우면 품으로 날아들고, 때가 되면 작아진다
      const pop = Math.min(1, c.age / 0.35);
      const end = c.end === null ? 0 : Math.min(1, (c.age - c.end) / (c.got ? 0.2 : 0.4));
      const size = c.got ? 1 - end * 0.6 : 1 - end;
      if (end >= 1) continue;
      _v.set(c.x, DECK_Y + 0.32 + pop * (1 - pop) * 3.2, c.z);
      if (c.got) _v.lerp(_s.set(g.player.x, DECK_Y + 1.1, g.player.z), end);
      _q.setFromEuler(_e.set(-0.45, CAMERA.yaw, 0, 'YXZ'));
      _q.multiply(_q2.setFromEuler(_e.set(0, g.reduceMotion ? 0 : t * 3.4 + c.i * 0.7, 0)));
      mesh.setMatrixAt(n++, _m.compose(_v, _q, _s.setScalar(size)));
    }
    mesh.count = n;
    mesh.visible = n > 0;
    mesh.instanceMatrix.needsUpdate = true;
  }
}
