// 6.0.0 와르르 마무리, seen (sim/finale.js; docs/V6.md section 17): the last leader goes down and the whole field goes over after him.
//   the call  he rears up and shouts, the mouth he calls to smokes (the horde's own warning does the rest).
//   the fall  the frame steps back until he, the barn and most of the crowd are in it; a wave of light and dust runs out over the grass from under him and
//             everybody it meets is tipped over outwards, one after another; one count stands where he fell and climbs: '와르르! ×173'.
//   the end   the count jumps once more, paper and acorns, and it stays until the clear word.
// Drawn through the layers that exist (rings, particles, flying acorns, the numbers' glyphs): no draw call of its own. view/crowd.js asks `final` for the count.
import { clearingFrame } from './framing.js';

const GOLD = 0xffcf45, CREAM = 0xfff0b8, LIGHT = 0xfff6d6, DUST = 0xe2cba0, TAU = Math.PI * 2, rand = Math.random;
export const FINALE_LOOK = Object.freeze({
  lead: 0.1,        // s the frame sets off before the first of them goes over
  in: 0.3, out: 0.75, after: 0.55,   // the frame's step back and its return, and how long it stays wide once the last one is down
  most: 0.82,       // the widest it gets, as a share of the stage's overview
  worth: 12,        // bodies it takes for the frame to step back at all
  puffs: [70, 34, 16],   // dust and chips a second along the running ring, by rung
  hold: 1.9,        // s the finished count stands
});
const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);

export class FinaleFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }, crowd) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm, crowd });
    this.reset();
  }
  reset() { this.run = null; this.crowd.final = null; this.camera.wide = null; this.carry = 0; }
  ground(x, z) { return this.terrain.height(x, z); }
  event(e, s, routes) {
    const { fx, numbers } = this, y = this.ground(e.x, e.z);
    if (e.type === 'finaleCall') {
      const body = this.enemies.find(e.id), head = body ? this.enemies.headHeight(body) : 3, mouth = routes.get(e.pathId)?.points[0];
      numbers.add('escort', 0, e.x, y + head + 1.2, e.z, 'escort');
      for (let i = 0; i < 3; i++) fx.ring(e.x, e.z, 3 + 2.2 * i, i % 2 ? CREAM : 0xffb45a, 0.5 + 0.16 * i, 0.84, y + 0.08 + 0.002 * i);
      this.feel.bump(0.35);
      if (!this.calm) this.camera.kick(e.x, e.z, 0.7 * this.feel.shake);
      if (mouth) { const g = this.ground(mouth[0], mouth[1]); fx.burst('dust', mouth[0], g + 0.4, mouth[1], this.calm ? 5 : 16, DUST, 2.8, true); fx.burst('chip', mouth[0], g + 0.3, mouth[1], 8, 0x9c7048, 2.6); }
      return;
    }
    if (e.type === 'finaleEnd') {
      const k = this.run;
      if (!k) return;
      k.done = k.t; k.n = e.n;
      if (e.n >= 8) this.last(e, y, s);
      return;
    }
    // finaleFall
    this.run = { x: e.x, z: e.z, y, speed: e.speed, time: e.time, total: e.n, n: 0, t: 0, done: null, frame: null };
    if (!e.n) return;
    // (The crowd's own count hands over: from here on it says what the ring took, from one.)
    this.crowd.final = this.run;
    fx.transient('wave', e.x, y + 0.09, e.z, 7, LIGHT, 0.6, 0.6);
    fx.transient('flash', e.x, y + 1.4, e.z, 4.6, 0xfffbe6, 0.2);
    fx.burst('dust', e.x, y + 0.2, e.z, 20, DUST, 4.6, true);
    if (e.value) { fx.burst('coin', e.x, y + 1.4, e.z, 26, 0xffffff, 5.2, true); this.homes(s, routes); }
    this.feel.bump(0.7);
    if (this.calm) return;
    this.feel.hitStop(0.12);
    if (e.n >= FINALE_LOOK.worth) this.run.frame = this.camera.wide = this.frameOf(e, s);
  }
  // Those who never came out: a shake of dust at their burrows, and they stay in.
  homes(s, routes) {
    for (const id of s.openPaths) {
      const mouth = routes.get(id)?.points[0];
      if (mouth) this.fx.burst('dust', mouth[0], this.ground(mouth[0], mouth[1]) + 0.3, mouth[1], 6, DUST, 1.6);
    }
  }
  // Where the camera stands to see it: round him, the barn and the crowd between the tenth and the ninetieth of them each way.
  frameOf(e, s) {
    const xs = [], zs = [], cut = list => { list.sort((a, b) => a - b); const k = Math.floor(list.length * 0.1); return [list[k], list[list.length - 1 - k]]; };
    for (const b of s.enemies) if (b.hp > 0 && !b.boss) { xs.push(b.x); zs.push(b.z); }
    if (!xs.length) return null;
    const [x0, x1] = cut(xs), [z0, z1] = cut(zs), rect = [Math.min(x0, e.x, s.barn.x) - 2, Math.min(z0, e.z, s.barn.z) - 2, Math.max(x1, e.x, s.barn.x) + 2, Math.max(z1, e.z, s.barn.z) + 2];
    const a = this.camera.camera.aspect, all = clearingFrame(this.camera.regions ?? this.camera.map.regions, s.chapter, a), near = clearingFrame([{ rect, chapter: 0 }], 1, a);
    return { x: near.x, z: near.z, distance: Math.min(near.distance, all.distance * FINALE_LOOK.most), k: 0 };
  }
  last(e, y, s) {
    const { fx, numbers } = this;
    for (let i = 0; i < 4; i++) fx.ring(e.x, e.z, 3.2 + 2.1 * i, i % 2 ? CREAM : GOLD, 0.5 + 0.15 * i, 0.8, y + 0.08 + 0.002 * i);
    fx.burst('confetti', e.x, y + 1.4, e.z, 34, 0xffc368, 4.6, true);
    fx.burst('star', e.x, y + 1.2, e.z, 20, 0xffe27a, 4, true);
    fx.burst('confetti', s.barn.x, this.ground(s.barn.x, s.barn.z) + 3, s.barn.z, 18, 0xffc368, 3.4, true);
    numbers.sweep.raised = numbers.clock;
    this.village.hop();
    if (this.calm) return;
    this.feel.hitStop(0.1); this.feel.bump(0.6);
    this.crowd.shower(3, s.hero, e);
  }
  // crowd.js fell: one more went over.
  count() { if (this.run) this.run.n++; }
  update(s, dt) {
    const k = this.run, L = FINALE_LOOK;
    if (!k) return;
    const was = k.t;
    k.t += dt;
    // (Another stage, a retry, or the party of the last one: it is over.)
    if (s.phase === 'victory' || s.phase === 'chapterIntro' || k.done !== null && k.t - k.done > L.hold) { this.crowd.final = null; this.camera.wide = null; this.run = null; this.numbers.sweepEnd(); return; }
    if (k.frame) {
      const end = k.done === null ? Infinity : k.done + L.after;
      k.frame.k = k.t < end ? ease(k.t / L.in) : 1 - ease((k.t - end) / L.out);
      if (k.t > end + L.out) { this.camera.wide = null; k.frame = null; }
    }
    if (!k.total || k.t > k.time + 0.25) return;
    // The ring that runs out from him: a bright edge, a softer one behind it, and dust and chips thrown up along it.
    const { fx } = this, r = k.speed * k.t + 1, fade = Math.min(1, (k.time + 0.25 - k.t) / 0.25);
    fx.mark(k.x, k.y + 0.1, k.z, r, LIGHT, 0.85 * fade, Math.max(0.5, 1 - 1.1 / r));
    fx.mark(k.x, k.y + 0.09, k.z, Math.max(0.2, r - 1), GOLD, 0.45 * fade, Math.max(0.4, 1 - 2.4 / r));
    if (this.calm) return;
    this.carry += dt * L.puffs[fx.crowded ? 2 : fx.economy ? 1 : 0];
    while (this.carry >= 1) {
      this.carry--;
      // (Mostly where somebody stands: the ring is thick where it does its work.)
      const near = s.enemies.length && rand() < 0.6 ? s.enemies[(rand() * s.enemies.length) | 0] : null, a = near ? Math.atan2(near.x - k.x, near.z - k.z) : rand() * TAU, x = k.x + r * Math.sin(a), z = k.z + r * Math.cos(a);
      fx.particle(rand() < 0.7 ? 'dust' : 'chip', x, this.ground(x, z) + 0.2, z, 3 * Math.sin(a), 1.6 + 1.6 * rand(), 3 * Math.cos(a), rand() < 0.5 ? DUST : LIGHT, 0.3 + 0.25 * rand(), 0.5, 3);
    }
    if (Math.floor(was * 8) !== Math.floor(k.t * 8)) this.feel.bump(0.22 * fade);
  }
}
