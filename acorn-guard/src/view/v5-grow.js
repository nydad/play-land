// 5.1.0 쑥쑥의 그림 (docs/V5-GROWTH.md §4, §7.4, §7.7). siege.js가 하나 두고 v5 판에서만 부른다.
//   event(e, s)          이 사건을 여기서 그렸으면 true
//   before(s, ...)       카메라를 놓기 전에: 떼를 보고 물러나는 눈
//   update(s, dt, real)  짐승과 초소를 그린 뒤에: 굴의 흙먼지, 불자리, 덧댄 것, 전적
// 새 층은 없다. fx의 고리, 빛, 연기, 불, 널(plank), 조각을 쓴다. 글은 화면(ui)이 같은 사건으로 띄운다: 여기는 한 마디도 안 한다.
// 줄이기 설정(calm): 느려짐과 흔들림이 없고(director, feel) 튀는 것이 반이다.
import { place } from './instances.js';
import { CrowdEye, SMALL } from './crowd.js';
import { secretGroup } from '../art/v5-secrets.js';
import { HUE } from '../art/evolved-kit.js';
import { V5_GROW } from '../data/v5/grow.js';
import { V5_FORMS } from '../data/v5/towers.js';

const BRASS = 0xffcf6e, BLUE = 0x7fc4e8, EMBER = 0xff6a3c, IVORY = 0xf4e8cd, DUST = 0xc2a27c, HONEY = 0xf0a52a, SPORE = 0x9fbf4e;
const TAU = Math.PI * 2, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, hue = {};
for (const [k, v] of Object.entries(HUE)) hue[k] = parseInt(v.slice(1), 16);
// 떼가 나올 굴: 북 둘은 소리와 같은 때 (audio/v5-effects.js rushDrums), 나온 뒤로 먼지가 이는 초.
const BEATS = [0, 0.42], POUR = 7;
const PATCH = 1.4, HASTE = 4, SNAP = 0.32;
// 덧댄 돌 여덟과 그 자리.
const STONES = Array.from({ length: 8 }, (_, i) => { const a = i * TAU / 8 + 0.2; return { x: Math.sin(a), z: Math.cos(a), yaw: a, w: 0.6 + 0.12 * (i * 7 % 3), h: 0.34 + 0.09 * (i * 5 % 3) }; });

// 대장의 몸 (§1.2): 레벨마다 4%, 1.35배까지.
export const statureOf = level => Math.min(V5_GROW.hero.sizeMax, 1 + V5_GROW.hero.size * Math.max(0, (level ?? 1) - 1));

export class GrowView {
  constructor(siege) {
    this.siege = siege;
    this.eye = new CrowdEye();
    this.rushes = []; this.patches = []; this.blows = []; this.hops = []; this.alone = new Map();
    this.fitted = new Map();
    this.reset(null, 0);
  }
  get fx() { return this.siege.fx; }
  ground(x, z) { return this.siege.terrain.height(x, z); }
  reset(s, stage5) {
    this.eye.reset();
    this.rushes.length = this.patches.length = this.blows.length = this.hops.length = 0;
    this.alone.clear();
    this.fitted.clear();
    this.haste = this.stepT = this.dustT = this.clock = 0;
    this.level = s?.hero?.level ?? 1;
    this.size = this.from = statureOf(this.level);
    this.pop = Infinity;
    const { camera, village } = this.siege, on = stage5 > 0;
    camera.crowd = on ? this.eye : null; camera.stage5 = stage5;
    village.stature = 1; village.swell = 0;
    for (const t of s?.towers ?? []) this.fitted.set(t.id, { brace: t.brace ?? 0, notch: t.notch ?? 0, braceAt: -9, notchAt: -9 });
  }

  // ---- 사건 ----
  event(e, s) {
    switch (e.type) {
      case 'heroLevel': this.levelUp(e, s); return true;
      case 'draftOffer': return true;
      case 'draftTaken': this.taken(e, s); return true;
      case 'secret': this.secret(e, s); return true;
      case 'sweep': this.sweep(e); return true;
      case 'streak': this.streak(e, s); return true;
      case 'rushComing': this.coming(e, s); return true;
      case 'rushStart': this.start(e, s); return true;
      case 'debut': this.debut(e, s); return true;
      case 'braced': case 'notch': this.fit(e, s); return true;
      case 'bossCrack': this.crack(e, s); return true;
      case 'bossBurst': this.burst(e); return true;
      case 'latched': this.latched(e); return true;
      case 'streakEnd': return true;
      default: return false;
    }
  }
  dust(x, z, r, n, size = 0.55, tint = DUST, rise = 1.2) {
    // 바닥을 따라 밖으로 밀려 나가는 흙먼지. 보통 먼지 조각보다 크고 낮다.
    const fx = this.fx, y = this.ground(x, z), spin = Math.random() * TAU;
    for (let i = 0; i < n; i++) { const a = spin + i * 2.39996, v = r * (1.1 + 0.9 * Math.random()); fx.particle('dust', x + 0.25 * r * Math.cos(a), y + 0.25, z + 0.25 * r * Math.sin(a), Math.cos(a) * v, rise * (0.3 + 0.7 * Math.random()), Math.sin(a) * v, tint, size * (0.7 + 0.6 * Math.random()), 0.55 + 0.35 * Math.random(), 0.4, true); }
  }
  // 도토리 분수: 위로 솟았다가 떨어진다. 줍는 돈이 아니라 그림이다 (돈은 sim의 것).
  fountain(x, z, n, power = 1) {
    const fx = this.fx, y = this.ground(x, z), calm = fx.feel.motion < 1, spin = Math.random() * TAU;
    for (let i = 0; i < (calm ? n >> 1 : n); i++) { const a = spin + i * 2.39996, v = (0.9 + 2.4 * Math.random()) * power, up = (5 + 3.6 * Math.random()) * power; fx.particle('coin', x, y + 0.4, z, Math.cos(a) * v, up, Math.sin(a) * v, 0xffffff, 1.1 + 0.5 * Math.random(), up / 6.8, 14, true); }
  }
  levelUp(e, s) {
    const h = s.hero, x = e.x ?? h.x, z = e.z ?? h.z, y = this.ground(x, z) + 0.07, fx = this.fx, r = V5_GROW.hero.stomp.r;
    this.level = e.level; this.from = this.size; this.pop = 0;
    // 쿵: 상아 고리가 발에서 밖으로, 흙이 밀려나고 돌이 튄다. 몸이 바뀌면 하나 더 크다.
    fx.ring(x, z, r, IVORY, 0.42, 0.9, y); fx.ring(x, z, r * 0.7, DUST, 0.6, 0.6, y - 0.01);
    fx.transient('scorch', x, y - 0.03, z, 1.5, 0x4a3424, 1.6);
    this.dust(x, z, r * 0.8, e.evolved ? 16 : 11, 0.5);
    fx.burst('chip', x, y + 0.1, z, e.evolved ? 12 : 7, 0x8a6b4c, 3.2, true);
    if (e.evolved) { fx.ring(x, z, r * 1.7, BRASS, 0.55, 0.95, y); fx.transient('pillar', x, y, z, 1.3, BRASS, 0.6); fx.transient('flash', x, y + 1.2, z, 2.6, BRASS, 0.24); }
    // 13과 17레벨: 버티기에서만 닿는 마지막 두 모습. 불꽃 여섯이 발에서 별 모양으로 달려 나가고, 마지막은 도토리가 쏟아진다.
    if (e.evolved && (e.stage ?? 0) >= 5) {
      const top = e.stage >= 6;
      for (let i = 0; i < 6; i++) for (let k = 1; k < 4; k++) { const a = i * TAU / 6, q = r * 0.42 * k; this.siege.after(0.05 * k, () => { fx.transient('flash', x + q * Math.sin(a), y + 0.35, z + q * Math.cos(a), 1, top ? BRASS : EMBER, 0.2); fx.burst('star', x + q * Math.sin(a), y + 0.2, z + q * Math.cos(a), 2, top ? BRASS : 0xff9a4a, 1.8, true); }); }
      fx.ring(x, z, r * 2.3, top ? BRASS : EMBER, 0.75, 0.96, y);
      if (top) this.fountain(x, z, 16);
    }
    this.siege.feel.bump(e.evolved ? 0.5 : 0.34);
  }
  // 마지막 두 모습의 발치: 다섯째는 도는 불씨 셋, 여섯째는 금테와 도는 빛 여섯. 멀리서도 다른 대장이다.
  halo(s) {
    const h = s.hero, stage = h.stage ?? 0;
    if (stage < 5 || this.siege.village.quiet) return;
    const fx = this.fx, y = this.ground(h.x, h.z) + 0.062, t = this.clock, top = stage >= 6, n = top ? 6 : 3, r = 1.18 * this.size, tint = top ? BRASS : 0xff9a4a, pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
    fx.mark(h.x, y, h.z, r, tint, 0.62 + 0.2 * pulse, 0.93); if (top) fx.mark(h.x, y + 0.004, h.z, r * 0.88, 0xfff0a8, 0.5, 0.96);
    fx.glow(h.x, y + 0.5, h.z, r * 1.05, tint, (top ? 0.3 : 0.2) * fx.feel.flash);
    for (let i = 0; i < n; i++) { const a = t * 1.5 + i * TAU / n, v = 0.16 + 0.1 * Math.sin(t * 5 + i * 2); fx.glow(h.x + r * Math.cos(a), y + v, h.z + r * Math.sin(a), 0.26, tint, 0.9); fx.glow(h.x + r * Math.cos(a), y + v, h.z + r * Math.sin(a), 0.1, 0xfff4cf, 1); }
  }
  taken(e, s) {
    const h = s.hero, y = this.ground(h.x, h.z) + 0.07, fx = this.fx;
    fx.transient('pillar', h.x, y, h.z, 0.9, BRASS, 0.5); fx.ring(h.x, h.z, 1.9, BRASS, 0.4, 0.9, y);
    if (e.rank > 1) fx.ring(h.x, h.z, 2.7, BRASS, 0.55, 0.94, y);
    fx.burst('star', h.x, y + 1.3, h.z, e.rank > 1 ? 9 : 6, BRASS, 2.2, true);
  }
  streak(e, s) {
    const h = s.hero, y = this.ground(h.x, h.z) + 0.07, fx = this.fx;
    fx.ring(h.x, h.z, 1.6 + 0.4 * e.step, e.step > 2 ? EMBER : BRASS, 0.4, 0.9, y);
    fx.burst('star', h.x, y + 0.9, h.z, 3 + 2 * e.step, e.step > 2 ? 0xff9a4a : BRASS, 2.4, true);
    if (e.acorns > 0) this.fountain(h.x, h.z, 6, 0.75);
  }

  // ---- 비법 여섯 갈래 ----
  secret(e, s) {
    const fx = this.fx, { x, z } = e, y = this.ground(x, z), r = e.r > 0 ? e.r : 1.4, many = Math.min(6, e.hits ?? 1), group = secretGroup(e.id);
    // 5.2.0 책의 다섯 권과 끈끈한 덫. 구름과 탄 자국은 땅에 남는다 (spots).
    if (e.id === 'spores') {
      fx.ring(x, z, r * 1.1, SPORE, 0.4, 0.8, y + 0.07);
      for (let i = 0; i < 9; i++) { const a = i * 2.39996, v = r * (0.4 + 0.7 * Math.random()); fx.particle('smoke', x + 0.3 * Math.cos(a), y + 0.4, z + 0.3 * Math.sin(a), Math.cos(a) * v, 0.7 + 1.3 * Math.random(), Math.sin(a) * v, i % 3 ? SPORE : 0xe2ef9e, 0.4 + 0.24 * Math.random(), 0.7 + 0.3 * Math.random(), -0.5, true); }
      return;
    }
    if (e.id === 'afterglow') { fx.transient('flash', x, y + 0.5, z, r * 1.1, 0xffe08a, 0.12); fx.burst('star', x, y + 0.2, z, 4, 0xffc26a, 1.8); return; }
    if (e.id === 'backroll') {
      // 끝에 부딪혀 돌아선다: 먼지가 앞으로 쏠리고 널이 튄다.
      fx.ring(x, z, 2.5, EMBER, 0.42, 0.88, y + 0.07); fx.transient('impact', x, y + 0.8, z, 2, 0xffdf94, 0.18); this.dust(x, z, 1.7, 12, 0.55); fx.burst('plank', x, y + 0.5, z, 6, 0x8a5c3c, 3.2, true); this.siege.feel.bump(0.24);
      return;
    }
    if (e.id === 'lone') { const t = s.towers.find(q => Math.hypot(q.x - x, q.z - z) < 0.5), top = t ? this.siege.top(t) : y; fx.ring(x, z, 2.7, IVORY, 0.7, 0.95, top + 0.01); this.alone.set(t?.id ?? 0, this.clock); return; }
    if (e.id === 'markshare') {
      // 표식이 옆으로 튄다: 찍힌 놈에서 옆의 놈들로 점이 뛰고 머리 위에 고리가 선다.
      const list = this.siege.enemies.standing(x, z, (e.r || 3) + 0.4).map(o => ({ o, d: Math.hypot(o.x - x, o.z - z) })).filter(o => o.d > 0.3).sort((p, q) => p.d - q.d).slice(0, Math.min(4, e.hits ?? 2));
      fx.ring(x, z, 0.9, EMBER, 0.28, 0.8, y + 0.08);
      for (const { o, d } of list) { if (this.hops.length > 24) break; this.hops.push({ x, z, id: o.id, tx: o.x, tz: o.z, life: 0.16 + 0.04 * d, age: 0 }); }
      return;
    }
    if (e.id === 'trapjam') fx.burst('chip', x, y + 0.2, z, 5, 0xcfe0b0, 2.6, true);
    if (group === 'burst') {
      const sky = e.id === 'birdfall', zap = e.id === 'static';
      fx.transient('impact', x, y + 1.1, z, r * 1.5, 0xffdf94, 0.2); fx.ring(x, z, r * 1.25, zap ? 0xd9c2ff : 0xffb45e, 0.34, 0.84, y + 0.07);
      this.dust(x, z, r, 6 + many, 0.5, DUST, 2.6); fx.burst(sky ? 'feather' : 'chip', x, y + 0.4, z, 6 + many, sky ? 0x2b2a30 : zap ? 0xcbb0ff : 0xb97a45, 3, true);
    } else if (group === 'steam') {
      fx.ring(x, z, r * 1.2, 0xe9f6f7, 0.4, 0.7, y + 0.07);
      for (let i = 0; i < 9; i++) { const a = i * 2.39996, v = r * (0.5 + 0.8 * Math.random()); fx.particle('smoke', x + 0.4 * Math.cos(a), y + 0.4, z + 0.4 * Math.sin(a), Math.cos(a) * v, 2 + 2.2 * Math.random(), Math.sin(a) * v, 0xf2fbfb, 0.42 + 0.25 * Math.random(), 0.55 + 0.3 * Math.random(), -0.6, true); }
      fx.burst('drop', x, y + 0.6, z, 6, 0xc5ecf5, 3, true);
    } else if (group === 'shards') {
      fx.ring(x, z, r * 1.1, 0xcfefff, 0.3, 0.86, y + 0.07); fx.transient('flash', x, y + 0.7, z, r * 0.8, 0xbfe6ff, 0.12);
      for (let i = 0; i < 10 + many; i++) { const a = i * 2.39996, v = r * (1.6 + 1.6 * Math.random()); fx.particle('chip', x, y + 0.5, z, Math.cos(a) * v, 2.4 + 3.4 * Math.random(), Math.sin(a) * v, i % 3 ? 0xa7dcf2 : 0xf1fcff, 0.17 + 0.15 * Math.random(), 0.45 + 0.25 * Math.random(), 12, true); }
    } else if (group === 'honey') {
      // 발자국 하나는 작은 방울 몇 개뿐이다: 뛰는 내내 난다.
      if (e.id === 'sticky' && !e.hits) { fx.burst('drop', x, y + 0.12, z, 3, HONEY, 1.2); return; }
      fx.ring(x, z, r * 1.05, HONEY, 0.4, 0.88, y + 0.07); for (let i = 0; i < 9 + many; i++) { const a = i * 2.39996, v = r * (0.8 + 1.2 * Math.random()); fx.particle('drop', x, y + 0.3, z, Math.cos(a) * v, 2.4 + 2.4 * Math.random(), Math.sin(a) * v, i % 3 ? HONEY : 0xffd27a, 0.12 + 0.1 * Math.random(), 0.6, 10, true); }
    } else if (group === 'fire') {
      if (e.id === 'fuel') { const h = s.hero, top = this.ground(h.x, h.z); this.lick(h.x, h.z, 0.7, 0.7); fx.transient('flash', h.x, top + 1.1, h.z, 1.6, EMBER, 0.25); fx.burst('star', h.x, top + 1, h.z, 7, 0xffa24a, 2.2, true); fx.burst('plank', x, y + 0.4, z, 4, 0x8a5c3c, 2.6, true); return; }
      this.lick(x, z, r); fx.ring(x, z, r, EMBER, 0.35, 0.86, y + 0.07); fx.burst('star', x, y + 0.3, z, 4, 0xffa24a, 1.8);
    } else this.light(e, s);
  }
  // 문 빗장: 첫 자루를 문이 붙들었다.
  latched(e) {
    const y = this.ground(e.x, e.z), fx = this.fx;
    fx.ring(e.x, e.z, 1.7, BRASS, 0.4, 0.86, y + 0.07); fx.transient('impact', e.x, y + 0.9, e.z, 1.7, 0xffdf94, 0.18);
    fx.burst('chip', e.x, y + 0.7, e.z, 7, 0xc79a4c, 2.6, true); this.dust(e.x, e.z, 1, 5, 0.35);
  }
  // 땅에 남는 것 (s.grow.spots): 느리게 도는 풀빛 구름과, 식어 가는 탄 자국. 새 층은 없다.
  spots(s) {
    const list = s.grow?.spots, fx = this.fx, t = this.clock;
    if (!list?.length) return;
    const thin = fx.economy || list.length > 8;
    for (const q of list) {
      const y = this.ground(q.x, q.z), k = Math.min(1, (q.dur - q.t) / 0.2, q.t / 0.45);
      if (k <= 0) continue;
      if (q.kind === 'spores') {
        fx.mark(q.x, y + 0.045, q.z, q.r, 0x5e7426, 0.34 * k, 0); fx.mark(q.x, y + 0.05, q.z, q.r, SPORE, 0.5 * k, 0.93);
        for (let i = 0, n = thin ? 3 : 5; i < n; i++) { const a = i * TAU / n + t * 0.5 + q.id, d = q.r * (0.34 + 0.24 * Math.sin(t * 0.9 + i * 2.1)); fx.cloud(q.x + d * Math.cos(a), y + 0.4 + 0.14 * Math.sin(t * 1.4 + i), q.z + d * Math.sin(a), q.r * 0.5, i % 2 ? SPORE : 0xc3d56a, 0.34 * k); }
      } else {
        const heat = Math.min(1, q.t / q.dur);
        fx.mark(q.x, y + 0.04, q.z, q.r, 0x1c0f0a, 0.6 * k, 0); fx.mark(q.x, y + 0.046, q.z, q.r * (0.62 + 0.05 * Math.sin(t * 7 + q.id)), 0xff8a2e, (0.25 + 0.45 * heat) * k, 0.55);
        fx.glow(q.x, y + 0.2, q.z, q.r * 0.7 * k, 0xff7a2a, 0.42 * heat * fx.feel.flash);
        for (let i = 0, n = thin ? 1 : 3; i < n; i++) { const a = q.id + i * 2.39996, d = q.r * 0.5; fx.flame(q.x + d * Math.cos(a), y + 0.02, q.z + d * Math.sin(a), 0.15, (0.4 + 0.2 * Math.sin(t * 12 + i * 2 + q.id)) * k * heat); }
      }
    }
  }
  // 표식의 뜀과 외딴 초소의 깃.
  leaps(s, dt) {
    const fx = this.fx;
    let n = 0;
    for (const h of this.hops) {
      h.age += dt;
      const o = this.siege.enemies.find(h.id); if (o) { h.tx = o.x; h.tz = o.z; }
      const u = Math.min(1, h.age / h.life), y = this.ground(h.tx, h.tz);
      if (u >= 1) { fx.ring(h.tx, h.tz, 0.75, EMBER, 0.3, 0.78, y + 0.09); fx.burst('star', h.tx, y + 1, h.tz, 2, 0xff9a6a, 1.4); continue; }
      this.hops[n++] = h;
      fx.glow(h.x + (h.tx - h.x) * u, y + 0.7 + 1.1 * Math.sin(Math.PI * u), h.z + (h.tz - h.z) * u, 0.34, 0xff7a4a, 1);
    }
    this.hops.length = n;
    for (const [id, at] of this.alone) {
      const t = s.towers.find(q => q.id === id), left = 2.6 - (this.clock - at);
      if (!t || left <= 0) { this.alone.delete(id); continue; }
      const y = this.siege.top(t), k = Math.min(1, left / 0.5), v = (this.clock * 0.8 + id * 0.3) % 1;
      fx.mark(t.x, y + 0.012, t.z, 1.55, IVORY, 0.55 * k, 0.94);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + this.clock * 0.5; fx.glow(t.x + 1.55 * Math.cos(a), y + 0.15 + 0.9 * v, t.z + 1.55 * Math.sin(a), 0.16 * (1 - v), 0xfff0c8, k); }
    }
  }
  lick(x, z, r, life = PATCH) {
    const old = this.patches.find(p => Math.hypot(p.x - x, p.z - z) < 0.7);
    if (old) { old.age = Math.min(old.age, 0.25); old.r = Math.max(old.r, r); return; }
    if (this.patches.length >= 6) this.patches.shift();
    this.patches.push({ x, z, r, life, age: 0 });
  }
  // 빛은 이음을 달린다: 이어쏘기는 쏜 초소에서 이은 초소로, 신바람은 모든 이음에서.
  light(e, s) {
    const fx = this.fx, { links } = this.siege, map = this.siege.terrain.map, rows = s.map?.links ?? map.links ?? [];
    if (e.id === 'momentum') {
      this.haste = HASTE;
      for (const [a, b] of rows) if (s.towers.some(t => t.plotId === a) && s.towers.some(t => t.plotId === b)) links.pulse?.(a, b, true, true);
      for (const t of s.towers) { const y = this.siege.top(t); this.siege.after(0.03 * Math.hypot(t.x - s.hero.x, t.z - s.hero.z), () => { fx.ring(t.x, t.z, 2, BRASS, 0.4, 0.86, y); fx.burst('star', t.x, y + 1.6, t.z, 3, BRASS, 1.8, true); }); }
      return;
    }
    let to = null, near = 2.2;
    for (const t of s.towers) { const d = t.id === e.to ? -1 : Math.hypot(t.x - e.x, t.z - e.z); if (d < near) { near = d; to = t; } }
    if (!to) { fx.burst('star', e.x, this.ground(e.x, e.z) + 1, e.z, 5, BRASS, 2, true); return; }
    const y = this.siege.top(to), from = e.id === 'relay' && (s.towers.find(t => t.id === e.from) ?? s.towers.filter(t => t !== to && rows.some(([a, b]) => (a === to.plotId && b === t.plotId) || (b === to.plotId && a === t.plotId))).sort((a, b) => (a.fireT ?? 9) - (b.fireT ?? 9))[0]);
    if (from) links.pulse?.(to.plotId, from.plotId, true, true);
    this.siege.after(from && !this.siege.calm ? 0.28 : 0, () => { fx.ring(to.x, to.z, 1.7, BLUE, 0.26, 0.86, y); fx.transient('flash', to.x, y + 1.7, to.z, 1.1, 0xbfe6ff, 0.12); });
  }

  // ---- 싹쓸이 ----
  sweep(e) {
    const { x, z, tier } = e, fx = this.fx, y = this.ground(x, z) + 0.07, r = 2.2 + 0.42 * Math.sqrt(e.count ?? 8), { siege } = this;
    // 고리는 단마다 하나다: 흙, 상아, 놋쇠.
    if (tier < 2) fx.ring(x, z, r, DUST, 0.5, 0.72, y);
    this.dust(x, z, r * 0.7, [0, 7, 13, 18][tier], 0.45 + 0.1 * tier);
    if (tier < 2) return;
    // 화면이 이 자리에 글을 쓴다: 떼의 숫자는 비켜 준다.
    siege.numbers?.hush(x, z, 4.5, tier === 3 ? 1.1 : 0.8);
    if (tier === 2) fx.ring(x, z, r * 1.35, IVORY, 0.42, 0.9, y + 0.01);
    fx.burst('chip', x, y + 0.2, z, 8 + 4 * tier, 0x8a6b4c, 3.4, true);
    siege.feel.bump(tier === 2 ? 0.26 : 0.5);
    if (tier < 3) return;
    // 셋째만 느려진다: 0.3초.
    fx.transient('impact', x, y + 0.9, z, r * 0.9, 0xffdf94, 0.2); fx.ring(x, z, r * 2, BRASS, 0.6, 0.95, y + 0.02);
    this.fountain(x, z, 20);
    siege.director.ask({ grade: 2, key: 'sweep', ms: 600, slow: { stop: 45, to: 0.35, hold: 170, back: 90 } });
  }

  // ---- 몰려온다 ----
  mouth(path) { const p = this.siege.terrain.routes.get(path)?.points; return p ? { x: p[0][0], z: p[0][1], yaw: Math.atan2(p[1][0] - p[0][0], p[1][1] - p[0][1]) } : null; }
  coming(e) {
    const m = this.mouth(e.path);
    if (m) this.rushes.push({ ...m, path: e.path, count: e.count ?? 70, wait: Math.max(0.5, e.in ?? V5_GROW.rush.warn), age: 0, open: false, carry: 0 });
  }
  start(e) {
    let q = this.rushes.find(r => r.path === e.path && !r.open);
    if (!q) { const m = this.mouth(e.path); if (!m) return; this.rushes.push(q = { ...m, path: e.path, count: e.count ?? 70, wait: 0, carry: 0 }); }
    q.open = true; q.age = 0;
    const y = this.ground(q.x, q.z) + 0.07;
    this.fx.ring(q.x, q.z, 4.6, DUST, 0.6, 0.7, y); this.fx.ring(q.x, q.z, 6.5, EMBER, 0.5, 0.95, y + 0.01);
    this.dust(q.x, q.z, 2.6, 18, 0.8); this.fx.burst('chip', q.x, y + 0.5, q.z, 14, 0x5d4635, 4, true);
    this.siege.feel.bump(0.42);
  }
  pour(s, dt) {
    let n = 0;
    for (const q of this.rushes) {
      const was = q.age; q.age += dt;
      const fx = this.fx, y = this.ground(q.x, q.z), k = clamp(q.age / (q.wait || 1));
      if (!q.open && q.age > q.wait + 1.5) continue; // 나오지 않은 떼는 걷는다
      if (q.open && q.age > POUR) continue;
      this.rushes[n++] = q;
      if (!q.open) {
        for (const at of BEATS) if ((was < at || (!was && !at)) && q.age >= at) { fx.ring(q.x, q.z, 3.4 + 2 * at, EMBER, 0.5, 0.9, y + 0.07); this.dust(q.x, q.z, 1.5, 6, 0.5); this.siege.feel.bump(0.16 + 0.2 * at); }
        this.siege.closing(q.x, q.z, 2.7, k, 0.7 + 0.3 * Math.sin(q.age * (7 + 9 * k)));
      }
      // 나오기 앞에는 점점 짙어지고, 나온 뒤에는 옅어진다.
      q.carry += dt * (q.open ? 26 * (1 - q.age / POUR) : 8 + 26 * k) * fx.feel.motion;
      for (; q.carry >= 1; q.carry--) {
        const a = Math.random() * TAU, r = 0.9 * Math.random(), v = q.open ? 1.6 : 0.5, sx = Math.sin(q.yaw), sz = Math.cos(q.yaw), side = (Math.random() - 0.5) * 2.4, ahead = (q.open ? 1.8 : 2.4 * k) * Math.random();
        fx.particle('dust', q.x + r * Math.cos(a) + sx * ahead + sz * side * 0.5, y + 0.2 + 0.4 * Math.random(), q.z + r * Math.sin(a) + sz * ahead - sx * side * 0.5, sx * v + sz * side * 0.4, 0.5 + 0.9 * Math.random(), sz * v - sx * side * 0.4, 0xb89a76, 0.36 + (q.open ? 0.34 : 0.3 * k), 0.7 + 0.4 * Math.random(), -0.2);
        if (Math.random() < 0.2) fx.burst('chip', q.x, y + 0.4, q.z, 1, 0x6e5440, 2.4);
      }
    }
    this.rushes.length = n;
    // 떼가 밟는 길에서 흙이 인다.
    if ((this.dustT += dt) > 0.09 && s.enemies.length > V5_GROW.view.crowd) {
      this.dustT = 0;
      for (let i = 0; i < 2; i++) { const e = s.enemies[Math.floor(Math.random() * s.enemies.length)]; if (SMALL.has(e.type) && !e.flying) this.fx.particle('dust', e.x + (Math.random() - 0.5) * 2, this.ground(e.x, e.z) + 0.12, e.z + (Math.random() - 0.5), -0.5 * Math.sin(e.yaw), 0.4, -0.5 * Math.cos(e.yaw), DUST, 0.3, 0.7, -0.2); }
    }
  }

  // ---- 완성형의 첫 한 방 ----
  // 이제 진짜로 때린다: 몸을 웅크렸던 초소가 떼 한가운데에 제 모양으로 크게 한 번.
  debut(e, s) {
    const t = s.towers.find(q => q.id === e.towerId), fx = this.fx, { siege } = this;
    siege.demos = siege.demos.filter(d => d.id !== e.towerId);
    if (!t) return;
    // sim의 한 방은 초소에서 사거리 끝까지 간다: 고리가 달려가며 놈들을 밖으로 날리고, 떼가 뭉친 두세 곳에 제 모양이 떨어진다.
    const r = Math.max(2.4, e.r || t.range || 5), y = this.siege.top(t), foot = this.ground(t.x, t.z) + 0.08, top = y + 2.6, family = V5_FORMS[e.form ?? t.form]?.family ?? t.type, tint = SHOT[family] ?? BRASS;
    // 사거리 안이 비었으면 들판에서 제일 뭉친 곳으로 날아간다 (e.far): 고리는 거기서 번지고, 초소는 쏘아 올린다.
    const at = e.far ? { x: e.x, z: e.z } : t, low = e.far ? this.ground(at.x, at.z) + 0.08 : foot;
    fx.transient('flash', t.x, top, t.z, 3, tint, 0.22); fx.transient('impact', t.x, top, t.z, 2.6, tint, 0.2); fx.ring(t.x, t.z, 2.4, tint, 0.3, 0.86, y);
    if (e.far) { fx.transient('pillar', t.x, y, t.z, 1.2, tint, 0.45); fx.transient('impact', at.x, low + 1.4, at.z, 4, tint, 0.24); }
    this.blows.push({ x: at.x, z: at.z, r, y: low, age: 0, step: 0 }); fx.ring(at.x, at.z, r, tint, 0.5, 0.95, low);
    siege.enemies.burst(at.x, at.z, r); if (e.count > 0) siege.numbers?.hush(at.x, at.z, r, 1.2);
    for (const [i, m] of masses(siege.enemies.standing(at.x, at.z, r), 3).entries()) siege.after(0.05 + 0.09 * i, () => {
      const g = this.ground(m.x, m.z);
      siege.demo({ id: t.id, family, form: t.form, x: m.x, z: m.z }, s);
      fx.transient('impact', m.x, g + 1.2, m.z, i ? 2.4 : 3.2, 0xffdf94, 0.24); fx.transient('scorch', m.x, g + 0.03, m.z, 1.9, 0x4a3022, 2.6);
      this.dust(m.x, m.z, 2, i ? 7 : 12, 0.6); fx.burst('chip', m.x, g + 0.4, m.z, i ? 6 : 10, 0x8a6b4c, 4.4, true);
    });
    siege.feel.bump(0.62);
  }

  // ---- 덧대기와 전적 ----
  fit(e, s) {
    const t = s.towers.find(q => q.id === e.towerId), fx = this.fx;
    if (!t) return;
    const f = this.fitted.get(t.id) ?? { brace: 0, notch: 0, braceAt: -9, notchAt: -9 }, y = this.siege.top(t);
    if (e.type === 'braced') { f.brace = e.step; f.braceAt = this.clock; this.siege.village.pops.set(t.id, this.siege.village.lastTime); fx.ring(t.x, t.z, 2, BRASS, 0.36, 0.86, y); this.dust(t.x, t.z, 1.4, 7, 0.4); this.siege.feel.bump(0.16); }
    else { f.notch = e.step; f.notchAt = this.clock; fx.ring(t.x, t.z, 1.7, IVORY, 0.4, 0.9, y); fx.burst('star', t.x, y + 1.4, t.z, 3 + 2 * e.step, BRASS, 1.8, true); }
    this.fitted.set(t.id, f);
  }
  // 덧댄 것: 받침돌, 깃발, 등불. 전적: 띠, 작은 깃발, 금테. 모두 널(plank) 층의 상자다. 모형이 바뀌어도 그대로 따라간다.
  pieces(s) {
    const { plank, confetti } = this.fx.pieces, t0 = this.clock, wave = this.fx.feel.motion;
    for (const t of s.towers) {
      const brace = t.brace ?? 0, notch = t.notch ?? 0;
      if (!brace && !notch) continue;
      const f = this.fitted.get(t.id), rec = this.siege.village.towers.get(t.id), y = rec?.lift ?? this.ground(t.x, t.z), foot = rec ? footOf(rec) : 0.95, tint = hue[t.type] ?? 0xb98d45;
      const drop = (step, at, last) => { if (!f || step !== last) return 0; const u = clamp((t0 - at) / SNAP); return 1.6 * (1 - u) ** 2; };
      if (brace > 0) {
        const up = drop(1, f?.braceAt, brace);
        for (let i = 0; i < 8; i++) { const q = STONES[i], r = foot + 0.16; plank.add(place(t.x + q.x * r, y + q.h * 0.5 + up * (1 + 0.1 * i), t.z + q.z * r, q.w, q.h, 0.42, q.yaw, 0, 0), i % 3 === 0 ? 0xb9b1a2 : i % 3 === 1 ? 0x97928b : 0x827d78); }
      }
      if (brace > 1) this.flag(t.x + (foot + 0.12), y + drop(2, f?.braceAt, brace), t.z - 0.62, 2.5, 0.92, tint, t.id, wave);
      if (brace > 2) {
        const up = drop(3, f?.braceAt, brace), x = t.x - (foot + 0.12), z = t.z + 0.45, glow = 0.9 + 0.1 * Math.sin(t0 * 5 + t.id);
        plank.add(place(x, y + 0.6 + up, z, 0.11, 1.2, 0.11), 0x6b5140); plank.add(place(x, y + 1.24 + up, z, 0.36, 0.07, 0.36), 0x7a6350);
        confetti.add(place(x, y + 1.42 + up, z, 0.2, 0.28, 0.2), 0xffc56a); plank.add(place(x, y + 1.6 + up, z, 0.32, 0.09, 0.32), 0xc79a4c);
        this.fx.glow(x, y + 1.42 + up, z, 0.85 * glow, 0xffa850, 0.8);
      }
      if (notch > 0) {
        // 띠: 발치를 두르는 가는 천. 금테가 되면 놋쇠로 바뀌고 땅에도 금줄이 선다.
        const gold = notch > 2, r = foot + 0.05, n = 12, high = brace ? 0.66 : 0.44, pop = 1 + 0.25 * drop(notch, f?.notchAt, notch);
        for (let i = 0; i < n; i++) { const a = i * TAU / n; plank.add(place(t.x + Math.sin(a) * r * pop, y + high, t.z + Math.cos(a) * r * pop, TAU * r / n * 1.04, gold ? 0.24 : 0.18, 0.07, a), gold ? 0xf0bd4e : i % 2 ? 0xe9dcc0 : 0xb5473c); }
        if (gold) { this.fx.mark(t.x, y + 0.055, t.z, foot + 0.42, 0x3a2612, 0.55, 0.86); this.fx.mark(t.x, y + 0.058, t.z, foot + 0.38, BRASS, 0.9, 0.93); }
        if (notch > 1) this.flag(t.x - 0.5, y + drop(2, f?.notchAt, notch), t.z + foot + 0.1, 1.5, 0.62, gold ? 0xf0bd4e : 0xb5473c, t.id + 3, wave);
      }
    }
  }
  flag(x, y, z, high, wide, tint, seed, wave) {
    const { plank } = this.fx.pieces, cuts = 4, step = wide / cuts, tall = wide * 0.62, swing = i => 0.16 * i / cuts * wide * Math.sin(this.clock * 5 + seed - i * 1.1) * wave;
    plank.add(place(x, y + high / 2, z, 0.045 + 0.02 * wide, high, 0.045 + 0.02 * wide), 0x6b5140);
    plank.add(place(x, y + high + 0.03, z, 0.1, 0.08, 0.1), 0xc79a4c);
    for (let i = 0; i < cuts; i++) { const a = swing(i), b = swing(i + 1); plank.add(place(x + (i + 0.5) * step, y + high - tall * 0.55 - 0.02 * i, z + (a + b) / 2, step * 1.08, tall * (1 - 0.1 * i), 0.03, -Math.atan2(b - a, step)), i % 2 ? shade(tint) : tint); }
  }

  // ---- 보스 ----
  crack(e, s) {
    const { siege, fx } = this, at = siege.where(e.id) ?? e;
    if (!Number.isFinite(at.x)) return;
    const y = this.ground(at.x, at.z), body = siege.enemies.find(e.id), high = body ? siege.enemies.headHeight(body) : 2;
    fx.transient('impact', at.x, y + high * 0.6, at.z, 3.2, 0xffdf94, 0.22); fx.ring(at.x, at.z, 3.6, BRASS, 0.55, 0.9, y + 0.08); fx.ring(at.x, at.z, 5.4, IVORY, 0.65, 0.95, y + 0.07);
    for (let i = 0; i < 16; i++) { const a = i * 2.39996, v = 2.4 + 2.6 * Math.random(); fx.particle('plank', at.x, y + high * 0.65, at.z, Math.cos(a) * v, 2.5 + 3 * Math.random(), Math.sin(a) * v, i % 3 ? 0x5a4334 : 0xe3cfa4, 0.3 + 0.25 * Math.random(), 0.8, 11, true); }
    this.dust(at.x, at.z, 2, 12, 0.6);
    siege.feel.bump(0.6);
    siege.director.ask({ grade: 2, key: 'crack' + e.id + '/' + e.left, ms: 700, slow: { stop: 70, to: 0.4, hold: 160, back: 180 } });
  }
  burst(e) {
    const { siege, fx } = this, y = this.ground(e.x, e.z) + 0.08, r = e.r || V5_GROW.boss.burst;
    siege.enemies.burst(e.x, e.z, r);
    this.blows.push({ x: e.x, z: e.z, r, y, age: 0, step: 0 });
    fx.transient('impact', e.x, y + 1.2, e.z, 4.6, 0xffdf94, 0.26); fx.ring(e.x, e.z, r, BRASS, r / 20, 0.96, y);
    this.dust(e.x, e.z, 4.4, 20, 0.85); siege.feel.bump(0.7);
    for (const at of [0.1, 0.4, 0.75]) siege.after(at, () => this.fountain(e.x, e.z, 13, 1 + at * 0.4));
  }

  // ---- 프레임 ----
  before(s, dt, realDt, thumb) { this.eye.update(s, realDt, thumb, this.siege.calm, this.rushes.find(q => !q.open || q.age < 5)); }
  update(s, dt, realDt) {
    const fx = this.fx, { village } = this.siege;
    this.clock += dt;
    // 대장의 몸: 구를 때 낮게 웅크렸다가 새 키로 튀어 오른다.
    this.pop += realDt;
    const goal = statureOf(s.hero.level ?? this.level), u = this.pop / 0.55;
    this.size = u < 1 ? this.from + (goal - this.from) * clamp(u * 2.2) : goal;
    village.stature = this.size;
    village.swell = u < 1 ? fx.feel.motion * (u < 0.22 ? -0.24 * Math.sin(Math.PI * u / 0.22) : 0.2 * Math.sin(Math.PI * (u - 0.22) / 0.78) * (1 - u)) : 0;
    this.pour(s, dt);
    // 보스가 무너진 고리가 번지는 동안 테를 따라 흙이 솟는다.
    let n = 0;
    for (const b of this.blows) {
      b.age += dt;
      const r = b.age * 22;
      if (r > b.r) continue;
      this.blows[n++] = b;
      fx.mark(b.x, b.y, b.z, Math.max(0.4, r), IVORY, 0.8 * (1 - r / b.r) + 0.15, 1 - 0.35 / Math.max(0.6, r));
      for (; b.step < r / 2.2; b.step++) for (let i = 0; i < 6; i++) { const a = b.step + i * TAU / 6, q = b.step * 2.2; fx.particle('dust', b.x + q * Math.cos(a), b.y + 0.15, b.z + q * Math.sin(a), 1.8 * Math.cos(a), 1, 1.8 * Math.sin(a), DUST, 0.5, 0.6, 0.3, true); }
    }
    this.blows.length = n;
    n = 0;
    for (const p of this.patches) {
      p.age += dt;
      if (p.age >= p.life) continue;
      this.patches[n++] = p;
      this.flames(p.x, p.z, p.r, Math.min(1, p.age / 0.12) * Math.min(1, (p.life - p.age) / 0.4), 7);
    }
    this.patches.length = n;
    this.halo(s);
    this.spots(s);
    this.leaps(s, dt);
    // 끓는 꿀: 꿀 위에 낮은 불이 오른다.
    if (s.pools?.length && s.grow?.held?.some(h => h.id === 'boil')) for (const p of s.pools) this.flames(p.x, p.z, p.r * 0.8, 0.55 * Math.min(1, (p.t ?? 1) / 0.4), p.trail ? 3 : 6, p.id ?? 0);
    if (this.haste > 0) {
      this.haste -= dt;
      const k = Math.min(1, this.haste / 0.5);
      for (const t of s.towers) { const y = this.siege.top(t), v = (this.clock * 1.4 + t.id * 0.37) % 1; fx.mark(t.x, y + 0.01, t.z, 1.35 + 0.35 * v, BRASS, 0.6 * k * (1 - v), 0.9); fx.glow(t.x + 0.8 * Math.sin(this.clock * 5 + t.id), y + 0.4 + 2.4 * v, t.z + 0.8 * Math.cos(this.clock * 5 + t.id), 0.16 * k, BRASS); }
    }
    this.primed(s);
    this.pieces(s);
  }
  // 첫 한 방을 아껴 둔 완성형: 발치에 제 색 고리가 숨을 쉬고, 빛 셋이 꼭대기로 모인다.
  primed(s) {
    const fx = this.fx;
    for (const t of s.towers) {
      if (!t.loaded || t.buildT < 1.2) continue;
      const y = this.siege.top(t), k = 0.5 + 0.5 * Math.sin(this.clock * 3.2 + t.id), tint = SHOT[t.type] ?? BRASS;
      fx.mark(t.x, y + 0.02, t.z, 1.5 + 0.14 * k, tint, 0.45 + 0.4 * k, 0.88);
      for (let i = 0; i < 3; i++) { const v = (this.clock * 0.7 + i / 3) % 1, a = this.clock * 2.2 + i * TAU / 3, r = 1.25 * (1 - v * v); fx.glow(t.x + r * Math.cos(a), y + 0.3 + 3 * v, t.z + r * Math.sin(a), 0.13 + 0.1 * v, tint); }
    }
  }
  flames(x, z, r, k, n, seed = 0) {
    const y = this.ground(x, z), t = this.clock, fx = this.fx;
    fx.mark(x, y + 0.04, z, r, 0x3a1a10, 0.5 * k, 0); fx.glow(x, y + 0.25, z, r * 0.8 * k, 0xff7a2a, 0.5 * fx.feel.flash);
    for (let i = 0; i < n; i++) { const a = seed + i * 2.39996, q = r * 0.85 * Math.sqrt((i + 0.4) / n), h = (1.05 + 0.4 * Math.sin(t * 13 + i * 2.1 + seed)) * k; if (h > 0.03) fx.flame(x + q * Math.cos(a), y + 0.02, z + q * Math.sin(a), 0.2 + 0.05 * (i % 3), h, 0xffffff, 0.1 * Math.sin(t * 9 + i), 0.12 * Math.cos(t * 7 + i), i * 1.7); }
  }
}
// 첫 한 방의 빛: 종류마다 제 색.
const SHOT = { sling: 0xffe2a8, cannon: 0xff9a4a, trap: 0xcfe0b0, fountain: 0x9fdcf0, hive: 0xffc46a, shroom: 0xcbb0ff, mirror: 0xffe08a, dandelion: 0xfff2cf, scarecrow: 0xe6c98a };
// 떼가 뭉친 자리 셋까지: 2.4m 안에 가장 많이 선 곳부터, 서로 3m 넘게 떨어져서.
export function masses(list, most, near = 2.4, apart = 3) {
  const out = [], step = Math.max(1, Math.floor(list.length / 40));
  const rows = list.filter((_, i) => i % step === 0).map(p => ({ x: p.x, z: p.z, n: list.reduce((n, q) => n + (Math.hypot(q.x - p.x, q.z - p.z) < near ? 1 : 0), 0) })).sort((a, b) => b.n - a.n);
  for (const p of rows) if (out.length < most && out.every(q => Math.hypot(q.x - p.x, q.z - p.z) > apart)) out.push(p);
  return out;
}
const shades = new Map();
function shade(c) { let v = shades.get(c); if (v === undefined) shades.set(c, v = ((c >> 16) * 0.8 << 16) | (((c >> 8 & 255) * 0.8) << 8) | (c & 255) * 0.8); return v; }
// 초소 발치의 반지름 (땅에서 0.6m까지, 보이는 크기로): 모형마다 한 번만 잰다.
function footOf(rec) {
  if (rec.foot === undefined) {
    let r = 0;
    const root = rec.rig.root, e = root.matrixWorld.elements;
    root.updateMatrixWorld(true);
    const cx = e[12], cy = e[13], cz = e[14];
    root.traverse(o => {
      const pos = o.isMesh && o.geometry.attributes.position;
      if (!pos) return;
      const m = o.matrixWorld.elements;
      for (let i = 0; i < pos.count; i += 2) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), wy = m[1] * x + m[5] * y + m[9] * z + m[13] - cy; if (wy > 0.6 || wy < 0.05) continue; r = Math.max(r, Math.hypot(m[0] * x + m[4] * y + m[8] * z + m[12] - cx, m[2] * x + m[6] * y + m[10] * z + m[14] - cz)); }
    });
    rec.foot = Math.min(1.3, Math.max(0.7, r || 0.95));
  }
  return rec.foot;
}
