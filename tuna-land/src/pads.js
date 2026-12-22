// 바닥 해금 패드: 위에 서 있으면 돈이 빨려 들어가고, 다 차면 설비가 튀어나온다.
// dwell: 밟고 이만큼 서 있어야 돈이 들어가기 시작한다(지나가는 길에 걸친 패드가 돈을 먹지 않게).
// needs: 돈 말고 채울 조건(축제: 미식가·주문). 아직이면 잠긴 채로 돈을 받지 않는다.
import * as THREE from 'three';
import { DECK_Y, ECON } from './config.js';
import { PadSkin } from './textures.js';
import { ease } from './fx.js';

export const SIZE = 2.0;
// 이보다 빠르게 걷는 동안에는 패드가 기다린 시간을 세지 않는다(m/s, 최고 속도 ECON.playerSpeed의 약 1/5)
const PAD_STILL = 1.2;
// 걸으면서 패드 위에 이만큼(초) 있으면 '멈춰 서면 사요'를 띄운다(지나가는 걸음에는 안 뜨게)
const MOVING_WARN = 0.5;
const _p = new THREE.Vector3();
// 돈이 들어가기 전(dwell) 동안 패드 둘레를 도는 띠. 칸 수만큼 차례로 그려 차오르게 한다(drawRange)
const CHARGE_SEGS = 48;

// 패드 평면(로컬 x 오른쪽, y 위쪽 = 북쪽) 둘레를 위쪽 가운데부터 시계 방향으로 도는 띠.
// 칸마다 삼각형 둘이라 그릴 꼭짓점 수를 6 × 칸으로 자르면 그만큼만 찬 띠가 된다
function chargeGeometry(sIn, sOut) {
  const ring = (s) => [[0, s], [s, s], [s, -s], [-s, -s], [-s, s], [0, s]];
  const o = ring(sOut);
  const n = ring(sIn);
  const pos = [];
  const lerp = (a, c, f) => [a[c][0] + (a[c + 1][0] - a[c][0]) * f, a[c][1] + (a[c + 1][1] - a[c][1]) * f];
  for (let c = 0; c < 5; c++) {
    // 위쪽 가운데에서 모서리까지는 반 변(6칸), 나머지 세 변은 한 변(12칸)
    const segs = c === 0 || c === 4 ? CHARGE_SEGS / 8 : CHARGE_SEGS / 4;
    for (let k = 0; k < segs; k++) {
      const o0 = lerp(o, c, k / segs);
      const o1 = lerp(o, c, (k + 1) / segs);
      const i0 = lerp(n, c, k / segs);
      const i1 = lerp(n, c, (k + 1) / segs);
      for (const v of [o0, i0, o1, o1, i0, i1]) pos.push(v[0], v[1], 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}

// 바닥 패드 판(x, z에 눕힌 SIZE 크기 평면, 장면에 넣는다)과 그 자식인 둘레 띠(처음에는 숨김). mat는 미리 지은 판 재질이다.
// 재질을 지은 뒤 판 기하, 메시 차례로 짓는다. three는 만들 때 Math.random으로 uuid를 지으므로 판의 난수 차례를 밀지 않게 이 순서를 지킨다.
function padMesh(game, x, z, mat, chargeColor) {
  const geo = new THREE.PlaneGeometry(SIZE, SIZE);
  const mesh = new THREE.Mesh(geo, typeof mat === 'function' ? mat() : mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, DECK_Y + 0.025, z);
  mesh.renderOrder = 1;
  game.scene.add(mesh);
  // 사는 중 표시: 패드 가장자리를 도는 띠(패드 평면의 자식이라 크기·숨김을 같이 따른다)
  const charge = new THREE.Mesh(chargeGeometry(SIZE * 0.47, SIZE * 0.53), new THREE.MeshBasicMaterial({ color: chargeColor, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  charge.position.z = 0.004;
  charge.renderOrder = 2;
  charge.visible = false;
  mesh.add(charge);
  return { mesh, charge };
}

export class Pad {
  constructor(game, def) {
    this.game = game;
    this.def = def;
    this.x = def.pad[0];
    this.z = def.pad[1];
    this.paid = 0;
    this.done = false;
    this.visible = false;
    // look: 생김새를 바꾼 패드(강화 패드: mastery.js). 보통 패드는 없다
    this.skin = new PadSkin(def.icon, def.look);
    this.mat = new THREE.MeshBasicMaterial({ map: this.skin.texture, transparent: true, depthWrite: false, toneMapped: false });
    ({ mesh: this.mesh, charge: this.charge } = padMesh(game, this.x, this.z, this.mat, '#fff0a6'));
    this.mesh.visible = false;
    this.chargeN = 0;
    // 튀어나오는 중(이때는 살 수 있어도 맥박을 넣지 않는다: 크기 애니메이션을 덮어쓰지 않게)
    this.popping = false;
    this.stand = 0;
    this.acc = 0;
    this.billT = 0;
    this.buzzT = 0;
    this.broke = 0;
    // 돈이 있는데 걸으며 패드 위에 있은 시간(멈춰 서야 산다는 것을 알려 준다)
    this.moveT = 0;
    this.dwell = def.dwell ?? ECON.padDwell;
    // 잠긴 패드에 서 있은 시간과, 지금 패드에 적힌 잠김 문구(null = 열림. 테스트도 이 값을 읽는다)
    this.lockT = 0;
    this.lockText = null;
    // 발밑에 생긴 패드(요리사 자리에 뜨는 덮밥 솥, 서빙 일꾼 자리에 뜨는 양념 비법)는 한 번 내려섰다가 다시 밟아야
    // 돈을 받는다: 방금 산 자리에 서서 알림을 읽는 사이 다음 패드가 돈을 빨아 가지 않게(낸 돈은 돌려받을 수 없다)
    this.armed = true;
    this.unarmedT = 0;
    // 이름표 HTML(이름·설명이 바뀔 때만 다시 짓는다: labelHtml)
    this.lbl = '';
    this.lblName = null;
    this.lblDesc = null;
    this.skin.draw(0, def.cost, false);
  }

  get remaining() {
    return this.def.cost - this.paid;
  }

  // delay: 여러 패드가 한꺼번에 열릴 때 하나씩 튀어나오게 하는 지연(초). 보이는 상태(visible)는 바로 켠다
  show(animate = true, delay = 0) {
    if (this.visible || this.done) return;
    this.visible = true;
    this.mesh.visible = true;
    const pl = this.game.player;
    this.armed = !(pl && this.inside(pl.x, pl.z));
    this.unarmedT = 0;
    if (animate) {
      this.popping = true;
      this.mesh.scale.setScalar(0.01);
      this.game.tweens.animate(0.6, (k) => this.mesh.scale.setScalar(Math.max(0.01, k)), { ease: ease.outBack, delay, onDone: () => (this.popping = false) });
    }
  }

  // 0이면 숨기고, 0~1이면 둘레 띠를 그만큼 채운다
  setCharge(k) {
    const n = k > 0 ? Math.ceil(Math.min(1, k) * CHARGE_SEGS) : 0;
    if (n === this.chargeN) return;
    this.chargeN = n;
    this.charge.visible = n > 0;
    this.charge.geometry.setDrawRange(0, n * 6);
  }

  inside(x, z) {
    return Math.abs(x - this.x) < SIZE * 0.5 && Math.abs(z - this.z) < SIZE * 0.5;
  }

  // 처음부터 다시 받는다(강화 패드가 한 단계 오른 뒤): 낸 돈·기다린 시간을 비우고, 발밑에 있으면 한 발 나갔다 와야 받는다(show와 같은 규칙)
  rearm() {
    this.paid = 0;
    this.acc = 0;
    this.stand = 0;
    this.unarmedT = 0;
    this.setCharge(0);
    const pl = this.game.player;
    this.armed = !(pl && this.inside(pl.x, pl.z));
  }

  // 패드 위쪽 띠의 글(없으면 null): 보통 패드는 지금 마디의 추천 패드에 '추천'(game.padTag). 강화 패드는 단계(mastery.js)
  tag() {
    return this.game.padTag(this);
  }

  // 이름표 HTML: 이름이나 설명(강화 패드는 단계마다 바뀐다)이 바뀔 때만 다시 짓는다
  labelHtml() {
    const d = this.def;
    if (d.name !== this.lblName || d.desc !== this.lblDesc) {
      this.lblName = d.name;
      this.lblDesc = d.desc;
      this.lbl = `<b>${d.name}</b><small>${d.desc}</small>`;
    }
    return this.lbl;
  }

  update(dt, t) {
    if (!this.visible || this.done) return;
    const g = this.game;
    const p = g.player;
    const def = this.def;
    // 조건이 없는 패드는 game에 묻지 않는다(늘 열림)
    const open = !def.needs || g.padOpen(this);
    const lock = open ? null : g.needsText(def);
    this.lockText = lock;
    const affordable = open && g.money >= this.remaining;
    const inside = this.inside(p.x, p.z);
    if (!this.armed && !inside) this.armed = true;
    // 패드가 겹친 자리에서는 game이 고른 패드 하나만 돈을 받는다
    const here = g.payPad === this && inside;
    const paying = here && open && this.armed;
    // 아직 한 번도 내려서지 않은 채 서 있으면 왜 안 차는지 알려 준다
    this.unarmedT = here && open && !this.armed && g.money > 0 ? this.unarmedT + dt : 0;
    if (this.unarmedT > 1.2) g.ui.bubble(`step-${this.def.id}`, _p.set(this.x, DECK_Y + 2.4, this.z), '한 발 나갔다 다시 밟아요', 'warn');
    if (paying && g.money > 0) {
      // 기다린 시간은 거의 멈춰 섰을 때만 찬다(천천히 지나가는 걸음에 돈이 새지 않게). 돈이 들어가기 시작한 뒤에는 움직여도 받는다
      if (this.stand <= this.dwell && p.speed > PAD_STILL) this.stand = 0;
      else this.stand += dt;
      if (this.stand > this.dwell) {
        const rate = Math.max(this.def.cost / 1.5, 90);
        this.acc += rate * dt;
        this.buzzT -= dt;
        const amt = Math.min(Math.floor(this.acc), g.money, this.remaining);
        if (amt > 0) {
          this.acc -= amt;
          g.spend(amt);
          this.paid += amt;
          g.audio.spend(this.paid / this.def.cost);
          // 끝 패드: 25·50·75%를 넘을 때마다 한 번(game.finaleStep → 그 단계 모듈이 끝 자리를 꾸민다). 난수·돈은 건드리지 않는다
          if (this.def.needs) {
            const k = Math.min(3, Math.floor((4 * this.paid) / this.def.cost));
            if (k > (this.fstep || 0)) {
              this.fstep = k;
              g.finaleStep(this.def.id, k, true);
            }
          }
          if (this.buzzT <= 0) {
            this.buzzT = 0.25;
            g.buzz(6);
          }
        }
        this.billT -= dt;
        if (this.billT <= 0) {
          this.billT = 0.06;
          const b = g.pools.cash(0);
          b.position.set(p.x, DECK_Y + 1.2, p.z);
          g.scene.add(b);
          g.tweens.fly(b, _p.set(this.x + (Math.random() - 0.5) * 0.6, DECK_Y + 0.05, this.z + (Math.random() - 0.5) * 0.6), {
            dur: 0.28,
            arc: 0.9,
            scaleTo: 0.4,
            onDone: (m) => g.pools.release(m),
          });
        }
        if (this.paid >= this.def.cost) this.complete();
      }
    } else {
      this.stand = 0;
      this.acc = 0;
    }
    // 돈이 들어가기 전 기다리는 동안 둘레 띠가 돌아 찬다: 멈칫이 아니라 "사는 중"으로 읽히게(돈이 들어가는 동안은 꽉 찬 채)
    this.setCharge(paying && g.money > 0 && this.stand > 0 ? this.stand / this.dwell : 0);
    // 걸으며 패드 위에 있으면 아무 일도 없다: 멈춰 서야 산다고 알려 준다
    this.moveT = paying && g.money > 0 && this.stand <= this.dwell && p.speed > PAD_STILL ? this.moveT + dt : 0;
    if (this.moveT > MOVING_WARN) g.ui.bubble(`still-${this.def.id}`, _p.set(this.x, DECK_Y + 2.4, this.z), '멈춰 서면 사요', 'warn');
    // 빈손으로 서 있으면 왜 안 차는지와 얼마가 더 있어야 하는지 알려 준다
    this.broke = paying && g.money <= 0 ? this.broke + dt : 0;
    if (this.broke > 0.4) g.ui.bubble(`broke-${this.def.id}`, _p.set(this.x, DECK_Y + 2.4, this.z), `돈이 모자라요 · $${this.remaining.toLocaleString('en-US')} 더`, 'warn');
    // 잠긴 패드: 돈이 있어도 안 들어가는 까닭(남은 조건)을 알려 준다
    this.lockT = here && !open ? this.lockT + dt : 0;
    if (this.lockT > 0.4) g.ui.bubble(`lock-${this.def.id}`, _p.set(this.x, DECK_Y + 2.4, this.z), g.needsLine(def), 'warn');
    this.skin.draw(this.paid / this.def.cost, this.remaining, affordable, lock, this.tag());
    const pulse = affordable ? 1 + Math.sin(t * 6) * 0.035 : 1;
    if (!this.popping && (this.mesh.scale.x > 0.98 || affordable)) this.mesh.scale.setScalar(pulse);
    // 이름표는 밟거나 바로 곁에 선 가장 가까운 패드 하나(game.namePad: 여러 개면 겹쳐 화면을 덮는다)와, 화면 안의 추천 패드(game.recLabel)에만 단다.
    // 튜토리얼 동안은 띄우지 않는다(안내 화살표와 스테이크 더미를 가린다)
    if (g.tut >= 4 && (g.namePad === this || g.recLabel === this)) {
      _p.set(this.x, DECK_Y + 0.15, this.z + SIZE * 0.55);
      g.ui.bubble(`pad-${this.def.id}`, _p, this.labelHtml(), affordable ? 'pad below ok' : 'pad below');
    }
  }

  // 지금 상태대로 그림만 다시 그린다. update()는 진행 중에만 돌아서, 저장을 불러온 직후의 시작 화면(낸 돈·잠금 문구)과
  // 글꼴이 늦게 온 때는 이걸 불러야 맞게 보인다
  redraw() {
    if (!this.visible || this.done) return;
    const g = this.game;
    const open = !this.def.needs || g.padOpen(this);
    const lock = open ? null : g.needsText(this.def);
    this.lockText = lock;
    this.skin.draw(this.paid / this.def.cost, this.remaining, open && g.money >= this.remaining, lock, this.tag());
  }

  complete() {
    const g = this.game;
    this.done = true;
    this.visible = false;
    this.setCharge(0);
    g.tweens.animate(0.3, (k) => this.mesh.scale.setScalar(1 - k * 0.99), { onDone: () => (this.mesh.visible = false) });
    _p.set(this.x, DECK_Y + 0.4, this.z);
    // 값이 클수록 크게 터진다(game.costTier)
    const tier = g.costTier(this.def.cost);
    g.particles.emit(_p, { count: [50, 90, 140][tier], colors: ['#ef5a3c', '#f6c344', '#3a8ad6', '#4fd17c', '#ffffff', '#ff8fb1'], speed: 5 + tier * 0.6, up: 7 + tier * 0.8, size: 0.13, life: 1.6, gravity: -9, drag: 1.2, flat: true, floor: DECK_Y + 0.02 });
    // 축제·박람회는 팡파르가 맡는다(둘이 같은 음으로 겹치면 첫 소절이 더듬거린다)
    if (!g.isFinale(this.def.id)) g.audio.unlock(tier);
    // 산 순간: 패드에서 빛기둥이 솟고 고리가 퍼지며 잠깐 멈칫한다. 물건이 쿵 내려앉는 것은 popIn이 잇는다
    g.juice.pillar(this.x, DECK_Y, this.z, { r: 0.8 + tier * 0.25, h: 4 + tier * 1.6, dur: 0.6 + tier * 0.12 });
    g.juice.glow(this.x, DECK_Y, this.z, 2.2 + tier * 0.8, '#ffc94a', { dur: 0.5 });
    g.juice.ring(this.x, DECK_Y, this.z, 2.4 + tier, '#fff1c2', { dur: 0.6, add: 1 });
    g.life.ping();
    g.punch(tier ? 0.09 : 0.06, 0.02 + tier * 0.012);
    g.unlock(this.def.id, true);
  }
}
