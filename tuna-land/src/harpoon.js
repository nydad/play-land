// 작살 발판: 서 있으면 참치를 불러 작살을 던지고 끌어올려 레일에 건다.
import * as THREE from 'three';
import { DECK_Y, ECON, ZONES, inZone } from './config.js';
import { makeTuna, disposeTuna } from './art/tunaProxy.js';
import { makeButton, pressButton } from './net.js';
import { makeHarpoon, makeRope, mesh, mat } from './models.js';
import { ease, aside } from './fx.js';
import { mergeStatic } from './art/merge.js';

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
    // 거치대 Group은 그대로 두어 금빛 작살대가 자리를 보고 숨길 수 있게 한다(festival.js addLauncher).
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
  }

  hand(out) {
    const p = this.game.player;
    out.set(p.x, DECK_Y + 0.85, p.z);
    out.x += Math.sin(p.yaw) * 0.25;
    out.z += Math.cos(p.yaw) * 0.25;
    return out;
  }

  update(dt, t) {
    const g = this.game;
    const p = g.player;
    const inside = inZone(this.zone, p.x, p.z);
    pressButton(this.btn, inside, dt, t);
    // 강철 작살(2단계): 던지고 감는 모든 박자가 빨라진다(참치가 헤엄쳐 오는 시간은 그대로)
    this.t += dt * (g.unlocked.has('harpoon2') ? ECON.harpoon2.speed : 1);

    switch (this.state) {
      case 'idle':
        // 대왕 참치가 맴도는 동안은 그쪽을 먼저 겨눈다(레일이 꽉 차 있어도 된다: 대왕 참치는 레일에 걸지 않는다)
        if (inside && g.giant && g.giant.target()) {
          this.state = 'gthrow';
          this.t = 0;
          p.avatar.play('throw', 1.5);
          this.spear.visible = true;
          this.rope.visible = true;
          g.audio.whoosh();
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
        if (g.school.arrived(this.fish) || this.t > 1.7) {
          this.state = 'throw';
          this.t = 0;
          p.avatar.play('throw', 1.5);
          this.spear.visible = true;
          this.rope.visible = true;
          g.audio.whoosh();
        }
        break;
      }
      case 'throw': {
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
          g.splash(f.x, f.z, 1.1);
          // 꽂히는 순간 짧게 진동한다(난수·판을 건드리지 않는다)
          g.buzz(8);
          let m = g.school.take(this.fish);
          // 강철 작살: 다섯에 하나쯤은 황금 참치로 건진다(작살 발판에 다시 설 까닭)
          if (g.unlocked.has('harpoon2') && !m.userData.gold && Math.random() < ECON.harpoon2.goldChance) {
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
        const k = Math.min(1, this.t / 0.72);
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
      case 'gthrow': {
        // 대왕 참치에 작살을 꽂는다(0.3초). 맞으면 작살을 도로 감아 온다
        const giant = g.giant && g.giant.target();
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
          g.giant.hit();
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
