import { sampleRoute } from './camera.js';
import { billboard, place } from './instances.js';
import { FormFx } from './form-fx.js';
import { cardCode, linkCode } from '../data/v6/combine.js';

// 6.0.0 what a rule card does, seen on the field (sim event `cardEffect`, steady marks in s.cardMarks). Each card has a row in LOOKS: the thing that
// flies (a small cone, a bee, an ice splinter, an acorn), the ring it leaves, its word. A card without a row still shows: a gold ring and stars.
// All of it goes through view/effects.js's layers, the flying things are pooled, and the phone's rungs draw fewer (most()).
const rand = Math.random;
const CARD_GOLD = 0xffcf45, CREAM = 0xfff0b8;
// fly: [piece, tint, size, seconds, height of the arc]; ring: [tint, how much of the event's r]; burst: [piece, count, tint, speed]; word: a style of
// view/numbers.js; bump: the shake.
export const LOOKS = Object.freeze({
  splitCone: { ring: [0xe1ab65, 1], fly: ['chip', 0xb9793f, 0.5, 0.3, 1.5], burst: ['chip', 6, 0xe1ab65, 2.6] },
  trapDomino: { fly: ['leaf', 0xf08a35, 0.62, 0.28, 1.8], burst: ['leaf', 5, 0xf0a045, 2.2] },
  puddle: { ring: [0x9fe3ff, 1], burst: ['drop', 10, 0x9fe3ff, 2.4] },
  honeyFire: { ring: [0xff9a2e, 1], burst: ['star', 8, 0xffc34d, 2.6], flame: true },
  venomZap: { ring: [0x9be34f, 1], burst: ['drop', 10, 0xa5de49, 3], sparks: 0x8fd4ff },
  birdFall: { ring: [0xe2cba0, 1], burst: ['dust', 9, 0xe2cba0, 2.4], word: 'stomp', bump: 0.16 },
  strawDance: { ring: [0xffd774, 1], burst: ['straw', 7, 0xffffff, 2.4], startled: true, hop: true },
  highFive: { burst: ['star', 9, 0xffe27a, 2.8], glow: 0xffd34a, hop: true },
  barnKick: { ring: [0xff9a5c, 0.7], burst: ['dust', 16, 0xe2cba0, 3.6], word: 'kick', bump: 0.42, startled: true, barn: true },
  iceShards: { fly: ['star', 0xa9e6ff, 0.44, 0.28, 1.1], burst: ['drop', 8, 0xd9f8ff, 2.8], ring: [0xbfeaff, 1] },
  slipAcorn: { burst: ['dust', 3, 0xf3e6c8, 1.4], word: 'slip', spin: true },
  bigFall: { ring: [0xe9c27a, 1], burst: ['dust', 12, 0xe2cba0, 3], word: 'stomp', startled: true, crown: true, bump: 0.24 },
  threeHits: { ring: [CARD_GOLD, 1], burst: ['star', 8, 0xffd766, 3], word: 'stomp', stamp: true },
  loner: { burst: ['star', 8, 0xffe27a, 2.4], ring: [CREAM, 1] },
  neighbor: { note: true, burst: ['note', 2, 0xffe08a, 1.2], hop: true },
  babyBee: { fly: ['drop', 0xffc21f, 0.3, 0.5, 1.6], wings: true },
  logBack: { ring: [0xffb347, 1], burst: ['plank', 5, 0x8a5c3c, 2.6], bump: 0.18 },
  bowling: { ring: [0xffe9b0, 1], burst: ['star', 7, 0xfff0b0, 2.8], word: 'stomp' },
  popcorn: { ring: [CARD_GOLD, 1], acorns: 9, burst: ['star', 8, 0xffe27a, 3.2], bump: 0.16 },
  acornRain: { ring: [CARD_GOLD, 1], rain: true, burst: ['star', 14, 0xffe27a, 3.4], bump: 0.3 },
  angryBarn: { ring: [0xff6a45, 1], burst: ['smoke', 7, 0xffd9c4, 2], barn: true, angry: 0xff7a50 },
  mirrorLink: { burst: ['star', 4, 0xffe9a0, 1.6] },
  rollNut: { roll: true, burst: ['dust', 6, 0xe2cba0, 2] },
});
// 6.0.0 a card at work is told apart by its beats: its first use of the run is big and says its name; after that one big one every so often (`gap` s and
// `uses` uses since the last) with its word and its shake, and the rest are quiet: small, no word. Two cards never shout at once (`hush` s).
export const BEAT = Object.freeze({ first: 1.7, big: 1.35, quiet: 0.66, gap: 9, uses: 8, hush: 1.3, form: 4 });
const FALLBACK = { ring: [CARD_GOLD, 1], burst: ['star', 7, 0xffe27a, 2.4] };

export class CardFx {
  constructor({ fx, terrain, numbers, feel, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, enemies, village, calm });
    this.flying = [];
    this.free = [];
    this.glows = new Map();   // tower id -> { until, tint, from }
    this.links = new Map();   // mirror link -> the clock of its last flash
    this.rolls = [];
    this.spot = {};
    this.uses = new Map();    // card (with + in its big form) -> { n, at, since }
    this.forms = new FormFx(this);
    this.reset();
  }
  reset() {
    this.free.push(...this.flying);
    this.flying.length = this.rolls.length = 0;
    this.glows.clear();
    this.links.clear();
    this.uses.clear(); this.forms.reset();
    this.loudAt = -9;
    this.clock = 0; this.wordAt = -9; this.angry = 0;
  }
  // 2: this use is the card's first, 1: one of the big ones, 0: a quiet one.
  beat(card, clock, form) {
    const key = form ? card + '+' : card, u = this.uses.get(key) ?? { n: 0, at: -99, since: 0 };
    this.uses.set(key, u);
    u.since++;
    if (clock - this.loudAt < BEAT.hush || (u.n && (clock - u.at < (form ? BEAT.form : BEAT.gap) || u.since < (form ? 2 : BEAT.uses)))) return 0;
    u.at = this.loudAt = clock; u.since = 0;
    return ++u.n === 1 ? 2 : 1;
  }
  // How many of a card's pieces one event draws, by rung.
  most(n) { return Math.min(n, this.fx.crowded ? 2 : this.fx.economy ? 4 : 9); }
  throwPiece([kind, tint, size, time, arc], x, y, z, tx, ty, tz, delay = 0, wings = false) {
    if (this.flying.length > 130) return;
    const p = this.free.pop() ?? {};
    p.kind = kind; p.tint = tint; p.size = size; p.time = time; p.arc = arc; p.x = x; p.y = y; p.z = z; p.tx = tx; p.ty = ty; p.tz = tz;
    p.age = -delay; p.wings = wings; p.spin = rand() * 6;
    this.flying.push(p);
  }
  // shaft: seconds of a pillar of light over the tower as the glow starts (a tower waking).
  glow(id, seconds, tint, shaft = 0) { this.glows.set(id, { until: this.clock + seconds, from: this.clock, tint, shaft }); }
  // 6.0.0 the cards' three moments (docs/V6.md section 12): `sweepGift` (the offer opens over a swept road), `formMade` (합체), `cardLink` (이어졌다).
  moment(e, s, clock) {
    this.clock = clock;
    if (e.type === 'formMade') {
      this.forms.made(e, s, clock);
      // (The form has had its big moment: its first use need not say the name again.)
      this.uses.set(e.card + '+', { n: 1, at: clock - BEAT.form + 0.8, since: 1 });
    } else if (e.type === 'cardLink') this.forms.link(e, linkCode(e.from, e.to), clock);
  }
  // size: how big this use is drawn (view/beats.js cardSize). e.form: the card is in its big form.
  event(e, s, clock, size = 1) {
    this.clock = clock;
    const look = LOOKS[e.card] ?? FALLBACK, fx = this.fx, g = this.terrain.height(e.x, e.z), r = e.r > 0 ? e.r : 1.6;
    const beat = this.beat(e.card, clock, e.form), loud = beat > 0;
    size = Math.max(size, beat === 2 ? BEAT.first : beat ? BEAT.big : BEAT.quiet);
    if (beat === 2) {
      const code = cardCode(e.card, e.form);
      if (code >= 0) this.numbers.add('card' + e.card, code, e.x, g + 2.3, e.z, 'cardName');
      fx.ring(e.x, e.z, Math.min(6, Math.max(2.4, r * 1.25)), CARD_GOLD, 0.6, 0.9, g + 0.074);
      fx.burst('star', e.x, g + 1, e.z, 10, 0xffe27a, 3.6, true);
    }
    if (e.form && this.forms[e.card]) {
      this.forms.attack(e, s, size, loud);
      if (e.card === 'mirrorLink') this.links.set(linkKey(e.towerId, e.otherId), clock);
      return;
    }
    if (look.ring) fx.ring(e.x, e.z, size * Math.min(6, Math.max(1.8, r * look.ring[1])), look.ring[0], 0.5, 0.78, g + 0.072);
    if (look.burst) { const [kind, n, tint, speed] = look.burst; fx.burst(kind, e.x, g + 0.7, e.z, Math.ceil(n * 1.5 * size), tint, speed * 1.2, kind === 'star'); }
    if (look.sparks) fx.burst('star', e.x, g + 0.7, e.z, 6, look.sparks, 3.2);
    if (look.bump && loud) this.feel.bump(look.bump);
    // One word at a time on the field, and only from the uses that are meant to be seen (the kick of the barn always is).
    if (look.word && (beat === 1 || look.word === 'kick') && clock - this.wordAt > 0.34 && this.numbers.add(e, 0, e.x, g + 1.5, e.z, look.word)) this.wordAt = clock;
    if (look.fly) {
      if (e.ids?.length) for (let i = 0, n = this.most(e.ids.length); i < n; i++) {
        const m = this.enemies.find(e.ids[i]);
        if (m) this.throwPiece(look.fly, e.x, g + 0.6, e.z, m.x, this.terrain.height(m.x, m.z) + (m.y ?? 0) + 0.5, m.z, 0.015 * i, look.wings);
      }
      if (e.tx !== undefined) this.throwPiece(look.fly, e.x, g + 0.6, e.z, e.tx, this.terrain.height(e.tx, e.tz) + 0.4, e.tz, 0, look.wings);
    }
    if (look.startled && e.ids) for (let i = 0, n = this.most(e.ids.length); i < n; i++) {
      const m = this.enemies.find(e.ids[i]);
      if (m) fx.particle('star', m.x, this.terrain.height(m.x, m.z) + (m.y ?? 0) + this.enemies.headHeight(m) + 0.3, m.z, 0, 1.1, 0, 0xffe27a, 0.24, 0.5, 0);
    }
    if (look.startled && e.ids) this.enemies.hop(e.ids);
    if (look.hop && e.towerId != null && !this.calm) this.village.pop(e.towerId, clock);
    if (look.glow && e.towerId != null) this.glow(e.towerId, e.time ?? 2, look.glow);
    if (look.angry) { this.angry = e.time ?? 4; for (const t of s.towers) this.glow(t.id, e.time ?? 4, look.angry); }
    if (look.barn) { fx.ring(s.barn.x, s.barn.z, this.terrain.map.barn.r + 1.6, look.angry ?? 0xffb25c, 0.5, 0.82); this.village.barnHop?.(clock); }
    if (look.acorns && !this.calm) for (let i = 0, n = this.most(look.acorns); i < n; i++) {
      const a = (i / n) * 6.28 + rand(), d = r * (0.6 + 0.4 * rand()), x = e.x + d * Math.cos(a), z = e.z + d * Math.sin(a);
      this.throwPiece(['acorn', 0xffffff, 1.3, 0.4, 1.8], e.x, g + 0.5, e.z, x, this.terrain.height(x, z) + 0.2, z);
    }
    if (look.rain && !this.calm) for (let i = 0, n = fx.crowded ? 6 : fx.economy ? 12 : 26; i < n; i++) {
      const a = rand() * 6.28, d = 3.5 * Math.sqrt(rand()), x = e.x + d * Math.cos(a), z = e.z + d * Math.sin(a);
      this.throwPiece(['acorn', 0xffffff, 1.6, 0.55, 0.2], x + 0.5, g + 8, z, x, this.terrain.height(x, z) + 0.2, z, 0.03 * i);
    }
    if (look.crown) this.throwPiece(['crown', 0xffcf3a, 0.4, 0.5, 1.9], e.x, g + 0.9, e.z, e.x + 1.1, g + 0.15, e.z + 0.7);
    if (look.stamp) fx.transient('flash', e.x, g + 0.8, e.z, 1.1, 0xffe9a8, 0.14);
    if (look.note && e.otherId != null) {
      const a = s.towers.find(t => t.id === e.otherId), b = s.towers.find(t => t.id === e.towerId);
      if (a && b) this.throwPiece(['note', 0xffe08a, 0.3, 0.3, 1.6], a.x, 2.2, a.z, b.x, 2.2, b.z);
    }
    if (look.roll) this.rolls.push({ pathId: e.pathId, d0: e.d0, d1: e.d1, time: Math.max(0.2, e.time ?? 1), age: 0, puff: 0 });
    if (e.card === 'mirrorLink') this.links.set(linkKey(e.towerId, e.otherId), clock);
  }
  update(s, dt, routes, clock, fields) {
    this.clock = clock;
    const fx = this.fx, motion = this.feel.motion;
    let keep = 0;
    for (const p of this.flying) {
      p.age += dt;
      if (p.age < 0) { this.flying[keep++] = p; continue; }
      const u = p.age / p.time;
      if (u >= 1) {
        if (p.kind !== 'note') fx.particle(p.kind === 'acorn' || p.kind === 'crown' || this.forms.big?.[p.kind] ? 'star' : p.kind, p.tx, p.ty, p.tz, rand() - 0.5, 1.8, rand() - 0.5, p.kind === 'acorn' ? 0xffe27a : p.tint, 0.16, 0.3, 7);
        this.free.push(p);
        continue;
      }
      const x = p.x + (p.tx - p.x) * u, z = p.z + (p.tz - p.z) * u, y = p.y + (p.ty - p.y) * u + p.arc * 4 * u * (1 - u), spin = p.spin + p.age * 14;
      if (p.kind === 'acorn') fx.flights.add(place(x, y, z, p.size, p.size, p.size, spin, spin));
      else if (p.kind === 'crown') { fx.facingStar(x, y, z, p.size, 0x87541b); fx.facingStar(x, y + 0.02, z + 0.01, p.size * 0.8, p.tint); }
      else if (p.kind === 'note') fx.pieces.note.add(billboard(fx.camera, x, y, z, p.size), p.tint);
      else if (this.forms.big?.[p.kind]) {
        // (A model of its own: the bee faces where it flies and weaves, the cone and the bundle tumble.)
        const bee = p.kind === 'bee', sway = bee ? 0.35 * Math.sin(p.age * 26 + p.spin) : 0;
        this.forms.big[p.kind].add(place(x + sway, y, z, p.size, p.size, p.size, bee ? Math.atan2(p.tx - p.x, p.tz - p.z) : spin, bee ? 0.25 : spin), p.tint);
      }
      else (fx.pieces[p.kind] ?? fx.pieces.chip).add(place(x, y, z, p.size, p.size * (p.wings ? 0.8 : 1), p.size, spin, spin), p.tint);
      if (p.wings) { const f = 0.16 + 0.1 * Math.sin(clock * 60); fx.pieces.drop.add(place(x, y + 0.3, z, 0.42, f, 0.2, clock * 3), 0xffffff); fx.pieces.drop.add(place(x - 0.14, y, z, 0.1, 0.31, 0.31), 0x3a291f); }
      this.flying[keep++] = p;
    }
    this.flying.length = keep;
    for (let i = this.rolls.length - 1; i >= 0; i--) (this.rolls[i].big ? this.forms.snowball(this.rolls[i], dt, routes) : this.roll(this.rolls[i], dt, routes)) || this.rolls.splice(i, 1);
    if (this.glows.size) for (const [id, w] of this.glows) {
      const t = s.towers.find(v => v.id === id), left = w.until - clock;
      if (!t || left <= 0) { this.glows.delete(id); continue; }
      const lift = this.village.towers.get(id)?.lift ?? 0, k = Math.min(1, left / 0.5), beat = 0.75 + 0.25 * Math.sin(clock * 9 + id) * motion;
      fx.mark(t.x, lift + (lift ? 0 : this.terrain.height(t.x, t.z)) + 0.078, t.z, 1.75, w.tint, 0.6 * k * beat, 0.86);
      fx.glow(t.x, lift + 1.5, t.z, 1.9, w.tint, 0.38 * k * beat * this.feel.flash);
      const up = w.shaft ? 1 - (clock - w.from) / w.shaft : 0;
      if (up > 0 && this.feel.flash > 0) fx.glowShaft(t.x, lift, t.z, t.x, lift + 7, t.z, 0.34 * Math.sqrt(up) * this.feel.flash, w.tint);
    }
    for (const f of fields) if (f.kind === 'puddle') { if (f.form) this.forms.sheet(f, clock); else this.puddle(f, clock); }
    this.forms.update(s, dt, clock);
    if (s.cardMarks) this.marks(s, clock);
  }
  // 데굴 밤송이: a chestnut rolls back up the road from d0 to d1 (the hits come on their own).
  roll(r, dt, routes) {
    const route = routes.get(r.pathId);
    r.age += dt;
    if (!route || r.age >= r.time) return false;
    const u = r.age / r.time, p = sampleRoute(route, r.d0 + (r.d1 - r.d0) * u, this.spot), y = this.terrain.height(p.x, p.z) + 0.42 + 0.12 * Math.abs(Math.sin(u * 16));
    const spin = -r.age * 11, yaw = p.yaw ?? 0;
    this.fx.pieces.drop.add(place(p.x, y, p.z, 0.44, 0.44, 0.44, yaw, spin), 0x8a4f28);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + spin, b = i * 1.7, c = Math.cos(b);
      this.fx.pieces.chip.add(place(p.x + 0.46 * Math.cos(a) * c, y + 0.46 * Math.sin(a), p.z + 0.46 * Math.sin(b) * 0.8, 0.13, 0.2, 0.13, a, b), 0xd99a4c);
    }
    r.puff -= dt;
    if (r.puff <= 0) { r.puff = this.fx.economy ? 0.14 : 0.07; this.fx.particle('dust', p.x, y - 0.3, p.z, rand() - 0.5, 0.7, rand() - 0.5, 0xe2cba0, 0.3, 0.45, -0.3); }
    return true;
  }
  puddle(f, clock) {
    const y = this.terrain.height(f.x, f.z) + 0.058, k = Math.min(1, f.t / 0.5), fx = this.fx, wave = (clock * 0.55 + f.x) % 1;
    fx.mark(f.x, y, f.z, f.r, 0x4fb4e6, 0.34 * k, 0.02);
    fx.mark(f.x, y + 0.002, f.z, f.r * 0.98, 0xd4f4ff, 0.6 * k, 0.9);
    fx.mark(f.x, y + 0.003, f.z, f.r * (0.2 + 0.7 * wave), 0xffffff, 0.45 * k * (1 - wave), 0.9);
  }
  marks(s, clock) {
    const m = s.cardMarks, fx = this.fx;
    if (m.links) for (const l of m.links) {
      const flash = Math.max(0, 1 - (clock - (this.links.get(linkKey(l.a, l.b)) ?? -9)) / 0.3);
      if (m.forms?.some(([id, card]) => card === 'mirrorLink' && (id === l.a || id === l.b))) { this.forms.rainbow(l, flash, clock); continue; }
      const w = 0.07 + 0.09 * flash + 0.012 * Math.sin(clock * 11);
      fx.lightBeam(l.x, 1.15, l.z, l.tx, 1.15, l.tz, w, 0xffd166);
    }
    if (m.loners) for (const id of m.loners) {
      const t = s.towers.find(v => v.id === id);
      if (t) fx.facingStar(t.x - 0.9, 0.35 + (this.village.towers.get(id)?.lift ?? 0) + 0.06 * Math.sin(clock * 3 + id), t.z + 0.9, 0.24, 0xffd34a);
    }
    if (m.pairs && !fx.crowded) {
      const n = Math.min(m.pairs.length, fx.economy ? 4 : 8);
      for (let i = 0; i < n; i++) {
        const a = s.towers.find(t => t.id === m.pairs[i][0]), b = s.towers.find(t => t.id === m.pairs[i][1]);
        if (!a || !b) continue;
        for (let k = 1; k < 6; k++) { const u = k / 6, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; fx.mark(x, this.terrain.height(x, z) + 0.06, z, 0.13, 0xffe9a0, 0.7, 0); }
      }
    }
  }
}
const linkKey = (a, b) => a < b ? a + '-' + b : b + '-' + a;
