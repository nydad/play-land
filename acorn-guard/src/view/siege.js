// 5.0.0 연출 (docs/V5-DIRECTION.md E2-E8, C, G). v5 판에서만 산다: 첫 화면, 진화와 짝, 문턱의 추격, 우두머리의 등장과 예고와 국면과 죽음, 곳간이 위태로울 때,
// 이김과 짐. 카메라, 느린 시간, 어둠, 큰 글은 모두 director.js에 부탁하고 여기서 바로 쥐지 않는다. 새 층은 없다: fx의 고리, 빛, 연기, 조각을 쓴다.
//   event(e, s)  이 사건을 여기서 다 그렸으면 true (index.js가 옛 그림을 건너뛴다)
//   before(...)  짐승을 그리기 전에, after(...) 그린 뒤에 한 번씩
import { Director } from './director.js';
import { SetPieces } from './v5-sets.js';
import { stageOfMap } from './v5-faces.js';
import { makeV5Prop } from './v5-props.js';
import { place } from './instances.js';
import { V5_FORMS } from '../data/v5/towers.js';
import { V5_STAGES } from '../data/v5/stages.js';
import { ENEMIES } from '../data/enemies.js';
import { sampleRoute } from '../sim/world.js';

// 색의 뜻 (E9): 놋쇠 지금 쓸 수 있다, 파랑 짝이 이어졌다, 불씨 위험, 상아 고름과 대장.
const BRASS = 0xffcf6e, BLUE = 0x7fc4e8, EMBER = 0xff6a3c, IVORY = 0xf4e8cd, DARK = 0x140c0b, DUST = 0xb39a78;
const TAU = Math.PI * 2, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = v => { const k = clamp(v); return k * k * (3 - 2 * k); };
export const LOW = 0.3, BARELY = 0.2; // 곳간의 몫: 이 아래로 떨어지면 위태롭고, 웨이브를 이만큼도 못 남기고 버티면 정적이 온다
export const DEATH = 1.9, WIN = 2.9, WIN_LAST = 5, LOSS = 2.3;

const batchim = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
const is = w => w + (batchim(w) ? '이' : '가'), it = w => w + (batchim(w) ? '을' : '를');
const nameOf = type => (ENEMIES[type]?.name ?? type).replace(/ 대장$/, '');
const formOf = id => V5_FORMS[id]?.name ?? '';

// 우두머리마다: 등장의 한 줄, 예고와 국면의 글, 넘어지는 쪽.
const BOSS = Object.freeze({
  boar: { line: '멈춘 초소는 손으로 깨운다', tell: { charge: ['멧돼지가 울타리를 받는다', '세 번이면 뚫린다'], ram: ['멧돼지가 울타리를 받는다', '세 번이면 뚫린다'] }, last: '마지막으로 내달린다', size: 1.7 },
  crowking: { line: '내려앉으면 땅 초소도 친다', tell: { perch: ['까마귀 왕이 내려앉는다'] }, last: '마지막으로 내달린다', size: 1.7 },
  moleking: { line: '솟을 때만 겨눌 수 있다', tell: { tunnel: ['굴이 흔들린다', '두더지 왕이 거기로 나온다'], burrow: ['굴이 흔들린다', '두더지 왕이 거기로 나온다'] }, open: '머리를 박았다', last: '두더지 왕이 조급해졌다', size: 1.6 },
  hedgeking: { line: '구를 때는 번개가 듣는다', tell: { quills: ['가시비가 온다'] }, open: '배를 드러냈다', last: '가시비가 온다', size: 1.6 },
  antking: { line: '서쪽 길로 온다', tell: {}, size: 1.6 },
  bear: { line: '북쪽 길로 온다', tell: {}, last: '곰이 성났다', size: 2.2 },
});
const SET_TEXT = Object.freeze({
  'fence/crack': ['울타리에 금이 갔다', '큰 놈이 받으면 뚫린다'], 'fence/held': ['울타리가 버텼다'], 'fence/broken': ['울타리가 뚫렸다', '지름길이 열린다'],
  'rock/ready': ['바위를 굴릴 수 있다'], 'pile/ready': ['더미를 굴릴 수 있다'], 'mound/stir': ['흙이 솟는다'], 'mound/crack': ['다음 웨이브에 여기서도 나온다'], 'mound/open': ['굴이 열렸다'],
  'pines/creak': ['나무가 삐걱댄다'], 'pines/cleared': ['막힌 길이 열렸다'],
});
// 이 세션에서 이미 본 것: 다시 할 때는 컷과 소개를 건너뛴다.
const seen = new Set();

export class Siege {
  constructor(parts, { calm = false, onText = null } = {}) {
    // { camera, stage, scenery, terrain, enemies, village, ambient, fx, feel, batches, assets, links, dimmer }
    Object.assign(this, parts);
    this.calm = calm;
    this.director = new Director({ calm, onText });
    this.sets = new SetPieces(parts);
    this.tells = [];
    this.fallen = [];
    this.flights = [];
    this.demos = [];
    this.beats = [];
    this.lamps = new Float32Array(4).fill(1);
    this.known = new Map();
    this.at = {};
    this.stage5 = 0;
    this.reset(null);
  }
  get on() { return this.stage5 > 0; }
  // 결과 카드가 기다릴 초 (0이면 지금 띄워도 된다).
  endingLeft() { return this.ending ? Math.max(0, this.ending.total - this.ending.t) : 0; }
  reset(s) {
    this.stage5 = s ? stageOfMap(this.terrain.map, s.stage5) : 0;
    this.director.clear();
    this.director.silence();
    this.sets?.clear();
    for (const f of this.fallen) { this.batches.remove(f.rec); if (f.relic) this.batches.remove(f.relic); }
    this.tells.length = this.fallen.length = this.flights.length = this.demos.length = this.beats.length = 0;
    this.known.clear();
    this.lamps.fill(1);
    this.clock = this.low = this.veil = this.hush = this.clearT = this.edge = 0;
    this.clearing = null;
    this.ending = this.pending = this.shade = null;
    this.lost = null;
    this.opening = false;
    this.guide = false;
    this.firstKill = false;
    this.camera.cine = null;
    const u = this.scenery.uniforms;
    u.clearing.value.w = u.barnVeil.value.w = 0;
    if (this.stage.post?.edge) this.stage.post.edge.w = 0;
    this.ambient.air.snow = this.ambient.air.blaze = 0;
    this.village.quiet = false;
    if (!s || !this.stage5) return;
    this.sets.reset(s, this.stage5);
    if (s.phase === 'chapterClear') this.end('win', s, true);
    else if (s.phase === 'lost') this.end('loss', s, true);
  }
  after(seconds, fn) { this.beats.push({ left: seconds, fn }); }
  say(grade, key, words, more = {}) { return this.director.ask({ grade, key, text: { title: words[0], line: words[1] ?? '', ...more }, ms: more.ms }); }

  // ---- 사건 ----
  event(e, s) {
    if (!this.on) return false;
    switch (e.type) {
      case 'chapterStart': this.open(s); return true;
      case 'phase':
        if (e.prev === 'chapterIntro') this.begin(s);
        if (e.phase === 'lost') this.end('loss', s);
        return true;
      case 'evolve': this.evolve(e, s); return false;
      case 'resonance': this.resonance(e, s); return true;
      case 'thief':
        if (!this.known.has('thief')) { this.known.set('thief', 1); this.say(1, 'thief', ['도둑이다', '굴에 닿기 전에 잡는다'], { tone: 'bad' }); }
        return true;
      case 'sackBack': this.sackBack(e, s); return true;
      case 'sackLost': this.sackLost(e, s); return true;
      case 'waveStart': if (e.boss) this.foreshadow(e, s); return false;
      case 'waveClear': this.waveClear(s); return false;
      case 'spawn': if (e.boss && !e.decoy) { this.entrance(e, s); return true; } return false;
      case 'bossAbility': return this.ability(e);
      case 'bossTell': this.tell(e, s); return true;
      case 'bossPhase': this.phase(e, s); return true;
      case 'bossOpen': this.opened(e); return true;
      case 'bossDown': this.credit(e); return true;
      case 'kill':
        if (!this.firstKill) { this.firstKill = true; if (this.stage5 === 1) this.director.ask({ grade: 1, key: 'first', ms: 60, slow: { stop: 45 } }); }
        if (e.boss) { this.down(e, s); return true; }
        return false;
      case 'set': this.setEvent(e, s); return true;
      case 'rollHit': this.feel.bump(e.bossId ? 0.34 : 0.16); if (e.bossId) this.say(2, 'rollBoss', [this.stage5 === 5 ? '더미가 곰을 덮쳤다' : '바위째 떨어졌다'], { tone: 'good' }); return true;
      case 'lines': if (e.asleep) this.say(1, 'asleep', ['이은 줄이 없다', '새 능력이 쉰다'], { tone: 'bad' }); return true;
      case 'lastBell': this.bell(s); return true;
      case 'chapterClear': this.pending = { kind: 'win' }; return true;
      case 'lost': return true;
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
    if (s.phase !== 'chapterIntro' || seen.has(key) || this.calm) return;
    seen.add(key);
    const map = this.terrain.map, mouth = map.burrows[0], raise = 0.17;
    // 소개는 아래 38%에 있다: 볼 것을 그 위로 올린다.
    const shots = [{ x: mouth.x + 2, z: mouth.z + 1, zoom: 0.72, raise, ms: 800 }];
    const mark = this.stage5 === 1 ? this.sets.spot ?? { x: 8, z: -17 } : this.sets.mark?.spot;
    if (mark) shots.push({ x: mark.x, z: mark.z, zoom: 0.72, raise, ms: 800 });
    shots.push({ x: (s.hero.x + s.barn.x) / 2, z: (s.hero.z + s.barn.z) / 2 - 1, zoom: 0.9, raise, ms: 800 });
    this.opening = true;
    this.director.ask({ grade: 3, key: 'open', camera: { shots, out: 350, force: true },
      text: this.stage5 === 1 && s.set ? { title: '울타리가 낡았다', line: '', at: 800, ms: 900 } : undefined });
  }
  begin(s) {
    if (this.opening) this.director.cancel('open');
    this.opening = false;
    if (this.stage5 !== 1 || s.towers.length >= 2) return;
    this.guide = true;
    this.say(2, 'guide', ['초소 둘을 세운다'], { ms: 2200 });
  }
  animating() { return this.opening && this.director.playing('open'); }

  // ---- E3 진화, E4 짝 ----
  evolve(e, s) {
    const p = s.plots.find(q => q.id === e.plotId), full = e.level >= 3;
    if (!p) return;
    this.clearing = { x: p.x, z: p.z, t: 0, total: full ? 1.7 : 0.9 };
    // 이름 카드는 화면(ui)이 같은 사건으로 띄운다. 여기서는 카메라와 시간과 어둠만 부탁한다.
    this.director.ask(full
      ? { grade: 3, key: 'evolve' + e.towerId, ms: 1700, camera: { x: p.x, z: p.z, zoom: 0.93, raise: 0.03, in: 460, hold: 300, out: 450 }, slow: { to: 0.3, hold: 440, back: 200 }, dim: { to: 0.32, in: 110, hold: 420, out: 420 } }
      : { grade: 2, key: 'evolve' + e.towerId, ms: 900, dim: { to: 0.18, in: 100, hold: 380, out: 280 } });
    if (full) this.demos.push({ id: e.towerId, family: e.family, form: e.form, left: 0.9 });
  }
  resonance(e, s) {
    const t = s.towers.find(q => q.id === e.towerId), form = V5_FORMS[t?.form];
    if (!t || !form) return;
    const name = formOf(t.form), mate = this.partner(t, s);
    this.links.pulse?.(t.plotId, mate?.plotId, e.on);
    if (!e.on) { this.say(1, 'reso' + t.id, [name + ' 공명 쉼'], { tone: 'bad' }); return; }
    if (mate) this.after(this.calm ? 0 : 0.5, () => this.fx.ring(t.x, t.z, 1.6, BLUE, 0.28, 0.86, this.top(t)));
    // 완성형과 함께 오면 그 카드의 셋째 줄이 된다 (ui가 같은 사건에서 읽는다).
    if (!this.director.playing('evolve' + t.id)) this.say(2, 'reso' + t.id, [name + ' 공명', form.resoText ?? ''], { tone: 'link', ms: 2200, buzz: [18] });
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
  // 완성형의 새 능력을 피해 없이 한 번 보인다: 닿는 길의 한 점에.
  demo(d, s) {
    const t = s.towers.find(q => q.id === d.id), fx = this.fx;
    if (!t) return;
    let best = null, near = Infinity;
    for (const id of s.openPaths) {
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
    const seenIt = this.camera.project(e.x, 1, e.z).onScreen;
    const got = this.director.ask({ grade: 2, key: 'chase', every: 8000, ms: 800, slow: { stop: 70, to: 0.3, hold: 220, back: 160 }, text: { title: '문턱에서 잡았다', line: '', tone: 'good', ms: 800, buzz: [15, 40, 35], screen: seenIt } });
    if (got !== 'play') return;
    this.enemies.fling(e.id, m ? Math.atan2(e.x - m.x, e.z - m.z) : 0);
    this.fx.ring(e.x, e.z, 1.9, IVORY, 0.32, 0.84, y + 0.07);
    this.feel.bump(0.3);
  }
  sackLost(e, s) {
    this.fx.burst('dust', e.x, this.terrain.height(e.x, e.z) + 0.3, e.z, 6, DUST, 1.5);
    this.last = { x: e.x, z: e.z, id: e.id, enemy: e.enemy };
    this.feel.bump(0.16);
    const now = this.clock;
    if (this.lost && now - this.lost.at < 1.5) {
      this.lost.sum += e.value; this.lost.at = now;
      if (this.director.amend('lost', { line: '곳간 -' + Math.round(this.lost.sum) })) return;
    } else this.lost = { at: now, sum: e.value };
    this.say(1, 'lost', ['자루를 뺏겼다', '곳간 -' + Math.round(this.lost.sum)], { tone: 'bad', ms: 1500 });
  }

  // ---- E6 우두머리 ----
  foreshadow(e, s) {
    const row = V5_STAGES[this.stage5 - 1]?.data.WAVES[0]?.[e.index], g = row?.groups?.find(q => ENEMIES[q.enemy]?.boss);
    const id = g?.pathId ?? g?.path ?? e.paths?.[0], p = this.terrain.routes.get(id)?.points[0];
    if (p) this.shade = { x: p[0], z: p[1], age: 0, size: BOSS[g?.enemy]?.size ?? 1.7 };
  }
  entrance(e, s) {
    const boss = BOSS[e.enemy] ?? { line: '' }, again = seen.has('boss/' + this.stage5 + e.enemy), fx = this.fx;
    seen.add('boss/' + this.stage5 + e.enemy);
    this.shade = null;
    const m = this.nearMouth(e), thief = s.enemies.some(q => q.home && q.sack > 0 && m && Math.hypot(q.x - m.x, q.z - m.z) < 10), bear = e.enemy === 'bear';
    const cut = !bear && !again && !thief && !this.director.thumb, look = { at: () => this.where(e.id) ?? e };
    this.gesture = { id: e.id, type: e.enemy, age: 0, x: e.x, z: e.z, pathId: e.pathId, step: 0 };
    this.director.ask({ grade: 3, key: 'boss' + e.id, ms: again ? 500 : 1100,
      camera: cut ? { ...look, zoom: 0.74, raise: 0.02, in: 260, hold: 520, out: 320 } : undefined,
      slow: again || bear ? undefined : { to: 0.3, hold: 460, back: 240 },
      text: { title: nameOf(e.enemy), line: boss.line, tone: 'boss', kind: 'boss', enemy: e.enemy, ms: 1400, face: !cut, buzz: again ? [30] : [30, 90, 30, 90, 60] } });
    fx.ring(e.x, e.z, 2.6, EMBER, 0.5, 0.88, this.terrain.height(e.x, e.z) + 0.07);
    this.feel.bump(0.3);
  }
  where(id) { const e = this.enemies.find(id); return e ? { x: e.x, z: e.z } : null; }
  // 들어올 때의 몸짓: 저마다 다르게 들어온다.
  gestures(s, dt) {
    const g = this.gesture;
    if (!g) return;
    const e = this.enemies.find(g.id), fx = this.fx, was = g.age, passed = t => was < t && g.age >= t, rec = this.enemies.bosses.get(g.id);
    g.age += dt;
    if (!e || g.age > 2.4) { if (rec) rec.rig.root.rotation.x = rec.rig.root.rotation.z = 0; this.gesture = null; return; }
    const y = this.terrain.height(e.x, e.z), fwdX = Math.sin(e.yaw), fwdZ = Math.cos(e.yaw), root = rec?.rig.root;
    if (g.type === 'boar') { for (const t of [0.12, 0.42]) if (passed(t)) { fx.burst('dust', e.x - fwdX, y + 0.1, e.z - fwdZ, 9, 0x8f7355, 2.2, true); this.feel.bump(0.2); } if (root) root.rotation.x = 0.09 * Math.max(0, Math.sin(g.age * 10.5)) * (g.age < 0.7 ? 1 : 0); }
    else if (g.type === 'crowking') { const k = clamp(g.age / 1.1); fx.mark(e.x + fwdX * 5 * (1 - k), y + 0.05, e.z + fwdZ * 5 * (1 - k), 1.2 + 1.6 * k, DARK, 0.75 * (1 - 0.4 * k), 0); }
    else if (g.type === 'moleking' && Math.floor(was * 14) !== Math.floor(g.age * 14) && g.age < 1) { const route = this.terrain.routes.get(e.pathId ?? g.pathId); if (route) { const v = sampleRoute(route, Math.min(4, g.age * 4.4), this.at); fx.burst('dust', v.x, y + 0.2, v.z, 3, 0x7a5c42, 1.6, true); fx.burst('chip', v.x, y + 0.2, v.z, 2, 0x5d4635, 1.8, true); } }
    else if (g.type === 'hedgeking' && root) { root.rotation.x = g.age < 0.75 ? (1 - g.age / 0.75) * -9.4 : 0; if (passed(0.75)) { fx.burst('dust', e.x, y + 0.2, e.z, 10, DUST, 2.2, true); this.feel.bump(0.25); } }
    else if (g.type === 'antking' && g.age < 1.6) { const k = ease(g.age / 1.2); for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, ahead = 1.6 + (i >> 1) * 0.75, off = side * (0.3 + 1.5 * k); this.enemies.body(this.enemies.model('ant'), place(e.x + fwdX * ahead + fwdZ * off, y + 0.04 * Math.abs(Math.sin(g.age * 16 + i)), e.z + fwdZ * ahead - fwdX * off, 0.8, 0.8, 0.8, e.yaw + side * 1.1 * k)); } }
    else if (g.type === 'bear') for (const t of [0.05, 0.55, 1.05]) if (passed(t)) { this.feel.bump(0.35); fx.ring(e.x, e.z, 2.4, DUST, 0.4, 0.86, y + 0.06); fx.burst('dust', e.x, y + 0.1, e.z, 7, DUST, 2, true); }
    if (rec) this.batches.sync(rec);
  }
  ability(e) {
    if (e.ability === 'intro') return true;
    const fx = this.fx, y = this.terrain.height(e.x, e.z) + 0.07;
    // 두 갈래의 우두머리 규칙은 sim이 bossTell로 알린다. 그 전의 재주는 불씨 고리 하나와 먼지로 말한다 (흔들림은 작게).
    this.feel.bump(0.3);
    fx.ring(e.x, e.z, Math.max(1.8, e.r || 0), EMBER, 0.45, 0.9, y);
    fx.burst('dust', e.x, y, e.z, 8, DUST, 2);
    return true;
  }
  tell(e, s) {
    const words = BOSS[e.enemy]?.tell[e.move];
    if (words) this.say(2, 'tell' + e.move, words, { tone: 'bad', ms: Math.max(1000, (e.t ?? 1) * 1000) });
    this.tells.push({ id: e.id, move: e.move, x: e.x, z: e.z, r: e.r || 1.8, line: lineOf(e), towers: e.towers ?? null, t: Math.max(0.2, e.t ?? 1), age: 0 });
  }
  drawTells(s, dt) {
    const fx = this.fx;
    let n = 0;
    for (const q of this.tells) {
      q.age += dt;
      const k = clamp(q.age / q.t), gone = q.age - q.t;
      if (gone >= 0 && !q.hit) { q.hit = true; if (!q.ghost) this.land(q); }
      if (gone > (q.ghost ? 0 : 0.25)) continue;
      this.tells[n++] = q;
      if (q.ghost) { const y = this.terrain.height(q.x, q.z); for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.4, r = q.r * (0.3 + 0.11 * i); fx.flame(q.x + r * Math.cos(a), y, q.z + r * Math.sin(a) * 0.8, 0.13, 0.5 * Math.sin(Math.PI * k) * (0.8 + 0.3 * Math.sin(q.age * 17 + i)), 0xffffff, 0, 0, i); } continue; }
      if (gone >= 0) continue;
      const blink = 0.75 + 0.25 * Math.sin(q.age * (8 + 16 * k)), at = q.id !== undefined && ['charge', 'ram', 'roll', 'sprint'].includes(q.move) ? this.where(q.id) ?? q : q;
      if (q.line) {
        // 가는 길: 바닥의 토막이 앞으로 차오른다.
        const pts = [[at.x, at.z], ...q.line], total = pts.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
        let run = 0;
        for (let i = 1; i < pts.length; i++) {
          const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
          for (let d = 0.8; d < len; d += 1.05) {
            const u = (run + d) / total, x = ax + (bx - ax) * d / len, z = az + (bz - az) * d / len, lit = u < k;
            fx.pieces.confetti.add(place(x, this.terrain.height(x, z) + 0.07, z, lit ? 1.05 : 0.8, 0.02, lit ? 0.42 : 0.26, yaw), lit ? EMBER : 0x8a4630);
          }
          run += len;
        }
        const [ex, ez] = pts.at(-1);
        fx.mark(ex, this.terrain.height(ex, ez) + 0.07, ez, 1.5, EMBER, 0.75 * blink, 0.88);
      } else if (q.move === 'swoop' || q.move === 'perch') {
        fx.mark(q.x, this.terrain.height(q.x, q.z) + 0.05, q.z, q.r * (0.5 + 0.5 * k), DARK, 0.45 + 0.3 * k, 0);
        fx.mark(q.x, this.terrain.height(q.x, q.z) + 0.07, q.z, q.r, EMBER, 0.7 * blink, 0.94);
      } else {
        const y = this.terrain.height(q.x, q.z) + 0.07;
        fx.mark(q.x, y, q.z, q.r, EMBER, 0.75 * blink, 0.95);
        fx.mark(q.x, y - 0.01, q.z, q.r * k, EMBER, 0.3, 0.001);
        if (q.move === 'burrow' || q.move === 'tunnel') { if (Math.random() < dt * 18) fx.burst('dust', q.x + (Math.random() - 0.5), y, q.z + (Math.random() - 0.5), 1, 0x7a5c42, 1.5); }
        else if (q.move === 'thorns' || q.move === 'quills') for (let i = 0; i < 9; i++) { const a = i * TAU / 9, r = q.r * 0.96; fx.beam(q.x + r * Math.cos(a), y, q.z + r * Math.sin(a), q.x + r * 1.05 * Math.cos(a), y + 0.75 * k, q.z + r * 1.05 * Math.sin(a), 0.045, 0xd9b48a); }
      }
      if (q.towers) for (const id of q.towers) { const t = s.towers.find(p => p.id === id); if (t) fx.mark(t.x, this.top(t), t.z, 1.35 + 0.25 * (1 - k), EMBER, 0.8 * blink, 0.9); }
    }
    this.tells.length = n;
  }
  land(q) {
    const fx = this.fx, end = q.line?.at(-1), x = end ? end[0] : q.x, z = end ? end[1] : q.z, y = this.terrain.height(x, z);
    this.feel.bump(q.move === 'slam' || q.move === 'ram' || q.move === 'perch' ? 0.42 : 0.3);
    fx.burst('dust', x, y + 0.2, z, 12, DUST, 2.4, true);
    fx.ring(x, z, end ? 2.2 : q.r, EMBER, 0.35, 0.88, y + 0.07);
    if (q.move === 'swoop' || q.move === 'perch') fx.burst('feather', x, y + 1, z, 8, 0x2b2a30, 1.8, true);
    if (q.move === 'acid') fx.burst('drop', x, y + 0.5, z, 12, 0xb7b25a, 2.4, true);
  }
  phase(e, s) {
    const row = BOSS[e.enemy], at = this.where(e.id) ?? this.nearMouth(s.hero), y = this.terrain.height(at.x, at.z);
    if (e.enemy === 'antking') this.known.set('column', e.id);
    const words = row?.tell[e.move] && !row.last ? row.tell[e.move] : row?.last ? [row.last] : null;
    this.director.ask({ grade: 2, key: 'phase' + e.id + '/' + e.phase, ms: 700, slow: { stop: 40, to: 0.45, hold: 200, back: 260 }, text: words ? { title: words[0], line: words[1] ?? '', tone: 'bad', ms: 1500, buzz: [30, 60, 30] } : undefined });
    this.fx.ring(at.x, at.z, 3.4, EMBER, 0.6, 0.9, y + 0.07);
    this.fx.burst('smoke', at.x, y + 1.4, at.z, 6, 0x4a3530, 2, true);
    this.feel.bump(0.42);
  }
  opened(e) {
    const text = BOSS[e.enemy]?.open;
    if (text) this.say(2, 'open' + e.id, [text], { tone: 'good', ms: Math.min(2200, (e.t ?? 1.5) * 1000) });
    const at = this.where(e.id);
    if (at) { this.fx.burst('dust', at.x, this.terrain.height(at.x, at.z) + 0.2, at.z, 12, DUST, 2.2, true); this.feel.bump(0.3); }
  }
  // 살아 있는 우두머리의 모습: 성난 숨, 틈이 열렸을 때의 자세와 놋쇠 고리 (지금이 때다).
  bosses(s, dt) {
    const fx = this.fx, t = this.clock;
    for (const e of s.enemies) {
      if (!e.boss || (e.hidden && !e.revealed)) continue;
      const rec = this.enemies.bosses.get(e.id), root = rec?.rig.root, y = this.terrain.height(e.x, e.z), size = BOSS[e.type]?.size ?? 1.7;
      const open = e.openT > 0, tilt = rec ? rec.tilt = (rec.tilt ?? 0) + ((open ? 1 : 0) - (rec.tilt ?? 0)) * (1 - Math.exp(-dt * 9)) : 0;
      if (root && this.gesture?.id !== e.id && tilt > 0.01) {
        const back = e.type === 'hedgeking' ? 2.5 : e.type === 'moleking' ? 0.7 : 0.16;
        root.rotation.x = -back * tilt; root.rotation.z = (e.type === 'hedgeking' ? 0.12 : 0.2) * tilt * Math.sin(t * 7);
        if (e.type === 'hedgeking') root.position.y += 1.5 * tilt;
        this.batches.sync(rec);
      } else if (root && rec.tilted) { root.rotation.x = root.rotation.z = 0; this.batches.sync(rec); }
      if (rec) rec.tilted = tilt > 0.01;
      if (open) {
        fx.mark(e.x, y + 0.07, e.z, size + 0.3 + 0.12 * Math.sin(t * 9), BRASS, 0.85, 0.9);
        for (let i = 0; i < 3; i++) { const a = t * 4 + i * TAU / 3; fx.pieces.chip.add(place(e.x + 0.8 * Math.cos(a), y + this.enemies.headHeight(e) + 0.4, e.z + 0.8 * Math.sin(a), 0.11, 0.11, 0.11, a), BRASS); }
      } else if ((e.phase ?? 0) >= 1 || e.hp < e.maxHp * 0.3) {
        // 성난 숨: 콧김과 발밑의 불씨색 가는 고리.
        fx.mark(e.x, y + 0.06, e.z, size + 0.15, EMBER, 0.42 + 0.18 * Math.sin(t * 5), 0.94);
        for (let i = 0; i < 2; i++) { const u = (t * 1.5 + i * 0.5) % 1; fx.cloud(e.x + Math.sin(e.yaw) * (size * 0.7 + 0.8 * u), y + this.enemies.headHeight(e) * 0.75 + 0.5 * u, e.z + Math.cos(e.yaw) * (size * 0.7 + 0.8 * u), 0.14 + 0.3 * u, 0xd9c9b8, 0.5 * (1 - u)); }
      }
    }
  }
  down(e, s) {
    const old = this.enemies.find(e.id), rec = this.enemies.takeBoss(e.id, e.enemy), y = this.terrain.height(e.x, e.z), yaw = old?.yaw ?? rec.rig.root.rotation.y;
    const relic = e.enemy === 'boar' ? this.batches.attach({ root: makeV5Prop('v5tusk'), parts: {} }, 'relic/tusk') : null;
    const f = { id: e.id, type: e.enemy, x: e.x, y, z: e.z, yaw, rec, relic, age: 0, real: 0, wave: s.wave.latest, lift: rec.rig.root.position.y - y, side: (e.id & 1) ? 1 : -1, scale: rec.rig.root.scale.x, crown: { x: 0, y: this.enemies.headHeight({ type: e.enemy, boss: true, enemy: e.enemy }) || 2, vy: 3.4, vx: 1.5, hops: 0 } };
    this.fallen.push(f);
    this.tells = this.tells.filter(q => q.id !== e.id);
    const last = this.known.get('down' + e.id);
    f.text = { title: it(nameOf(e.enemy)) + ' 눕혔다', line: last ?? '', tone: 'good', ms: 1500, buzz: [90, 40, 30] };
    if (e.enemy === 'antking') f.text.line = '행렬이 흩어진다';
    f.ask = 0.04; // 같은 틱의 bossDown이 누가 끝냈는지 알려 줄 틈
    this.feel.bump(0.5);
    this.fx.burst('dust', e.x, y + 0.4, e.z, 14, DUST, 2.6, true);
  }
  credit(e) {
    const name = e.byForm ? formOf(e.byForm) : e.byHero ? '대장' : '', line = name ? is(name) + ' 끝냈다' : '';
    this.known.set('down' + e.id, line);
    const f = this.fallen.find(q => q.id === e.id);
    if (f && line && e.enemy !== 'antking') f.text.line = line;
  }
  corpses(s, dt, realDt) {
    let n = 0;
    for (const f of this.fallen) {
      if (f.ask > 0 && (f.ask -= Math.max(realDt, 0.001)) <= 0) this.director.ask({ grade: 3, key: 'down', ms: DEATH * 1000, camera: { x: f.x, z: f.z, zoom: 0.8, raise: 0.02, in: 200, hold: 900, out: 500 },
        slow: { stop: 90, to: 0.25, hold: 340, back: 410, long: true }, dim: { to: 0.12, in: 120, hold: 500, out: 500 }, text: f.text });
      f.age += dt;
      if (s.wave.latest !== f.wave || (f.age > 4 && !s.wave.running?.length && s.phase !== 'chapterClear')) { this.batches.remove(f.rec); if (f.relic) this.batches.remove(f.relic); continue; }
      this.fallen[n++] = f;
      if (f.rec) {
        const root = f.rec.rig.root, k = clamp(f.age / 0.5), tip = k * k * 1.5 - (f.age > 0.5 ? 0.14 * Math.exp(-(f.age - 0.5) * 6) * Math.abs(Math.sin((f.age - 0.5) * 12)) : 0);
        const sink = f.age > 3.2 ? (f.age - 3.2) / 1.2 : 0;
        root.position.set(f.x, f.y + Math.max(0, f.lift) * (1 - k) + 0.55 * Math.sin(Math.min(1, tip / 1.5) * Math.PI / 2) - 2.4 * sink, f.z);
        root.rotation.set(0, f.yaw, f.side * tip, 'YXZ');
        if (f.age >= 0.5 && f.age - dt < 0.5) { this.fx.burst('dust', f.x, f.y + 0.2, f.z, 16, DUST, 3, true); this.fx.ring(f.x, f.z, 3.2, DUST, 0.45, 0.85, f.y + 0.06); this.feel.bump(0.5); }
        if (sink >= 1) { this.batches.remove(f.rec); f.rec = null; } else this.batches.sync(f.rec);
      }
      const c = f.crown;
      if (f.age > 0.12) {
        if (c.hops < 3) {
          c.vy -= 13 * dt; c.y += c.vy * dt; c.x += c.vx * dt;
          if (c.y <= 0) { c.y = 0; c.hops++; c.vy = c.hops === 1 ? 3.1 : 1.7; c.vx *= 0.55; if (c.hops < 3) this.fx.burst('dust', f.x + f.side * -c.x, f.y + 0.05, f.z + 0.5, 3, DUST, 1); else c.y = 0; }
        }
        const x = f.x - f.side * (0.4 + c.x), z = f.z + 0.5, roll = c.hops < 3 ? f.age * 7 : 0.34;
        if (f.relic) { f.relic.rig.root.position.set(x, f.y + c.y, z); f.relic.rig.root.rotation.set(roll, 0.7, 0); this.batches.sync(f.relic); }
        else this.enemies.crowns.add(place(x, f.y + 0.1 + c.y, z, 1.7, 1.7, 1.7, 0.6, roll, 0.12), 0xffffff);
        if (c.hops >= 3 && f.age % 2.6 < 0.5) this.fx.glow(x, f.y + 0.45, z, 0.5 * Math.sin((f.age % 2.6) / 0.5 * Math.PI), 0xffe3a0, 0.8);
      }
    }
    this.fallen.length = n;
  }

  // ---- 판의 물건 ----
  setEvent(e, s) {
    const row = s.set && s.set.kind === e.kind ? { ...s.set, ...e } : e, moved = this.sets.set(row);
    if (!moved) return;
    const words = SET_TEXT[e.kind + '/' + e.state], big = ['broken', 'held', 'rolling', 'felled', 'open', 'gone'].includes(e.state);
    if (words) this.director.ask({ grade: big ? 2 : 1, key: 'set/' + e.state, ms: 700, slow: big ? { stop: 50, to: 0.5, hold: 150, back: 200 } : undefined, text: { title: words[0], line: words[1] ?? '', tone: ['held', 'ready', 'cleared'].includes(e.state) ? 'good' : 'bad', ms: 1700 } });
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
    this.director.ask({ grade: 2, key: 'bell', ms: 1600, slow: { stop: 80 }, text: { title: '마지막 종이 울린다', line: '초소가 모두 깨고 통나무가 찼다. 한 번뿐이다', tone: 'bad', ms: 1600, buzz: [50, 70, 50] } });
    this.fx.ring(s.barn.x, s.barn.z, 7, BRASS, 0.7, 0.94);
    for (const t of s.towers) this.after(0.1 + 0.05 * Math.hypot(t.x, t.z) / 4, () => this.fx.ring(t.x, t.z, 1.6, BRASS, 0.35, 0.88, this.top(t)));
  }
  waveClear(s) {
    if (!(s.barn.hp > 0) || s.barn.hp >= s.barn.maxHp * BARELY) return;
    // 정적 700ms, 등불이 하나씩.
    this.hush = 0.7 + 4 * 0.22;
    this.lamps.fill(0);
    this.after(0.9, () => this.say(2, 'still', ['아직 남아 있다'], { ms: 1500 }));
  }
  barn(s, dt, realDt) {
    const fx = this.fx, b = s.barn, t = this.clock, share = b.hp / b.maxHp, dying = this.ending?.kind === 'loss';
    const low = share < LOW && b.hp > 0 && !this.ending ? 1 : 0;
    this.low += (low - this.low) * (1 - Math.exp(-realDt * 3));
    if (this.hush > 0) this.hush -= realDt;
    for (let i = 0; i < 4; i++) {
      const goal = dying ? (this.ending.t > 0.3 + 0.3 * i ? 0 : 1) : this.hush > 0 ? (this.hush < (3 - i) * 0.22 + 0.22 ? 1 : 0) : 1;
      this.lamps[i] += (goal - this.lamps[i]) * (1 - Math.exp(-realDt * 11));
      const shake = this.low > 0.05 ? 1 - this.low * (0.5 * Math.max(0, Math.sin(t * 17 + i * 5) * Math.sin(t * 7.3 + i)) + 0.12) : 1, a = i * Math.PI / 2 - 0.42, k = this.lamps[i] * shake * (1 - this.veil * 0.8);
      const x = b.x + 2.4 * Math.sin(a), z = b.z + 2.4 * Math.cos(a), warm = this.ending?.kind === 'win' && this.ending.t > 1.2 ? 1.7 : 1;
      if (k > 0.03) { fx.glow(x, 1.6, z, 0.62 * k * warm, 0xffa850, 0.75); fx.glow(x, 1.6, z, 0.15 * k, 0xfff0c8, 1); }
    }
    this.ambient.smoke = 1 + 0.5 * this.low;
    const edge = this.stage.post?.edge;
    if (edge) {
      const goal = dying ? 0.34 * clamp(this.ending.t / 0.9) : 0.22 * this.low * (0.62 + 0.38 * Math.sin(t * TAU * 0.8));
      this.edge = dying || this.low > 0.01 ? goal : 0;
      edge.set(0.35, 0.10, 0.08, this.edge * (this.calm ? 0.6 : 1));
    }
  }

  // ---- E8 끝 ----
  end(kind, s, quiet = false) {
    if (this.ending) return;
    const win = kind === 'win', last = win && this.stage5 === 5, total = win ? (last ? WIN_LAST : WIN) : LOSS, b = s.barn;
    this.ending = { kind, t: quiet ? total : 0, total };
    this.village.quiet = true;
    this.guide = false;
    if (quiet) { if (last) this.ambient.air.snow = 1; return; }
    this.tells.length = 0;
    if (win) {
      this.director.ask({ grade: 4, key: 'win', ms: total * 1000, camera: { x: b.x, z: b.z + 0.6, zoom: 0.86, raise: 0.16, in: 900, hold: total * 1000, stay: true, force: false }, slow: { stop: 100, to: 0.35, hold: 500, back: 300, long: true },
        text: { title: last ? '겨울이 와도 된다' : '지켰다', line: '', tone: 'win', kind: 'win', at: 1600, ms: (total - 1.6) * 1000 + 600, buzz: [40, 60, 90] } });
      const list = [...s.towers].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z));
      list.forEach((t, i) => this.after(0.6 + 0.08 * i, () => { this.village.settle(t.id); }));
      this.after(1.2, () => { this.fx.ring(b.x, b.z, 5, 0xffcf8a, 0.9, 0.95); if (this.stage5 === 5) this.ambient.air.blaze = 1; });
      return;
    }
    const at = s.loss?.at ?? this.last ?? b, mid = { x: b.x + Math.max(-1.6, Math.min(1.6, (at.x - b.x) * 0.15)), z: b.z + Math.max(-2.4, Math.min(1.2, (at.z - b.z) * 0.15)) };
    const near = { ...mid, zoom: 0.82, raise: 0.12 };
    this.thieves = s.enemies.filter(e => e.home || e.sack > 0);
    this.director.ask({ grade: 4, key: 'loss', ms: total * 1000, camera: { shots: [{ ...near, ms: 250 }, { ...near, ms: 1050 }, { ...mid, zoom: 0.94, raise: 0.16, ms: 6e5 }], force: true, glide: 1000 }, slow: { to: 0.2, hold: 900, back: 500, long: true }, dim: { to: 0.2, in: 500, stay: true },
      text: { title: '곳간이 비었다', line: s.loss?.line ?? '', tone: 'loss', kind: 'loss', at: 900, ms: 3000, buzz: [120] } });
  }
  finale(s, realDt) {
    const w = this.ending;
    if (!w) return;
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
    this.sets.update(s, dt, t, this.ending?.kind === 'win' ? Math.max(0, this.ending.t - 1.2) : -1);
    this.drawTells(s, dt);
    this.bosses(s, dt);
    this.traits(s);
    this.thieving(s);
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
    // 1판의 첫 손: 앞의 세 터가 번갈아 빛난다.
    if (this.guide) {
      if (s.towers.length >= 2) this.guide = false;
      else {
        // (첫 세 터가 화면 밖이면 대장에게 가까운 셋이다.)
        const near = p => this.camera.project(p.x, 0.5, p.z).onScreen, three = s.plots.slice(0, 3).some(near) ? s.plots.slice(0, 3) : [...s.plots].filter(p => p.open).sort((p, q) => Math.hypot(p.x - s.hero.x, p.z - s.hero.z) - Math.hypot(q.x - s.hero.x, q.z - s.hero.z)).slice(0, 3);
        const open = three.filter(p => p.towerId == null), p = open[Math.floor(t / 0.9) % Math.max(1, open.length)], k = Math.sin(Math.PI * ((t / 0.9) % 1));
        if (p) { const y = (p.high ? 1.15 : 0) + 0.07; fx.mark(p.x, y, p.z, 1.3 + 0.12 * k, BRASS, 0.85 * k, 0.88); fx.glow(p.x, y + 0.2, p.z, 1.2 * k, BRASS, 0.4); }
      }
    }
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
