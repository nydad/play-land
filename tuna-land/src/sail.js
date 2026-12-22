// 항해: 배를 몰아 물고기 떼를 그물로 두르고, 그 바다의 거인을 만나고, 잡은 것을 싣고 돌아온다. game.setPilot으로 걷기를 넘겨받는다.
// 셈은 모두 sailcore.js(Voyage)에 있다. 여기는 그 일을 보이고 들리게 하고(on), 화면과 손맛을 맡는다.
//
// 쓰는 법: startVoyage(game, host). host = {
//   sea 1~3, voyage 몇 번째 항해, hearts [a, b, c], friends 바다에 나온 친구 수, ups { twin, reel, rudder, prow, sail }, bait [a, b, c], deep,
//   scene: 거인 대신 이야기 장면('reveal' 섬이 눈을 뜬다: 첫 항해는 안 적어도 이것 · 'theft' 문어가 왕관을 가져간다: 첫 폭풍 항해에 적는다),
//   onReveal(scene) 장면이 끝난 순간, onHeart(key, n) 하트를 얻은 순간(n이 그 바다의 하트 수면 친구다),
//   onFriend(key, sail) 친구가 되는 장면이 끝난 순간 → true면 끝맺음(sail.goHome())을 맡는다는 뜻(거인은 배 곁에서 기다린다), onPick(id),
//   onHome({ kg, best, loops, biggest, money, bait, depth, sea, why }) 배가 닿는 순간. 돈은 host가 준다. onEnd() 땅에 내린 뒤
//   first: 새 친구를 데려온 항해로 친다(값 계산), haulTo: { x, y, z } 잡은 것이 날아가는 곳, shore: { x, z } 내릴 자리(없으면 탄 자리) }
//
// 거인과 이야기 장면은 src/giants.js에 있다. 거인이 갖출 것(셈은 giantcore.js Fight):
//   start(center), update(dt, t), onLoop(poly, area) → 마음을 얻었으면 true, target(boat) → { x, y?, z, hit() } | null, dodge(boat) → 봇의 손 { x, z },
//   lift(x, z) → 그 자리에서 배가 물 위로 뜨는 높이, spot: { x, z, r } | null 지금 둘러야 할 자리(묶기 도움·봇이 본다), state, hearts, timeup: 시계가 다 됐다,
//   camera(shot) → 고친 shot, marks(M) 물 위의 표식, lurk(dt) 부르기 전에 바다에 있는 모습, part(dt) 배가 떠난 뒤의 모습(다 끝나면 false), dispose()
import * as THREE from 'three';
import { SEA, FISH, HARPOON, DEEP, GIANT, GIFTS, PICKS, MOOD_OF, CAM, CLOCK, SPILL, GRAND } from './config/sail.js';
import { Voyage, botStick, payFor, wrap, clamp, centerOf, inPoly } from './sailcore.js';
import { FishView } from './seafish.js';
import { Marks, Tells, Wake, RopeView, LoopFx, Drops, Spears, heartGeo, MARK, rnd, spread, tint } from './render/ropefx.js';
import { seaHeight } from './render/sea.js';
import { SeaProps } from './sailprops.js';
import { CAST, Companions } from './giants.js';
import { SailHud } from './sailhud.js';
import { SeaSound } from './sailsound.js';
import { quiet } from './fx.js';

const TAU = Math.PI * 2;
const THEME = { 1: 'sea', 2: 'storm', 3: 'stars' };

const C = {
  guide: tint('#fff3b8', 1.25),
  gold: tint('#ffd257', 1.3),
  white: tint('#ffffff', 1.1),
  foam: tint('#eafcff', 1.05),
  light: tint('#ffe9a8', 1.2),
  ice: tint('#a8ecff', 1.2),
  pink: tint('#ff8fc4', 1.2),
  shoal: tint('#4fd8e6', 1),
};
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _s = {};
const SEAT_Y = 1.2; // 배를 두고 옮겨 탈 때 사람이 떠 있는 높이

// ───────────── 게임마다 한 벌 ─────────────
// 배와 효과 메시는 처음 바다에 나갈 때(또는 배를 묶어 둘 때) 한 번 짓고 되풀이해 쓴다
const KITS = new WeakMap();
export function seaKit(game) {
  if (!KITS.has(game)) KITS.set(game, quiet(() => buildKit(game)));
  return KITS.get(game);
}

function buildKit(game) {
  const scene = game.scene;
  const old = new Set(scene.children);
  const sea = game.world.sea.mat;
  const marks = new Marks(scene, sea);
  const props = new SeaProps(scene, game.world.sea);
  const kit = {
    boat: props.boat,
    marks,
    tells: new Tells(marks),
    fish: new FishView(scene, sea),
    wake: new Wake(scene, sea),
    rope: new RopeView(scene, sea),
    loop: new LoopFx(scene, sea),
    drops: new Drops(scene),
    hearts: new Drops(scene, 60, heartGeo()),
    spears: new Spears(scene),
    props,
    hud: new SailHud(game),
    sound: new SeaSound(game.audio),
    said: new Set(), // 처음 한 번만 하는 말
    cast: new Map(), // 한 번 지은 거인 그림
    moored: false,
    t: 0,
  };
  // 효과의 셰이더를 첫 프레임에 미리 짓게 한다(첫 동그라미가 묶이는 순간에 짓느라 멈칫하지 않게). 그릴 것은 아직 없다
  let warm = [];
  for (const o of scene.children) if (!old.has(o)) o.traverse((m) => m.isMesh && !m.visible && warm.push(m));
  let frames = 0;
  kit.boat.root.visible = false;
  // 바다에 나가 있지 않을 때 부두에 묶인 배가 저 혼자 까딱인다
  game.drawHooks.push(() => {
    if (frames < 2) {
      for (const m of warm) m.visible = frames === 0;
      if (++frames === 2) warm = null;
    }
    if (game.pilot instanceof Sail || !kit.moored) return;
    const dt = clamp(game.t - kit.t, 0, 0.1);
    kit.t = game.t;
    kit.boat.set({ steer: 0, speed: 0, reel: 0 });
    kit.boat.ride(SEA.dock.x, SEA.dock.z, Math.PI + Math.sin(game.t * 0.4) * 0.04, Math.sin(game.t * 0.9) * 0.03, 0);
    kit.boat.update(dt, game.t);
    props.foam.update(dt, game.t);
  });
  return kit;
}

// 배를 부두에 묶어 보인다(끄면 감춘다). 4단계 모듈이 부두를 지을 때 부른다
export function moorBoat(game, on = true, ups = null) {
  const kit = seaKit(game);
  kit.moored = on;
  kit.boat.root.visible = on;
  if (ups) kit.boat.setUpgrade(ups);
  return kit.boat;
}

// ───────────── 항해 한 번 ─────────────
export class Sail {
  constructor(game, host = {}) {
    this.game = game;
    this.host = host;
    this.quiet = true;
    this.kit = seaKit(game);
    this.tells = this.kit.tells;
    this.sound = this.kit.sound;
    this.hud = this.kit.hud;
    this.t = 0;
    this.v = new Voyage({ ...host, halfW: this.halfView() }, (name, data) => this.on(name, data));
    const v0 = this.v;
    this.boat = v0.boat;
    this.fight = null;
    this.zoomIn = 0; // 화면을 당기는 몫
    this.pushT = 0;
    this.slowmo = 0;
    this.nearT = 0;
    this.turnT = 0;
    this.gulps = 0;
    this.rings = []; // 퍼지는 물결 { x, z, r, w, dur, t, c, s }
    this.haul = []; // 캠프로 날아가는 잡은 것
    this.lean = 0;
    this.lift = 0;
    this.dip = 0;
    this.hop = 0; // 배가 물 위로 뜬 높이
    this.next = null; // 항해를 접고 이어서 부를 일(aboard)
    this.warmN = 0;
    this.fx = {
      splash: (x, z, k = 1) => this.splash(x, z, k),
      hearts: (x, y, z, n = 1, k = 1) => this.puff(x, y, z, n, k),
      light: (x, z, r = 4, color = '#ffe9a8') => this.lightRing(x, z, r, color),
      ring: (x, z, r = 3, dur = 0.8, color = C.foam) => this.ring(x, z, r, dur, color),
      drops: this.kit.drops,
    };
    const k = this.kit;
    k.tells.clear();
    k.drops.clear();
    k.hearts.clear();
    k.wake.clear();
    k.rope.clear();
    k.marks.still = !!game.reduceMotion;
    k.boat.setUpgrade({ ...this.v.ups });
    k.boat.setPile(0);
    k.boat.root.visible = true;
    k.hud.show(!game.ui.headless);
    const p = game.player;
    this.from = { x: p.x, y: p.root.position.y, z: p.z };
    const lamps = game.mood.lamps;
    this.unlamp = game.mood.addLamp({ x: this.boat.x, y: 1.7, z: this.boat.z, w: 1.1, r: 9, c: [1, 0.68, 0.32] });
    this.lamp = lamps[lamps.length - 1];
    // 이번 항해에 올 거인은 떠나기 전에 짓는다: 만나는 순간에 멈칫하지 않게
    const key = v0.scene || (v0.need ? GIANT[v0.sea] : null);
    if (key) quiet(() => CAST[key].prepare(this));
    this.friends = v0.friends > 0 ? quiet(() => new Companions(this)) : null;
    // 개장의 밤: 두른 황금 떼가 배 뒤로 줄지어 따라온다. path는 배가 지나온 자리(앞이 가장 새것)
    this.train = [];
    this.path = [];
    if (v0.grand) {
      game.mood.cover('seaAurora', 1.5);
      this.sound.bell();
      this.say('황금 떼를 빙 둘러요', 3.4);
    }
  }

  // 화면에 보이는 바다의 반폭(새 떼가 화면 안에서 나타나게)
  halfView() {
    const g = this.game;
    const zoom = CAM.zoom[0] + (CAM.zoom[1] - CAM.zoom[0]) * g.view.k;
    return g.camDist * zoom * Math.tan((g.camera.fov * Math.PI) / 360) * g.camera.aspect;
  }

  // ── pilot ──
  drive(dt, t, iv) {
    const g = this.game;
    const v = this.v;
    const slow = this.slowmo > 0 ? 0.6 : 1;
    this.slowmo -= dt;
    const h = dt * slow;
    this.t += h;
    const sx = iv.x * g.camRight.x + iv.y * g.camForward.x;
    const sz = iv.x * g.camRight.z + iv.y * g.camForward.z;
    const n = Math.max(1, Math.ceil(h / 0.034));
    for (let i = 0; i < n; i++) v.step(h / n, sx, sz);
    if (this.fight) this.runFight(h);
    this.tells.update(h);
    if (v.state === 'end') return this.finish();
    if (this.next) {
      this.tally();
      g.mood.cover(null, 2.5);
      this.finish({ x: this.boat.x, y: SEAT_Y, z: this.boat.z });
      return this.next();
    }
    this.body(h);
    if (!g.ui.headless) this.show(h);
    return undefined;
  }

  bot() {
    const g = this.game;
    const s = this.v.fight ? this.v.fight.dodge(this.boat) : botStick(this.v);
    g.input.override = { x: s.x * g.camRight.x + s.z * g.camRight.z, y: s.x * g.camForward.x + s.z * g.camForward.z };
  }

  goal() {}

  // 항해를 그만둔다(이어서 부를 일도 버린다)
  abort() {
    if (this.game.pilot !== this) return;
    this.game.mood.cover(null, 1);
    this.finish({ x: this.boat.x, y: SEAT_Y, z: this.boat.z });
  }

  theme() {
    const s = this.v.state;
    if (this.v.grand) return ['stars', this.v.fullT ? 0.8 : 0.35];
    return [this.v.deep ? 'stars' : THEME[this.v.sea], s === 'giant' ? 0.9 : s === 'reveal' ? 0.5 : 0];
  }

  // ── 거인 ──
  startFight(key, center) {
    if (!this.fight) this.fight = quiet(() => new CAST[key](this, key));
    this.v.fight = this.fight;
    this.fight.start(center);
  }

  runFight(dt) {
    const F = this.fight;
    const v = this.v;
    if (v.state === 'hunt') {
      F.lurk(dt);
      return;
    }
    if (v.state === 'giant' || v.state === 'reveal') {
      F.update(dt, this.t);
      if (v.state !== 'reveal' || F.state !== 'leave') return;
      if (this.host.onReveal) this.host.onReveal(v.scene);
      v.goHome('reveal');
    }
    // 배가 떠난 뒤에도 잠깐 남아 배웅한다
    if (v.fight) {
      v.fight = null;
      this.tells.clear();
    }
    if (F.part(dt)) return;
    F.dispose();
    this.fight = null;
  }

  // 친구가 되는 장면이 끝났다. 부르는 쪽이 끝맺음을 맡으면 true
  befriend(key) {
    return !!(this.host.onFriend && this.host.onFriend(key, this));
  }

  // ── 거인 쪽이 쓰는 손잡이 ──
  spill(fromX, fromZ) {
    return this.v.spill(fromX, fromZ);
  }

  // 물살에 밀린다(칸/초)
  push(dx, dz) {
    this.boat.px += dx;
    this.boat.pz += dz;
  }

  slow(k, sec) {
    this.v.slowK = k;
    this.v.slowT = Math.max(this.v.slowT, sec);
  }

  cutRope() {
    this.kit.rope.pop(this.boat.x, this.boat.z, false);
    this.v.cut();
  }

  say(text, sec = 2.4) {
    if (!this.game.ui.headless) this.hud.say(text, sec);
  }

  // 처음 한 번만
  teach(key, text, sec = 3) {
    if (this.kit.said.has(key)) return;
    this.kit.said.add(key);
    this.say(text, sec);
  }

  // 아슬아슬하게 비켜났다: 잠깐 느려지고 배 둘레가 하얗게 빛난다
  nearMiss() {
    if (this.nearT > 0) return;
    this.nearT = 2.5;
    const b = this.boat;
    if (!this.game.reduceMotion) this.slowmo = 0.18;
    this.v.gain(5);
    this.rim = 1;
    this.sound.near();
    this.game.buzz(5);
    this.pop(b.x, 3.3, b.z, '<span>아슬아슬! <small>+5kg</small></span>', 't0');
  }

  // 물고기 n마리가 하늘에서 갑판으로 떨어진다
  fishRain(n = 12, kinds = ['tuna', 'sardine']) {
    const b = this.boat;
    for (let i = 0; i < n; i++) {
      const k = kinds[i % kinds.length];
      const a = rnd() * TAU;
      const r = spread(2.5, 6);
      const x = b.x + Math.sin(a) * r;
      const z = b.z + Math.cos(a) * r;
      this.v.air.push({ f: { k, x, z, ph: rnd() * 6 }, x, z, t: -i * 0.07, dur: 0.75, kg: FISH[k].kg, loop: true });
    }
  }

  // 메뉴의 '캠프로 돌아가기'가 보일 때
  get canHome() {
    return !this.v.grand && (this.v.state === 'hunt' || this.v.state === 'giant' || this.v.state === 'reveal');
  }

  goHome(why = 'giant') {
    if (this.v.state !== 'home' && this.v.state !== 'pay') this.v.goHome(why);
  }

  // 친구의 등에 옮겨 탄다: 이 걸음이 끝나면 셈을 마치고 항해를 접은 뒤 then을 부른다. 배는 저 혼자 부두로 돌아가 있고,
  // 주인공은 배가 있던 바다 위에 남는다(이어서 부르는 쪽이 태워 간다)
  aboard(then) {
    this.next = then;
  }

  // ── 일어난 일 → 보이고 들리는 것 ──
  on(name, d) {
    const fn = this[`on_${name}`];
    if (fn) fn.call(this, d);
  }

  freeze(sec, push = 0) {
    const g = this.game;
    g.hitstop = Math.max(g.hitstop || 0, sec);
    if (push && !g.reduceMotion) {
      this.zoomIn = push;
      this.pushT = 0.3;
    }
  }

  jolt(k) {
    if (!this.game.reduceMotion) this.game.shake = Math.max(this.game.shake || 0, k);
  }

  pop(x, y, z, html, cls, sec) {
    if (!this.game.ui.headless) this.hud.pop(x, y, z, html, cls, sec);
  }

  on_state(s) {
    const v = this.v;
    const g = this.game;
    if (s === 'out') {
      g.mood.cover(v.deep ? 'seaAurora' : MOOD_OF[v.sea], 3);
      this.sound.bell();
      if (v.deep) this.say('깊은 바다로 나가요', 2.4);
    } else if (s === 'hunt') {
      if (v.teach) this.teach('spear', '앞에 있으면 작살이 나가요', 2.6);
      // 이야기 장면의 주인공은 처음부터 바다에 있다
      if (v.scene) this.fight = quiet(() => new CAST[v.scene](this, v.scene));
    } else if (s === 'giant' || s === 'reveal') {
      const b = this.boat;
      // 뱃머리 앞, 바다 안쪽
      const x = clamp(b.x + Math.sin(b.h) * 10, -22, 42);
      const z = clamp(b.z + Math.cos(b.h) * 10, -62, -42);
      this.sound.rumble();
      this.startFight(s === 'reveal' ? v.scene : GIANT[v.sea], { x, z });
    } else if (s === 'dive') {
      this.cutRope();
      this.sound.rumble(1.2);
      this.jolt(0.3);
    } else if (s === 'pay') this.land();
  }

  on_throw(s) {
    const b = this.boat;
    const boat = this.kit.boat;
    this.gun = this.gun ? 0 : this.v.targets() > 1 ? 1 : 0;
    boat.aim(this.gun, clamp(wrap(Math.atan2(s.x - b.x, s.z - b.z) - b.h), -1, 1));
    boat.fire(this.gun, 0.22);
    s.gun = this.gun;
    if (s.snack) this.sound.gulp(-6);
    else this.sound.cast();
  }

  on_hit(s) {
    const f = s.f;
    this.sound.hit();
    this.freeze(0.02);
    this.game.buzz(6);
    this.kit.drops.crown(f.x, f.z, 6, 1.6, 3.6, 0.11);
    this.ring(f.x, f.z, 1.2, 0.45);
  }

  on_snack(s) {
    this.sound.gulp(this.gulps++);
    this.puff(s.x, (s.y || 0.8) + 1, s.z, 1, 0.8);
    this.game.buzz(5);
  }

  on_deck(a) {
    const gold = a.f.k === 'gold';
    if (this.v.grand) return this.join(a);
    this.dip = Math.min(0.12, this.dip + 0.05);
    this.kit.boat.setPile(Math.min(1, this.v.kg / 700));
    this.sound.deck(gold);
    if (gold) {
      const b = this.boat;
      this.pop(b.x, 3.7, b.z, `<span>황금 참치!<br><small>+${FISH.gold.kg}kg</small></span>`, 't2', 1.5);
      this.lightRing(b.x, b.z, 4, '#ffd257');
      this.freeze(0.08, 0.04);
      this.game.buzz(25);
    } else if (!a.loop) this.pop(this.boat.x, 3.0, this.boat.z, `<span>+${Math.round(a.kg)}</span>`, '', 0.7);
  }

  // 황금 물고기 한 마리가 기차 끝에 붙었다
  join() {
    if (this.train.length < GRAND.max) this.train.push({ ph: rnd() * TAU, k: 0, len: spread(1.35, 1.6), gold: true, x: 0, y: -9, z: 0, yaw: 0, pitch: 0, roll: 0 });
    this.sound.rise(0.09);
    this.game.buzz(4);
  }

  // 기차의 i번째 자리: 배가 지나온 길을 두 줄로 따라간다
  seat(i, out) {
    const P = this.path;
    const b = this.boat;
    const s = 2.1 + Math.floor(i / 2) * GRAND.gap;
    let j = 0;
    while (j < P.length - 1 && P[0].s - P[j].s < s) j++;
    const p = P[j] || { x: b.x, z: b.z, h: b.h };
    const w = (i % 2 ? -1 : 1) * GRAND.wide;
    out.x = p.x + Math.cos(p.h) * w;
    out.z = p.z - Math.sin(p.h) * w;
    out.h = p.h;
    return out;
  }

  // 물결처럼 차례로 뛰어오르며 따라온다. 다 모이면 다 같이 높이 뛴다
  roll(dt) {
    const b = this.boat;
    const P = this.path;
    if (!P.length || Math.hypot(P[0].x - b.x, P[0].z - b.z) > 0.25) {
      P.unshift({ x: b.x, z: b.z, h: b.h, s: P.length ? P[0].s + Math.hypot(P[0].x - b.x, P[0].z - b.z) : 0 });
      if (P.length > 130) P.pop();
    }
    const full = this.v.fullT > 0;
    this.train.forEach((f, i) => {
      const q = this.seat(i, _s);
      f.k = Math.min(1, f.k + dt * 2.5);
      const e = f.k < 1 ? 1 : 1 - Math.exp(-dt * 7);
      f.x += (q.x - f.x) * e;
      f.z += (q.z - f.z) * e;
      f.yaw += wrap(q.h - f.yaw) * e;
      const a = this.t * (full ? 5.2 : 3.4) - i * 0.42;
      const up = Math.max(0, Math.sin(a));
      f.y = seaHeight(f.x, f.z) - 0.14 + up * up * (full ? 1.5 : 0.7);
      f.pitch = up > 0 ? -Math.cos(a) * 0.55 : 0;
    });
  }

  on_parade() {
    const b = this.boat;
    this.sound.gift();
    this.freeze(0.08, 0.05);
    this.game.buzz(40);
    this.lightRing(b.x, b.z, 8, '#ffd257');
    this.kit.drops.crown(b.x, b.z, 26, 4, 7, 0.18, '#ffe9a8');
    this.say('황금 기차가 따라와요!', 2.4);
  }

  on_paraded() {
    if (!this.next) this.aboard(this.host.onDone || (() => {}));
  }

  on_loop(d) {
    const g = this.game;
    const K = this.kit;
    const tier = d.n ? d.bonus.tier : 0;
    const b = this.boat;
    K.rope.pop(d.x, d.z, true);
    if (d.heart) this.heartWon(d);
    if (!d.n && !d.jelly.length && !d.heart) {
      K.loop.show(d.poly, 0, '#8fe6ff');
      this.sound.empty();
      return;
    }
    K.loop.show(d.poly, Math.max(0.1, tier / 3), d.spoiled ? '#ff9ed0' : tier > 1 ? '#ffd257' : '#ffeaa0');
    if (!d.heart) {
      this.freeze([0.04, 0.07, 0.1, 0.13][tier], [0, 0.02, 0.04, 0.06][tier]);
      this.sound.loop(tier, d.chain);
      g.buzz([10, 15, 25, 40][tier]);
    }
    const r = Math.sqrt(d.area / Math.PI);
    if (this.friends && d.n) this.friends.help(d.x, d.z, r);
    this.ring(d.x, d.z, r * 1.5, 0.7);
    if (tier) this.ring(d.x, d.z, r * 2.1, 1, C.light);
    K.drops.crown(d.x, d.z, 10 + tier * 8, 2.4 + tier * 0.7, 5 + tier * 1.2, 0.13 + tier * 0.02);
    for (const j of d.jelly) K.drops.crown(j.x, j.z, 8, 2, 4, 0.13, '#ff9ed0');
    if (d.n && this.v.grand) this.pop(d.x, 1.4, d.z, `<span>${d.bonus.text ? `${d.bonus.text}<br>` : ''}<small>황금 ${d.n}마리</small></span>`, `t${tier}`, 1.2);
    else if (d.n) {
      const kg = `<small>${d.n}마리</small> +${d.kg}kg`;
      this.pop(d.x, 1.4, d.z, `<span>${d.bonus.text ? `${d.bonus.text}<br>` : ''}${kg}</span>`, `t${tier}`, 1.2 + tier * 0.15);
    }
    if (d.spoiled) this.teach('jelly', '해파리는 빼고 둘러요');
    if (d.teach) this.say('좋아요! 이렇게 둘러요', 2);
    if (this.v.ups.sail) K.drops.crown(b.x, b.z, 8, 2.6, 2.4, 0.12);
  }

  heartWon(d) {
    const g = this.game;
    this.sound.heart();
    this.freeze(0.15, 0.08);
    g.buzz(40);
    this.puff(d.x, 2.6, d.z, 1, 3.2);
    this.puff(d.x, 1.6, d.z, 14, 0.9);
    this.lightRing(d.x, d.z, 7, '#ff9fb6');
    if (this.host.onHeart) this.host.onHeart(this.fight.key, this.fight.hearts);
  }

  on_friend() {
    this.v.cut();
  }

  on_bye() {
    this.fight.timeup = true;
  }

  on_touch(f) {
    this.sound.rise(0.1);
    this.kit.drops.crown(f.x, f.z, 4, 1.4, 3, 0.09);
  }

  on_again(f) {
    this.sound.rise(0.11);
    this.kit.drops.crown(f.x, f.z, 4, 1.2, 2.6, 0.09);
  }

  on_spill(d) {
    this.sound.spill();
    this.freeze(0.08);
    this.jolt(0.45);
    this.game.buzz(30);
    this.kit.rope.pop(d.x, d.z, false);
    this.kit.drops.crown(d.x, d.z, 26, 4, 6.4, 0.17);
    this.ring(d.x, d.z, 4, 0.8);
    this.ring(d.x, d.z, 2.4, 0.6);
    this.kit.boat.setPile(Math.min(1, this.v.kg / 700));
    if (d.n) {
      this.pop(d.x, 3.1, d.z, '<span>첨벙!</span>', 'less t0');
      this.teach('spill', '물에 떴어요 · 다시 주워요!');
    }
  }

  on_guard(d) {
    const b = this.boat;
    if (d.by === 'friend') this.friends.guard(d.x, d.z);
    this.sound.bump();
    this.jolt(0.2);
    this.lightRing(b.x, b.z, 3, '#a8ecff');
    this.pop(b.x, 3.3, b.z, `<span>${d.by === 'friend' ? '달님이가 막아 줬어요' : '얼음 방패!'}</span>`, 't0');
  }

  on_zap(j) {
    this.kit.drops.crown(j.x, j.z, 8, 2, 3.4, 0.12, '#ff9ed0');
    this.ring(j.x, j.z, 2, 0.6, C.pink);
    this.teach('jelly', '해파리는 빼고 둘러요');
  }

  on_near() {
    this.nearMiss();
  }

  on_bump(d) {
    this.sound.bump();
    this.jolt(0.22);
    this.game.buzz(12);
    this.kit.drops.crown(d.x, d.z, 7, 1.8, 3, 0.11, '#e4f8ff');
  }

  on_crack(f) {
    this.sound.crack();
    this.jolt(0.18);
    this.kit.drops.crown(f.x, f.z, 16, 3, 5, 0.2, '#d8f4ff');
    this.ring(f.x, f.z, 2.6, 0.7);
    this.pop(f.x, 1.4, f.z, '<span>와작!</span>', 't0');
  }

  on_fling() {
    this.sound.near();
    this.jolt(0.12);
    this.pop(this.boat.x, 3.1, this.boat.z, '<span>쌩!</span>', 't0', 0.8);
  }

  on_gates(G) {
    if (!G) return;
    this.sound.tone({ freq: 392, type: 'triangle', dur: 0.2, gain: 0.08 });
    for (const q of G.list) this.splash(q.x, q.z, 1);
    if (G.list.length > 1) this.teach('gate', '두 문 가운데 하나로 들어가요');
  }

  on_gift(q) {
    this.sound.gift();
    this.freeze(0.04, 0.03);
    this.game.buzz(15);
    this.lightRing(this.boat.x, this.boat.z, 3.6, '#ffd257');
    this.pop(this.boat.x, 3.5, this.boat.z, `<span>${GIFTS[q.id].name}!</span>`, 't1', 1.4);
  }

  on_gold(p) {
    this.sound.tone({ freq: 1568, dur: 0.5, gain: 0.06 });
    this.ring(p.x, p.z, 3, 0.9, C.gold);
    this.teach('gold', '황금 참치가 왔어요!', 2);
  }

  on_pit(p) {
    this.sound.rumble(1);
    this.ring(p.x, p.z, 5, 1);
    this.say('소용돌이로 들어가요!', 2.4);
  }

  on_depth(d) {
    this.kit.wake.clear();
    const text = { jelly: '해파리가 많아요', swift: '물고기가 빨라요', floe: '얼음이 떠다녀요', dark: '등불만 켜져 있어요', whirl: '소용돌이가 돌아요', current: '물살이 흘러요' }[this.v.twist];
    this.say(`깊이 ${d * DEEP.drop}m${text ? ` · ${text}` : ''}`, 2.6);
    this.lamp.w = this.v.twist === 'dark' ? 2.2 : 1.1;
    this.lamp.r = this.v.twist === 'dark' ? 13 : 9;
    this.game.mood.cover(this.v.twist === 'dark' ? 'seaStorm' : 'seaAurora', 1.5);
    const b = this.boat;
    this.splash(b.x, b.z, 2);
    this.lightRing(b.x, b.z, 5, '#a8ecff');
  }

  on_home() {
    this.kit.rope.pop(this.boat.x, this.boat.z, false);
    this.sound.bell();
    if (this.v.why === 'time') this.say('가득 싣고 돌아가요', 2);
    else if (this.v.why === 'giant' && !this.v.won) this.say(this.fight.tip(), 3.4);
  }

  on_pick(q) {
    this.sound.gift();
    this.freeze(0.05, 0.03);
    this.game.buzz(20);
    this.kit.boat.setUpgrade({ ...this.v.ups });
    this.lightRing(this.boat.x, this.boat.z, 3.6, '#ffd257');
    this.kit.drops.crown(q.x, q.z, 14, 2.6, 5, 0.15, '#ffd98a');
    this.pop(this.boat.x, 3.7, this.boat.z, `<span>${PICKS[q.id].name}!</span>`, 't2', 1.5);
    if (this.host.onPick) this.host.onPick(q.id);
  }

  // ── 효과 ──
  ring(x, z, r, dur = 0.7, c = C.foam) {
    this.rings.push({ x, z, r, dur, t: 0, c, s: rnd() });
    if (this.rings.length > 40) this.rings.shift();
  }

  splash(x, z, k = 1) {
    this.kit.drops.crown(x, z, Math.round(8 + 8 * k), 1.8 * k, 3.6 + k, 0.1 + 0.03 * k);
    this.ring(x, z, 1.6 * k, 0.7);
    this.game.audio.splash(Math.min(1.4, k), x, z);
  }

  lightRing(x, z, r, color) {
    const poly = Array.from({ length: 28 }, (_, i) => ({ x: x + Math.sin((i / 28) * TAU) * r * 0.62, z: z + Math.cos((i / 28) * TAU) * r * 0.62 }));
    this.kit.loop.show(poly, 0.7, color);
  }

  puff(x, y, z, n, k) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const s = n > 1 ? spread(0.6, 2.4) : 0;
      this.kit.hearts.add(x, y, z, Math.sin(a) * s, spread(1, 2.2), Math.cos(a) * s, 0.3 * k * spread(0.75, 1.15), n > 1 ? spread(0.9, 1.4) : 1.3, i % 3 ? '#ff6f92' : '#ffb1c4', -0.5);
    }
  }

  // ── 몸: 배의 기울기, 갑판에 선 사람 ──
  body(dt) {
    const g = this.game;
    const v = this.v;
    const b = this.boat;
    const boat = this.kit.boat;
    const turn = clamp(b.w / v.turnRate(), -1, 1);
    const e = 1 - Math.exp(-dt * 8);
    this.lean += (-turn * 0.245 * clamp(b.v / 5, 0, 1) - this.lean) * e;
    this.lift += (clamp(b.acc / 14, -0.6, 1) * 0.087 + clamp(b.v / 14, 0, 1) * 0.03 - this.lift) * (1 - Math.exp(-dt * 6));
    this.dip *= Math.exp(-dt * 9);
    const spin = b.spin > 0 ? (1 - (b.spin / SPILL.spin) ** 2) * TAU : 0;
    const sink = v.state === 'dive' ? Math.max(0, v.st - 0.5) * 2.2 : 0;
    boat.set({ steer: -turn, speed: clamp(b.v / 8, 0, 1), reel: v.playing ? b.v / 8 : 0 });
    const up = this.v.fight ? this.v.fight.lift(b.x, b.z) : 0;
    this.hop += (up - this.hop) * (1 - Math.exp(-dt * 12));
    boat.ride(b.x, b.z, b.h + spin, this.lean, this.lift, this.dip + sink - this.hop);
    boat.flash = Math.max(this.rim || 0, b.safe > 0 && !g.reduceMotion ? 0.35 + 0.35 * Math.sin(b.safe * 22) : 0);
    this.rim = Math.max(0, (this.rim || 0) - dt * 3);
    boat.root.updateMatrixWorld(true);
    this.lamp.x = b.x;
    this.lamp.z = b.z;
    // 사람: 처음에는 부두에서 뛰어오르고, 끝에는 뛰어내린다
    const p = g.player;
    if (p.sled) p.sled.visible = false;
    if (p.rope) p.rope.visible = false;
    boat.root.localToWorld(_a.copy(boat.deck));
    let k = 0; // 땅에 있는 몫
    let ground = this.from;
    if (v.state === 'dock') k = 1 - clamp(v.st / 0.42, 0, 1);
    else if (v.state === 'pay' && v.st > CLOCK.pay - 0.5) {
      k = clamp((v.st - CLOCK.pay + 0.5) / 0.42, 0, 1);
      ground = { ...(this.host.shore || this.from), y: this.from.y };
    }
    p.root.position.set(_a.x + (ground.x - _a.x) * k, _a.y + (ground.y - _a.y) * k + Math.sin(k * Math.PI) * 1.1, _a.z + (ground.z - _a.z) * k);
    if (k > 0) p.root.rotation.set(0, Math.atan2(_a.x - ground.x, _a.z - ground.z) + (v.state === 'pay' ? Math.PI : 0), 0);
    else p.root.quaternion.copy(boat.root.quaternion);
    p.x = p.root.position.x;
    p.z = p.root.position.z;
    p.vx = b.vx;
    p.vz = b.vz;
    p.speed = 0;
    p.avatar.update(dt, 0, false);
  }

  // ── 그림 ──
  show(dt) {
    const v = this.v;
    const b = this.boat;
    const K = this.kit;
    const t = this.t;
    const boat = K.boat;
    this.nearT -= dt;
    // 미리 지은 거인은 두 프레임만 그리고 감춘다
    if (this.warm && ++this.warmN > 2) {
      for (const o of this.warm) o.visible = false;
      this.warm = null;
    }
    boat.update(dt, t);
    boat.root.localToWorld(_b.copy(boat.stern));
    const hard = Math.abs(b.w) / v.turnRate();
    const wet = v.state !== 'dive' && this.hop < 0.8;
    if (!wet) K.wake.clear();
    else K.wake.update(dt, _b.x, _b.z, b.h, clamp(b.v / 7, 0, 1) * (0.7 + 0.3 * hard));
    K.wake.glow.value = v.sea === 3 || v.deep ? 0.75 : 0;
    // 뱃머리 물보라. 세게 돌면 바깥쪽으로 부채처럼 튄다
    this.sprayT = (this.sprayT || 0) - dt;
    if (b.v > 4 && this.sprayT <= 0 && wet) {
      this.sprayT = hard > 0.5 ? 0.035 : 0.075;
      const side = hard > 0.5 ? Math.sign(b.w) : rnd() < 0.5 ? 1 : -1;
      const out = spread(1.4, 2.6) * (0.7 + hard);
      const cx = Math.cos(b.h) * -side;
      const cz = -Math.sin(b.h) * -side;
      const f = hard > 0.5 ? spread(-0.6, 0.9) : 1;
      K.drops.add(b.x + Math.sin(b.h) * f + cx * 0.5, seaHeight(b.x, b.z) + 0.1, b.z + Math.cos(b.h) * f + cz * 0.5, cx * out + b.vx * 0.35, spread(1.6, 3) * (0.7 + hard * 0.5), cz * out + b.vz * 0.35, spread(0.06, 0.13), 0.6);
    }
    // 그물 줄
    const A = v.assist;
    K.rope.update(dt, t, v.rope, _b.x, _b.z, A && (A.n || A.spot) ? 1 : 0);
    this.mark(dt, A);
    // 물고기: 동그라미에 들어올 것은 미리 빛난다
    const e = 1 - Math.exp(-dt * 12);
    for (const f of v.fish.all()) f.glow = (f.glow || 0) + ((A && f.in ? 1 : 0) - (f.glow || 0)) * e;
    boat.root.localToWorld(_a.copy(boat.pile || boat.deck));
    this.carry(dt);
    if (v.grand) {
      this.roll(dt);
      this.seat(this.train.length, _a).y = 0;
    }
    K.fish.update(v, t, _a, v.grand ? this.train : this.haul);
    // 작살과 줄
    K.spears.begin();
    for (const s of v.shots) {
      boat.muzzle(s.gun || 0, _b);
      const k = clamp(s.t / s.dur, 0, 1);
      const tx = s.f ? s.f.x : s.x;
      const tz = s.f ? s.f.z : s.z;
      const ty = s.snack ? s.y : seaHeight(tx, tz);
      const y = _b.y + (ty - _b.y) * k + Math.sin(k * Math.PI) * 0.4;
      const x = _b.x + (tx - _b.x) * k;
      const z = _b.z + (tz - _b.z) * k;
      K.spears.spear(_b.x, _b.y, _b.z, x, y, z);
      K.spears.line(_b.x, _b.y, _b.z, x, y, z);
    }
    for (const a of v.air) {
      if (a.loop || a.t < 0 || a.dur !== HARPOON.pull) continue;
      boat.muzzle(0, _b);
      const k = clamp(a.t / a.dur, 0, 1);
      K.spears.line(_b.x, _b.y, _b.z, a.x + (_a.x - a.x) * k, 0.2 + 1.3 * 4 * k * (1 - k), a.z + (_a.z - a.z) * k);
    }
    K.spears.end();
    K.props.update(v, dt, t);
    if (this.friends) this.friends.update(dt, t);
    this.clearCamp(v.playing || v.state === 'reveal');
    K.loop.update(dt);
    K.drops.update(dt);
    K.hearts.update(dt);
    this.words(A);
    K.hud.update(dt, v);
    const near = A ? Math.hypot(v.rope.p[A.i].x - b.x, v.rope.p[A.i].z - b.z) : 9;
    K.sound.update(dt, { speed: b.v, turn: hard, near: A && (A.n || A.spot) ? near : 9 });
    this.countdown();
    this.guide();
  }

  // 캠프의 큰 참치는 바다 떼와 헷갈린다: 사냥하는 동안 먼바다 쪽의 것은 감춘다
  clearCamp(on) {
    for (const f of this.game.school.fish) {
      const far = on && (f.state === 'swim' || f.state === 'jump') && f.z < -17;
      f.mesh.visible = !far;
      if (far) f.ripT = 1; // 안 보이는 물고기의 물결도 일지 않게
    }
  }

  // 물 위의 표식 한 벌
  mark(dt, A) {
    const v = this.v;
    const b = this.boat;
    const M = this.kit.marks;
    const t = this.t;
    M.begin();
    // 배 밑 거품 테
    M.put(MARK.glow, b.x, b.z, { r: 1.7, a: 0.2 * clamp(1 - this.hop, 0, 1), c: C.light });
    let w = 0;
    for (const r of this.rings) {
      r.t += dt;
      if (r.t > r.dur) continue;
      this.rings[w++] = r;
      const k = 1 - (1 - r.t / r.dur) ** 2;
      M.put(MARK.ripple, r.x, r.z, { r: r.r, w: 1, k, a: 0.85 * (1 - r.t / r.dur), c: r.c, s: r.s });
    }
    this.rings.length = w;
    if (v.pit) M.put(MARK.dots, v.pit.x, v.pit.z, { r: 4.2, a: clamp(v.pit.t * 1.4, 0, 1), c: C.guide, p0: -t * 3 });
    if (v.state === 'home' && v.picks && !v.picks.done) for (const q of v.picks.list) M.put(MARK.dots, q.x, q.z, { r: 1.6, a: 0.9, c: C.gold });
    // 떼가 있는 물은 밝게 비치고, 날뛰면 잔물결이 인다: 멀리서도 떼가 한 덩어리로 읽힌다
    for (const s of v.fish.list) {
      if (s.k === 'flyer') continue;
      s.seen = Math.min(1, (s.seen || 0) + dt * 1.4);
      M.put(MARK.glow, s.x, s.z, { r: FISH[s.k].r * s.bunch * 1.25 + 1.5, a: 0.5 * s.seen, c: s.k === 'gold' || s.k === 'shine' ? C.gold : C.shoal });
      s.ringT = (s.ringT || rnd()) - dt * (1 + s.scare * 2.5);
      if (s.ringT > 0) continue;
      s.ringT = s.k === 'sardine' ? 0.3 : 0.42;
      const f = s.fish[Math.floor(rnd() * s.fish.length)];
      if (f) this.ring(f.x, f.z, s.k === 'sardine' ? 0.6 : 1, 0.6, s.k === 'gold' ? C.gold : C.foam);
      if (f && (s.scare > 0.5 || Math.abs(s.mill) > 0.8)) this.kit.drops.crown(f.x, f.z, 3, 0.9, 2.2, 0.075);
    }
    // 첫 떼 둘레의 안내 고리: 앞서 도는 빛을 따라 돈다
    if (v.teach && v.state === 'hunt') {
      const s = v.fish.list.find((q) => q.still);
      if (s && s.fish.length) {
        const c = centerOf(s.fish);
        const d = Math.hypot(c.x - b.x, c.z - b.z);
        // 묶을 자리가 보이면 점선이 그 일을 이어받는다
        this.guideK = clamp((this.guideK || 0) + (A ? -dt * 5 : d < 8 ? dt * 3 : 0), 0, 1);
        M.put(MARK.dots, c.x, c.z, { r: 3.05, a: this.guideK, c: C.guide, p0: t * 2.4 });
        M.put(MARK.dot, c.x + Math.sin(t * 2.4) * 3.05, c.z + Math.cos(t * 2.4) * 3.05, { r: 0.34, a: this.guideK, c: C.gold });
      }
    }
    // 묶을 자리까지의 점선과 끝의 고리
    for (const s of v.fish.list) for (const f of s.fish) f.in = false;
    if (A && (A.n || A.spot)) {
      const p = v.rope.p[A.i];
      const q = v.bowPoint();
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      const n = Math.max(1, Math.floor(d / 0.62));
      for (let i = 1; i <= n; i++) {
        const k = (i - (t * 2.2) % 1) / n;
        if (k > 0) M.put(MARK.dot, q.x + (p.x - q.x) * k, q.z + (p.z - q.z) * k, { r: 0.17, c: C.gold });
      }
      M.put(MARK.ripple, p.x, p.z, { r: 1.05 + (M.still ? 0 : 0.18 * Math.sin(t * 9)), w: 0.9, k: 0.8, c: C.gold, s: 0.3 });
      M.put(MARK.glow, p.x, p.z, { r: 1.7, a: 0.55, c: C.gold });
      for (const s of v.fish.list) for (const f of s.fish) f.in = inPoly(A.poly, f.x, f.z);
    }
    if (this.fight) this.fight.marks(M);
    if (this.friends) this.friends.marks(M);
    this.tells.draw();
    M.end();
  }

  // 자리에 붙는 이름표
  words(A) {
    const v = this.v;
    const H = this.kit.hud;
    if (A && A.n > 1) {
      const c = centerOf(A.poly);
      H.tag('n', c.x, 1.7, c.z, `${A.n}마리`, 'count');
    }
    if (v.gates && !v.gates.took && v.gates.t > 0.25) for (const q of v.gates.list) H.tag(`g${q.id}`, q.x, 0.2, q.z, GIFTS[q.id].name);
    const P = v.state === 'home' && v.picks;
    if (P && !P.done) for (const q of P.list) H.tag(`p${q.id}`, q.x, -0.3, q.z, PICKS[q.id].name);
  }

  // 마지막 열을 센다
  countdown() {
    const v = this.v;
    const s = Math.ceil(v.clock);
    if (!v.playing || v.grand || v.clock <= 0 || s > 10 || s === this.sec) return;
    this.sec = s;
    this.sound.tick(s <= 3);
  }

  // 첫 항해의 한 줄: 작살을 몇 번 맞히면 도는 법을 알려 준다
  guide() {
    const v = this.v;
    if (!v.teach || v.state !== 'hunt') return;
    const s = v.fish.list.find((q) => q.still);
    if ((s && s.hits >= 3) || v.teachT > 1.6) this.teach('loop', '옆으로 돌면 모여요 · 한 바퀴 둘러요', 7);
  }

  // ── 돌아와서: 잡은 것이 갑판에서 캠프로 날아간다 ──
  // 잡은 것의 값을 셈해 host에게 넘긴다
  tally() {
    const v = this.v;
    const H = this.host;
    const money = payFor(v.kg, this.game.rate(false), !!H.first || !!v.won);
    const kg = Math.round(v.kg);
    this.result = { kg, best: kg, loops: v.loops, biggest: v.biggest, money, bait: v.baitLeft(), depth: v.deep ? v.depth * DEEP.drop : 0, sea: v.sea, why: v.why, seen: v.revealed };
    if (H.onHome) H.onHome(this.result);
    return kg;
  }

  land() {
    const kg = this.tally();
    this.game.mood.cover(null, 2.5);
    if (this.game.ui.headless) return;
    this.kit.hud.ashore();
    const n = Math.min(40, Math.ceil(kg / 14));
    const to = this.host.haulTo || { x: -3, y: 0.7, z: -2 };
    for (let i = 0; i < n; i++) this.haul.push({ t: -0.15 - (i / n) * 1.05, dur: spread(0.75, 0.9), to: { x: to.x + spread(-1.6, 1.6), y: to.y, z: to.z + spread(-1.2, 1.2) }, top: spread(3.4, 5.2), ph: rnd() * 6, len: spread(1.2, 1.6), x: 0, y: -9, z: 0, yaw: 0, pitch: 0, roll: 0, i });
    this.sound.gift();
    this.pop(this.boat.x, 4.1, this.boat.z, `<span>${kg.toLocaleString('en-US')}kg</span>`, 't2', 1.9);
  }

  carry(dt) {
    const boat = this.kit.boat;
    boat.root.localToWorld(_a.copy(boat.deck));
    let w = 0;
    for (const o of this.haul) {
      const was = o.t;
      o.t += dt;
      if (o.t >= o.dur) {
        this.sound.rise(0.07);
        continue;
      }
      this.haul[w++] = o;
      if (o.t < 0) continue;
      if (was < 0) {
        o.x0 = _a.x;
        o.z0 = _a.z;
        boat.setPile(1 - o.i / this.haul.length);
      }
      const k = o.t / o.dur;
      const dx = o.to.x - o.x0;
      const dz = o.to.z - o.z0;
      o.x = o.x0 + dx * k;
      o.z = o.z0 + dz * k;
      o.y = 0.7 + (o.to.y - 0.7) * k + o.top * 4 * k * (1 - k);
      o.yaw = Math.atan2(dx, dz);
      o.pitch = -Math.atan2(o.top * 4 * (1 - 2 * k), Math.hypot(dx, dz)) - k * 0.5;
      o.roll = Math.sin(this.t * 20 + o.ph) * 0.5;
    }
    this.haul.length = w;
  }

  // ── 화면 ──
  camera(dt, snap) {
    const g = this.game;
    const v = this.v;
    const b = this.boat;
    const calm = !!g.reduceMotion;
    const mix = (p) => p[0] + (p[1] - p[0]) * g.view.k;
    // 세게 돌 때는 카메라가 더디 따라온다: 동그라미 가운데에 머물러 떼가 화면을 떠나지 않는다
    this.turnT = Math.abs(b.w) > 1.3 ? this.turnT + dt : Math.max(0, this.turnT - dt * 3);
    const hard = this.turnT > CAM.stillAfter;
    const ahead = calm ? 1 / CAM.rate : CAM.ahead; // 동작 줄이기: 앞서 보지 않고 배를 가운데에 둔다(따라가는 늦음만 메운다)
    const shot = { x: b.x + b.vx * ahead, y: 0.3, z: b.z + b.vz * ahead, zoom: mix(v.state === 'giant' ? CAM.giant : CAM.zoom), rate: hard ? CAM.still : CAM.rate, zoomRate: 2 };
    if (v.state === 'dock') Object.assign(shot, { zoom: 0.95, rate: 4 });
    else if (v.state === 'out') Object.assign(shot, { z: shot.z - 2.5, zoomRate: 1.5 });
    else if (v.state === 'home') {
      // 두 부표가 나란히 보이게 물길 가운데로 옮겨 간다(옆으로 멀리 나가 있던 배는 화면에서 놓치지 않을 만큼만)
      const k = clamp((b.z - SEA.lane.pick + 22) / 12, 0, 1);
      Object.assign(shot, { zoom: mix([1.1, 1.25]), rate: 6, x: shot.x + clamp(SEA.lane.x - shot.x, -3, 3) * k, z: b.z + clamp(b.vz * 0.3, 0, 5) });
    } else if (v.state === 'pay') Object.assign(shot, { x: b.x + 2.4, z: b.z + 4.5, zoom: 1.05, rate: 3 });
    if (v.fight) Object.assign(shot, v.fight.camera(shot));
    if (this.pushT > 0) {
      this.pushT -= dt;
      shot.zoom *= 1 - this.zoomIn;
      shot.zoomRate = 16;
    } else if (this.pushT > -0.4) {
      this.pushT -= dt;
      shot.zoomRate = 7;
    }
    if (snap) shot.rate = 99;
    return shot;
  }

  // ── 끝 ──
  // at: 설 자리(없으면 부두 또는 배를 탄 자리)
  finish(at = null) {
    const g = this.game;
    const p = g.player;
    if (this.fight) this.fight.dispose();
    if (this.friends) this.friends.dispose();
    this.unlamp();
    this.kit.hud.show(false);
    this.clearCamp(false);
    this.quietDown();
    const s = at || this.host.shore || this.from;
    p.x = s.x;
    p.z = s.z;
    p.root.position.set(s.x, s.y === undefined ? this.from.y : s.y, s.z);
    p.root.rotation.set(0, 0, 0);
    this.kit.moored = this.host.moor !== false;
    this.kit.boat.root.visible = this.kit.moored;
    this.kit.boat.setPile(0);
    if (g.input.override) g.input.override = null;
    g.setPilot(null);
    if (this.host.onEnd) this.host.onEnd(this.result);
  }

  // 바다에 그리던 것을 모두 거둔다
  quietDown() {
    const K = this.kit;
    K.marks.begin();
    K.marks.end();
    K.tells.clear();
    K.fish.hide();
    K.props.hide();
    K.spears.begin();
    K.spears.end();
    for (const o of [K.wake, K.rope]) o.mesh.visible = false;
    K.rope.floats.visible = false;
    for (const o of K.loop.items) o.mesh.visible = false;
    K.drops.clear();
    K.drops.update(0);
    K.hearts.clear();
    K.hearts.update(0);
  }
}

export function startVoyage(game, host) {
  const s = new Sail(game, host);
  game.setPilot(s);
  return s;
}
