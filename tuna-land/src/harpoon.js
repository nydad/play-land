// 작살 발판: 서 있으면 참치를 불러 작살을 던지고 끌어올려 레일에 건다.
// 겨눔: 부르는 동안 고리가 줄어들어 참치 둘레의 점선 고리와 겹친다. 겹칠 때 톡 누르면(스페이스) 완벽: 더 빨리 끌려오고,
// 완벽 셋이 이어지면 그 참치가 황금 참치가 된다. 누르지 않아도 예전 박자 그대로 던진다(가만히 서 있는 사람·봇은 그대로다).
// 대왕 참치에게도 던질 때마다 한 치수 큰 고리가 닫힌다. 모두 완벽이면 황금 대왕 참치(giant.js), 누르지 않아도 저절로 던져 맞힌다.
import * as THREE from 'three';
import { DECK_Y, ECON, ZONES, inZone } from './config.js';
import { makeTuna, disposeTuna } from './art/tunaProxy.js';
import { makeButton, pressButton } from './net.js';
import { makeHarpoon, makeRope, mesh, mat } from './models.js';
import { ease, aside } from './fx.js';
import { makeAim } from './render/aim.js';
import { mergeStatic } from './art/merge.js';

// 완벽으로 치는 틈(초): 겹치기 전 EARLY부터 던진 뒤 LATE까지. ROW번 이어지면 황금 참치
const AIM = { early: 0.2, late: 0.13, row: 3, reel: 1.7 };
// 대왕 참치: 고리가 닫히는 시간(초), 고리·반짝임 크기(배), 한 번 겨눠 던지고 감는 데 드는 시간(초). 남은 시간이 그만큼 없으면 겨누지 않고 바로 던진다
const BIG = { close: 0.9, size: 1.7, cycle: 1.7 };

const _hand = new THREE.Vector3();
const _p = new THREE.Vector3();
const _dir = new THREE.Vector3();

export class Harpoon {
  constructor(game, cfg, hoist) {
    this.game = game;
    this.hoist = hoist;
    const [x, z] = cfg.pos;
    this.pos = new THREE.Vector3(x, DECK_Y, z);
    this.zone = ZONES.harpoon;
    this.btn = makeButton();
    this.btn.position.set(x, DECK_Y, z);
    game.scene.add(this.btn);
    // 작살 거치대(소품)
    const rack = new THREE.Group();
    const wood = mat('#80543a');
    const base = mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), wood);
    base.position.y = 0.06;
    rack.add(base);
    for (let i = 0; i < 3; i++) {
      const h = makeHarpoon();
      h.rotation.z = Math.PI / 2 - 0.1;
      h.rotation.y = i * 0.5;
      h.position.set(Math.cos(i * 2.1) * 0.1, 0.62, Math.sin(i * 2.1) * 0.1);
      rack.add(h);
    }
    // 받침·자루·미늘을 재질별 한 덩어리로 합친다(그리기 수를 줄인다). 촉은 작살 Group에 남긴다: 강철 작살(upgradelook.js addSteel)이 촉을 찾아 숨긴다.
    // 부품은 부팅 때 quiet 밖에서 지어 three uuid 수와 판의 난수 차례를 지킨다. 합치기만 따로 도는 난수(fx.js aside) 안에서 한다.
    const tip = mat('#c9d3dc', { metalness: 0.7, roughness: 0.25 });
    aside(() => mergeStatic(rack, (o) => o.material === tip, { exact: true }));
    rack.position.set(x + 1.3, DECK_Y, z - 0.3);
    game.scene.add(rack);
    game.obstacles.push({ x: x + 1.3, z: z - 0.3, r: 0.3 });

    this.spear = makeHarpoon();
    this.spear.visible = false;
    game.scene.add(this.spear);
    this.rope = makeRope('#efe2bd', 0.022);
    this.rope.visible = false;
    game.scene.add(this.rope);
    this.state = 'idle';
    this.t = 0;
    this.fish = null;
    this.fishMesh = null;
    this.from = new THREE.Vector3();
    this.hook = new THREE.Vector3(hoist.a.x, DECK_Y + 2.7, hoist.a.z);
    this.aim = aside(makeAim);
    this.ring = this.aim.mesh.scale.x;
    game.scene.add(this.aim.mesh);
    // 이어진 완벽 수, 이번 참치가 완벽인가, 황금으로 바꿀 참치인가, 대왕 참치의 고리가 저절로 다 닫혔나(던진 직후의 톡을 받아 준다)
    this.row = 0;
    this.perfect = false;
    this.bless = false;
    this.closed = false;
  }

  hand(out) {
    const p = this.game.player;
    out.set(p.x, DECK_Y + 0.85, p.z);
    out.x += Math.sin(p.yaw) * 0.25;
    out.z += Math.cos(p.yaw) * 0.25;
    return out;
  }

  // 부른 참치가 던질 자리에 닿기까지 남은 초(fish.js come의 빠르기로 셈한다). 부르는 시간의 상한(1.7초)도 본다
  left() {
    const f = this.fish;
    const d = Math.hypot(f.tx - f.x, f.tz - f.z);
    const D = Math.sqrt(0.6);
    const swim = d <= D ? 0 : Math.max(0, d - 2.21) / 4.6 + Math.log((1.5 + 1.4 * Math.min(d, 2.21)) / (1.5 + 1.4 * D)) / 1.4;
    const k = this.game.unlocked.has('harpoon2') ? ECON.harpoon2.speed : 1;
    return Math.min(swim, Math.max(0, 1.7 - this.t) / k);
  }

  // 사람이 하는 판에서만 겨눈다(봇·점검 판은 고리가 없다). 튜토리얼이 끝난 뒤부터
  get aiming() {
    const g = this.game;
    return g.tut >= 4 && !g.ui.headless && !g.autopilot.enabled;
  }

  // 딱 맞았다. f: 참치 자리, row: 이어진 완벽 수(0이면 끊긴 줄이라 점이 없다), goal: 다 이으면 황금, k: 크기(배)
  nail(f, row, goal, k = 1) {
    const g = this.game;
    const gold = row >= goal;
    this.perfect = true;
    g.firsts.add('aim');
    // 두 번 맞힌 뒤에 강철 작살을 사면 row가 goal을 넘는다
    const dots = row ? ` ${'●'.repeat(row)}${'○'.repeat(Math.max(0, goal - row))}` : '';
    // 대왕 참치는 머리 위에 제 말풍선이 있어 몸 앞쪽에 띄운다. 황금이라는 말은 끌어올린 뒤에 한다(giant.js spill): 여기서는 점만 다 채운다
    g.ui.floatText(k > 1 ? _p.set(f.x, 0.3, f.z + 1.6) : _p.set(f.x, 1.3, f.z), gold && k <= 1 ? '황금 참치!' : `완벽!${dots}`, 'aim');
    g.juice.ring(f.x, 0.05, f.z, 2.4 * k, '#ffd23a', { add: 1, dur: 0.5 });
    g.juice.star(f.x, 0.6 * k, f.z, (gold ? 2.2 : 1.5) * k, '#fff0b0');
    g.punch(0.06 * k, 0.025 * k);
    g.buzz(gold ? [16, 30, 16, 30, 30] : [14, 24, 20]);
    // 마지막 하나가 늘 가장 높은 음이다(강철 작살은 두 번이면 끝난다)
    g.audio.nail(row + AIM.row - goal);
  }

  // 아직 한 번도 못 맞춰 본 사람에게만
  tip(x, y, z, cls = 'now') {
    this.game.ui.bubble('aim-tip', _p.set(x, y, z), '고리가 겹칠 때 <b>톡!</b>', cls);
  }

  nailFish() {
    this.row++;
    this.bless = this.row >= AIM.row;
    this.nail(this.fish.mesh.position, this.row, AIM.row);
    if (this.bless) this.row = 0;
  }

  nailGiant() {
    const G = this.game.giant;
    this.nail(G.mesh.position, G.chain ? G.hits + 1 : 0, G.need(), BIG.size);
  }

  launch(state) {
    this.state = state;
    this.t = 0;
    this.game.player.avatar.play('throw', 1.5);
    this.spear.visible = true;
    this.rope.visible = true;
    this.game.audio.whoosh();
  }

  update(dt, t) {
    const g = this.game;
    const p = g.player;
    const inside = inZone(this.zone, p.x, p.z);
    if (this.state !== 'call' && this.state !== 'gaim') this.aim.hide();
    pressButton(this.btn, inside, dt, t);
    // 강철 작살(2단계): 던지고 감는 모든 박자가 빨라진다(참치가 헤엄쳐 오는 시간은 그대로)
    this.t += dt * (g.unlocked.has('harpoon2') ? ECON.harpoon2.speed : 1);

    switch (this.state) {
      case 'idle':
        // 대왕 참치가 맴도는 동안은 그쪽을 먼저 겨눈다(레일이 꽉 차 있어도 된다: 대왕 참치는 레일에 걸지 않는다)
        if (inside && g.giant && g.giant.target()) {
          this.perfect = this.closed = false;
          if (g.fun && this.aiming && g.giant.t > BIG.cycle * (g.giant.need() - g.giant.hits)) {
            this.state = 'gaim';
            this.t = 0;
          } else this.launch('gthrow');
          break;
        }
        if (inside && this.hoist.canAccept()) {
          const tx = this.pos.x + (Math.random() - 0.5) * 3.2;
          const tz = this.pos.z - 4.6 - Math.random() * 1.4;
          const f = g.school.reserve(tx, tz);
          if (f) {
            this.fish = f;
            this.hoist.reserve();
            this.state = 'call';
            this.t = 0;
            this.perfect = this.bless = false;
          }
        } else if (inside) {
          g.ui.bubble('harpoon-full', _p.set(this.pos.x, DECK_Y + 2.3, this.pos.z), '레일이 꽉 찼어요', 'warn');
        }
        break;
      case 'call': {
        if (!inside) {
          g.school.release(this.fish);
          this.hoist.cancel();
          this.fish = null;
          this.state = 'idle';
          break;
        }
        // 부르는 동안 참치 쪽을 바라본다
        p.faceTo(this.fish.x, this.fish.z);
        let early = false;
        if (this.aiming) {
          const left = this.left();
          this.aim.show(this.fish.x, this.fish.z, left);
          this.aim.mesh.scale.setScalar(this.ring);
          if (!g.firsts.has('aim')) this.tip(this.fish.x, 1.5, this.fish.z);
          if (g.tap) {
            early = true;
            if (left <= AIM.early) this.nailFish();
            else this.row = 0;
          }
        }
        if (early || g.school.arrived(this.fish) || this.t > 1.7) this.launch('throw');
        break;
      }
      case 'throw': {
        // 던진 직후의 톡도 받아 준다(손가락은 눈보다 늦다)
        if (g.tap && !this.perfect && this.aiming && this.t < AIM.late) this.nailFish();
        const k = Math.min(1, this.t / 0.26);
        this.hand(_hand);
        const f = this.fish.mesh.position;
        _p.lerpVectors(_hand, f, k);
        _p.y += Math.sin(k * Math.PI) * 0.6;
        this.spear.position.copy(_p);
        _dir.subVectors(f, _hand).normalize();
        this.spear.rotation.set(0, Math.atan2(-_dir.z, _dir.x), -0.35 + k * 0.5);
        this.rope.userData.span(_hand, _p);
        if (k >= 1) {
          g.splash(f.x, f.z, this.perfect ? 1.6 : 1.1);
          // 꽂히는 순간 짧게 멈칫하고 진동한다(난수·판을 건드리지 않는다)
          g.punch(0.045, 0.012);
          g.buzz(8);
          g.audio.thunk(f.x, f.z);
          let m = g.school.take(this.fish);
          // 강철 작살: 다섯에 하나쯤은 황금 참치로 건진다(작살 발판에 다시 설 까닭)
          if ((g.unlocked.has('harpoon2') && !m.userData.gold && Math.random() < ECON.harpoon2.goldChance) || (this.bless && !m.userData.gold)) {
            const gm = makeTuna(m.userData.scale, true);
            gm.position.copy(m.position);
            gm.quaternion.copy(m.quaternion);
            g.scene.add(gm);
            disposeTuna(m);
            m = gm;
          }
          this.fishMesh = m;
          this.fish = null;
          this.state = 'struggle';
          this.t = 0;
        }
        break;
      }
      case 'struggle': {
        const m = this.fishMesh;
        m.userData.tail.rotation.y = Math.sin(t * 34) * 0.6;
        m.rotation.z = Math.sin(t * 22) * 0.25;
        this.hand(_hand);
        this.spear.position.copy(m.position);
        this.rope.userData.span(_hand, m.position);
        if (Math.random() < dt * 14) g.particles.emit(m.position, { count: 2, colors: ['#ffffff', '#cdeffa'], speed: 1.4, up: 3, size: 0.07, life: 0.5 });
        if (this.t > 0.42) {
          this.state = 'reel';
          this.t = 0;
          this.from.copy(m.position);
          g.audio.reel();
          g.particles.emit(m.position, { count: 14, colors: ['#ffffff', '#cdeffa', '#9fe3f0'], speed: 2.2, up: 4.5, size: 0.09, life: 0.7 });
        }
        break;
      }
      case 'reel': {
        const m = this.fishMesh;
        const k = Math.min(1, (this.t / 0.72) * (this.perfect ? AIM.reel : 1));
        const e = ease.inOutCubic(k);
        m.position.lerpVectors(this.from, this.hook, e);
        m.position.y += Math.sin(k * Math.PI) * 2.4;
        m.rotation.z = Math.sin(t * 18) * 0.3 * (1 - k);
        m.rotation.y = -Math.atan2(this.hook.z - this.from.z, this.hook.x - this.from.x) * (1 - k);
        m.userData.tail.rotation.y = Math.sin(t * 30) * 0.55;
        this.hand(_hand);
        this.spear.position.copy(m.position);
        this.rope.userData.span(_hand, m.position);
        if (k >= 1) {
          this.hoist.add(m);
          g.onCatch(m);
          this.fishMesh = null;
          this.spear.visible = false;
          this.rope.visible = false;
          this.state = 'cool';
          this.t = 0;
        }
        break;
      }
      case 'gaim': {
        // 대왕 참치를 겨눈다. 발판에서 내려가거나 참치가 돌아가면 그만둔다
        const giant = g.giant.target();
        if (!inside || !giant) {
          this.state = 'idle';
          break;
        }
        const f = giant.position;
        p.faceTo(f.x, f.z);
        const left = (BIG.close - this.t) / (g.unlocked.has('harpoon2') ? ECON.harpoon2.speed : 1);
        this.aim.show(f.x, f.z, left);
        this.aim.mesh.scale.setScalar(this.ring * BIG.size);
        if (!g.firsts.has('aim')) this.tip(f.x, 0.1, f.z + 2.2, 'now below');
        this.closed = left <= 0;
        if (g.tap && left <= AIM.early) this.nailGiant();
        if (g.tap || this.closed) this.launch('gthrow');
        break;
      }
      case 'gthrow': {
        // 대왕 참치에 작살을 꽂는다(0.3초). 맞으면 작살을 도로 감아 온다
        const giant = g.giant && g.giant.target();
        if (giant && this.closed && g.tap && !this.perfect && this.t < AIM.late) this.nailGiant();
        this.hand(_hand);
        if (!giant) {
          this.state = 'gpull';
          this.t = 0;
          this.from.copy(this.spear.position);
          break;
        }
        p.faceTo(giant.position.x, giant.position.z);
        const k = Math.min(1, this.t / 0.3);
        const f = giant.position;
        _p.lerpVectors(_hand, f, k);
        _p.y += Math.sin(k * Math.PI) * 0.8;
        this.spear.position.copy(_p);
        _dir.subVectors(f, _hand).normalize();
        this.spear.rotation.set(0, Math.atan2(-_dir.z, _dir.x), -0.35 + k * 0.5);
        this.rope.userData.span(_hand, _p);
        if (k >= 1) {
          g.giant.hit(this.perfect);
          this.state = 'gpull';
          this.t = 0;
          this.from.copy(_p);
        }
        break;
      }
      case 'gpull': {
        const k = Math.min(1, this.t / 0.3);
        this.hand(_hand);
        _p.lerpVectors(this.from, _hand, ease.inOutCubic(k));
        this.spear.position.copy(_p);
        this.rope.userData.span(_hand, _p);
        if (k >= 1) {
          this.spear.visible = false;
          this.rope.visible = false;
          this.state = 'cool';
          this.t = 0;
        }
        break;
      }
      case 'cool':
        if (this.t > 0.2) this.state = 'idle';
        break;
      default:
        break;
    }
  }

  get busy() {
    return this.state !== 'idle';
  }
}
