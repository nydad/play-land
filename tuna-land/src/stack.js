// 물건 더미. 손에 든 참치, 팔레트, 가판대, 트럭 짐칸, 돈다발이 전부 이 하나로 돈다.
import * as THREE from 'three';

const _e = new THREE.Euler();

export class Stack {
  constructor(game, parent, layout, capacity) {
    this.game = game;
    this.parent = parent;
    this.layout = layout;
    this.capacity = capacity;
    this.items = [];
    // 섞어 싣기(화물 썰매·쾌속 썰매를 산 플레이어 품)를 켜면 종류가 다른 것도 받고, 같은 종류끼리는 늘 붙어 있다(run).
    // 새로 받는 것은 같은 종류 줄의 맨 위(그 줄 바로 뒤)에 끼운다. 꺼진 더미는 맨 위에 얹고 맨 위 종류만 받는다.
    this.mixed = false;
    // 종류마다 차지하는 칸 { kind: 칸 수 }(없는 종류나 null이면 한 개가 한 칸). 플레이어 품은 ECON.core.carry.slots를 쓴다(빈 표라 모든 종류가 1칸).
    // capacity·full·space()·fits()는 칸으로 센다. count는 언제나 물건 수다.
    this.slots = null;
  }

  get count() {
    return this.items.length;
  }

  // 종류 하나가 차지하는 칸
  slotsOf(kind) {
    const n = this.slots && this.slots[kind];
    return n > 0 ? n : 1;
  }

  // 지금 쓴 칸(slots가 없으면 물건 수)
  get used() {
    if (!this.slots) return this.items.length;
    let n = 0;
    for (const m of this.items) n += this.slotsOf(m.userData.kind);
    return n;
  }

  get full() {
    return this.used >= this.capacity;
  }

  get empty() {
    return this.items.length === 0;
  }

  // 남은 칸 수(autopilot과 그릴·솥이 "몇 개 더 들어가나"를 묻는다. slots가 없으면 남은 물건 자리)
  space() {
    return Math.max(0, this.capacity - this.used);
  }

  // kind 하나가 더 들어갈 칸이 있나
  fits(kind) {
    return this.used + this.slotsOf(kind) <= this.capacity;
  }

  // 든 것 가운데 kind의 수
  countOf(kind) {
    let n = 0;
    for (const m of this.items) if (m.userData.kind === kind) n++;
    return n;
  }

  // 든 종류(아래 줄부터, 겹치지 않게)
  kinds() {
    const out = [];
    for (const m of this.items) {
      const k = m.userData.kind;
      if (out[out.length - 1] !== k && !out.includes(k)) out.push(k);
    }
    return out;
  }

  // 종류 줄 [[kind, 수], …](아래 줄부터). 섞어 실은 품의 저장(carryKinds)이 쓴다
  runs() {
    const out = [];
    for (const m of this.items) {
      const k = m.userData.kind;
      const last = out[out.length - 1];
      if (last && last[0] === k) last[1]++;
      else out.push([k, 1]);
    }
    return out;
  }

  // 저장 칸: 든 것마다 황금 여부(0/1)
  goldFlags() {
    return this.items.map((m) => (m.userData.gold ? 1 : 0));
  }

  // 불러온 판: 황금 여부 목록(list, 목록이 아니면 무시)을 kind 물건으로 바로 채운다. 상한 위 over칸까지 받는다
  refill(list, kind, over = 0) {
    if (!Array.isArray(list)) return;
    const g = this.game;
    for (const v of list) {
      if (this.used + (this.slots ? this.slotsOf(kind) - 1 : 0) >= this.capacity + over) break;
      const m = g.pools.item(kind, !!v);
      g.scene.add(m);
      this.add(m, { instant: true });
    }
  }

  // 맨 위의 종류(비었으면 null)
  get kind() {
    return this.items.length ? this.items[this.items.length - 1].userData.kind : null;
  }

  // 받을 수 있나: 그 종류가 들어갈 칸이 있고, 비었거나 맨 위와 같은 종류(섞어 싣는 더미는 어느 종류든)
  accepts(kind) {
    if (!this.fits(kind)) return false;
    return this.items.length === 0 || this.kind === kind || this.mixed;
  }

  // i번째 물건의 자리. 배치 함수는 (i, at, obj)를 받는다. at은 그 아래 물건들이 쓴 칸(slots가 없으면 i), obj는 그 물건이다(i만 쓰는 배치도 있다).
  slot(i) {
    const L = this.layout(i, this.slotAt(i), this.items[i]);
    return {
      pos: new THREE.Vector3(L[0], L[1], L[2]),
      quat: new THREE.Quaternion().setFromEuler(_e.set(L[3] || 0, L[4] || 0, L[5] || 0, L[6] || 'XYZ')),
    };
  }

  // i번째 물건 아래에 쓴 칸
  slotAt(i) {
    if (!this.slots) return i;
    let n = 0;
    for (let j = 0; j < i && j < this.items.length; j++) n += this.slotsOf(this.items[j].userData.kind);
    return n;
  }

  // 섞어 싣는 더미에서 kind를 끼울 자리(같은 종류 줄의 맨 위 바로 뒤, 그 종류가 없으면 맨 위)
  insertAt(kind) {
    if (!this.mixed) return this.items.length;
    for (let i = this.items.length - 1; i >= 0; i--) if (this.items[i].userData.kind === kind) return i + 1;
    return this.items.length;
  }

  add(obj, { instant = false, dur = 0.3, arc = 0.9, delay = 0, onDone = null } = {}) {
    const i = this.insertAt(obj.userData.kind);
    if (i >= this.items.length) this.items.push(obj);
    else this.items.splice(i, 0, obj);
    if (!obj.parent) this.game.scene.add(obj);
    this.parent.attach(obj);
    const s = this.slot(i);
    // 사이에 끼웠으면 그 위의 것들이 한 칸씩 올라간다(섞어 실은 탑의 종류 띠가 흐트러지지 않게)
    if (i < this.items.length - 1) this.relayout(i + 1, instant);
    if (instant) {
      this.game.tweens.cancel(obj);
      obj.position.copy(s.pos);
      obj.quaternion.copy(s.quat);
      obj.scale.setScalar(1);
      return;
    }
    const g = this.game;
    const soft = !g.ui.headless && !g.reduceMotion && this.bounce !== false;
    const land = !soft ? onDone : (o) => {
      if (onDone) onDone(o);
      // 놓는 쪽이 그 사이 물건을 치웠으면(풀로 돌아갔거나 다시 날아간 것) 건드리지 않는다
      if (o.parent === this.parent && !o.userData._flight) g.tweens.squash(o);
    };
    g.tweens.fly(obj, s.pos, { dur, arc, delay, toQuat: s.quat, scaleTo: 1, onDone: land });
  }

  // from번째부터 위의 것들을 제자리로 옮긴다(끼우거나 빼서 차례가 바뀌었을 때)
  relayout(from = 0, instant = false) {
    for (let j = from; j < this.items.length; j++) {
      const o = this.items[j];
      const s = this.slot(j);
      this.game.tweens.cancel(o);
      if (instant) {
        o.position.copy(s.pos);
        o.quaternion.copy(s.quat);
        o.scale.setScalar(1);
      } else this.game.tweens.fly(o, s.pos, { dur: 0.18, arc: 0.12, toQuat: s.quat, scaleTo: 1 });
    }
  }

  // 쌓는 자리를 옮긴다(품에서 썰매로 등): 이미 있는 것들은 새 자리로 날아간다
  reparent(parent) {
    this.parent = parent;
    this.items.forEach((obj, i) => {
      this.game.tweens.cancel(obj);
      parent.attach(obj);
      const s = this.slot(i);
      this.game.tweens.fly(obj, s.pos, { dur: 0.3, arc: 0.6, toQuat: s.quat, scaleTo: 1 });
    });
  }

  take() {
    const obj = this.items.pop();
    if (obj) this.game.tweens.cancel(obj);
    return obj;
  }

  // kind를 위에서부터 n개 꺼낸다(그 종류 줄의 맨 위부터: 그 위의 다른 종류는 한 칸씩 내려앉는다).
  // n이 1이면 물건 하나(없으면 undefined), 2 이상이면 꺼낸 것의 배열(모자라면 있는 만큼)
  takeKind(kind, n = 1) {
    const out = [];
    let low = this.items.length;
    for (let i = this.items.length - 1; i >= 0 && out.length < n; i--) {
      if (this.items[i].userData.kind !== kind) continue;
      const [obj] = this.items.splice(i, 1);
      this.game.tweens.cancel(obj);
      out.push(obj);
      low = i;
    }
    if (low < this.items.length) this.relayout(low);
    return n === 1 ? out[0] : out;
  }

  // 다른 더미로 한 개 옮기기
  moveTo(other, opts) {
    const obj = this.take();
    if (obj) other.add(obj, opts);
    return obj;
  }

  clear(release) {
    while (this.items.length) release(this.take());
  }
}

// 자주 쓰는 배치들
export const layouts = {
  // 품에 안고 위로 쌓기(홈은 등 쪽을 본다: 뒤에서 내려다보는 카메라에 검붉은 줄이 보인다)
  tower: (h = 0.1) => (i) => [Math.sin(i * 7.31) * 0.012, i * h, Math.sin(i * 3.17) * 0.012, 0, Math.PI + (i % 2 ? 0.05 : -0.04), 0],
  // 탑 여러 개: 한 탑을 다 채우고 다음 탑으로 넘어간다
  towers: (cols, rows, dx, dz, h, perTower, yaw = 0, jitter = 0.05) => (i) => {
    const t = Math.floor(i / perTower);
    const level = i % perTower;
    const cx = t % cols;
    const cz = Math.floor(t / cols) % rows;
    const r1 = Math.sin(i * 12.9898) * 43758.5453;
    const r2 = Math.sin(i * 78.233) * 12345.678;
    const j1 = (r1 - Math.floor(r1) - 0.5) * 2;
    const j2 = (r2 - Math.floor(r2) - 0.5) * 2;
    return [(cx - (cols - 1) / 2) * dx + j2 * 0.014, level * h, (cz - (rows - 1) / 2) * dz + j1 * 0.014, 0, yaw + j1 * jitter, 0];
  },
  // 바닥 격자로 쌓기: cols(x) × rows(z) × 층
  // lift: 한 층 안에서 칸마다 살짝 높인다. 칸 간격이 물건보다 좁아 겹치면(그릴 턱, 석쇠) 윗면이 한 평면에 놓여 깜빡이므로
  grid: (cols, rows, dx, dz, h, jitter = 0.18, yaw = 0, lift = 0) => (i) => {
    const per = cols * rows;
    const layer = Math.floor(i / per);
    const j = i % per;
    const cx = j % cols;
    const cz = Math.floor(j / cols);
    const r = Math.sin(i * 12.9898) * 43758.5453;
    const rot = yaw + (r - Math.floor(r) - 0.5) * jitter * 2;
    return [(cx - (cols - 1) / 2) * dx, layer * h + j * lift, (cz - (rows - 1) / 2) * dz, 0, rot, 0];
  },
};
