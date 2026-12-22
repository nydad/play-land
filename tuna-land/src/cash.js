// 손님이 낸 돈이 쌓이는 자리. 밟으면 촤라락 빨려 들어온다.
// 3단계 왕실 등급(royal.js)으로 그 설비가 올라가면 금고 자리(auto)가 된다: 돈이 바닥에 쌓이지 않고 들어오는 대로 지갑으로 간다
// 자리를 비우면 각 돈 자리에는 제 벌이의 capMin분어치까지 쌓인다(ECON.core.idle).
//   돈다발  비운 뒤 돈이 쌓인 시간(heldSec: 돈이 있는 동안 흐르고, 일부를 주우면 남은 몫만큼 줄고, 다 주우면 0)이 capMin분이 되면 가득 찬다
//           (full이며 바닥 floor달러 아래는 차지 않는다). 다 차면 판매대 카운터(shop.js)와 수출선(harbor.js)이 기다린다.
//           참치 나라의 부두 여객선(nation.js)과 코스를 기다리는 연회 손님(festival.js)도 멈춘다. 돈을 주우면 다시 돈다.
//           사건 돈(해체쇼 팁·고래 보물·주문 썰매·행차)과 불러온 저장의 돈은 기다리게 할 수 없어 가득 차 있어도 받는다.
//           자리 비움 동안에는 위에 서 있어도 줍지 않는다
//   금고    자리에 있으면(game.present) 들어오는 대로 지갑으로, 자리 비움이면 제 안에 모은다(held). 모은 시간이 capMin분이면 가득 차서
//           그 계산대가 기다린다. 돌아오면 game.welcomeBack이 쏟아 준다(pour)
// 상한은 돈이 쌓인 시간으로 센다(찬 동안 벌이가 멈춰도 낮은 매출 평균에 묶이지 않게). 시간은 savePileTimes로 저장한다.
import * as THREE from 'three';
import { DECK_Y, ECON, MONEY_MAX, inZone } from './config.js';
import { Stack, layouts } from './stack.js';
import * as TX from './textures.js';
import { BILL } from './art/items.js';
import { makeRoyalChest } from './art/royal.js';
import { quiet } from './fx.js';
import './css/idle.css';

const _p = new THREE.Vector3();
// 돈 자리마다 번호(가득 참 말풍선의 열쇠)
let PILE_N = 0;
const FULL_TEXT = '돈이 가득 찼어요 · 주워 가요';
// 금고 자리: 들어온 돈을 이만큼(초)마다 모아 금고 위에 한 번 띄운다(손님마다 글씨를 띄우지 않게). 화면 밖이면 띄우지 않는다
const AUTO_POP = 2.5;

export class CashPile {
  constructor(game, xz, zone, animate = false) {
    this.game = game;
    this.zone = zone;
    this.group = new THREE.Group();
    this.group.position.set(xz[0], DECK_Y + BILL.h / 2 + 0.004, xz[1]);
    game.scene.add(this.group);
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.MeshBasicMaterial({ map: TX.zoneTexture(1.9, 1.9, { color: 'rgba(130,240,160,0.95)', fill: 'rgba(80,200,120,0.16)' }), transparent: true, depthWrite: false, toneMapped: false }),
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.y = -0.015;
    decal.renderOrder = 1;
    this.group.add(decal);
    this.decal = decal;
    this.stack = new Stack(game, this.group, layouts.grid(2, 3, 0.9, 0.5, BILL.h * 1.03, 0.05), ECON.cashCap);
    this.overflow = 0;
    this.t = 0;
    this.got = 0;
    // 한 번 밟는 동안 난 동전 소리 수(주울수록 음이 올라간다)
    this.streak = 0;
    // 금고 자리(setAuto): 금고 그림, 뚜껑 들썩임(1 → 0), 금고 위에 띄울 모은 돈과 그 시계
    this.auto = false;
    this.chest = null;
    this.bump = 0;
    this.popV = 0;
    this.popT = 0;
    // 자리 비움 묶음: 말풍선 열쇠, 돈다발에 돈이 쌓인 시간(초), 자리 비움 동안 금고가 지갑 대신 들고 있는 돈과 그 시간(초)
    this.id = ++PILE_N;
    this.heldSec = 0;
    this.held = 0;
    this.heldAway = 0;
    if (animate) game.popIn(this.group);
  }

  // 지금 들고 있는 벌이(분): 돈다발은 쌓인 시간, 금고는 자리 비움 동안 모은 시간
  heldMin() {
    return (this.auto ? this.heldAway : this.heldSec) / 60;
  }

  // 가득 찼나: 제 벌이의 capMin분어치를 들고 있다(돈다발은 바닥 floor달러 아래면 아직). 찬 돈 자리에 내는 계산대는 기다린다.
  // game.alwaysPresent는 시험에서 일꾼만 도는 판을 잴 때 돈 자리가 차지 않게 한다.
  get manualCap() {
    const I = ECON.core.idle;
    return 60 * (this.game.unlocked.has('partygate') ? I.lateCapMin : I.capMin);
  }

  get manualFull() {
    return !this.game.alwaysPresent && this.heldSec >= this.manualCap && this.total >= ECON.core.idle.floor;
  }

  get full() {
    if (this.game.alwaysPresent) return false;
    const I = ECON.core.idle;
    if (this.auto) return this.held > 0 && this.heldAway >= I.capMin * 60;
    return this.manualFull;
  }

  // 돌아왔을 때(game.welcomeBack): 자리 비움 동안 금고가 들고 있던 돈을 지갑으로. 돌려주는 값: 쏟은 돈
  pour() {
    const v = this.held;
    this.held = 0;
    this.heldAway = 0;
    if (!(v > 0)) return 0;
    this.game.addMoney(v);
    this.bump = 1;
    return v;
  }

  get total() {
    let s = this.overflow;
    for (const b of this.stack.items) s += b.userData.value;
    return s;
  }

  // 금고 자리로 바꾼다(3단계 왕실 등급). 쌓여 있던 돈은 지금 다 지갑으로 들어가고(지폐는 금고로 빨려 들어간다), 초록 칸 대신
  // 작은 왕실 금고가 선다. 그 뒤로 들어오는 돈은 addBill이 바로 지갑에 넣는다. 돌려주는 값: 지금 지갑에 넣은 돈
  setAuto(animate = false) {
    if (this.auto) return 0;
    const g = this.game;
    const v = this.total;
    this.auto = true;
    this.overflow = 0;
    if (g.unlocked.has('partygate')) this.heldSec = 0;
    this.t = 0;
    this.streak = 0;
    // 밟고 서서 줍던 중이면 그만큼은 이미 지갑에 있다: 머리 위 금액은 띄우지 않고 비운다
    this.got = 0;
    this.decal.visible = false;
    this.chest = makeRoyalChest();
    // 금고는 바닥에 선다(묶음은 지폐 두께 절반만큼 떠 있다)
    this.chest.root.position.y = -(BILL.h / 2 + 0.004);
    this.group.add(this.chest.root);
    const top = this.chestTop(_p);
    let i = 0;
    while (this.stack.count) {
      const b = this.stack.take();
      if (animate) g.tweens.fly(b, top, { dur: 0.3, arc: 0.5, delay: Math.min(0.5, i++ * 0.02), scaleTo: 0.3, onDone: (m) => g.pools.release(m) });
      else g.pools.release(b);
    }
    if (v > 0) {
      g.addMoney(v);
      if (animate) {
        g.ui.floatText(_p.set(this.group.position.x, DECK_Y + 1.6, this.group.position.z), `+$${v.toLocaleString('en-US')}`, 'money big');
        g.ui.bumpMoney(v, true);
        g.audio.coin(this.group.position.x, this.group.position.z);
      }
    }
    if (animate) {
      g.popIn(this.chest.root, 0.6);
      this.bump = 1;
    }
    return v;
  }

  // 금고 위 지폐가 날아드는 자리(묶음 기준)
  chestTop(out) {
    return out.copy(this.chest.top).add(this.chest.root.position);
  }

  // 손님·배·사건이 내는 돈을 받는다. restore도 같은 길로 지폐를 세운다.
  addBill(value, from, delay = 0, instant = false, manual = false) {
    const g = this.game;
    if (this.auto && !manual) {
      if (!(value > 0)) return;
      // 자리 비움: 지갑 대신 금고 안에(돌아오면 쏟는다). 지폐는 똑같이 금고로 날아든다
      if (g.present === false) this.held = Math.min(MONEY_MAX, this.held + value);
      else {
        g.addMoney(value);
        this.popV += value;
      }
      // 지폐는 금고로 날아들고 사라진다(화면 근처일 때만: 섬에 있는 동안 캠프 금고마다 지폐를 날리지 않게)
      if (!instant && g.onScreen(this.group.position.x, this.group.position.z, -80)) {
        const b = quiet(() => g.pools.cash(value));
        b.position.copy(from);
        g.scene.add(b);
        this.group.attach(b);
        g.tweens.fly(b, this.chestTop(_p), {
          dur: 0.42,
          arc: 1.3,
          delay,
          scaleTo: 0.35,
          onDone: (m) => {
            g.pools.release(m);
            this.bump = 1;
          },
        });
      }
      return;
    }
    if (this.auto) this.decal.visible = true;
    if (this.stack.full) {
      this.overflow += value;
      return;
    }
    const b = g.pools.cash(value);
    b.position.copy(from);
    g.scene.add(b);
    this.stack.add(b, instant ? { instant: true } : { dur: 0.42, arc: 1.3, delay });
  }

  // 금고 자리: 뚜껑이 들썩이고, 모은 돈을 가끔 금고 위에 띄운다(줍는 일은 없다)
  updateAuto(dt) {
    const g = this.game;
    this.bump = Math.max(0, this.bump - dt * 3.5);
    this.chest.lid.rotation.x = -Math.sin(this.bump * Math.PI) * 0.45;
    this.popT -= dt;
    if (this.popT > 0) return;
    this.popT = AUTO_POP;
    if (this.popV > 0) {
      const { x, z } = this.group.position;
      if (g.onScreen(x, z)) g.ui.floatText(_p.set(x, DECK_Y + 1.4, z), `+$${this.popV.toLocaleString('en-US')}`, 'money');
      this.popV = 0;
    }
  }

  update(dt) {
    const full = this.manualFull;
    if (!full && (this.stack.count > 0 || this.overflow > 0)) this.heldSec = Math.min(this.manualCap, this.heldSec + dt);
    if (this.auto) {
      if (this.held > 0) this.heldAway = Math.min(ECON.core.idle.capMin * 60, this.heldAway + dt);
      this.updateAuto(dt);
      if (this.stack.empty && this.overflow === 0 && this.got === 0) return;
    }
    const g = this.game;
    const p = g.player;
    const here = inZone(this.zone, p.x, p.z);
    // 가득 찬 돈다발: 주우러 오라고 말풍선(화면 밖이면 가장자리에 붙는다: ui.bubble warn). 위에 서 있으면 띄우지 않는다
    if (full && !here) g.ui.bubble(`cashfull-${this.id}`, _p.set(this.group.position.x, DECK_Y + 2.1, this.group.position.z), FULL_TEXT, 'warn');
    // 자리 비움 동안에는 위에 서 있어도 줍지 않는다. 돈다발 위에 세워 두고 떠나 계산대가 끝없이 도는 일을 막는다.
    if (!here || g.present === false || (this.stack.empty && this.overflow === 0)) {
      this.t = 0;
      // 한 번 머무는 동안 챙긴 돈을 머리 위에 한 번에 띄운다
      if (this.got > 0) {
        g.ui.floatText(_p.set(p.x, DECK_Y + 2.3, p.z), `+$${this.got.toLocaleString('en-US')}`, 'money big');
        // 마무리: 주운 금액만큼 돈 알약이 튀고, 큰돈이면 차임(더 크면 반짝임까지)이 붙는다
        g.ui.flyMoney(_p, this.got);
        g.ui.bumpMoney(this.got, true);
        if (this.got >= 1000) g.audio.orderDone();
        if (this.got >= 5000) g.audio.sparkleNotes(0.12);
        g.buzz(this.got >= 1000 ? [12, 30, 20] : 12);
        this.got = 0;
      }
      this.streak = 0;
      return;
    }
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.03;
    const n = Math.min(this.stack.count, Math.max(1, Math.ceil(this.stack.count / 14)));
    const before = this.total;
    let gained = 0;
    for (let i = 0; i < n; i++) {
      const b = this.stack.take();
      gained += b.userData.value;
      p.root.attach(b);
      g.tweens.fly(b, _p.set(0, 1.25, 0), {
        dur: 0.26,
        arc: 0.5,
        scaleTo: 0.35,
        onDone: (m) => g.pools.release(m),
      });
    }
    if (this.stack.empty && this.overflow) {
      gained += this.overflow;
      this.overflow = 0;
    }
    // 쌓인 시간은 남은 돈 몫만큼 줄인다(다 주우면 0): 일부만 주워도 '몇 분어치가 남았나'가 맞게
    const left = before - gained;
    this.heldSec = left > 0 && before > 0 ? this.heldSec * (left / before) : 0;
    if (this.auto && left === 0) this.decal.visible = false;
    if (gained) {
      g.addMoney(gained);
      g.audio.coin(undefined, undefined, this.streak++);
      this.got += gained;
    }
  }

  // 자리 비움 금고 잔액은 이어 할 때 회수한다. 파티 문 뒤에는 돈다발과 금고 잔액을 함께 적는다.
  serialize() {
    const vals = this.stack.items.map((b) => b.userData.value);
    if (this.overflow) vals.push(this.overflow);
    if (this.auto && this.game.unlocked.has('partygate')) return { pile: vals, vault: this.held };
    if (this.held > 0) vals.push(this.held);
    return vals;
  }

  // 불러온 판에서는 금고 잔액만 지갑으로 옮기고 돈다발은 제자리에 둔다.
  // 손댄 저장의 합이 무한대가 되면 다시 저장할 때 null이 되므로, 더미 합은 MONEY_MAX까지만 받고 넘는 몫은 버린다.
  restore(values) {
    const late = this.game.unlocked.has('partygate');
    // 파티 문 뒤 옛 배열은 돈다발이다. 새 저장은 금고 몫을 따로 적는다.
    let vault = 0;
    if (late && values && !Array.isArray(values)) {
      vault = Number.isFinite(values.vault) ? Math.max(0, values.vault) : 0;
      values = values.pile;
    }
    if (!Array.isArray(values)) return;
    let room = Math.max(0, MONEY_MAX - this.total);
    const bills = [];
    for (const x of values) {
      if (!(Number.isFinite(x) && x > 0) || room <= 0) continue;
      const v = Math.min(x, room);
      room -= v;
      bills.push(v);
    }
    if (this.auto && (!late || vault > 0)) {
      let v = vault;
      if (!late) for (const x of bills) v += x;
      const g = this.game;
      if (v > 0) {
        const add = Math.max(0, Math.min(v, MONEY_MAX - g.money));
        g.money += add;
        g.stats.collected += add;
        g.ui.shown = g.money;
      }
      if (!late) return;
    }
    // 상한을 넘는 옛 저장의 돈도 그대로 받는다(주울 수 있다). 상한은 새로 들어오는 돈에만 걸린다(그동안 계산대가 기다린다)
    for (const v of bills) this.addBill(v, this.group.position, 0, true, true);
  }
}

// ───────────── 쌓인 시간 저장(game.serialize의 idle 칸) ─────────────
// 돈다발마다 쌓인 시간(초)을 자리(돈다발 묶음 자리 'x,z': 돈 칸은 원도 네모도 있다)를 열쇠로 적는다. 돈다발 저장(지폐 값 목록)의 꼴은 그대로 둔다(옛 빌드가 읽는다).
// 금고가 든 돈은 지폐 값 목록에 한 장으로 들어가 불러올 때 지갑으로 가니(돌아온 것과 같다) 그 시간은 적지 않는다.
// 다시 열어도 상한이 플레이어 쪽으로 늘지 않게: 이 칸이 없는 저장(옛 판)이나 칸이 빠진 돈다발에 돈이 있으면 이미 capMin분을 쌓은 것으로 친다
const pileKey = (cp) => `${Math.round(cp.group.position.x * 100) / 100},${Math.round(cp.group.position.z * 100) / 100}`;

export function savePileTimes(piles) {
  const out = {};
  for (const cp of piles) if (cp && cp.zone && (!cp.auto || cp.total > 0)) out[pileKey(cp)] = Math.round(cp.heldSec * 1000) / 1000;
  return out;
}

// 손댄 저장도 깨지지 않게 유한한 0 이상만(capMin분까지)
export function loadPileTimes(piles, d) {
  const map = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  for (const cp of piles) {
    if (!cp || !cp.zone || (cp.auto && cp.total === 0)) continue;
    const full = cp.manualCap;
    const v = map[pileKey(cp)];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) cp.heldSec = Math.min(v, full);
    else cp.heldSec = cp.stack.count > 0 || cp.overflow > 0 ? full : 0;
  }
}
