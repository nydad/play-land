import { MeshStandardMaterial } from 'three';
import { sampleRoute } from './camera.js';
import { place } from './instances.js';
import { cardCode, cardWord } from '../data/v6/combine.js';

// 6.0.0 합체 and 싹쓸이 선물 on the field (sim/combine.js, docs/V6.md section 15; CardFx owns the one instance). Three things:
//  - the moment (`formMade`): the card flies from the hero to the tower, the tower swallows it, squats and bursts out bigger in its dress;
//  - the dress (art/forms.js), worn by every tower of s.cardMarks.forms for as long as the form holds;
//  - the form's own attack, one drawing a card (ATTACK): a shape nothing else on the field has.
const rand = Math.random, TAU = Math.PI * 2;
const BOW = [0xff6a5c, 0xffa53f, 0xffdf55, 0x7fd06a, 0x62c0f2, 0xa78bea];
// [the burst's two tints, the piece it throws, seconds a turn of the dress takes]
const LOOK = {
  splitCone: [0xffb35a, 0xe1ab65, 'chip', 0], rollNut: [0xffffff, 0xbfe6fb, 'snow', 0], trapDomino: [0xff8a35, 0xffd04a, 'leaf', 7],
  puddle: [0xbfeaff, 0xffffff, 'snow', 9], birdFall: [0xfff4d2, 0xffdf8f, 'feather', 5], strawDance: [0xffd774, 0xff7a5c, 'straw', 4],
  babyBee: [0xffc34d, 0xffe27a, 'star', 5], venomZap: [0xa5de49, 0x8fd4ff, 'drop', 4], mirrorLink: [0xffe27a, 0xff9ad0, 'confetti', 8],
};
const FLY = 0.46, SWALLOW = 0.16, GROW = 0.06;   // seconds of the card's flight and of the squat; how much bigger the tower stands for good
const ease = u => 1 - (1 - u) ** 3;
// 0 -> 1 with a bounce past it.
const spring = u => u >= 1 ? 1 : 1 + Math.exp(-5.5 * u) * -Math.cos(u * 11);

export class FormFx {
  constructor(cards) {
    this.cards = cards;
    Object.assign(this, { fx: cards.fx, terrain: cards.terrain, numbers: cards.numbers, feel: cards.feel, enemies: cards.enemies, village: cards.village, calm: cards.calm });
    this.dresses = new Map();   // tower id -> { rec, card, born, turn, kick }
    this.sewn = new Set();
    this.making = [];           // the moments under way
    this.later = [];            // [clock, () => ...]: the beats after an attack's first
    this.ice = new Map();       // frozen puddle (its tower and place: the field's row is a fresh copy every frame) -> the clock it was first drawn
    this.gift = null;
    this.spot = {};
    // The big pieces are the game's own models, one instanced draw each and none while nobody flies.
    const assets = this.village?.assets, l = this.fx.layers;
    if (assets?.geometry && l?.layer) {
      const clay = l.own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
      this.big = {};
      for (const [kind, name] of [['cone', 'ultCone'], ['bee', 'bee'], ['ball', 'snowburr'], ['ice', 'ice'], ['bundle', 'trap'], ['gift', 'gift'], ['bird', 'birdball']])
        this.big[kind] = l.layer('form-' + kind, assets.geometry('makeProjectileGeometry', name), clay, 16);
    }
  }
  reset() {
    for (const [id, d] of this.dresses) { this.off(d); this.plain(id); }
    for (const m of this.making) this.plain(m.id);
    this.dresses.clear();
    this.whirl = null;
    this.making.length = this.later.length = 0;
    this.ice.clear();
    this.gift = null;
  }
  off(d) { this.village.batches?.remove(d.rec); }
  plain(id) { const body = this.village?.towers?.get(id); if (body) { body.form = 0; body.restYaw = null; } }
  height(x, z) { return this.terrain.height(x, z); }
  lift(t) { return this.village.towers?.get(t.id)?.lift || this.height(t.x, t.z); }
  after(seconds, run) { if (this.later.length < 60) this.later.push([this.clock + seconds, run]); }

  // ---- the moment ----
  made(e, s, clock) {
    const t = s.towers.find(v => v.id === e.towerId);
    if (!t) return;
    const h = s.hero, dist = Math.hypot(h.x - t.x, h.z - t.z);
    this.sew(e.card);
    this.making.push({ id: t.id, card: e.card, x: t.x, z: t.z, hx: h.x, hz: h.z, from: clock, fly: FLY + Math.min(0.35, dist * 0.012), stage: 0 });
    if (this.calm) return;
    // In a fight the picture stays with the thumb: the frame goes to the tower only when he stays in it, and never from a crowd he holds. The card's flight, the
    // word and the boom say the rest. (seen: the moment has the screen, so a leader's entrance waits for it: view/index.js handsBusy.)
    const quiet = s.phase !== 'wave' || !s.enemies.length, row = this.making.at(-1);
    row.seen = quiet || Math.abs(t.x - h.x) < 6 && Math.abs(t.z - h.z) < 8 && !this.cards.busy?.();
    if (row.seen) this.fx.cameraFollow?.shot?.(t.x, t.z, 1.9);
    this.fx.ring(h.x, h.z, 1.5, 0xffe27a, 0.35, 0.8, this.height(h.x, h.z) + 0.07);
  }
  make(m, s, dt) {
    const fx = this.fx, t = s.towers.find(v => v.id === m.id), age = this.clock - m.from, rec = this.village.towers?.get(m.id);
    if (!t) return false;
    const y = this.lift(t), [a, b, bit] = LOOK[m.card];
    if (age < m.fly) {
      // The card: a cream slab with a gold rim, turning over and over on its way, a tail of stars behind it.
      const u = age / m.fly, k = u * u * (3 - 2 * u), x = m.hx + (m.x - m.hx) * k, z = m.hz + (m.z - m.hz) * k, up = 1.1 + (y + 2.6 - 1.1) * k + 3.2 * 4 * u * (1 - u), spin = u * 13, big = 1 + 0.5 * Math.sin(Math.PI * u);
      fx.pieces.plank.add(place(x, up, z, 0.78 * big, 1.06 * big, 0.07, spin, 0.35), 0xffc83a);
      fx.pieces.plank.add(place(x, up, z, 0.64 * big, 0.92 * big, 0.1, spin, 0.35), 0xfff3cf);
      fx.pieces.plank.add(place(x, up, z, 0.36 * big, 0.36 * big, 0.13, spin, 0.35, 0.78), a);
      fx.glow(x, up, z, 1.7, 0xffdf7a, 0.7 * this.feel.flash);
      fx.particle('star', x, up, z, rand() - 0.5, 0.4, rand() - 0.5, rand() < 0.5 ? a : 0xffe27a, 0.24, 0.5, 1.5, true);
      return true;
    }
    if (m.stage === 0) {
      m.stage = 1;
      fx.transient('flash', m.x, y + 1.9, m.z, 1.6, 0xfff3c0, 0.2);
      fx.burst('star', m.x, y + 2.2, m.z, 8, 0xfff0a8, 2, true);
    }
    const v = (age - m.fly) / SWALLOW;
    if (v < 1) { if (rec) { rec.form = -0.3 * Math.sin(v * Math.PI / 2); rec.restYaw = null; } return true; }
    if (m.stage === 1) {
      m.stage = 2;
      const calm = this.calm, n = fx.crowded ? 0.4 : fx.economy ? 0.7 : 1;
      fx.transient('pillar', m.x, y, m.z, 2.3, a, 0.9);
      fx.ring(m.x, m.z, 6.5, a, 0.8, 0.86, y + 0.08);
      fx.ring(m.x, m.z, 4.4, b, 0.6, 0.78, y + 0.082);
      fx.ring(m.x, m.z, 2.4, 0xffffff, 0.35, 0.5, y + 0.084);
      fx.transient('flash', m.x, y + 1.8, m.z, 3.4, 0xfff3c0, 0.16);
      for (const [kind, tint, count, speed] of [[bit, a, 16, 5], [bit, b, 12, 3.6], ['star', 0xffe27a, 18, 5.2], ['confetti', 0xffffff, 10, 4.4]]) fx.burst(kind, m.x, y + 1.9, m.z, Math.ceil(count * n), tint, speed, true);
      this.numbers.add('formed' + m.id, 0, m.x, y + 3.5, m.z, 'formed');
      this.numbers.add('formName' + m.id, cardCode(m.card, true), m.x, y + 2.4, m.z, 'cardName');
      this.cards.glow(m.id, 2.6, a, calm ? 0 : 1.1);
      if (!calm) { this.village.hop?.(); this.feel.bump(0.55); this.feel.hitStop(0.1); }
      this.wear(t, m.card, true);
    }
    if (this.calm) { if (rec) { rec.form = GROW; rec.restYaw = null; } return false; }
    // It springs up, a whole turn on its foot, and settles a size bigger.
    const u = (age - m.fly - SWALLOW) / 0.9;
    if (rec) {
      rec.form = u < 1 ? GROW * spring(u) + 0.34 * Math.sin(Math.min(1, u * 2.2) * Math.PI) * (1 - u) : GROW;
      rec.restYaw = null;
      if (rec.rig) rec.rig.root.rotation.y = u < 1 ? TAU * ease(u) : 0;
    }
    if (u < 0.55 && !fx.economy) fx.particle(bit, m.x + (rand() - 0.5) * 2, y + 0.5 + 2 * rand(), m.z + (rand() - 0.5) * 2, 0, 1.4, 0, rand() < 0.5 ? a : b, 0.2, 0.7, 1, true);
    return u < 1;
  }

  // ---- the dress ----
  // Its model is built (once a card) while the field stands still behind the card sheet, not in the middle of the moment.
  sew(card) {
    if (!LOOK[card] || this.sewn.has(card) || !this.village.assets?.rig) return;
    this.sewn.add(card);
    this.village.assets.rig('makeForm', card, !this.village.batches?.portable);
  }
  wear(t, card, fresh = false) {
    const old = this.dresses.get(t.id);
    if (old?.card === card) return old;
    if (old) this.off(old);
    const batches = this.village.batches, d = { card, born: fresh ? this.clock : -9, turn: t.id, kick: 0, rec: null };
    if (batches?.attach) d.rec = batches.attach(this.village.assets.rig('makeForm', card, !batches.portable), 'form/' + card, false);   // (no shadow of its own: the tower under it has one)
    this.dresses.set(t.id, d);
    return d;
  }
  dress(s, dt) {
    const marks = s.cardMarks?.forms;
    if (!marks && !this.dresses.size) return;
    this.stamp = (this.stamp ?? 0) + 1;
    if (marks) for (const [id, card] of marks) {
      const t = s.towers.find(v => v.id === id), body = this.village.towers?.get(id);
      if (!t || !body || this.making.some(m => m.id === id && m.stage < 2)) continue;
      const d = this.wear(t, card), y = this.lift(t), [a, , , turn] = LOOK[card], still = t.stunned > 0 || t.disabled > 0, motion = this.feel.motion;
      d.stamp = this.stamp;
      if (body.form === undefined) { body.form = GROW; body.restYaw = null; }
      d.kick = Math.max(0, d.kick - dt * 1.6);
      if (turn && !still) d.turn += dt * (TAU / turn) * motion * (1 + 7 * d.kick);
      const u = (this.clock - d.born) / 0.7, pop = u < 1 ? Math.max(0.01, spring(u)) : 1;
      if (d.rec) {
        const root = d.rec.rig.root, { spin, roll } = d.rec.rig.parts, size = (body.rig?.root.scale.x ?? 1.4) * pop, beat = 1 + 0.16 * Math.sin(Math.min(1, d.kick) * Math.PI) * motion;
        root.position.set(t.x, body.lift, t.z);
        root.rotation.z = t.disabled ? 0.16 : 0;
        root.scale.set(size * beat, size * (still ? 0.94 : beat), size * beat);
        if (spin) { spin.rotation.y = d.turn; if (card !== 'strawDance') spin.position.y = spin.userData.y ??= spin.position.y; }
        if (roll) roll.rotation.x = d.turn = d.turn - (still ? 0 : dt * (0.8 + 9 * d.kick) * motion);
        this.village.batches.sync(d.rec, still ? 0xb9b4ae : 0xffffff, 0.1 * d.kick * d.kick * this.feel.flash);
      }
      // The slow second ring at its foot: this one is more than awake.
      const wave = (this.clock * 0.33 + id * 0.37) % 1;
      this.fx.mark(t.x, y + 0.074, t.z, 2.35, a, still ? 0.25 : 0.6, 0.93);
      if (!still && motion === 1) this.fx.mark(t.x, y + 0.075, t.z, 2.35 + 0.9 * wave, a, 0.5 * (1 - wave), 0.95);
    }
    for (const [id, d] of this.dresses) if (d.stamp !== this.stamp && !this.making.some(m => m.id === id)) {
      this.off(d); this.dresses.delete(id); this.plain(id);
    }
  }

  // ---- the forms at work. k: how big this use is drawn (0.7 quiet, 1 and more the one to look at) ----
  attack(e, s, k, loud) {
    const g = this.height(e.x, e.z), d = this.dresses.get(e.towerId);
    if (d) d.kick = Math.max(d.kick, loud ? 1 : 0.55);
    this[e.card](e, s, g, k, loud);
  }
  fling(kind, tint, size, time, arc, x, y, z, tx, ty, tz, delay = 0, wings = false) { this.cards.throwPiece([kind, tint, size, time, arc], x, y, z, tx, ty, tz, delay, wings); }
  // Ten big pinecones open like a fan, away from the sling.
  splitCone(e, s, g, k, loud) {
    const fx = this.fx, t = s.towers.find(v => v.id === e.towerId), a0 = t ? Math.atan2(e.z - t.z, e.x - t.x) : 0, n = fx.crowded ? 5 : 10, far = e.r * (loud ? 1.05 : 0.9);
    for (let i = 0; i < n; i++) {
      const a = a0 + (i - (n - 1) / 2) * (3.5 / n), x = e.x + far * Math.cos(a), z = e.z + far * Math.sin(a);
      this.fling('cone', 0xffffff, (loud ? 1.05 : 0.78) * k, 0.34, 1.1, e.x, g + 0.6, e.z, x, this.height(x, z) + 0.2, z, 0.008 * Math.abs(i - n / 2));
      if (loud) fx.beam(e.x + 0.8 * Math.cos(a), g + 0.5, e.z + 0.8 * Math.sin(a), e.x + 0.5 * far * Math.cos(a), g + 0.6, e.z + 0.5 * far * Math.sin(a), 0.045, 0xffd28a);
    }
    fx.transient('flash', e.x, g + 0.7, e.z, 1.5 * k, 0xffe0a0, 0.13);
    fx.ring(e.x, e.z, far, 0xffb35a, 0.36, loud ? 0.72 : 0.86, g + 0.075);
    if (loud) this.feel.bump(0.16);
  }
  rollNut(e) { this.cards.rolls.push({ pathId: e.pathId, d0: e.d0, d1: e.d1, time: Math.max(0.3, e.time ?? 1), age: 0, puff: 0, big: true, trail: [] }); }
  // The ball of snow grows as it goes, leaves a white lane behind it and bursts at the end.
  snowball(r, dt, routes) {
    const route = routes.get(r.pathId), fx = this.fx;
    r.age += dt;
    if (!route) return false;
    const u = Math.min(1, r.age / r.time), size = 0.55 + 1.15 * Math.sqrt(u), p = sampleRoute(route, r.d0 + (r.d1 - r.d0) * u, this.spot), g = this.height(p.x, p.z);
    const fade = Math.max(0, 1 - (r.age - r.time) / 0.9);
    for (const q of r.trail) fx.mark(q.x, q.g + 0.06, q.z, q.r, 0xf4fbff, 0.78 * fade, 0);
    if (u < 1) {
      const last = r.trail.at(-1);
      if (!last || (last.x - p.x) ** 2 + (last.z - p.z) ** 2 > 0.7 ** 2) r.trail.push({ x: p.x, z: p.z, g, r: size * 0.95 });
      this.big?.ball.add(place(p.x, g + size * 0.9 + 0.12 * Math.abs(Math.sin(r.age * 9)), p.z, size, size, size, p.yaw ?? 0, -r.age * (9 - 3.5 * u)));
      fx.mark(p.x, g + 0.065, p.z, size * 1.5, 0xbfe9ff, 0.5, 0.86);
      r.puff -= dt;
      if (r.puff <= 0) {
        r.puff = fx.economy ? 0.1 : 0.05;
        for (const side of [-1, 1]) fx.particle('snow', p.x, g + 0.25, p.z, side * 2.2 * Math.cos(p.yaw ?? 0), 2 + rand(), -side * 2.2 * Math.sin(p.yaw ?? 0), 0xffffff, 0.16, 0.5, 6);
        fx.particle('smoke', p.x, g + 0.3, p.z, rand() - 0.5, 0.6, rand() - 0.5, 0xf4fbff, 0.5, 0.5, -0.3);
        this.feel.bump(0.05);
      }
      return true;
    }
    if (!r.done) {
      r.done = true;
      fx.ring(p.x, p.z, 3.4, 0xffffff, 0.45, 0.7, g + 0.08);
      fx.burst('snow', p.x, g + 0.9, p.z, 16, 0xffffff, 4.2, true); fx.burst('chip', p.x, g + 0.9, p.z, 9, 0x8a5c3c, 3.6, true); fx.burst('smoke', p.x, g + 0.5, p.z, 6, 0xf4fbff, 1.8);
      this.feel.bump(0.24);
    }
    return fade > 0;
  }
  // Every pop of the row is a geyser of leaves, taller than the last, and it throws the next bundle alight.
  trapDomino(e) {
    const fx = this.fx, n = Math.min(8, e.n ?? 1), g = this.height(e.x, e.z), tg = this.height(e.tx, e.tz);
    fx.ring(e.tx, e.tz, 1.5 + 0.22 * n, n % 2 ? 0xffb03f : 0xff6a45, 0.42, 0.74, tg + 0.07);
    for (let i = 0, m = fx.crowded ? 3 : 5 + n; i < m; i++) { const a = rand() * TAU, v = 0.5 + rand() * 1.5; fx.particle('leaf', e.tx, tg + 0.3, e.tz, v * Math.cos(a), 4.2 + 0.55 * n + 2 * rand(), v * Math.sin(a), BOW[i % 3], 0.3, 0.95, 9, true); }
    fx.transient('flash', e.tx, tg + 0.6, e.tz, 1 + 0.12 * n, 0xffd28a, 0.13);
    this.fling('bundle', 0xffffff, 1.5, 0.22, 1.7, e.x, g + 0.3, e.z, e.tx, tg + 0.2, e.tz);
    if (n > 1) this.numbers.add('chain' + e.towerId, n, e.tx, tg + 1.7, e.tz, 'chained');
    this.feel.bump(Math.min(0.34, 0.08 + 0.035 * n));
  }
  puddle(e, s, g, k, loud) {
    const fx = this.fx;
    fx.ring(e.x, e.z, e.r * 1.25, 0xe6f8ff, 0.5, 0.76, g + 0.075);
    fx.burst('snow', e.x, g + 0.5, e.z, 14, 0xffffff, 3);
    if (loud) fx.sparkles(e.x, g + 0.6, e.z, 8, 2);
  }
  // The sheet itself, every frame: pale ice, a bright rim and a crown of crystals that shoot up as it freezes.
  sheet(f, clock) {
    const fx = this.fx, g = this.height(f.x, f.z), fade = Math.min(1, f.t / 0.5);
    const key = f.owner + '/' + f.x + '/' + f.z;
    let born = this.ice.get(key);
    if (born === undefined) { if (this.ice.size > 60) this.ice.clear(); this.ice.set(key, born = clock); }
    if (f.t < 0.05) this.ice.delete(key);
    const up = spring(Math.min(1, (clock - born) / 0.5)) * fade, n = fx.crowded ? 5 : fx.economy ? 7 : 10;
    fx.mark(f.x, g + 0.058, f.z, f.r, 0xe6f8ff, 0.95 * fade, 0.004);
    fx.mark(f.x, g + 0.06, f.z, f.r, 0xffffff, 0.95 * fade, 0.88);
    fx.mark(f.x, g + 0.061, f.z, f.r * 0.6, 0x9bdcfb, 0.7 * fade, 0.93);
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + f.x, r = f.r * (i % 2 ? 0.98 : 0.84), h = (i % 2 ? 0.62 : 0.95) * up;
      this.big?.ice.add(place(f.x + r * Math.cos(a), g, f.z + r * Math.sin(a), 0.8 * up, h, 0.8 * up, a * 3, 0, 0));
    }
    const a = clock * 1.3 + f.z, r = f.r * (0.3 + 0.5 * Math.abs(Math.sin(clock * 0.7)));
    fx.facingStar(f.x + r * Math.cos(a), g + 0.35, f.z + r * Math.sin(a), 0.16 * fade, 0xffffff);
  }
  // The bird comes down like a boulder and five thuds run round it.
  birdFall(e, s, g, k, loud) {
    const fx = this.fx, r = e.r;
    fx.ring(e.x, e.z, r, 0xfff0c8, 0.5, 0.7, g + 0.075); fx.ring(e.x, e.z, r * 0.6, 0xe2b77a, 0.4, 0.6, g + 0.077);
    fx.transient('scorch', e.x, g + 0.022, e.z, r * 0.55, 0x9b6a43, 0.9);
    fx.burst('dust', e.x, g + 0.3, e.z, Math.ceil(12 * k), 0xe2cba0, 3.4); fx.burst('feather', e.x, g + 1.2, e.z, Math.ceil(12 * k), 0x3a4470, 3); fx.burst('feather', e.x, g + 1, e.z, 6, 0xfff4d2, 2.4);
    for (let i = 0, n = loud ? 5 : 3; i < n; i++) {
      const a = i * TAU / n + e.x, x = e.x + 0.68 * r * Math.cos(a), z = e.z + 0.68 * r * Math.sin(a), y = this.height(x, z);
      this.fling('bird', 0xffffff, 1.9, 0.24, 0, x + 0.5, y + 6, z - 0.3, x, y + 0.3, z, 0.03 + 0.07 * i);
      this.after(0.26 + 0.07 * i, () => { fx.ring(x, z, 1.3, 0xfff0c8, 0.3, 0.72, y + 0.07); fx.burst('dust', x, y + 0.2, z, 4, 0xe2cba0, 2); });
    }
    if (loud) this.numbers.add(e, 0, e.x, g + 1.8, e.z, 'stomp');
    this.feel.bump(loud ? 0.34 : 0.14);
  }
  // The scarecrow spins on its pole and the whole ring of ground goes up with it.
  strawDance(e, s, g, k, loud) {
    const fx = this.fx, r = Math.min(7, e.r || 4), body = this.village.towers?.get(e.towerId);
    fx.ring(e.x, e.z, r, 0xffd774, 0.55, 0.84, g + 0.075); this.after(0.14, () => fx.ring(e.x, e.z, r * 0.92, 0xff9a6a, 0.5, 0.88, g + 0.076));
    for (let i = 0, n = fx.crowded ? 8 : loud ? 22 : 13; i < n; i++) {
      const a = i * TAU / n, d = r * (0.35 + 0.5 * rand()), v = 5.5;
      fx.particle('straw', e.x + d * Math.cos(a), g + 0.3, e.z + d * Math.sin(a), -v * Math.sin(a) + 1.5 * Math.cos(a), 2.6 + 2 * rand(), v * Math.cos(a) + 1.5 * Math.sin(a), i % 3 ? 0xffffff : 0xffb0a0, 1.5, 0.75, 6, true);
    }
    for (const id of e.ids ?? []) { const m = this.enemies.find(id); if (m && !fx.crowded) fx.particle('star', m.x, this.height(m.x, m.z) + this.enemies.headHeight(m) + 0.3, m.z, 0, 1.2, 0, 0xffe27a, 0.28, 0.7, 0); }
    if (e.ids) this.enemies.hop(e.ids);
    if (body?.rig && !this.calm) this.whirl = { id: e.towerId, from: this.clock };
    if (loud) this.feel.bump(0.2);
  }
  // Real bees, big and quick; the ones a baby bee's own kill sent are redder and come out of a pop of honey.
  babyBee(e, s, g, k) {
    const ty = this.height(e.tx, e.tz) + 0.5;
    this.fling('bee', e.again ? 0xffb9a0 : 0xffffff, (e.again ? 2.5 : 2.9) * Math.max(0.85, k), 0.42, 1.7 + 0.8 * rand(), e.x, g + 0.6, e.z, e.tx, ty, e.tz, 0.02 * (e.id % 4));
    if (this.popAt !== this.clock) { this.popAt = this.clock; this.fx.burst('drop', e.x, g + 0.7, e.z, e.again ? 10 : 5, e.again ? 0xff9a3c : 0xffc34d, 2.8); if (e.again) this.fx.ring(e.x, e.z, 1.9, 0xff9a3c, 0.35, 0.78, g + 0.07); }
  }
  // A green bubble bursts and lightning runs from it to everybody it took.
  venomZap(e, s, g, k, loud) {
    const fx = this.fx, most = fx.crowded ? 3 : fx.economy ? 6 : loud ? 14 : 7;
    fx.ring(e.x, e.z, e.r, 0xa5de49, 0.5, 0.66, g + 0.075); fx.ring(e.x, e.z, e.r * 0.7, 0xd9ff9a, 0.34, 0.8, g + 0.077);
    fx.transient('flash', e.x, g + 0.9, e.z, 1.7 * k, 0xc8f57a, 0.14);
    for (let i = 0, n = Math.min(most, e.ids?.length ?? 0); i < n; i++) { const m = this.enemies.find(e.ids[i]); if (m) fx.chain([[e.x, g + 0.9, e.z], [m.x, this.height(m.x, m.z) + (m.y ?? 0) + 0.5, m.z]], i % 2 ? 'storm' : 'coil', null); }
    fx.burst('drop', e.x, g + 0.8, e.z, Math.ceil(14 * k), 0xa5de49, 4); fx.burst('smoke', e.x, g + 0.5, e.z, loud ? 6 : 3, 0xbde86a, 1.7);
    if (loud) this.feel.bump(0.16);
  }
  mirrorLink(e, s, g, k, loud) { if (loud) for (const [x, z] of [[e.x, e.z], [e.tx, e.tz]]) this.fx.sparkles(x, this.height(x, z) + 2, z, 8, 2.4, false, 0.4); }
  // The rainbow between two mirrors: six bands side by side, lying like a road of light; it swells as it burns somebody.
  rainbow(l, flash, clock) {
    const fx = this.fx, dx = l.tx - l.x, dz = l.tz - l.z, len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len, n = fx.crowded ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const c = BOW[n === 3 ? i * 2 : i], o = ((i + 0.5) / n - 0.5) * 2.3, y = 1.05 + 0.1 * Math.sin(clock * 5 + i) * this.feel.motion, w = (0.14 + 0.06 * flash) * 6 / n;
      fx.beam(l.x + nx * o * 0.35, 1.9, l.z + nz * o * 0.35, l.x + dx * 0.12 + nx * o, y, l.z + dz * 0.12 + nz * o, w, c);
      fx.beam(l.x + dx * 0.12 + nx * o, y, l.z + dz * 0.12 + nz * o, l.tx - dx * 0.12 + nx * o, y, l.tz - dz * 0.12 + nz * o, w, c);
      fx.beam(l.tx - dx * 0.12 + nx * o, y, l.tz - dz * 0.12 + nz * o, l.tx + nx * o * 0.35, 1.9, l.tz + nz * o * 0.35, w, c);
    }
    for (let i = 0; i < 4; i++) { const u = (clock * 0.45 + i / 4) % 1, o = Math.sin(i * 2.1 + clock) * 0.8; fx.facingStar(l.x + dx * u + nx * o, 1.45, l.z + dz * u + nz * o, 0.2 + 0.12 * flash, 0xffffff); }
  }

  // ---- 이어졌다!: one card's fall set off another. Its name and the other's, a beat after the first, and a spark that rises between them ----
  link(e, code, clock) {
    this.clock = clock;
    this.after(0.2, () => {
      const g = this.height(e.x, e.z);
      this.numbers.add('linked', 0, e.x, g + 2.9, e.z, 'linked');
      this.numbers.add('linkPair', code, e.x, g + 2, e.z, 'linkPair');
      this.fx.ring(e.x, e.z, 3, 0xffe9a0, 0.5, 0.9, g + 0.08);
      this.fx.sparkles(e.x, g + 0.8, e.z, 8, 2.6);
    });
  }
  // ---- 싹쓸이 선물: the bundle out of the swept crowd, hopping at the hero's feet until the hand opens ----
  present(s, dt) {
    const q = s.sweepGift;
    if (!q) { this.gift = null; return; }
    const fx = this.fx, h = s.hero;
    if (this.gift?.id !== q.id) {
      this.gift = { id: q.id, age: 0, x: q.x, z: q.z, landed: false };
      const g = this.height(q.x, q.z);
      fx.burst('star', q.x, g + 1, q.z, 12, 0xffe27a, 3.4, true); fx.ring(q.x, q.z, 2.4, 0xffcf45, 0.5, 0.8, g + 0.07);
    }
    const w = this.gift, goalX = h.x + 0.95, goalZ = h.z + 0.5;
    w.age += dt;
    const u = Math.min(1, w.age / 0.6);
    let x, z, y, size = 1.9;
    if (u < 1) { x = q.x + (goalX - q.x) * u; z = q.z + (goalZ - q.z) * u; y = this.height(x, z) + 4.2 * 4 * u * (1 - u); w.x = x; w.z = z; fx.particle('star', x, y + 0.3, z, rand() - 0.5, 0.3, rand() - 0.5, 0xffe27a, 0.2, 0.5, 1, true); }
    else {
      const k = Math.min(1, dt * 9); w.x += (goalX - w.x) * k; w.z += (goalZ - w.z) * k; x = w.x; z = w.z;
      const hop = Math.abs(Math.sin((w.age - 0.6) * 7.5)) * this.feel.motion; y = this.height(x, z) + 0.55 * hop; size *= 1 + 0.12 * (1 - hop);
      if (!w.landed) { w.landed = true; fx.ring(x, z, 1.7, 0xffcf45, 0.4, 0.8, this.height(x, z) + 0.07); fx.burst('star', x, y + 0.5, z, 8, 0xffe27a, 2.4, true); }
    }
    this.big?.gift.add(place(x, y, z, size, size, size, Math.sin(w.age * 7.5) * 0.35, 0, u < 1 ? w.age * 9 : 0.16 * Math.sin(w.age * 15)));
    fx.glow(x, y + 0.6, z, 1.3, 0xffdf7a, 0.6 * this.feel.flash);
    fx.mark(x, this.height(x, z) + 0.06, z, 0.75, 0xffcf45, 0.7, 0.8);
  }
  // ---- the offer on the field: the tower a card of this hand would join wears the mark while the sheet is up (main.js draws one held frame: nothing moves) ----
  promise(s) {
    const offer = s.perks?.offer;
    if (!offer) return;
    for (const card of offer.cards) {
      // (The names this card may write on the field are painted now, behind the sheet: a new glyph sends the whole atlas up again.)
      const code = cardCode(card.id);
      this.sew(card.id);
      if (code >= 0) this.numbers.prepare?.(cardWord(code) + cardWord(code + 100));
      if (card.form?.state !== 'ready') continue;
      const t = s.towers.find(v => v.id === card.form.towerId);
      if (!t) continue;
      const y = this.lift(t), [a] = LOOK[card.id];
      this.fx.mark(t.x, y + 0.08, t.z, 2.6, a, 0.95, 0.84); this.fx.mark(t.x, y + 0.081, t.z, 3.1, 0xffcf45, 0.8, 0.94);
      this.fx.glowShaft(t.x, y, t.z, t.x, y + 9, t.z, 0.5, 0xffd968);
      this.fx.glow(t.x, y + 1.6, t.z, 3, 0xffcf45, 0.25);
      for (let i = 0; i < 6; i++) { const u = i * TAU / 6; this.fx.facingStar(t.x + 2.5 * Math.cos(u), y + 0.5, t.z + 2.5 * Math.sin(u), 0.36, 0xffe27a); }
    }
  }

  update(s, dt, clock) {
    this.clock = clock;
    for (let i = this.later.length - 1; i >= 0; i--) if (clock >= this.later[i][0]) this.later.splice(i, 1)[0][1]();
    for (let i = this.making.length - 1; i >= 0; i--) this.make(this.making[i], s, dt) || this.making.splice(i, 1);
    this.dress(s, dt);
    if (this.whirl) {
      const body = this.village.towers?.get(this.whirl.id), u = (clock - this.whirl.from) / 0.7;
      if (body?.rig) { body.rig.root.rotation.y = u < 1 ? 2 * TAU * ease(u) : 0; body.restYaw = null; }
      if (!body || u >= 1) this.whirl = null;
    }
    this.present(s, dt);
    this.promise(s);
  }
}
