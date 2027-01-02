// 6.0.0 길막, 꿀범벅, 문 앞 3초, seen (data/v6/hands.js HANDS; owner: HANDS; docs/V6.md section 14). It reads source.hold, source.potAim() and the bodies'
// `gnaw`, and draws through the layers that exist (marks, particles, the numbers' glyphs): no draw call of its own.
//   길막    he digs in (village.brace, art/hero.js), the front rows shove and hop, a dial over his head empties beside the count; he steps away and the whole queue
//           goes over like a row of skittles, front to back; or they bowl him over.
//   꿀범벅  while the pot is ready: a dashed ring where it would fall and how many stand in it; full of honey from 20 up.
//   문 앞   whoever gnaws jerks at the door and the chips fly; one dial over the door says how long until the nearest bite; a save is counted.
import { HANDS_TEXT } from '../data/text.js';
import { v6Of } from '../data/v6/index.js';
import { spentSoon } from './danger.js';

export const HANDS_LOOK = Object.freeze({
  cream: 0xfff0b8, warn: 0xff8a5c, edge: 0x3b2412, honey: 0xf7b733, honeyEdge: 0xc97a12, green: 0xa5f0b5,
  show: 3,          // bodies held before the dial and the count come up
  last: 0.25,       // stepping away with less than this left is the big topple (spentSoon says when the dial turns)
  domino: 0.011, dominoMost: 0.5,   // s between two bodies going over, and for the whole queue
  count: 5, full: 20, splash: 40,   // a pot's ring: says its number, fills with honey, stops the picture as it lands
  save: 0.28, saveMost: 1,          // saves this close together are one line
  saved: 3, savedNear: 1, by: 7,    // points under which a save goes without a word, and with him so near the door (m)
  busy: 1.6,                        // s after a big pot or a topple in which the picture stays his (view/index.js handsBusy)
});
const TAU = Math.PI * 2, rand = Math.random, LEARNED = 'ag.v6.topple';
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

export class HandsFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm });
    this.falls = [];
    this.spare = [];
    this.ring = { on: 0, x: 0, z: 0, n: 0, r: 0, fill: 0, pop: 0 };
    this.throwFrom = { from: { x: 0, z: 0, r: 7 }, many: true };
    // How often this player has stepped away in time: the word over his head goes once he knows.
    try { this.learned = Number(localStorage.getItem(LEARNED)) || 0; } catch { this.learned = 0; }
    this.reset();
  }
  reset() {
    this.village.brace = 0; this.village.face = null; this.village.tumble = null;
    this.spare.push(...this.falls); this.falls.length = 0;
    this.brace = 0; this.alarm = 0; this.dust = 0; this.chip = 0; this.dial = 0; this.door = 0; this.shown = 0;
    this.saves = null; this.gnawAt = null; this.busyAt = -9;
    this.ring.on = 0; this.ring.n = 0; this.ring.fill = 0;
    this.enemies.shove.clear();
  }
  ground(x, z) { return this.terrain.height(x, z); }
  // A body that fell gnawing flies off away from the barn's door.
  thrown(barn) { this.throwFrom.from.x = barn.x; this.throwFrom.from.z = barn.z; return this.throwFrom; }
  // `holdStart`, `holdEnd`, `doorStart`, `doorSaved`, and `honey` of a new run (after the pot's own splash).
  event(e, s, clock) {
    if (e.type === 'holdEnd') { if (e.over) this.bowled(e, s); else this.topple(e, s, clock); }
    else if (e.type === 'rout') this.topple({ ...e, late: 1, rout: true }, s, clock);
    else if (e.type === 'honey') this.pot(e);
    else if (e.type === 'doorStart') { if (e.boss) this.feel.bump(0.3); }
    else if (e.type === 'doorSaved') {
      const a = this.saves ??= { points: 0, first: clock, last: clock, boss: false };
      a.points += e.points; a.last = clock; a.boss ||= e.boss;
    }
  }
  // ---- 길막 ----
  // He stepped away in time: 우당탕! The row goes over from the front to the back.
  topple(e, s, clock) {
    if (this.learned < 2 && !e.rout) { this.learned++; try { localStorage.setItem(LEARNED, String(this.learned)); } catch { /* blocked: told again next time */ } }
    if (!e.n) return;
    this.busyAt = clock;
    const list = s.enemies, step = Math.min(HANDS_LOOK.domino, HANDS_LOOK.dominoMost / e.n), fx = this.fx;
    let fx0 = 0, fz0 = 0, n = 0;
    e.ids.forEach((id, i) => {
      const b = this.enemies.find(id);
      if (!b) return;
      const row = this.spare.pop() ?? {};
      row.id = id; row.at = clock + step * i; row.x = b.x; row.z = b.z;
      this.falls.push(row);
      if (n < 12) { fx0 += b.x; fz0 += b.z; n++; }
    });
    if (!n) return;
    const x = fx0 / n, z = fz0 / n, y = this.ground(x, z), big = 1 - e.late < HANDS_LOOK.last, k = Math.min(1, e.n / 60);
    fx.transient('wave', x, y + 0.085, z, 3.2 + 1.4 * k, 0xfff0c8, 0.44, 0.72);
    fx.ring(x, z, 2.4 + 1.2 * k, 0xffcf45, 0.5, 0.82, y + 0.08);
    fx.burst('dust', x, y + 0.2, z, 12, 0xe2cba0, 2.8, true);
    fx.burst('chip', x, y + 0.3, z, 10, 0x9c7048, 3, true);
    if (big) fx.burst('star', x, y + 0.8, z, 14, 0xffe27a, 3.2, true);
    this.numbers.add('topple', e.n, x, y + 1.7, z, big ? 'toppleBig' : 'topple');
    this.feel.bump(big ? 0.5 : 0.34);
    if (!this.calm) { this.feel.hitStop(0.09); this.camera.kick(x, z, (big ? 0.8 : 0.5) * this.feel.shake); }
  }
  // They ran him down: 데굴! He rolls to the side of the road.
  bowled(e, s) {
    const h = s.hero, y = this.ground(h.x, h.z), yaw = this.village.face ?? h.yaw, side = rand() < 0.5 ? -1 : 1, fx = this.fx;
    this.village.tumble = { t: 0, dx: side * 1.15 * Math.cos(yaw), dz: -side * 1.15 * Math.sin(yaw) };
    fx.burst('dust', h.x, y + 0.25, h.z, 16, 0xe2cba0, 3, true);
    fx.burst('star', h.x, y + 1.2, h.z, 6, 0xffe27a, 2.2, true);
    fx.ring(h.x, h.z, 2, 0xf3e6c8, 0.45, 0.8, y + 0.08);
    this.numbers.add('bowled', 0, h.x, y + 2, h.z, 'bowled');
    this.feel.bump(0.3);
  }
  holdFrame(s, dt, clock, hold) {
    const v = this.village, h = s.hero, fx = this.fx, L = HANDS_LOOK, shove = this.enemies.shove, motion = this.feel.motion;
    const n = hold?.on ? hold.n : 0;
    // He digs in as the small ones come near, before the first one is stopped: standing in their way is something he does.
    let coming = null;
    if (hold && !n) {
      let best = 64;
      for (const e of s.enemies) if ((e.type === 'ant' || e.type === 'mouse') && e.hp > 0) { const d = (e.x - h.x) ** 2 + (e.z - h.z) ** 2; if (d < best) { best = d; coming = e; } }
    }
    const want = n ? 1 + Math.max(0, 1 - hold.left / 0.5) : coming && hold.on ? 0.8 : 0;
    this.brace = ease(this.brace, want, 1 / 0.07, dt);
    if (this.brace < 0.01) this.brace = 0;
    v.brace = this.brace;
    if (n) { const f = hold.held[Math.min(n - 1, 4)]; v.face = Math.atan2(f.x - h.x, f.z - h.z); }
    else if (coming && hold.on) v.face = Math.atan2(coming.x - h.x, coming.z - h.z);
    else if (!this.brace) v.face = null;
    // The rows shove: the front ones throw themselves at him, each on its own beat, and the press runs back through the queue.
    if (n) for (let i = 0; i < n; i++) {
      const e = hold.held[i];
      shove.set(e.id, (i < 14 ? 0.2 * Math.max(0, Math.sin(clock * 11 + e.id * 2.4)) : 0.07 * Math.sin(clock * 6 - i * 0.35)) * motion);
    }
    const row = v6Of(s).hands.hold, y = this.ground(h.x, h.z), last = n && spentSoon(row, hold.left, n);
    if (n) {
      this.dust -= dt * (4 + Math.min(14, n * 0.2)) * motion * (fx.crowded ? 0.4 : 1);
      while (this.dust < 0) {
        this.dust++;
        const f = hold.held[(rand() * Math.min(n, 16)) | 0], a = rand() * TAU;
        fx.particle('dust', f.x + 0.5 * Math.cos(a), y + 0.12, f.z + 0.5 * Math.sin(a), 0.6 * Math.cos(a), 0.8, 0.6 * Math.sin(a), rand() < 0.5 ? 0xe2cba0 : 0xf3e6c8, 0.26, 0.55, -0.3);
      }
      if (last && !this.calm && rand() < dt * 9) fx.particle('drop', h.x, y + 1.9, h.z, 1.6 * (rand() - 0.5), 1.8, 1.2 * (rand() - 0.5), 0xbfe8ff, 0.07, 0.5, 7);
    }
    // Out of breath, with a crowd coming: a small grey dial fills up until he can stand in their way again.
    if (coming && !hold.on) {
      const k = 1 - hold.tired / v6Of(s).hands.hold.overRest;
      fx.dial(h.x, y + 3.5, h.z, 0.62, L.edge, 0.5, 0.58); fx.dial(h.x, y + 3.504, h.z + 0.004, 0.55, 0xd9cdb4, 0.8, 0.66, Math.max(0.02, k));
    }
    this.dial = ease(this.dial, n >= L.show ? 1 : 0, 14, dt);
    if (n >= L.show) this.shown = n;
    if (this.dial > 0.05 && n) {
      const shake = last ? 0.035 * Math.sin(clock * 50) * motion : 0, beat = last ? 1 + 0.1 * Math.abs(Math.sin(clock * 9)) : 1, r = 0.98 * this.dial * beat, tint = last ? L.warn : L.cream;
      const x = h.x + shake, top = y + 3.8;
      fx.dial(x, top, h.z, r * 1.1, L.edge, 0.8, 0.6);
      fx.dial(x, top + 0.004, h.z + 0.004, r, tint, 1, 0.7, hold.left);
      this.numbers.tag(String(n), x, top, h.z, 17 + Math.min(8, n * 0.1), last ? '#ffb08a' : '#fff6cf', this.dial);
      // (By time, not by share: the bigger the crowd the faster it goes, and that is when the word is wanted.)
      if (this.learned < 2 && hold.left < Math.max(0.42, 1.5 * (row.base + row.each * n))) this.numbers.tag(HANDS_TEXT.step, x, top + 1.7, h.z, 23 * beat, '#ffe066', 1);
    }
  }
  // ---- 꿀범벅 ----
  pot(e) {
    this.ring.on = 0;
    if (!(e.n >= HANDS_LOOK.full)) return;
    this.busyAt = this.clock;
    const fx = this.fx, y = this.ground(e.x, e.z), k = Math.min(1, e.n / 80);
    this.numbers.add('pot', e.n, e.x, y + 1.9, e.z, 'potBig');
    fx.transient('wave', e.x, y + 0.085, e.z, e.r * (1.2 + 0.4 * k), 0xffd778, 0.5, 0.7);
    for (let i = 0, n = Math.round((fx.crowded ? 8 : fx.economy ? 16 : 26) * (0.6 + 0.6 * k)); i < n; i++) {
      const a = i * 2.39996, d = e.r * Math.sqrt((i + 0.5) / n);
      fx.particle('drop', e.x + d * Math.cos(a), y + 0.2, e.z + d * Math.sin(a), 1.4 * Math.cos(a), 3 + 2.4 * rand(), 1.4 * Math.sin(a), i % 3 ? 0xf7b733 : 0xffe08a, 0.13, 0.6, 9, true);
    }
    this.feel.bump(0.24 + 0.2 * k);
    if (e.n >= HANDS_LOOK.splash && !this.calm) { this.feel.hitStop(0.09); this.camera.kick(e.x, e.z, 0.5 * this.feel.shake); }
  }
  // (held: he stands in their way and his own count is up; the ring over the same crowd goes without one.)
  potFrame(dt, clock, aim, held) {
    const u = this.ring, fx = this.fx, L = HANDS_LOOK, motion = this.feel.motion;
    if (aim) {
      // It comes up where it is, then glides: the crowd walks on under it.
      if (u.on < 0.05) { u.x = aim.x; u.z = aim.z; }
      u.x = ease(u.x, aim.x, 16, dt); u.z = ease(u.z, aim.z, 16, dt);
      if (aim.n >= L.full && u.n < L.full) u.pop = 1;
      u.n = aim.n; u.r = aim.r; u.boss = aim.boss;
    }
    u.on = ease(u.on, aim ? 1 : 0, aim ? 12 : 20, dt); u.pop = Math.max(0, u.pop - dt * 3.5);
    u.fill = ease(u.fill, aim && u.n >= L.full ? 1 : 0, 9, dt);
    if (u.on < 0.04) return;
    const y = this.ground(u.x, u.z) + 0.076, some = u.n >= L.count || u.boss, load = Math.min(1, u.n / L.full), beat = 0.5 + 0.5 * Math.sin(clock * 5) * motion;
    const r = u.r * (0.9 + 0.1 * u.on) * (1 + 0.1 * u.pop), alpha = u.on * (some ? 0.55 + 0.35 * load : 0.26);
    if (u.fill > 0.02) fx.mark(u.x, y - 0.003, u.z, r, L.honey, (0.12 + 0.07 * beat) * u.fill * u.on, 0.001);
    if (some && !fx.crowded) fx.dashed(u.x, y - 0.002, u.z, r * 1.018, L.honeyEdge, alpha * 0.75, 0.925, 22);
    fx.dashed(u.x, y, u.z, r, u.fill > 0.5 ? 0xffe08a : L.honey, alpha, 0.945, 22);
    // (own: a place of the new things that counts for itself, view/wild/tree.js. It is said anew every frame.)
    const own = this.numbers.own, mine = own && (u.x - own.x) ** 2 + (u.z - own.z) ** 2 < own.r ** 2;
    this.numbers.own = null;
    if (u.n >= L.count && !mine && !this.numbers.staged?.(u.x, u.z) && !(held && (u.x - held.x) ** 2 + (u.z - held.z) ** 2 < 25)) this.numbers.tag('×' + u.n, u.x, y + 0.3, u.z - r * 0.98, (19 + 13 * load) * (1 + 0.3 * u.pop), load < 1 ? '#fff0c4' : '#ffc93d', u.on);
  }
  // ---- 문 앞 ----
  doorFrame(s, dt, clock, routes) {
    const fx = this.fx, L = HANDS_LOOK, shove = this.enemies.shove, motion = this.feel.motion, mid = this.mid ??= { x: 0, y: 0, z: 0 };
    let near = null, n = 0, boss = false, sx = 0, sz = 0;
    for (const e of s.enemies) {
      if (e.gnaw === undefined || !(e.hp > 0)) continue;
      n++; boss ||= e.boss; sx += e.x; sz += e.z;
      if (!near || e.gnaw < near.gnaw) near = e;
      const held = e.frozen > 0 || e.stunned > 0 || e.staggerT > 0, hurry = e.gnaw < 0.4 ? 1.5 : 1;
      // Each bites on its own beat, six times a second; they stand a little apart from one another.
      shove.set(e.id, -((n - 1) % 4) * 0.34 + (held ? 0 : (e.boss ? 0.3 : 0.24) * Math.max(0, Math.sin(clock * TAU * 3 * hurry + e.id * 1.9)) * motion));
    }
    this.alarm = ease(this.alarm, n ? Math.min(1, 0.45 + 0.08 * n + (boss ? 0.3 : 0)) : 0, 9, dt);
    if (this.alarm < 0.01) this.alarm = 0;
    this.door = ease(this.door, near ? 1 : 0, 14, dt);
    // (Where the roof has to give way: view/index.js, the scenery's second focus.)
    if (n) { mid.x = sx / n; mid.z = sz / n; mid.y = this.ground(mid.x, mid.z); }
    this.gnawAt = n ? mid : null;
    if (near) {
      const x = near.x, z = near.z, y = this.ground(x, z), fast = near.gnaw < 0.4;
      this.chip -= dt * (boss ? 20 : 7 + n) * (fx.crowded ? 0.4 : 1) * (fast ? 1.5 : 1);
      while (this.chip < 0) {
        this.chip++;
        const a = Math.atan2(x - s.barn.x, z - s.barn.z) + 1.6 * (rand() - 0.5), v = 1.2 + 1.6 * rand();
        fx.particle('chip', x - 0.35 * Math.sin(a), y + 0.45 + 0.4 * rand(), z - 0.35 * Math.cos(a), v * Math.sin(a), 1.8 + 1.4 * rand(), v * Math.cos(a), rand() < 0.5 ? 0x9c7048 : 0xc99a63, 0.1 + 0.06 * rand(), 0.55, 9);
      }
      const help = (s.hero.x - x) ** 2 + (s.hero.z - z) ** 2 <= (v6Of(s).hands.door.near + (near.boss ? 1 : 0)) ** 2, beat = fast ? 1 + 0.12 * Math.abs(Math.sin(clock * 11)) : 1;
      // The dial hangs over the one that bites next (the roof would hide it nearer the barn); while he stands by it wears a green rim: they bite slower.
      const out = 1 + 1 / Math.max(1, Math.hypot(x - s.barn.x, z - s.barn.z)), dx = s.barn.x + (x - s.barn.x) * out, dz = s.barn.z + (z - s.barn.z) * out, top = y + (near.boss ? 5.2 : 4.5), r = 0.95 * this.door * beat;
      fx.dial(dx, top, dz, r * 1.12, help ? 0x3f9a63 : L.edge, 0.85, 0.58);
      fx.dial(dx, top + 0.004, dz + 0.004, r, fast ? L.warn : L.cream, 1, 0.62, near.gnaw);
      this.numbers.tag('!', dx, top, dz, 27 * this.door * beat, fast ? '#ff9a70' : '#fff6cf', 1);
      if (help && !this.calm && rand() < dt * 5) fx.particle('star', s.hero.x + 0.5 * (rand() - 0.5), this.ground(s.hero.x, s.hero.z) + 1.5, s.hero.z, 0.4 * (rand() - 0.5), 1, 0, L.green, 0.13, 0.5, 0);
    }
    const a = this.saves;
    if (a && (clock - a.last > L.save || clock - a.first > L.saveMost)) {
      this.saves = null;
      const b = s.barn, by = (s.hero.x - b.x) ** 2 + (s.hero.z - b.z) ** 2 <= L.by ** 2;
      if (a.points >= (by ? L.savedNear : L.saved) || a.boss) {
        const y = this.ground(b.x, b.z), k = Math.min(1, a.points / 20);
        this.numbers.add('saved', Math.max(1, Math.round(a.points)), b.x, y + 3.9, b.z, 'saved');
        fx.ring(b.x, b.z, this.terrain.map.barn.r + 1.4, L.green, 0.55, 0.84, y + 0.07);
        fx.burst('star', b.x, y + 3, b.z, 8 + Math.round(10 * k), 0xc9ffd2, 2.6, true);
        this.village.hop();
        if (a.boss) this.village.cheer(1.6);
      }
    }
  }
  update(s, dt, routes, clock, source) {
    const table = v6Of(s)?.hands;
    this.clock = clock;
    if (!table) { this.gnawAt = null; return; }
    this.enemies.shove.clear();
    const live = s.phase === 'wave' || s.phase === 'countdown';
    this.holdFrame(s, dt, clock, live ? source?.hold : null);
    this.potFrame(dt, clock, live ? source?.potAim?.() : null, this.dial > 0.3 ? s.hero : null);
    this.doorFrame(s, dt, clock, routes);
    let keep = 0;
    for (const row of this.falls) {
      if (clock < row.at) { this.falls[keep++] = row; continue; }
      if (this.enemies.byId.has(row.id)) {
        this.enemies.hops.set(row.id, this.enemies.clock);
        if (!this.fx.crowded && rand() < 0.5) this.fx.burst('dust', row.x, this.ground(row.x, row.z) + 0.15, row.z, 2, 0xe2cba0, 1.3);
      }
      this.spare.push(row);
    }
    this.falls.length = keep;
  }
}
