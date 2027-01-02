// 6.0.0 호랑이 대장 on the field (ANIMALS.md section 5, 모습). The body is its rig (art/wild/tiger.js), posed by e.trick. Here is what is round it: his footprints that light up before its
// nose, the ring that follows him and then stays, how many small ones stand in it, the landing and the dust it ploughs, and its words.
import { TIGER } from '../../data/v6/wild/tiger.js';

const T = TIGER.text, CREAM = 0xffe9a8, AMBER = 0xffb84a, RED = 0xff4f36, DUST = 0xe2cba0, SOIL = 0x9c7048;
const STEP = 0.62, HIS = 64, OWN = 20;   // m between two prints; how many of his and of its own are kept
export const TIGER_POSES = {
  // The ring has stopped over a small one: it ducks, stiff, and shakes.
  hush(e, p, t, k) { p.sy *= 0.8; p.sx *= 1.08; p.sz *= 1.08; p.x += 0.03 * k * Math.sin(t * 52 + e.id * 2); p.rx = -0.25; p.rz = 0; },
  // A small one it came down on: a disc with legs, its edge still trembling.
  flat(e, p, t, k) { const w = 1 + 0.05 * k * Math.sin(t * 30 + e.id); p.sx *= 1.5 * w; p.sz *= 1.5 / w; p.sy *= 0.16; p.rx = p.rz = 0; p.yaw += (e.id % 7) * 0.9; },
};
export class TigerFx {
  constructor(kit) { this.kit = kit; this.reset(); }
  reset() { this.his = []; this.own = new Map(); this.talk = null; this.hero = null; this.puff = 0; this.greeted = new Set(); this.now = 0; }
  // A word that goes with it for `life` s.
  say(id, text, life, size, color) { this.talk = { id, text, life, size, color, t: 0 }; }
  event(e, s) {
    const K = this.kit;
    if (e.type === 'tigerSmell') { if (this.talk?.text !== T.hello || this.talk.t > 1) this.say(e.id, T.sniff, 1, 26, '#fff6cf'); }
    else if (e.type === 'tigerCrouch') this.talk = null;
    else if (e.type === 'tigerGive') this.say(e.id, T.miss, 1.5, 26, '#fff6cf');
    else if (e.type === 'tigerLoot') this.say(e.id, T.loot, 2.2, 28, '#ffb27a');
    else if (e.type === 'tigerSpit') {
      // His acorns fall out of its mouth, and back they are.
      const y = K.ground(e.x, e.z);
      K.say('tigerToll', T.spit + ' +' + e.amount, e.x - 1.2, 0.6, e.z + 1.6, { size: 30, color: '#ffe066', life: 1.5 });
      K.fx.burst('coin', e.x, y + 0.7, e.z, 16, 0xffffff, 4, true);
    }
    else if (e.type === 'tigerLeap') K.fx.burst('dust', e.x, K.ground(e.x, e.z) + 0.2, e.z, 4, DUST, 1.4);
    else if (e.type === 'tigerLand') {
      const y = K.ground(e.x, e.z), k = Math.min(1, e.n / 40);
      K.feel.bump(0.7 + 0.3 * k);
      if (e.n >= 8) K.feel.hitStop(0.05 + 0.05 * k);
      K.fx.ring(e.x, e.z, TIGER.ring * (1.1 + 0.4 * k), 0xfff0c0, 0.42, 0.8, y + 0.08);
      K.fx.ring(e.x, e.z, TIGER.ring * 0.7, 0xffc46a, 0.3, 0.6, y + 0.09);
      K.fx.burst('dust', e.x, y + 0.3, e.z, 20, DUST, 3.4, true);
      K.fx.burst('chip', e.x, y + 0.3, e.z, 12, SOIL, 3.6, true);
      // (Beside the landing and early: the sweep that follows has the last word, over the middle of it.)
      if (e.n >= 3) K.say('tiger', (e.n >= 30 ? T.heap : T.flat) + ' ' + e.n, e.x + 1.2, 0.3, e.z + 2.6, { size: 30 + Math.min(14, e.n * 0.2), color: '#ffe066', life: 0.95 });
    } else if (e.type === 'tigerCaught') {
      this.say(e.id, T.caught, 2.6, 30, '#ffb27a');
      if (e.amount > 0) K.say('tigerToll', '−' + e.amount, e.x, 0.9, e.z + 1.2, { size: 30, color: '#ff7a5c', life: 1.5 });
      K.fx.burst('coin', e.x, K.ground(e.x, e.z) + 0.6, e.z, 8, 0xffffff, 3.2, true);
    } else if (e.type === 'tigerScared') {
      this.say(e.id, T.scared, 2.4, 42, '#ffe066');
      // (That is the word of the moment: what the landing said goes.)
      K.words = K.words.filter(w => w.key !== 'tiger');
      const y = K.ground(e.x, e.z);
      K.fx.burst('drop', e.x, y + 2, e.z, 16, 0xff6a1f, 3, true);
      K.fx.burst('leaf', e.x, y + 2.4, e.z, 10, 0x8fae3c, 2.4);
    }
  }
  update(rows, s, dt, routes, clock) {
    const K = this.kit, h = s.hero;
    this.now += dt;
    // His way: one print every step, left and right.
    const last = this.his.at(-1);
    if (rows.length && (!last || Math.hypot(h.x - last.x, h.z - last.z) > STEP)) {
      const yaw = last ? Math.atan2(h.x - last.x, h.z - last.z) : 0, side = last ? -last.side : 1;
      this.his.push({ x: h.x, z: h.z, t: s.t, yaw, side });
      if (this.his.length > HIS) this.his.shift();
    } else if (!rows.length && this.his.length) this.his.length = 0;
    for (const r of rows) {
      const e = s.enemies.find(o => o.id === r.id);
      if (!e) continue;
      if (e.d > 1.5 && !this.greeted.has(e.id)) { this.greeted.add(e.id); this.say(e.id, T.hello, 3, 27, '#fff6cf'); }
      if (r.state === 'sniff') {
        // Those it has still to come to light up one after another, from its nose to his heels.
        let i = 0;
        for (const q of this.his) if (q.t > r.at) {
          const on = 0.5 + 0.5 * Math.sin(this.now * 11 - i * 0.9), c = Math.cos(q.yaw), n = Math.sin(q.yaw), y = K.ground(q.x, q.z);
          K.prop('heroPrint', q.x + q.side * 0.16 * c, y + 0.05, q.z - q.side * 0.16 * n, 1 + 0.35 * on, 1, 1 + 0.35 * on, q.yaw);
          if (i % 2 === 0) K.fx.mark(q.x, y + 0.045, q.z, 0.42, CREAM, 0.18 + 0.3 * on, 0);
          i++;
        }
      }
      this.prints(r, e, dt);
      if (r.state === 'sniff' && this.fears(s, e)) K.numbers.tag(T.fear, e.x, K.ground(e.x, e.z) + e.y + 3.5, e.z, 26, '#ffd0a0', 1);
      if (r.ring) this.ring(r, h);
      this.body(r, e, dt, s);
    }
    for (const id of this.own.keys()) if (!rows.some(r => r.id === id)) this.own.delete(id);
    const w = this.talk;
    if (w) {
      const e = s.enemies.find(o => o.id === w.id), u = (w.t += dt) / w.life;
      if (!e || u >= 1) this.talk = null;
      // (곶감이다! under it: over it the sweep counts.)
      else K.numbers.tag(w.text, e.x, K.ground(e.x, e.z) + (w.text === T.scared ? 0.3 : e.y + 3.5), e.z + (w.text === T.scared ? 2.7 : 0), w.size * (K.calm ? 1 : w.t < 0.12 ? 0.6 + 3.6 * w.t : Math.max(1, 1.03 - (w.t - 0.12) * 0.3)), w.color, Math.min(1, (1 - u) * 5));
    }
  }
  // A persimmon tree with fruit on it stands near: it has seen it, and it says so.
  fears(s, e) { return !this.talk && !!s.wild?.tree?.some(o => !o.shaken && o.fruit > 0 && o.skin === 'persimmon' && Math.hypot(o.x - e.x, o.z - e.z) < 12); }
  // Its own big paws in the earth behind it, for a few seconds.
  prints(r, e, dt) {
    const K = this.kit;
    let l = this.own.get(r.id);
    if (!l) this.own.set(r.id, l = []);
    const q = l.at(-1), walks = r.state !== 'leap' && r.state !== 'lie' && r.state !== 'sit' && r.state !== 'crouch';
    if (walks && (!q || Math.hypot(e.x - q.x, e.z - q.z) > 0.95)) { l.push({ x: e.x, z: e.z, yaw: e.yaw, side: q ? -q.side : 1, t: 0 }); if (l.length > OWN) l.shift(); }
    for (const o of l) {
      o.t += dt;
      const k = Math.min(1, (4 - o.t) * 2), c = Math.cos(o.yaw), n = Math.sin(o.yaw);
      if (k > 0) K.prop('tigerPaw', o.x + o.side * 0.42 * c, K.ground(o.x, o.z) + 0.03, o.z - o.side * 0.42 * n, k, 1, k, o.yaw);
    }
  }
  ring(r, h) {
    const K = this.kit, R = TIGER.ring, y = K.ground(r.x, r.z) + 0.075, lock = r.ring === 2;
    if (!lock) {
      // It follows him: dashes that turn, pale, and close in on their size.
      const u = Math.min(1, r.t / TIGER.follow), q = R * (1.35 - 0.35 * u);
      K.fx.mark(r.x, y, r.z, q, AMBER, 0.14, 0);
      K.fx.dashed(r.x, y, r.z, q, AMBER, 0.95, 0.88, 14);
    } else {
      // It stays: a red disc that fills until the tiger is there.
      const u = Math.min(1, (r.state === 'leap' ? TIGER.lock + r.t : r.t - TIGER.follow) / (TIGER.lock + TIGER.leap));
      K.fx.mark(r.x, y, r.z, R, RED, 1, 0.87);
      K.fx.mark(r.x, y, r.z, R, RED, 0.16, 0);
      K.fx.mark(r.x, y + 0.005, r.z, R * u, RED, 0.34, 0);
      // (Over his head, the price tag of his site and every tower: on a late board they stand in front of the ring.)
      K.numbers.tag(T.dodge, h.x, K.ground(h.x, h.z) + 4.1, h.z, (K.calm ? 30 : 34 + 5 * Math.sin(u * 9)), '#ff5a3c', 1);
    }
    // How many it would come down on: the number he waits for (below the ring; over it the 길막 speaks).
    if (r.n >= 5 && r.state === 'crouch') K.numbers.tag('×' + r.n, r.x, y + 0.2, r.z + R + 0.5, 24 + Math.min(20, r.n * 0.35), r.n >= 30 ? '#ffe066' : '#fff6cf', 1);
  }
  body(r, e, dt) {
    const K = this.kit, y = K.ground(e.x, e.z), tick = (this.puff += dt) > 0.07;
    if (tick) this.puff = 0;
    // A warm light goes with it: it is the one to watch, by night too.
    if (r.state !== 'leap') { K.fx.mark(e.x, y + 0.05, e.z, 2.1, 0xffe0a0, 0.34, 0); K.fx.mark(e.x, y + 0.052, e.z, 2.15, 0xffc46a, 0.5, 0.9); }
    if (r.state === 'leap') K.fx.mark(e.x, y + 0.06, e.z, 1.5 - 0.25 * e.y, 0x3a2a1c, 0.34, 0);
    if (dt <= 0) return;
    if (r.state === 'slide' && tick) { K.fx.burst('dust', e.x + Math.sin(e.yaw), y + 0.2, e.z + Math.cos(e.yaw), 5, DUST, 2, true); K.fx.burst('chip', e.x + Math.sin(e.yaw), y + 0.2, e.z + Math.cos(e.yaw), 2, SOIL, 2.4); }
    else if (r.loot > 0 && tick) { K.fx.burst('dust', e.x, y + 0.2, e.z, 2, DUST, 1.3); K.fx.burst('coin', e.x, y + 1.6, e.z, 1, 0xffffff, 1.4); }
    else if (r.state === 'scared' && tick) { K.fx.burst('dust', e.x, y + 0.2, e.z, 3, DUST, 1.5); K.fx.burst('drop', e.x, y + 2.2, e.z, 1, 0x9fdcff, 1.6); }
    else if (r.state === 'sit' && tick && Math.random() < 0.5) K.fx.burst('chip', e.x + 0.9 * Math.sin(e.yaw), y + 1.3, e.z + 0.9 * Math.cos(e.yaw), 1, 0xb5793c, 1.5);
    if (r.state === 'lie') K.enemies.birds(e.x + 1.1 * Math.sin(e.yaw), y + 1.9, e.z + 1.1 * Math.cos(e.yaw), 1.1, Math.min(1, r.t * 5), this.now);
  }
}
