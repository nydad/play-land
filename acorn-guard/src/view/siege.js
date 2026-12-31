// 5.0.0 연출 (docs/V5-DIRECTION.md E2-E8, C, G). v5 판에서만 산다: 첫 화면, 진화와 짝, 문턱의 추격, 우두머리의 등장과 예고와 국면과 죽음, 곳간이 위태로울 때,
// 이김과 짐. 카메라, 느린 시간, 어둠은 모두 director.js에 부탁하고 여기서 바로 쥐지 않는다. 글과 진동은 화면(ui/v5/moments.js)이 같은 사건에서 낸다: 여기는 한 마디도 안 한다.
// 새 층은 없다: fx의 고리, 빛, 연기, 조각을 쓴다.
//   event(e, s)  이 사건을 여기서 다 그렸으면 true (index.js가 옛 그림을 건너뛴다)
//   before(...)  짐승을 그리기 전에, after(...) 그린 뒤에 한 번씩
import { Director } from './director.js';
import { roadFrame } from './framing.js';
import { SetPieces } from './v5-sets.js';
import { stageOfMap } from './v5-faces.js';
import { GrowView } from './v5-grow.js';
import { place } from './instances.js';
import { V5_FORMS } from '../data/v5/towers.js';
import { waveOf } from '../data/v5/climb.js';
import { ENEMIES } from '../data/enemies.js';
import { sampleRoute } from '../sim/world.js';

// 색의 뜻 (E9): 놋쇠 지금 쓸 수 있다, 파랑 짝이 이어졌다, 불씨 위험, 상아 고름과 대장.
const BRASS = 0xffcf6e, BLUE = 0x7fc4e8, EMBER = 0xff6a3c, IVORY = 0xf4e8cd, DARK = 0x140c0b, DUST = 0xb39a78;
const TAU = Math.PI * 2, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = v => { const k = clamp(v); return k * k * (3 - 2 * k); };
export const LOW = 0.3, BARELY = 0.2; // 곳간의 몫: 이 아래로 떨어지면 위태롭고, 웨이브를 이만큼도 못 남기고 버티면 정적이 온다
const BOSS_SCALE = 1.15; // enemies.js artScale(boss)
export const DEATH = 1.9, WIN = 2.9, WIN_LAST = 5, LOSS = 2.3, HELD_OUT = 2.8;

// 우두머리마다: 발밑 고리의 크기.
const BOSS = Object.freeze({ boar: 1.7, crowking: 1.7, moleking: 1.6, hedgeking: 1.6, antking: 1.6, bear: 2.2 });
// 예고가 끝난 뒤 그 몸짓을 얼마나 더 하고 있나 (초). 나머지는 1.1.
const HELD = Object.freeze({ perch: 6, roll: 5, charge: 2.4, roar: 1.4, column: 1.6, sprint: 99, ram: 0.9 });
// 예고의 갈래: 몸을 따라다니는 것, 둘레에 닿는 것, 노린 초소만 맞는 것 (둘레가 뜻이 없다). 날아가는 것의 모양.
const MOVING = new Set(['charge', 'ram', 'roll', 'sprint', 'thorns']), AREA = new Set(['swoop', 'perch', 'burrow', 'slam', 'roar']), AIMED = new Set(['quills', 'acid']);
const THROWN = Object.freeze({ quills: 'quill', acid: 'blob' });
// 이 세션에서 이미 본 것: 다시 할 때는 컷과 소개를 건너뛴다.
const seen = new Set();

export class Siege {
  constructor(parts, { calm = false } = {}) {
    // { camera, stage, scenery, terrain, enemies, village, ambient, fx, feel, batches, assets, links, warm }
    Object.assign(this, parts);
    this.calm = calm;
    this.director = new Director({ calm });
    this.sets = new SetPieces(parts);
    // 5.1.0 자라는 일들의 그림 (view/v5-grow.js).
    this.grow = new GrowView(this);
    this.tells = [];
    this.fallen = [];
    this.flights = [];
    this.demos = [];
    this.beats = [];
    this.lamps = new Float32Array(4).fill(1);
    this.moves = new Map();
    this.at = {};
    this.stage5 = 0;
    this.reset(null);
  }
  get on() { return this.stage5 > 0; }
  // 결과 카드가 기다릴 초 (0이면 지금 띄워도 된다). 끝이 아직 시작하지 않았으면 (우두머리가 눕는 중이다) Infinity.
  endingLeft() { return this.pending ? Infinity : this.ending ? Math.max(0, this.ending.total - this.ending.t) : 0; }
  reset(s) {
    this.stage5 = s ? stageOfMap(this.terrain.map, s.stage5) : 0;
    this.director.clear();
    this.sets?.clear();
    for (const f of this.fallen) { this.batches.remove(f.rec); this.batches.remove(f.relic); }
    this.tells.length = this.fallen.length = this.flights.length = this.demos.length = this.beats.length = 0;
    this.moves.clear();
    this.lamps.fill(1);
    this.clock = this.low = this.veil = this.hush = this.clearT = this.edge = 0;
    this.clearing = null;
    this.ending = this.pending = this.shade = null;
    this.opening = false;
    this.firstKill = false;
    this.camera.cine = null;
    const u = this.scenery.uniforms;
    u.clearing.value.w = u.barnVeil.value.w = 0;
    if (this.stage.post?.edge) this.stage.post.edge.w = 0;
    this.ambient.air.snow = this.ambient.air.blaze = 0;
    this.village.quiet = false;
    this.village.lamps = this.stage5 ? { lamps: 5, flicker: 0 } : null;
    this.grow.reset(s, this.stage5);
    if (!s || !this.stage5) return;
    this.sets.reset(s, this.stage5);
    if (s.phase === 'chapterClear') this.end('win', s, true);
    else if (s.phase === 'lost') this.end(this.lossKind(s), s, true);
  }
  after(seconds, fn) { this.beats.push({ left: seconds, fn }); }

  // ---- 사건 ----
  event(e, s) {
    if (!this.on) return false;
    if (this.grow.event(e, s)) return true;
    switch (e.type) {
      case 'chapterStart': this.open(s); return true;
      case 'phase':
        if (e.prev === 'chapterIntro') this.begin();
        if (e.phase === 'lost') this.end(this.lossKind(s), s);
        return true;
      case 'evolve': this.evolve(e, s); return false;
      case 'resonance': this.resonance(e, s); return true;
      case 'thief': this.fx.burst('dust', s.barn.x, 0.4, s.barn.z + 2.2, 4, DUST, 1.3); return true;
      case 'sackBack': this.sackBack(e, s); return true;
      case 'sackLost': this.sackLost(e); return true;
      case 'waveStart': if (e.boss) this.foreshadow(e, s); return false;
      case 'waveClear': this.waveClear(s); return false;
      case 'spawn': if (e.boss && !e.decoy) { this.entrance(e, s); return true; } return false;
      case 'bossAbility': return this.ability(e);
      case 'bossTell': this.tell(e); return true;
      case 'bossPhase': this.phase(e, s); return true;
      case 'bossOpen': this.opened(e); return true;
      case 'bossDown': return true;
      case 'kill':
        if (!this.firstKill) { this.firstKill = true; if (this.stage5 === 1) this.director.ask({ grade: 1, key: 'first', ms: 60, slow: { stop: 45 } }); }
        if (e.boss) { this.down(e, s); return true; }
        return false;
      case 'set': this.setEvent(e, s); return true;
      case 'rollHit': this.feel.bump(e.bossId != null ? 0.34 : 0.16); return true;
      case 'lines': return true;
      case 'lastBell': this.bell(s); return true;
      case 'chapterClear': this.pending = { kind: 'win' }; return true;
      case 'lost': return true;
      case 'stay': this.stay(s); return true;
      case 'climbTwist': this.breath(s); return true;
      case 'climbOver': return true;
      // G: 색종이도, 튀는 동전도, 만세도 없다.
      case 'thiefHome': this.fx.burst('dust', e.x, this.terrain.height(e.x, e.z) + 0.2, e.z, 5, DUST, 1.4); return true;
      case 'crateOpen': case 'multiKill': case 'levelUp': return true;
      default: return false;
    }
  }

  // ---- E2 첫 화면 ----
  open(s) {
    this.sets.kind = null;
    if (s.set) this.sets.set(s.set, true);
    const key = 'open/' + this.stage5;
    if (s.phase !== 'chapterIntro' || this.calm) return;
    const map = this.terrain.map, mouth = map.burrows[0], raise = 0.17, cam = this.camera, shots = [];
    // 소개는 아래 38%에 있다: 볼 것을 그 위로 올린다. 처음이면 굴과 명물을 차례로 보고, 늘 판 전체에서 멈춰 '시작'을 기다린다.
    if (!seen.has(key)) {
      shots.push({ x: mouth.x + 2, z: mouth.z + 1, zoom: 0.72, raise, ms: 800 });
      const mark = this.stage5 === 1 ? this.sets.spot ?? { x: 8, z: -17 } : this.sets.mark?.spot;
      if (mark) shots.push({ x: mark.x, z: mark.z, zoom: 0.72, raise, ms: 800 });
    }
    seen.add(key);
    const whole = roadFrame(map, s.openPaths, cam.camera.aspect), near = (cam.camera.aspect < 1 ? 15 : Math.max(22, cam.camera.aspect * 16)) * this.grow.eye.width(this.stage5) / 15 / (2 * cam.halfFov * cam.camera.aspect);
    this.settled = this.director.clock + shots.length * 0.8 + 0.9;
    shots.push({ x: whole.x, z: whole.z, zoom: whole.distance / near, raise: cam.camera.aspect < 1 ? raise : 0, ms: 6e5 });
    this.opening = true;
    this.director.ask({ grade: 3, key: 'open', camera: { shots, out: 350, glide: 600, force: true } });
  }
  begin() {
    if (this.opening) this.director.cancel('open');
    this.opening = false;
  }
  // 다 보여 주고 나면 그림은 멈춰 있다: 소개를 읽는 동안 새로 그리지 않는다.
  animating() { return this.opening && this.director.playing('open') && this.director.clock < this.settled; }

  // ---- E3 진화, E4 짝 ----
  evolve(e, s) {
    const p = s.plots.find(q => q.id === e.plotId), full = e.level >= 3;
    if (!p) return;
    this.clearing = { x: p.x, z: p.z, t: 0, total: full ? 1.7 : 0.9 };
    // 이름 카드는 화면(ui)이 같은 사건으로 띄운다. 여기서는 카메라와 시간과 어둠만 부탁한다.
    this.director.ask(full
      ? { grade: 3, key: 'evolve' + e.towerId, ms: 1700, camera: { x: p.x, z: p.z, zoom: 0.93, raise: 0.03, in: 460, hold: 300, out: 450 }, slow: { to: 0.3, hold: 440, back: 200 }, dim: { to: 0.32, in: 110, hold: 420, out: 420 } }
      : { grade: 2, key: 'evolve' + e.towerId, ms: 900, dim: { to: 0.18, in: 100, hold: 380, out: 280 } });
    // 첫 한 방은 떼가 들어올 때 sim이 정말로 쏜다 (debut). 그때까지는 v5-grow.js primed가 아껴 둔 것을 보인다. 같은 완성형이 벌써 쏘았으면 빈 길에 한 번 보여만 준다.
    if (full && !s.towers.find(t => t.id === e.towerId)?.loaded) this.demos.push({ id: e.towerId, family: e.family, form: e.form, left: 1.5 });
  }
  resonance(e, s) {
    const t = s.towers.find(q => q.id === e.towerId), form = V5_FORMS[t?.form];
    if (!t || !form) return;
    const mate = this.partner(t, s);
    this.links.pulse?.(t.plotId, mate?.plotId, e.on);
    if (e.on && mate) this.after(this.calm ? 0 : 0.5, () => this.fx.ring(t.x, t.z, 1.6, BLUE, 0.28, 0.86, this.top(t)));
  }
  partner(t, s) {
    const want = V5_FORMS[t.form]?.partner, links = s.map?.links ?? this.terrain.map.links ?? [];
    for (const [a, b] of links) {
      const other = a === t.plotId ? b : b === t.plotId ? a : null, mate = other && s.towers.find(q => q.plotId === other);
      if (mate?.type === want) return mate;
    }
    return null;
  }
  top(t) { return (this.village.towers.get(t.id)?.lift ?? 0) + this.terrain.height(t.x, t.z) + 0.08; }
  // 완성형의 능력을 제 모양으로 한 번 보인다: 첫 한 방의 자리(d.x, d.z), 없으면 닿는 길의 한 점에.
  demo(d, s) {
    const t = s.towers.find(q => q.id === d.id), fx = this.fx;
    if (!t) return;
    let best = d.x !== undefined ? { x: d.x, z: d.z } : null, near = Infinity;
    if (!best) for (const id of s.openPaths) {
      const route = this.terrain.routes.get(id);
      if (!route) continue;
      for (let x = 0; x < route.length; x += 0.8) { const v = sampleRoute(route, x, {}), gap = Math.abs(Math.hypot(v.x - t.x, v.z - t.z) - Math.min(4.2, t.range * 0.7)); if (gap < near) { near = gap; best = v; } }
    }
    if (!best) return;
    const y = this.terrain.height(best.x, best.z), top = this.top(t) + 1.9, dx = best.x - t.x, dz = best.z - t.z, n = Math.hypot(dx, dz) || 1;
    const spots = k => Array.from({ length: k }, (_, i) => { const a = i * TAU / k; return [best.x + 1.3 * Math.cos(a), best.z + 0.9 * Math.sin(a)]; });
    switch (d.family) {
      case 'sling': for (let i = 0; i < 5; i++) { const x = best.x + dz / n * (i - 2) * 0.55, z = best.z - dx / n * (i - 2) * 0.55; this.after(i * 0.05, () => { fx.glowShaft(t.x, top, t.z, x, y + 0.2, z, 0.05, 0xffe2a8); fx.burst('chip', x, y + 0.2, z, 2, 0xe1ab65, 1.2); }); } break;
      case 'cannon': fx.burst('dust', best.x, y + 0.3, best.z, 10, 0x9a7a58, 2.4, true); fx.ring(best.x, best.z, 2, EMBER, 0.5, 0.8, y + 0.07); this.tells.push({ ghost: true, move: 'burn', x: best.x, z: best.z, r: 1.7, t: 1.1, age: 0 }); break;
      case 'trap': for (const [x, z] of spots(5)) { fx.burst('leaf', x, y + 0.2, z, 3, 0xa8763a, 1.6); fx.ring(x, z, 0.7, 0xcfe0b0, 0.35, 0.8, y + 0.07); } break;
      case 'fountain': fx.ripples(best.x, best.z, 2.3, y + 0.07, 3); fx.burst('drop', best.x, y + 0.6, best.z, 14, 0xc5ecf5, 2.6, true); break;
      case 'hive': for (const [x, z] of spots(6)) fx.zip(t.x, top, t.z, x, y + 0.6, z, 0.02), fx.burst('drop', x, y + 0.7, z, 2, 0xc9d06a, 0.8); break;
      case 'shroom': { let from = [t.x, top, t.z]; for (const [x, z] of spots(5)) { const to = [x, y + 0.5, z], a = from; fx.lightBeam(...a, ...to, 0.06, 0xd9c2ff); fx.bolts.push({ x: a[0], y: a[1], z: a[2], xx: to[0], yy: to[1], zz: to[2], r: 0.09, color: 0xcbb0ff, age: 0 }); from = to; } break; }
      case 'mirror': fx.bolts.push({ x: t.x, y: top, z: t.z, xx: best.x, yy: y + 0.1, zz: best.z, r: 0.16, color: 0xffe08a, age: -0.25 }); fx.ring(best.x, best.z, 1.2, 0xffe08a, 0.45, 0.8, y + 0.07); break;
      case 'dandelion': fx.puffBurst(best.x, y + 2.2, best.z, 2, 'puff'); break;
      default: fx.ring(t.x, t.z, Math.min(5, t.range || 4), 0xe6c98a, 0.6, 0.93, this.top(t));
    }
  }

  // ---- E5 도둑 ----
  mouthOf(e) { const p = this.terrain.routes.get(e.pathId)?.points[0]; return p ? { x: p[0], z: p[1] } : this.nearMouth(e); }
  nearMouth(p) { let best = null, d = Infinity; for (const m of this.terrain.map.burrows) { const k = Math.hypot(m.x - p.x, m.z - p.z); if (k < d) { d = k; best = m; } } return best; }
  sackBack(e, s) {
    const m = this.nearMouth(e), left = e.left ?? (m ? Math.hypot(m.x - e.x, m.z - e.z) : 99), y = this.terrain.height(e.x, e.z), hero = e.by === 'hero';
    const chase = hero && left <= 3;
    this.flights.push({ x: e.x, y: y + 1, z: e.z, age: 0, time: chase ? 0.5 : 0.62, big: chase ? 1.5 : 1 });
    this.fx.burst('dust', e.x, y + 0.2, e.z, chase ? 9 : 3, DUST, chase ? 2 : 1.2);
    if (!chase) return;
    const got = this.director.ask({ grade: 2, key: 'chase', every: 8000, ms: 800, slow: { stop: 70, to: 0.3, hold: 220, back: 160 } });
    if (got !== 'play') return;
    this.enemies.fling(e.id, m ? Math.atan2(e.x - m.x, e.z - m.z) : 0);
    this.fx.ring(e.x, e.z, 1.9, IVORY, 0.32, 0.84, y + 0.07);
    this.feel.bump(0.3);
  }
  sackLost(e) {
    this.fx.burst('dust', e.x, this.terrain.height(e.x, e.z) + 0.3, e.z, 6, DUST, 1.5);
    this.last = { x: e.x, z: e.z, id: e.id, enemy: e.enemy };
    this.feel.bump(0.16);
  }

  // ---- E6 우두머리 ----
  foreshadow(e, s) {
    const row = waveOf(this.stage5, s?.run?.seed ?? 1, (e.index ?? -1) + 1), g = row?.groups?.find(q => ENEMIES[q.enemy]?.boss);
    const id = g?.pathId ?? g?.path ?? e.paths?.[0], p = this.terrain.routes.get(id)?.points[0];
    if (p) this.shade = { x: p[0], z: p[1], age: 0, size: BOSS[g?.enemy] ?? 1.7 };
  }
  entrance(e, s) {
    const again = seen.has('boss/' + this.stage5 + e.enemy), fx = this.fx;
    seen.add('boss/' + this.stage5 + e.enemy);
    this.shade = null;
    const m = this.nearMouth(e), thief = s.enemies.some(q => q.home && q.sack > 0 && m && Math.hypot(q.x - m.x, q.z - m.z) < 10), bear = e.enemy === 'bear';
    const cut = !bear && !again && !thief && !this.director.thumb, look = { at: () => this.where(e.id) ?? e };
    this.gesture = { id: e.id, type: e.enemy, age: 0, x: e.x, z: e.z, pathId: e.pathId, step: 0 };
    this.director.ask({ grade: 3, key: 'boss' + e.id, ms: again ? 500 : 1100,
      camera: cut ? { ...look, zoom: 0.74, raise: 0.02, in: 260, hold: 520, out: 320 } : undefined,
      slow: again || bear ? undefined : { to: 0.3, hold: 460, back: 240 } });
    fx.ring(e.x, e.z, 2.6, EMBER, 0.5, 0.88, this.terrain.height(e.x, e.z) + 0.07);
    this.feel.bump(0.3);
  }
  where(id) { const e = this.enemies.find(id); return e ? { x: e.x, z: e.z } : null; }
  // 들어올 때의 몸짓: 저마다 다르게 들어온다.
  gestures(s, dt) {
    const g = this.gesture;
    if (!g) return;
    const e = this.enemies.find(g.id), fx = this.fx, was = g.age, passed = t => was < t && g.age >= t;
    g.age += dt;
    if (!e || g.age > 2.4) { this.gesture = null; return; }
    const y = this.terrain.height(e.x, e.z), fwdX = Math.sin(e.yaw), fwdZ = Math.cos(e.yaw);
    if (g.type === 'boar') { for (const t of [0.12, 0.42]) if (passed(t)) { fx.burst('dust', e.x - fwdX, y + 0.1, e.z - fwdZ, 9, 0x8f7355, 2.2, true); this.feel.bump(0.2); } }
    else if (g.type === 'crowking') { const k = clamp(g.age / 1.1); fx.mark(e.x + fwdX * 5 * (1 - k), y + 0.05, e.z + fwdZ * 5 * (1 - k), 1.2 + 1.6 * k, DARK, 0.75 * (1 - 0.4 * k), 0); }
    else if (g.type === 'moleking' && Math.floor(was * 14) !== Math.floor(g.age * 14) && g.age < 1) { const route = this.terrain.routes.get(e.pathId ?? g.pathId); if (route) { const v = sampleRoute(route, Math.min(4, g.age * 4.4), this.at); fx.burst('dust', v.x, y + 0.2, v.z, 3, 0x7a5c42, 1.6, true); fx.burst('chip', v.x, y + 0.2, v.z, 2, 0x5d4635, 1.8, true); } }
    else if (g.type === 'hedgeking') { if (passed(0.75)) { fx.burst('dust', e.x, y + 0.2, e.z, 10, DUST, 2.2, true); this.feel.bump(0.25); } }
    else if (g.type === 'antking' && g.age < 1.6) { const k = ease(g.age / 1.2); for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, ahead = 1.6 + (i >> 1) * 0.75, off = side * (0.3 + 1.5 * k); this.enemies.body(this.enemies.model('ant'), place(e.x + fwdX * ahead + fwdZ * off, y + 0.04 * Math.abs(Math.sin(g.age * 16 + i)), e.z + fwdZ * ahead - fwdX * off, 0.8, 0.8, 0.8, e.yaw + side * 1.1 * k)); } }
    else if (g.type === 'bear') for (const t of [0.05, 0.55, 1.05]) if (passed(t)) { this.feel.bump(0.35); fx.ring(e.x, e.z, 2.4, DUST, 0.4, 0.86, y + 0.06); fx.burst('dust', e.x, y + 0.1, e.z, 7, DUST, 2, true); }
  }
  ability(e) {
    if (e.ability === 'intro') return true;
    const fx = this.fx, y = this.terrain.height(e.x, e.z) + 0.07;
    // 두 갈래의 우두머리 규칙은 sim이 bossTell로 알린다. 그 전의 재주는 불씨 고리 하나와 먼지로 말한다 (흔들림은 작게).
    this.feel.bump(0.3);
    const r = Math.max(1.8, e.r || 0);
    fx.ring(e.x, e.z, r, EMBER, 0.45, 1 - 0.2 / r, y);
    fx.burst('dust', e.x, y, e.z, 8, DUST, 2);
    return true;
  }
  tell(e) {
    this.moves.set(e.id, { move: e.move, lead: Math.max(0.2, e.t ?? 1), age: 0 });
    this.tells.push({ id: e.id, move: e.move, x: e.x, z: e.z, r: e.r || 1.8, line: lineOf(e), towers: e.towers ?? null, t: Math.max(0.2, e.t ?? 1), age: 0 });
  }
  // 우두머리 모형이 읽는 몸짓 (enemies.js boss가 부른다): 예고와 그 뒤, 뒤집힘, 국면.
  pose(e, p) {
    const m = this.moves.get(e.id), g = this.gesture?.id === e.id ? this.gesture : null;
    p.move = undefined; p.moveT = 0; p.open = e.openT > 0 ? e.openT : 0; p.phase = e.phase ?? 1; p.down = undefined;
    if (m) { p.move = m.move; p.moveT = m.age - m.lead; }
    else if (e.rolling) { p.move = 'roll'; p.moveT = 1; }
    else if (g) { p.move = { boar: 'charge', crowking: 'perch', moleking: 'tunnel', hedgeking: g.age < 0.75 ? 'roll' : 'roar', antking: 'column', bear: 'roar' }[g.type]; p.moveT = g.type === 'hedgeking' ? 1 : g.age - (g.type === 'bear' ? 0.4 : 1.1); }
  }
  drawTells(s, dt) {
    for (const [id, m] of this.moves) if ((m.age += dt) > m.lead + (HELD[m.move] ?? 1.1)) this.moves.delete(id);
    const fx = this.fx;
    let n = 0;
    for (const q of this.tells) {
      q.age += dt;
      const k = clamp(q.age / q.t), gone = q.age - q.t;
      if (gone >= 0 && !q.hit) { q.hit = true; if (!q.ghost) this.land(q, s); }
      if (gone > (q.ghost ? 0 : 0.25)) continue;
      this.tells[n++] = q;
      if (q.ghost) { const y = this.terrain.height(q.x, q.z); for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.4, r = q.r * (0.3 + 0.11 * i); fx.flame(q.x + r * Math.cos(a), y, q.z + r * Math.sin(a) * 0.8, 0.13, 0.5 * Math.sin(Math.PI * k) * (0.8 + 0.3 * Math.sin(q.age * 17 + i)), 0xffffff, 0, 0, i); } continue; }
      if (gone >= 0) continue;
      const blink = 0.75 + 0.25 * Math.sin(q.age * (8 + 16 * k)), own = q.id !== undefined && MOVING.has(q.move) ? this.where(q.id) : null, at = own ?? q, y = this.terrain.height(at.x, at.z) + 0.07;
      if (q.line) this.lane(at, q.line, k, blink);
      else if (q.move === 'column') { const p = this.terrain.routes.get('W')?.points[0]; if (p) this.closing(p[0], p[1], 2.4, k, blink); }
      else if (q.move === 'tunnel') {
        // 막을 자리다: 올라설 곳은 놋쇠, 다가오는 놈은 불씨.
        fx.dashed(q.x, y + 0.01, q.z, 2.2 + 0.08 * Math.sin(q.age * 7), BRASS, 0.95, 0.88, 14);
        fx.mark(q.x, y, q.z, 2.2 * k, EMBER, 0.75, 0.8);
        if (Math.random() < dt * 26) fx.burst('dust', q.x + (Math.random() - 0.5) * 2, y + 0.4, q.z + (Math.random() - 0.5) * 2, 2, 0x7a5c42, 1.8);
      } else if (!q.towers || AREA.has(q.move)) {
        if (q.move === 'swoop' || q.move === 'perch') fx.mark(q.x, y - 0.02, q.z, Math.min(q.r, 3.2) * (0.5 + 0.5 * k), DARK, 0.4 + 0.3 * k, 0);
        if (!AIMED.has(q.move)) this.closing(q.x, q.z, q.r, k, blink);
        if (q.move === 'burrow' && Math.random() < dt * 18) { const w = this.where(q.id) ?? q; fx.burst('dust', w.x + (Math.random() - 0.5), y + 0.1, w.z + (Math.random() - 0.5), 2, 0x7a5c42, 1.7); }
      }
      if (q.towers) this.aim(q, k, blink, s);
    }
    this.tells.length = n;
  }
  // 닿는 데: 가는 테 하나와, 때가 될수록 그 테로 자라는 안쪽 테. 속을 칠하지 않아 땅과 짐승이 그대로 보인다.
  closing(x, z, r, k, blink) {
    const y = this.terrain.height(x, z) + 0.07, fx = this.fx;
    fx.mark(x, y, z, r, EMBER, 0.85 * blink, 1 - 0.17 / r);
    fx.mark(x, y - 0.01, z, Math.max(0.3, r * k), 0xffa05c, 0.35 + 0.3 * k, 1 - 0.09 / Math.max(0.3, r * k));
  }
  // 가는 길: 앞을 가리키는 꺾쇠가 우두머리 앞에서부터 차례로 달아오른다. 검은 밑깔개가 붉은 흙길에서도 떼어 보인다.
  lane(at, line, k, blink) {
    const pts = [[at.x, at.z], ...line], total = pts.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), box = this.fx.pieces.confetti;
    let from = 0, next = 1.6;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (; next < from + len; next += 1.3) {
        const d = next - from, u = next / total, x = ax + fx * d, z = az + fz * d, y = this.terrain.height(x, z), head = clamp(1 - Math.abs(u - k) * 5), lit = u < k, last = next + 1.3 > total, size = (last ? 1.5 : 1) + 0.18 * head;
        for (const side of [1, -1]) {
          const px = x + fz * side * 0.3 * size - fx * 0.08, pz = z - fx * side * 0.3 * size - fz * 0.08, turn = yaw + side * 0.7;
          box.add(place(px, y + 0.06, pz, 0.94 * size, 0.02, 0.38 * size, turn), 0x24100c);
          box.add(place(px, y + 0.085, pz, 0.8 * size, 0.02, 0.22 * size, turn), lit ? (head > 0.3 || blink > 0.9 ? 0xffb45e : EMBER) : 0x7d3a28);
        }
      }
      from += len;
    }
  }
  // 노린 초소: 밖에서 죄어드는 점선 테와 발밑의 굵은 테. 때리기 직전에는 던진 것이 날아간다.
  aim(q, k, blink, s) {
    const fx = this.fx, who = this.where(q.id), late = q.t - q.age, fly = THROWN[q.move], head = who ? this.terrain.height(who.x, who.z) + 1.7 : 0;
    for (const id of q.towers) {
      const t = s.towers.find(p => p.id === id);
      if (!t) continue;
      const y = this.top(t);
      fx.mark(t.x, y, t.z, 1.42, EMBER, 0.95 * blink, 0.86);
      fx.dashed(t.x, y + 0.01, t.z, 1.5 + 1.5 * (1 - k), 0xffa05c, 0.35 + 0.6 * k, 0.9, 10);
      if (!fly || !who || late > 0.34) continue;
      const u = clamp(1 - late / 0.34), at = v => [who.x + (t.x - who.x) * v, head + (y + 1.3 - head) * v + 4.5 * v * (1 - v), who.z + (t.z - who.z) * v], [x, yy, z] = at(u);
      if (fly === 'quill') for (let i = 0; i < 3; i++) { const v = Math.max(0.02, u - i * 0.05), a = at(v), b = at(Math.max(0, v - 0.07)), o = (i - 1) * 0.22; fx.beam(b[0] + o, b[1], b[2] + o, a[0] + o, a[1], a[2] + o, 0.06, 0xf1ddb8); }
      else { fx.pieces.drop.add(place(x, yy, z, 0.26, 0.26, 0.26, 0), 0xd8d25a); for (let i = 1; i < 4; i++) { const a = at(Math.max(0, u - 0.05 * i)); fx.pieces.drop.add(place(a[0], a[1], a[2], 0.2 - 0.045 * i, 0.2 - 0.045 * i, 0.2 - 0.045 * i, 0), 0xaab044); } }
    }
  }
  // 고리는 sim의 재주 사건(ability)이 그린다. 여기는 몸짓이 닿은 자리의 먼지와, 맞은 초소의 것뿐이다.
  land(q, s) {
    const fx = this.fx, at = (MOVING.has(q.move) && this.where(q.id)) || q, { x, z } = at, y = this.terrain.height(x, z);
    this.feel.bump(q.move === 'slam' || q.move === 'ram' || q.move === 'perch' ? 0.42 : 0.3);
    if (!AIMED.has(q.move)) fx.burst('dust', x, y + 0.2, z, q.move === 'slam' || q.move === 'burrow' ? 18 : 10, DUST, 2.6, true);
    if (q.move === 'burrow') fx.burst('chip', x, y + 0.5, z, 14, 0x5d4635, 3.4, true);
    if (q.move === 'swoop' || q.move === 'perch') fx.burst('feather', x, y + 1, z, 8, 0x2b2a30, 1.8, true);
    if (q.move === 'column') { const p = this.terrain.routes.get('W')?.points[0]; if (p) fx.burst('dust', p[0], 0.4, p[1], 12, DUST, 2.4, true); }
    for (const id of q.towers ?? []) {
      const t = s.towers.find(p => p.id === id);
      if (!t) continue;
      const top = this.top(t);
      if (q.move === 'acid') fx.burst('drop', t.x, top + 1, t.z, 9, 0xb7b25a, 2, true);
      else if (q.move === 'quills') fx.burst('chip', t.x, top + 1, t.z, 6, 0xe3cfa4, 2.2, true);
      else fx.burst('dust', t.x, top + 0.3, t.z, 8, q.move === 'burrow' || q.move === 'slam' ? 0x6b4f3a : DUST, 1.9, true);
    }
  }
  phase(e, s) {
    const at = this.where(e.id) ?? this.nearMouth(s.hero), y = this.terrain.height(at.x, at.z);
    if (e.move === 'sprint' || e.move === 'roar') this.moves.set(e.id, { move: e.move, lead: 0, age: 0 });
    this.director.ask({ grade: 2, key: 'phase' + e.id + '/' + e.phase, ms: 700, slow: { stop: 40, to: 0.45, hold: 200, back: 260 } });
    this.fx.ring(at.x, at.z, 3.4, EMBER, 0.6, 0.9, y + 0.07);
    this.fx.burst('smoke', at.x, y + 1.4, at.z, 6, 0x4a3530, 2, true);
    this.feel.bump(0.42);
  }
  opened(e) {
    this.moves.delete(e.id);
    // 두더지 왕은 흙더미에서 막혀 온 길로 튕긴다: 막은 자리에도 자국을 남긴다.
    const dug = this.tells.find(q => q.id === e.id && q.move === 'tunnel');
    if (dug) { const y = this.terrain.height(dug.x, dug.z); this.fx.burst('dust', dug.x, y + 0.6, dug.z, 16, 0x8a6b50, 2.6, true); this.fx.ring(dug.x, dug.z, 2.6, BRASS, 0.5, 0.88, y + 0.08); }
    // 하려던 기술은 없던 일이다: 바닥과 초소의 표시도 함께 걷는다.
    this.tells = this.tells.filter(q => q.id !== e.id);
    const at = this.where(e.id);
    if (at) { this.fx.burst('dust', at.x, this.terrain.height(at.x, at.z) + 0.2, at.z, 12, DUST, 2.2, true); this.feel.bump(0.3); }
  }
  // 살아 있는 우두머리의 모습: 성난 숨, 틈이 열렸을 때의 자세와 놋쇠 고리 (지금이 때다).
  bosses(s, dt) {
    const fx = this.fx, t = this.clock;
    for (const e of s.enemies) {
      if (!e.boss || (e.hidden && !e.revealed)) continue;
      const y = this.terrain.height(e.x, e.z), size = BOSS[e.type] ?? 1.7, open = e.openT > 0;
      if (open) {
        fx.mark(e.x, y + 0.07, e.z, size + 0.3 + 0.12 * Math.sin(t * 9), BRASS, 0.85, 0.9);
        for (let i = 0; i < 3; i++) { const a = t * 4 + i * TAU / 3; fx.pieces.chip.add(place(e.x + 0.8 * Math.cos(a), y + this.enemies.headHeight(e) + 0.4, e.z + 0.8 * Math.sin(a), 0.11, 0.11, 0.11, a), BRASS); }
      } else if ((e.phase ?? 0) >= 2 || e.hp < e.maxHp * 0.3) {
        // 성난 숨: 콧김과 발밑의 불씨색 가는 고리.
        fx.mark(e.x, y + 0.06, e.z, size + 0.15, EMBER, 0.42 + 0.18 * Math.sin(t * 5), 0.94);
        for (let i = 0; i < 2; i++) { const u = (t * 1.5 + i * 0.5) % 1; fx.cloud(e.x + Math.sin(e.yaw) * (size * 0.7 + 0.8 * u), y + this.enemies.headHeight(e) * 0.75 + 0.5 * u, e.z + Math.cos(e.yaw) * (size * 0.7 + 0.8 * u), 0.14 + 0.3 * u, 0xd9c9b8, 0.5 * (1 - u)); }
      }
    }
  }
  down(e, s) {
    const old = this.enemies.find(e.id), rec = this.enemies.takeBoss(e.id, e.enemy), y = this.terrain.height(e.x, e.z), yaw = old?.yaw ?? rec.rig.root.rotation.y;
    // 떨어진 왕관이나 부러진 엄니: 두 번 튀고 웨이브 끝까지 거기 있다 (art makeBossTrophy).
    const key = 'trophy5/' + e.enemy, relic = this.warm.take(key) ?? this.batches.attach(this.assets.rig('makeBossTrophy', e.enemy), key);
    this.fallen.push({ id: e.id, type: e.enemy, x: e.x, y, z: e.z, yaw, rec, relic, age: 0, wave: s.wave.latest, lift: rec.rig.root.position.y - y, bounce: 0, ask: 0.04 });
    this.tells = this.tells.filter(q => q.id !== e.id);
    this.moves.delete(e.id);
    this.feel.bump(0.5);
    this.fx.burst('dust', e.x, y + 0.4, e.z, 14, DUST, 2.6, true);
  }
  corpses(s, dt, realDt) {
    // 초소 판이 열려 시간이 느려도 눕는 것은 제 박자로 눕는다 (글과 카메라가 실제 시간이다). 멈춘 판에서는 멈춘다.
    if (dt > 0) dt = Math.max(dt, realDt * this.timeScale());
    let n = 0;
    for (const f of this.fallen) {
      if (f.ask > 0 && (f.ask -= Math.max(realDt, 0.001)) <= 0) this.director.ask({ grade: 3, key: 'down', ms: DEATH * 1000, camera: { x: f.x, z: f.z, zoom: 0.8, raise: 0.02, in: 200, hold: 900, out: 500 },
        slow: { stop: 90, to: 0.25, hold: 340, back: 410, long: true }, dim: { to: 0.12, in: 120, hold: 500, out: 500 } });
      f.age += dt;
      if (s.wave.latest !== f.wave || (f.age > 4 && !s.wave.running?.length && s.phase !== 'chapterClear')) { this.batches.remove(f.rec); this.batches.remove(f.relic); continue; }
      this.fallen[n++] = f;
      if (f.rec) {
        const root = f.rec.rig.root, k = clamp(f.age / 0.5), sink = f.age > 3.2 ? (f.age - 3.2) / 1.2 : 0, p = this.enemies.params;
        root.visible = true;
        root.position.set(f.x, f.y + Math.max(0, f.lift) * (1 - k) - 2.4 * sink, f.z);
        root.rotation.y = f.yaw;
        root.scale.setScalar(BOSS_SCALE);
        p.speed = 0; p.ability = ''; p.move = undefined; p.open = 0; p.down = f.age; p.hpFrac = 0; p.hitT = 99; p.t = this.clock;
        f.rec.rig.update(dt, p);
        p.down = undefined;
        if (f.age >= 0.62 && f.age - dt < 0.62) { this.fx.burst('dust', f.x, f.y + 0.2, f.z, 16, DUST, 3, true); this.fx.ring(f.x, f.z, 3.2, DUST, 0.45, 0.85, f.y + 0.06); this.feel.bump(0.5); }
        if (sink >= 1) { this.batches.remove(f.rec); f.rec = null; } else this.batches.sync(f.rec);
      }
      const root = f.relic.rig.root;
      root.position.set(f.x, f.y, f.z); root.rotation.y = f.yaw; root.scale.setScalar(BOSS_SCALE);
      f.relic.rig.update(f.age);
      this.batches.sync(f.relic);
      for (const t of [0.62, 1.04]) if (f.age >= t && f.age - dt < t) this.fx.burst('dust', f.x + Math.cos(f.yaw) + 0.6 * Math.sin(f.yaw), f.y + 0.05, f.z - Math.sin(f.yaw) + 0.6 * Math.cos(f.yaw), 3, DUST, 1);
    }
    this.fallen.length = n;
  }

  // ---- 판의 물건 ----
  setEvent(e, s) {
    const row = s.set && s.set.kind === e.kind ? { ...s.set, ...e } : e, moved = this.sets.set(row);
    if (!moved) return;
    const big = ['broken', 'held', 'rolling', 'felled', 'open', 'gone'].includes(e.state);
    if (big) this.director.ask({ grade: 2, key: 'set/' + e.state, ms: 700, slow: { stop: 50, to: 0.5, hold: 150, back: 200 } });
    const at = this.sets.spot ?? e, y = this.terrain.height(at.x, at.z);
    if (['hit1', 'hit2', 'broken', 'held'].includes(e.state)) { this.feel.bump(e.state === 'broken' ? 0.55 : 0.36); this.fx.burst('plank', at.x, y + 0.8, at.z, e.state === 'broken' ? 14 : 5, 0x7d5c42, 3, true); this.fx.burst('dust', at.x, y + 0.3, at.z, 8, DUST, 2, true); }
    if (e.kind === 'mound' && (e.state === 'crack' || e.state === 'open')) { this.feel.bump(0.3); this.fx.burst('dust', at.x, y + 0.6, at.z, 12, 0x8a6b50, 2.4, true); this.fx.burst('chip', at.x, y + 0.6, at.z, 8, 0x5d4635, 2.6, true); }
  }
  // 터마다의 결: 물가, 볕, 바위. 밤에 닫힌 터.
  traits(s) {
    const fx = this.fx, t = this.clock;
    for (const p of s.plots) {
      if (!p.trait || p.towerId != null) continue;
      const y = (p.high ? 1.15 : 0) + 0.06;
      if (p.trait === 'sun') { fx.mark(p.x, y, p.z, 1.35, 0xffe6b0, 0.3, 0); for (let i = 0; i < 3; i++) { const u = (t * 0.22 + i / 3) % 1; fx.glow(p.x + 0.6 * Math.cos(i * 2.1), y + 1.5 * u, p.z + 0.6 * Math.sin(i * 2.1), 0.07, 0xffe6b0, Math.sin(Math.PI * u)); } }
      else if (p.trait === 'water') { fx.mark(p.x, y, p.z, 1.4, 0x20343a, 0.75, 0.001); fx.mark(p.x, y + 0.01, p.z, 0.5 + 0.9 * ((t * 0.4) % 1), 0xb9cfcf, 0.35 * (1 - (t * 0.4) % 1), 0.9); }
      else if (p.trait === 'stone') for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.5; fx.pieces.chip.add(place(p.x + 1.32 * Math.cos(a), y + 0.06, p.z + 1.32 * Math.sin(a), 0.26, 0.22, 0.24, a * 3), 0x8d8f8c); }
    }
  }

  // ---- E7 곳간 ----
  bell(s) {
    this.director.ask({ grade: 2, key: 'bell', ms: 1600, slow: { stop: 80 } });
    this.fx.ring(s.barn.x, s.barn.z, 7, BRASS, 0.7, 0.94);
    for (const t of s.towers) this.after(0.1 + 0.05 * Math.hypot(t.x, t.z) / 4, () => this.fx.ring(t.x, t.z, 1.6, BRASS, 0.35, 0.88, this.top(t)));
  }
  waveClear(s) {
    if (!(s.barn.hp > 0) || s.barn.hp >= s.barn.maxHp * BARELY) return;
    // 정적 700ms, 등불이 하나씩.
    this.hush = 0.7 + 4 * 0.22;
    this.lamps.fill(0);
  }
  barn(s, dt, realDt) {
    const fx = this.fx, b = s.barn, t = this.clock, share = b.hp / b.maxHp, dying = this.ending?.kind === 'loss', held = this.ending?.kind === 'held';
    const low = share < LOW && b.hp > 0 && !this.ending ? 1 : 0;
    this.low += (low - this.low) * (1 - Math.exp(-realDt * 3));
    if (this.hush > 0) this.hush -= realDt;
    // 등불은 곳간 모형의 것이고 (makeBarnV5 lamps, flicker) 여기는 그 둘레의 빛만 얹는다.
    for (let i = 0; i < 4; i++) {
      const goal = dying || held ? (this.ending.t > 0.3 + 0.3 * i ? 0 : 1) : this.hush > 0 ? (this.hush < (3 - i) * 0.22 + 0.22 ? 1 : 0) : 1;
      this.lamps[i] += (goal - this.lamps[i]) * (1 - Math.exp(-realDt * 11));
      const shake = this.low > 0.05 ? 1 - this.low * (0.5 * Math.max(0, Math.sin(t * 17 + i * 5) * Math.sin(t * 7.3 + i)) + 0.12) : 1, a = i * Math.PI / 2 - 0.5, k = this.lamps[i] * shake * (1 - this.veil * 0.8);
      const warm = this.ending?.kind === 'win' && this.ending.t > 1.2 ? 1.7 : 1;
      if (k > 0.03) fx.glow(b.x + 2.59 * Math.sin(a), 1.84, b.z + 2.59 * Math.cos(a), 0.5 * k * warm, 0xffa850, 0.7);
    }
    const look = this.village.lamps;
    look.lamps = (dying && this.ending.t > 1.5 ? 0 : 1) + this.lamps.reduce((sum, k) => sum + (k > 0.5 ? 1 : 0), 0);
    look.flicker = this.low;
    this.ambient.smoke = 1 + 0.5 * this.low;
    const edge = this.stage.post?.edge;
    if (edge) {
      const goal = dying ? 0.34 * clamp(this.ending.t / 0.9) : 0.22 * this.low * (0.62 + 0.38 * Math.sin(t * TAU * 0.8));
      this.edge = dying || this.low > 0.01 ? goal : 0;
      edge.set(0.35, 0.10, 0.08, this.edge * (this.calm ? 0.6 : 1));
    }
  }

  // ---- 5.2.0 더 버티기 ----
  // 버티다 곳간이 비면 진 것이 아니다: 거기까지가 기록이다.
  lossKind(s) { return s.grow?.climb?.over ? 'held' : 'loss'; }
  // 이긴 판을 그대로 잇는다: 끝난 그림을 거두고, 초소들이 고개를 들고, 곳간에서 북처럼 한 번 울린다.
  stay(s) {
    const b = s.barn, y = this.terrain.height(b.x, b.z) + 0.07;
    this.ending = this.pending = null;
    this.beats.length = 0;
    this.village.quiet = false; this.village.settled.clear();
    this.ambient.air.blaze = 0;
    this.director.cancel('win');
    this.fx.ring(b.x, b.z, 7, EMBER, 0.7, 0.95, y); this.fx.ring(b.x, b.z, 4.6, BRASS, 0.5, 0.9, y + 0.01);
    this.grow.dust(b.x, b.z, 3.4, 16, 0.6);
    this.feel.bump(0.4);
    const list = [...s.towers].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z));
    list.forEach((t, i) => this.after(0.12 + 0.07 * i, () => { this.village.pops.set(t.id, this.village.lastTime); this.fx.ring(t.x, t.z, 1.8, BRASS, 0.4, 0.88, this.top(t)); }));
  }
  // 세 웨이브마다 숨 돌리는 틈: 곳간이 도토리를 던져 준다.
  breath(s) {
    const b = s.barn, z = b.z + 3.4;
    this.fx.ring(b.x, z, 2.6, BRASS, 0.5, 0.92, this.terrain.height(b.x, z) + 0.07);
    this.grow.fountain(b.x, z, 12, 0.85);
  }

  // ---- E8 끝 ----
  end(kind, s, quiet = false) {
    if (this.ending) return;
    const win = kind === 'win', last = win && this.stage5 === 5, held = kind === 'held', total = win ? (last ? WIN_LAST : WIN) : held ? HELD_OUT : LOSS, b = s.barn;
    this.ending = { kind, t: quiet ? total : 0, total };
    this.village.quiet = true;
    if (quiet) { if (last) this.ambient.air.snow = 1; return; }
    this.tells.length = 0;
    if (win) {
      this.director.ask({ grade: 4, key: 'win', ms: total * 1000, camera: { x: b.x, z: b.z + 0.6, zoom: 0.86, raise: 0.16, in: 900, hold: total * 1000, stay: true, force: false }, slow: { stop: 100, to: 0.35, hold: 500, back: 300, long: true } });
      const list = [...s.towers].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z));
      list.forEach((t, i) => this.after(0.6 + 0.08 * i, () => { this.village.settle(t.id); }));
      this.after(1.2, () => { this.fx.ring(b.x, b.z, 5, 0xffcf8a, 0.9, 0.95); if (this.stage5 === 5) this.ambient.air.blaze = 1; });
      return;
    }
    if (held) {
      // 곳간과 그 옆의 팻말을 본다. 꼭대기 등은 안 꺼진다.
      this.thieves = s.enemies.filter(e => e.home || e.sack > 0);
      this.director.ask({ grade: 4, key: 'held', ms: total * 1000, camera: { x: b.x - 0.7, z: b.z + 1.6, zoom: 0.8, raise: 0.14, in: 900, hold: total * 1000, stay: true, force: true }, slow: { to: 0.25, hold: 700, back: 500, long: true } });
      this.after(0.9, () => { const y = this.terrain.height(b.x, b.z) + 0.07; this.fx.ring(b.x, b.z, 5.4, BRASS, 0.9, 0.95, y); this.fx.transient('pillar', b.x, y, b.z, 1.1, BRASS, 0.8); this.fx.burst('star', b.x, y + 6.2, b.z, 12, BRASS, 2.6, true); });
      return;
    }
    const at = s.loss?.at ?? this.last ?? b, mid = { x: b.x + Math.max(-1.6, Math.min(1.6, (at.x - b.x) * 0.15)), z: b.z + Math.max(-2.4, Math.min(1.2, (at.z - b.z) * 0.15)) };
    const near = { ...mid, zoom: 0.82, raise: 0.12 };
    this.thieves = s.enemies.filter(e => e.home || e.sack > 0);
    this.director.ask({ grade: 4, key: 'loss', ms: total * 1000, camera: { shots: [{ ...near, ms: 250 }, { ...near, ms: 1050 }, { ...mid, zoom: 0.94, raise: 0.16, ms: 6e5 }], force: true, glide: 1000 }, slow: { to: 0.2, hold: 900, back: 500, long: true }, dim: { to: 0.2, in: 500, stay: true } });
  }
  finale(s, realDt) {
    const w = this.ending, air = this.ambient.air;
    if (!w) { if (air.snow > 0) air.snow = Math.max(0, air.snow - realDt / 2); return; }
    w.t += realDt;
    if (w.kind === 'win') { if (this.stage5 === 5) this.ambient.air.snow = clamp((w.t - 1.6) / 1.4); return; }
    // 도둑이 집으로 걸어간다. sim은 멈춰 있다.
    if (w.t > 1.3) for (const e of this.thieves ?? []) this.enemies.pushed.set(e.id, Math.min(e.d ?? 0, 2.4, (w.t - 1.3) * 1.5));
  }

  // ---- 프레임 ----
  before(s, dt, realDt, thumb) {
    if (!this.on) return;
    this.clock += realDt;
    if (this.pending && !(this.director.lead()?.key === 'down') && !this.fallen.some(f => f.ask > 0)) { this.end(this.pending.kind, s); this.pending = null; }
    this.frame = this.director.update(realDt, { thumb });
    this.camera.cine = this.frame.camera;
    this.grow.before(s, dt, realDt, thumb);
    this.gestures(s, dt);
    this.corpses(s, dt, realDt);
    this.finale(s, realDt);
  }
  // 어둠은 진화의 것과 겹치지 않고 큰 쪽을 쓴다 (index.js가 tickEvolves 뒤에 부른다).
  dim(held) { return Math.max(held, this.on ? (this.frame?.dim ?? 0) : 0); }
  timeScale() { return this.frame?.slow ?? 1; }
  update(s, dt, realDt) {
    if (!this.on) return;
    const fx = this.fx, u = this.scenery.uniforms, t = this.clock;
    let n = 0;
    for (const b of this.beats) if ((b.left -= realDt) > 0) this.beats[n++] = b; else this.now(b);
    this.beats.length = n;
    n = 0;
    for (const d of this.demos) if ((d.left -= realDt) > 0) this.demos[n++] = d; else this.demo(d, s);
    this.demos.length = n;
    // 진화하는 초소 둘레가 비켜 준다.
    const c = this.clearing;
    if (c) {
      c.t += realDt;
      const k = Math.min(1, c.t / 0.14) * (1 - clamp((c.t - c.total) / 0.3));
      u.clearing.value.set(c.x, c.z, 4.5, 0.85 * k);
      if (c.t > c.total + 0.3) { this.clearing = null; u.clearing.value.w = 0; }
    }
    // 곳간 뒤 5m 안에 짐승이 있으면 곳간이 비친다. 길 끝을 지붕이 가리지 않는다.
    const b = s.barn;
    let behind = 0;
    for (const e of s.enemies) if (e.z < b.z + 0.4 && e.z > b.z - 5 && Math.abs(e.x - b.x) < 3.4 && !(e.hidden && !e.revealed)) { behind = 1; break; }
    if (this.ending) behind = 0;
    this.veil += (behind - this.veil) * (1 - Math.exp(-realDt * 9));
    if (this.veil < 0.004) this.veil = 0;
    u.barnVeil.value.set(b.x, b.z, 3.6, 0.7 * this.veil);
    this.ambient.barnGone = this.veil;
    this.ambient.chimney.visible = this.veil < 0.5;
    if (this.shade) {
      // 굴 속의 검은 꼴: 아직 이름도 없다.
      const q = this.shade; q.age += dt;
      const k = clamp(q.age / 0.6), y = this.terrain.height(q.x, q.z);
      fx.mark(q.x, y + 0.06, q.z, q.size * (1.1 + 0.06 * Math.sin(t * 2.2)), DARK, 0.7 * k, 0);
      for (const side of [-1, 1]) fx.glow(q.x + side * 0.28, y + 0.95 + 0.04 * Math.sin(t * 2.2), q.z + 0.4, 0.17 * k * (Math.sin(t * 1.3) > -0.94 ? 1 : 0), EMBER, 1);
    }
    if (s.set && (this.sets.kind !== s.set.kind || this.sets.state !== s.set.state)) this.setEvent(s.set, s);
    this.sets.shake = this.tells.some(q => q.move === 'tunnel' && q.age < q.t) ? 1 : 0;
    this.sets.update(s, dt, t, this.ending?.kind === 'win' ? Math.max(0, this.ending.t - 1.2) : -1);
    this.drawTells(s, dt);
    this.bosses(s, dt);
    this.traits(s);
    this.thieving(s);
    this.grow.update(s, dt, realDt);
    this.barn(s, dt, realDt);
    n = 0;
    for (const f of this.flights) {
      f.age += realDt;
      const k = f.age / f.time;
      if (k >= 1) { fx.burst('dust', b.x, 1, b.z + 2.6, 3, DUST, 1); continue; }
      this.flights[n++] = f;
      const q = ease(k), size = 0.8 * f.big;
      fx.pieces.coin.add(place(f.x + (b.x - f.x) * q, f.y + 0.4 * q + 3 * f.big * k * (1 - k), f.z + (b.z + 1.8 - f.z) * q, size, size, size, k * 5, k * 3), 0xd9b27a);
    }
    this.flights.length = n;
  }
  now(b) { b.fn(); }
  // 자루를 진 놈: 머리 위의 자루는 enemies가 그린다. 굴이 6m 앞이면 발밑의 불씨 고리가 3Hz로 뛴다.
  thieving(s) {
    for (const e of s.enemies) {
      if (!e.home || !(e.sack > 0)) continue;
      const m = this.mouthOf(e), left = m ? Math.hypot(m.x - e.x, m.z - e.z) : 99, near = left < 6, y = this.terrain.height(e.x, e.z) + 0.06, beat = near ? Math.max(0, Math.sin(this.clock * TAU * 3)) : 0;
      this.fx.mark(e.x, y, e.z, 0.62 + 0.34 * beat, EMBER, near ? 0.55 + 0.4 * beat : 0.4, 0.86);
    }
  }
}
// 예고의 줄: 점의 배열, {x,z}의 배열, 끝점 하나, 셋 다 받는다.
function lineOf(e) {
  const l = e.line;
  if (!l) return null;
  const one = p => Array.isArray(p) ? [p[0], p[1]] : [p.x, p.z];
  const list = Array.isArray(l) ? (typeof l[0] === 'number' ? (l.length >= 4 ? [[l[0], l[1]], [l[2], l[3]]] : [[l[0], l[1]]]) : l.map(one)) : l.x2 !== undefined ? [[l.x2, l.z2]] : l.to ? [one(l.to)] : [one(l)];
  return list.length > 1 && Math.hypot(list[0][0] - e.x, list[0][1] - e.z) < 0.6 ? list.slice(1) : list;
}
