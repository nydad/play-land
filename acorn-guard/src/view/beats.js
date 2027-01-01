// 6.0.0 손과 눈, the field's side (data/v6/feel.js FEEL6; owner: FEEL; docs/V6.md section 12).
// The sweep seen where the player looks (camera.lean), the beat before a stage's clear, 각성 II's own light, the road the barn lost most on, each card's
// first use. Everything goes through the layers of view/effects.js; nothing here touches the sim.
import { sampleRoute } from './camera.js';
import { place } from './instances.js';
import { awakenAt, v6Of } from '../data/v6/index.js';
import { tierAt } from '../data/abilities.js';

const TAU = Math.PI * 2;
// lean: metres the frame leans to a sweep that falls out of the middle, its seconds, how long the thumb must have rested. wait: nearer than this the eye is there already.
const LEAN = { max: 2.2, time: 1.0, rest: 0.25, wait: 4 };
// The beat of a felled leader: a second of quiet, the thud, then acorns until the clear word (data/v6/feel.js clear.felled).
const END = { thud: 1.0, rain: 1.08 };
// That rain: acorns a second, s it pours, m round the middle of the frame, m it comes from, m/s² it falls by; each hops once and is gone in a glint; `gold` of them shine.
const RAIN = { rate: 62, cheap: 34, crowded: 18, time: 2.3, r: 8, top: 11, g: 24, hop: 4.2, size: [1.9, 1.2], gold: 0.35 };
const LOSS = 0xff8a66, GOLD = 0xffd45a;

export class BeatsFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm });
    this.road = null;
    this.pos = {};
    this.reset();
  }
  // camera.lean: null or { x, z }, metres the frame leans by on top of its own lead (camera.js).
  reset() {
    this.camera.lean = null;
    this.leanT = this.rest = 0;
    this.end = null;
    this.drops = [];
    this.wakes = [];
    this.seen = new Set();
    this.leaks = new Map();
    this.village.steps?.clear();
  }
  ground(x, z) { return this.terrain.height(x, z); }
  // EVERY event of a new run, before the layer that draws it. It only looks: the event's own look goes on.
  event(e, s, clock) {
    const { fx } = this;
    switch (e.type) {
      case 'sweep': this.leanTo(e.x, e.z); break;
      case 'leak': if (e.pathId) this.leaks.set(e.pathId, (this.leaks.get(e.pathId) ?? 0) + 1); break;
      // The road that cost the barn most stays known through the retry's reset, until the wave runs again.
      case 'lost': this.road = [...this.leaks].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; break;
      case 'waveStart': this.road = null; this.leaks.clear(); break;
      case 'stageEnd': if (e.how === 'felled') { this.end = { t: 0, x: e.x, z: e.z, thud: false, carry: 0 }; this.leanTo(e.x, e.z, 1.9); } break;
      case 'callPrize': {
        const y = this.ground(e.x, e.z);
        fx.burst('coin', e.x, y + 1, e.z, Math.min(14, 4 + Math.round(e.coins / 6)), 0xffffff, 2.4, true);
        fx.ring(e.x, e.z, 2.6, GOLD, 0.5, 0.86, y + 0.07);
        break;
      }
      case 'awakening': this.wakes.push({ x: e.x, z: e.z, t: 0, tier: e.tier }); break;
      case 'ability': {
        // 각성 II: every firing of it carries a second, golden wave; 각성 I is the ability's own cue alone.
        const t = e.towerId == null ? null : s.towers.find(o => o.id === e.towerId);
        const tier = e.tier ?? (t ? tierAt(t.starUps?.length ?? 0, awakenAt(v6Of(s))) : 0);
        if (tier < 2 || fx.crowded && this.wakes.length > 3) break;
        const x = e.tx ?? e.x, z = e.tz ?? e.z, y = this.ground(x, z);
        fx.ring(x, z, Math.max(2.1, Math.min(4.5, (e.r ?? 1.8) * 1.15)), GOLD, 0.6, 0.9, y + 0.075);
        fx.sparkles(x, y + 0.8, z, fx.economy ? 4 : 9, 3, false, 0.4);
        if (t) fx.transient('flash', t.x, this.ground(t.x, t.z) + 3.9, t.z, 1.1, GOLD, 0.22);
        break;
      }
    }
  }
  // How big this use of a card is drawn: 1 as 4.0.0's cards are, more for the one to be seen (card-fx.js scales the ring and the burst).
  // Asked once a `cardEffect`. A card's first work of a stage is the one the player picked it for.
  cardSize(e, s, clock) {
    const key = s.chapter + '/' + e.card;
    if (this.seen.has(key)) return 1;
    this.seen.add(key);
    return 1.7;
  }
  leanTo(x, z, time = LEAN.time) {
    if (this.calm || this.rest < LEAN.rest || this.camera.overview) return;
    const p = this.camera.point, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d < LEAN.wait) return;
    const k = Math.min(LEAN.max, d * 0.28) / d;
    this.camera.lean = { x: dx * k, z: dz * k };
    this.leanT = time;
  }
  update(s, dt, routes, clock, source) {
    const { fx } = this;
    this.rest = (s.hero.speed ?? 0) > 0.2 ? 0 : this.rest + dt;
    // A step takes the frame back at once.
    if (this.camera.lean && ((this.leanT -= dt) <= 0 || this.rest === 0)) this.camera.lean = null;
    for (let i = this.wakes.length - 1; i >= 0; i--) if (!this.wake(this.wakes[i], dt)) this.wakes.splice(i, 1);
    if (this.end) this.finish(s, dt);
    if (this.drops.length) this.fall(dt);
    if (this.road && s.phase === 'countdown' && s.wave.nextIn === null) this.trail(routes.get(this.road), clock);
  }
  // A tower wakes: a pillar of light over it for a second, wider and twice ringed for 각성 II.
  wake(w, dt) {
    w.t += dt;
    const { fx } = this, life = w.tier > 1 ? 1.3 : 0.9, u = w.t / life;
    if (u >= 1) return false;
    const y = this.ground(w.x, w.z), a = (1 - u) ** 1.5, wide = (w.tier > 1 ? 0.75 : 0.45) * (0.5 + 0.5 * a);
    fx.glowShaft(w.x, y, w.z, w.x, y + 7 + 3 * u, w.z, wide, GOLD);
    fx.glow(w.x, y + 1.6, w.z, 2.2 * a, GOLD, 0.8 * a);
    const was = w.t - dt;
    for (const at of w.tier > 1 ? [0, 0.22, 0.44] : [0]) if (was <= at && w.t > at) fx.ring(w.x, w.z, 2.4 + at * 5, GOLD, 0.6, 0.88, y + 0.08);
    return true;
  }
  // The felled leader's second: nothing for a breath, the weight of him, acorns coming down round the place and the hero.
  finish(s, dt) {
    const { fx } = this, e = this.end;
    e.t += dt;
    if (!e.thud && e.t >= END.thud) {
      e.thud = true;
      const y = this.ground(e.x, e.z);
      if (!this.calm) this.feel.bump(0.55);
      fx.burst('dust', e.x, y + 0.15, e.z, 14, 0xd9b482, 3.2, true);
      fx.ring(e.x, e.z, 5, 0xffe2a8, 0.7, 0.9, y + 0.07);
      this.village.cheer(1.6);
    }
    if (e.t < END.rain) return;
    if (e.t > END.rain + RAIN.time) { this.end = null; return; }
    e.carry += dt * (fx.crowded ? RAIN.crowded : fx.economy ? RAIN.cheap : RAIN.rate);
    while (e.carry >= 1) {
      e.carry--;
      // Over the whole frame, thicker where he fell.
      const at = Math.random() < 0.3 ? e : this.camera.point, a = Math.random() * TAU, r = RAIN.r * Math.sqrt(Math.random()), x = at.x + r * Math.cos(a), z = at.z + r * Math.sin(a);
      this.drops.push({ x, z, y: this.ground(x, z) + RAIN.top + 3 * Math.random(), vy: -3, hops: 0, spin: Math.random() * TAU, size: RAIN.size[0] + RAIN.size[1] * Math.random(), tint: Math.random() < RAIN.gold ? 0xffe08a : 0xffffff });
    }
  }
  fall(dt) {
    const { fx } = this;
    let keep = 0;
    for (const d of this.drops) {
      const g = this.ground(d.x, d.z) + 0.16;
      d.vy -= RAIN.g * dt; d.y += d.vy * dt; d.spin += dt * (d.hops ? 5 : 9);
      if (d.y <= g && d.vy < 0) {
        if (d.hops++) { if (!fx.crowded) fx.particle('star', d.x, g + 0.2, d.z, 0, 1.4, 0, 0xffe27a, 0.2, 0.32, 3); continue; }
        d.y = g; d.vy = RAIN.hop;
        if (!fx.crowded) fx.ring(d.x, d.z, 0.7, 0xffe2a8, 0.25, 0.7, g - 0.08);
      }
      fx.flights.add(place(d.x, d.y, d.z, d.size, d.size, d.size, d.spin, d.spin * 1.3), d.tint);
      this.drops[keep++] = d;
    }
    this.drops.length = keep;
  }
  // The road that cost the barn most: paw prints running down it to the barn, while a retried wave waits for the player.
  trail(route, clock) {
    if (!route) return;
    const { fx, pos } = this, step = fx.economy ? 2.1 : 1.5, run = this.calm ? 0 : clock * 5;
    let prev = null, i = 0;
    for (let d = 1; d < route.length - 1; d += step, i++) {
      sampleRoute(route, d, pos);
      const x = pos.x, z = pos.z;
      if (prev) {
        const dx = x - prev.x, dz = z - prev.z, n = Math.hypot(dx, dz) || 1, side = i % 2 ? 0.26 : -0.26, glow = 0.5 + 0.5 * Math.cos((d - run) * 0.42);
        fx.mark(x - dz / n * side, this.ground(x, z) + 0.06, z + dx / n * side, 0.27 + 0.07 * glow, LOSS, 0.42 + 0.53 * glow * glow, 0.01);
      }
      prev = { x, z };
    }
  }
}
