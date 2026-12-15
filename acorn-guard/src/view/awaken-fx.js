// 초소 각성 (tower awakening, 3.1.5) on the field: one cue for every ability's firing (sim `ability` events) and the ground patches
// that last a few seconds (embers, ice sheets). Everything goes through the existing fx layers (marks, glows, flames, particles, bolts):
// no new material, no per-frame allocation (the burn sums are pooled rows), and the particles ask fx.room() through burst()/particle().
import { Sphere } from 'three';

const GOLD = 0xffd45a;
// The prism's kills shine in the colours of its rainbow, one per stack.
const RAINBOW = [0xff6a6a, 0xffb347, 0xffe66b, 0x7be07b, 0x6bc7ff, 0xb28cff];
const SHOWER_LIMIT = 16;
// 불씨 포탄 (3.2.0): the patch is the player's own fire, so it is drawn as one: a scorched dark ground with amber and gold flame tongues and
// rising sparks. No ring and no red or orange fill: those are what the enemies' warnings (ambush, roars, enrage rings) are made of.
const SCORCH = 0x1a110b, SCORCH_CORE = 0x2c1809, EMBER_GLOW = 0xff8a24, HOT_GLOW = 0xffb040;
const COAL = 0xff7a1c, COAL_HOT = 0xffb83a, COAL_DEEP = 0xd9480e;
const TONGUE_CORE = 0xffc94a, TONGUE_WHITE = 0xfff0b8, SPARK = [0xffd27a, 0xffb347, 0xffe9a6];
// 3.2.3 바닥에 불 (the burning log's trail, sim fields of kind 'fire'): the same fire as the ember patch, drawn warmer and taller: a charred road
// under red-orange tongues with a yellow core and a hot red glow, no coals (the patches are small and many). Its own budget: the trail is ten
// patches of the same cast, so a rung that shows nine ember patches shows about as many of these.
const ROAD_CHAR = 0x1b0e08, ROAD_HOT = 0x4a1a0c, FIRE_OUT = 0xff8e66, FIRE_CORE = 0xffd36a, FIRE_GLOW = 0xff5a22, FIRE_SPARK = [0xffb347, 0xff7a3a, 0xffe08a];
const FIRE_PATCHES = [12, 8, 5];
const FIRE_TONGUES = [6, 4, 3];
// How many patches, tongues per patch (by awakening tier I and II) and burning bodies' flames one frame draws, on the full, the economy
// (phone) and the crowded rungs of the graphics governor (view/tiers.js). The ground fields themselves are never capped here: the sim's.
const PATCHES = [9, 5, 3];
const TONGUES = [[9, 14], [5, 8], [3, 4]];
const COALS = [[10, 15], [6, 9], [3, 5]];
const BODY_FLAMES = [10, 4, 0];
// 3.3.0 스컹크's cloud (sim fields of kind 'musk'): a sour green haze on the road with slow wisps. At most this many clouds a frame, by rung (the sim holds 6).
const MUSK_COLOR = 0x9fcf5a, MUSK_DEEP = 0x5f8a3a, MUSK_GLOW = 0xcbe87c, MUSK_WISP = 0xb4d874;
const CLOUDS = [4, 3, 2];
const BURN_EVERY = 1;            // seconds between one patch's burn numbers
const NONE = [];

// The ground patches of the awakened towers (embers, ice sheets) are drawn from the sim's own field list every frame (`sim.fields`:
// kind, x, z, r, t), so the disc is exactly where the patch burns, moves with it, and goes with it at a wave start. Nothing here mirrors an
// event any more; the `ability` events only throw the landing burst.
export class AwakenFx {
  constructor(fx, terrain, enemies, numbers = null) {
    this.fx = fx;
    this.terrain = terrain;
    this.enemies = enemies;
    this.numbers = numbers;
    this.step = 0;
    this.clock = 0;
    this.frame = 0;
    this.born = new WeakMap();        // field -> the view clock when it was first drawn (flames spring up)
    this.fire = new Map();            // enemy id -> frame it stood in a patch (a stamp, so nothing is cleared per frame)
    this.embers = [];                 // this frame's ember fields
    this.rows = [];                   // per patch: the burn since the last number { f, x, z, r, sum, due, alive, id }
    this.freeRows = [];
    this.uid = 0;
    this.sphere = new Sphere();
    // 3.6.0 손맛 한 방: the payload of the fire a thrown log lays while it is still in the air (every patch of one throw shares it): those patches are
    // neither drawn nor set bodies alight before it lands (view/hand-feel.js); null when nothing is held.
    this.heldFire = null;
  }
  // 3.6.0 the fire of the log thrown at (x, z): the sim lays its first patch there in the throw itself (sim/combat.js startUlt layFire).
  holdFire(fields, x, z) {
    if (this.heldFire !== null) return;
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (f.kind === 'fire' && f.x === x && f.z === z) { this.heldFire = f.p; return; }
    }
  }
  reset() {
    this.heldFire = null;
    this.fire.clear();
    this.embers.length = 0;
    this.freeRows.push(...this.rows);
    this.rows.length = 0;
    this.frame = 0;
  }
  // Every frame, before the bodies are drawn: which ground bodies stand in an ember patch (they glow, see Enemies).
  mark(fields, list) {
    this.frame++;
    const embers = this.embers;
    embers.length = 0;
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (f.kind === 'ember' || (f.kind === 'fire' && (this.heldFire === null || f.p !== this.heldFire))) embers.push(f);
    }
    if (!embers.length) return;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.hp <= 0 || b.flying || (b.hidden && !b.revealed)) continue;
      for (let k = 0; k < embers.length; k++) {
        const f = embers[k];
        if ((b.x - f.x) ** 2 + (b.z - f.z) ** 2 <= (f.r + b.size) ** 2) { this.fire.set(b.id, this.frame); break; }
      }
    }
    // Ids of bodies that left are forgotten now and then, not every frame.
    if (this.fire.size > 640) for (const [id, at] of this.fire) if (at < this.frame - 2) this.fire.delete(id);
  }
  burning(e) {
    return this.embers.length > 0 && this.fire.get(e.id) === this.frame;
  }
  // A blast `dot` (an ember tick) on body m: added to its patch's sum, shown about once a second as one amber number ("불씨 312").
  burnDot(m, dmg) {
    let best = null, near = Infinity;
    for (let i = 0; i < this.embers.length; i++) {
      const f = this.embers[i], d = (f.x - m.x) ** 2 + (f.z - m.z) ** 2;
      if (d <= (f.r + (m.size ?? 0.6)) ** 2 && d < near) { best = f; near = d; }
    }
    let row = null;
    if (best !== null) {
      row = this.rowOf(best) ?? this.row(best);
      // A trail's patches share one row: its number stands over the body that burned last.
      if (best.kind === 'fire') { row.x = m.x; row.z = m.z; }
    } else {
      // The patch ended in the tick that burned this body (or a wave start emptied the fields): its row still takes the last of it.
      for (let i = 0; i < this.rows.length; i++) {
        const r = this.rows[i];
        if (!r.alive && (r.x - m.x) ** 2 + (r.z - m.z) ** 2 <= (r.r + (m.size ?? 0.6)) ** 2) { row = r; break; }
      }
    }
    if (row === null) return;
    row.sum += dmg;
    if (row.due === 0) row.due = this.clock + BURN_EVERY;
  }
  row(f) {
    const r = this.freeRows.pop() ?? { id: --this.uid };
    r.f = f; r.x = f.x; r.z = f.z; r.r = f.r; r.sum = 0; r.due = 0; r.alive = true;
    this.rows.push(r);
    return r;
  }
  // One `ability` event of the sim.
  // s: the sim state (3.4.0: the towers 종소리 응원 hasted).
  event(e, s = null) {
    const { fx } = this, g = this.terrain.height(e.x, e.z);
    switch (e.id) {
      // 3.4.0 홀씨 소나기 (fluff): small puffs fan out from the burst to each flyer the shower reached, and burst there.
      case 'seedShower': {
        const n = Math.min(e.ids?.length ?? 0, SHOWER_LIMIT), y0 = this.skyAt(e.x, e.z);
        fx.sparkles(e.x, y0, e.z, fx.economy ? 4 : 8, 2.2, false, 0.2);
        for (let i = 0; i < n; i++) {
          const m = this.enemies.find?.(e.ids[i]);
          if (!m) continue;
          const y = (m.flying ? Math.max(2.2, m.y) : m.y ?? 0) + 0.3;
          for (let k = 1; k <= 3; k++) {
            const u = k / 4;
            fx.particle('feather', e.x + (m.x - e.x) * u, y0 + (y - y0) * u + 0.4 * Math.sin(Math.PI * u), e.z + (m.z - e.z) * u,
              (m.x - e.x) * 0.8, 0.3, (m.z - e.z) * 0.8, 0xfff4d2, 0.11, 0.35 + 0.1 * k, 0.4);
          }
          fx.transient('wave', m.x, y, m.z, 0.8, 0xfff4d2, 0.3, 0.8);
          fx.burst('star', m.x, y, m.z, 2, GOLD, 1.1);
        }
        break;
      }
      // 3.4.0 짚 분신 (decoy): the second straw figure takes the stop and topples (the rig does that, village.twin): straw and a gold ring.
      case 'strawTwin':
        fx.burst('straw', e.x, g + 1.2, e.z, 6, 0xffffff, 1.6, true);
        fx.ring(e.x, e.z, 1.9, GOLD, 0.5, 0.82, g + 0.07);
        fx.sparkles(e.x, g + 1.4, e.z, 6, 1.6);
        break;
      // 3.4.0 종소리 응원 (chime): blue sparkles round every tower its bells hasted, and a bright note over the chime.
      case 'bellCheer': {
        fx.burst('note', e.x, g + 2.3, e.z, 3, 0xbfe8ff, 1.4);
        const towers = s?.towers ?? NONE;
        for (const id of e.ids ?? NONE) {
          let t = null;
          for (const o of towers) if (o.id === id) { t = o; break; }
          if (!t) continue;
          const tg = this.terrain.height(t.x, t.z);
          fx.sparkles(t.x, tg + 1.5, t.z, fx.economy ? 4 : 7, 1.4, false, 0.5);
          fx.glow(t.x, tg + 1.3, t.z, 1.5, 0x8fd8ff, 0.6 * fx.feel.flash);
        }
        break;
      }
      case 'vital':
        // A golden dart through the line it pierced.
        fx.chain([[e.x, 1.5, e.z], [e.tx, 0.9, e.tz], [e.ex, 0.9, e.ez]], 'vital', null, false, 1);
        // A gold streak along its whole length: a bright bead every few metres (the chain's own bolt is a thin one).
        for (let i = 1, n = Math.min(8, Math.ceil(Math.hypot(e.ex - e.x, e.ez - e.z) / 2.5)); i <= n; i++) {
          const k = i / n;
          fx.transient('flash', e.x + (e.ex - e.x) * k, 1.5 - 0.6 * k, e.z + (e.ez - e.z) * k, 1.1, GOLD, 0.4);
        }
        fx.transient('flash', e.tx, 1, e.tz, 1.8, GOLD, 0.4);
        fx.burst('star', e.ex, 0.9, e.ez, 5, GOLD, 1.8);
        break;
      case 'shower': {
        // The pinecones fall on every body in reach.
        fx.ring(e.x, e.z, 2.6, GOLD, 0.5, 0.82, g + 0.07);
        const n = Math.min(e.ids.length, SHOWER_LIMIT);
        for (let i = 0; i < n; i++) {
          const m = this.enemies.find(e.ids[i]);
          if (!m) continue;
          fx.particle('chip', m.x, 4.2 + (i % 3) * 0.5, m.z, 0, -15, 0, 0xb9783a, 0.24, 0.3, 0);
          fx.burst('leaf', m.x, (m.y ?? 0) + 0.6, m.z, 1, 0xe39a3a, 1.2);
        }
        break;
      }
      case 'ember':
        // The shell lands: a puff of dark smoke and a handful of gold sparks (the patch itself is drawn from the sim's field, see update).
        fx.burst('smoke', e.x, g + 0.3, e.z, 3, 0x3a2a22, 1.2);
        fx.burst('star', e.x, g + 0.4, e.z, 5, 0xffc15a, 1.8);
        break;
      case 'iceField':
        fx.ring(e.x, e.z, e.r * 1.1, 0xdff6ff, 0.45, 0.8, g + 0.07);
        fx.burst('snow', e.x, g + 0.5, e.z, 8, 0xeaffff, 1.8);
        break;
      case 'tsunami':
        fx.transient('wave', e.x, g + 0.09, e.z, e.r * 1.1, 0xbdeeff, 0.75, 0.6);
        fx.ring(e.x, e.z, e.r * 0.6, 0x7fdbff, 0.6, 0.8, g + 0.08);
        fx.burst('drop', e.x, g + 0.5, e.z, 14, 0x98e2f5, 2.6);
        break;
      case 'chainSpike':
        fx.ring(e.x, e.z, 1.1 + 0.3 * e.n * 0.25, 0xffb347, 0.3, 0.8, g + 0.07);
        fx.burst('chip', e.x, g + 0.5, e.z, 4 + e.n, 0xd6a456, 2.4);
        break;
      case 'legion':
        fx.burst('drop', e.tx, g + 0.6, e.tz, 4, 0x9bd94a, 1.3);
        fx.burst('drop', e.x, g + 0.6, e.z, 3, 0x9bd94a, 1);
        break;
      case 'lethal':
        fx.ring(e.x, e.z, e.r, 0x9be15a, 0.55, 0.8, g + 0.07);
        fx.burst('drop', e.x, g + 0.6, e.z, 10, 0x8fd44a, 2);
        break;
      case 'bolt':
        // The strike lands out of a bright sky (the arcs themselves come as a `chain` event).
        fx.transient('flash', e.tx, 1.4, e.tz, 3, 0xfff1a0, 0.45);
        fx.ring(e.tx, e.tz, 2.2, 0xfff1a0, 0.4, 0.82, this.terrain.height(e.tx, e.tz) + 0.07);
        fx.burst('star', e.tx, 1, e.tz, 8, 0xfff1a0, 2.4);
        break;
      case 'focus':
        fx.chain([[e.tx, 1, e.tz], [e.ex, 1, e.ez]], 'focus', null, false, 1);
        fx.burst('star', e.ex, 1, e.ez, 3, 0xfff0b0, 1.6);
        break;
      case 'rainbow':
        fx.burst('star', e.x, g + 2.3, e.z, 3, RAINBOW[e.stack % RAINBOW.length], 1.5);
        fx.transient('flash', e.x, g + 1.4, e.z, 1.2, RAINBOW[e.stack % RAINBOW.length], 0.35);
        break;
    }
  }
  // Where a seed shower bursts in the air: over the flyer nearest (x, z), or 2 m up.
  skyAt(x, z) {
    let best = null, d = 9;
    for (const m of this.enemies.byId?.values() ?? NONE) {
      if (!m.flying) continue;
      const dd = (m.x - x) ** 2 + (m.z - z) ** 2;
      if (dd < d) { d = dd; best = m; }
    }
    return best ? Math.max(2.2, best.y) + 0.3 : 2;
  }
  // Every frame: the patches on the ground (and a few sparks over them), the flames on the bodies in the embers, the burn numbers.
  update(dt, fields = NONE, list = NONE) {
    const { fx } = this;
    this.step++;
    this.clock += dt;
    const tier = fx.crowded ? 2 : fx.economy ? 1 : 0, calm = fx.feel.motion < 1;
    for (let i = 0; i < this.rows.length; i++) this.rows[i].alive = false;
    let patches = 0, trail = 0, clouds = 0;
    // The newest patches first: when there are more than the rung draws, the oldest (about to run out) go dark first.
    for (let i = fields.length - 1; i >= 0; i--) {
      const f = fields[i];
      if (f.kind === 'ember') {
        const row = this.rowOf(f);
        if (row !== null) { row.alive = true; row.x = f.x; row.z = f.z; row.r = f.r; }
        if (patches < PATCHES[tier] && this.visible(f)) { patches++; this.ember(f, tier, calm); }
      } else if (f.kind === 'fire') {
        if (this.heldFire !== null && f.p === this.heldFire) continue;
        const row = this.rowOf(f);
        if (row !== null) { row.alive = true; row.r = f.r; }
        if (trail < FIRE_PATCHES[tier] && this.visible(f)) { trail++; this.trail(f, tier, calm); }
      } else if (f.kind === 'ice' && patches < PATCHES[tier] && this.visible(f)) { patches++; this.ice(f); }
      else if (f.kind === 'musk' && clouds < CLOUDS[tier] && this.visible(f)) { clouds++; this.musk(f, tier, calm); }
    }
    if (this.embers.length && BODY_FLAMES[tier]) this.bodyFlames(list, BODY_FLAMES[tier], calm);
    this.flushBurn();
  }
  rowOf(f) {
    // The patches of one trail share their cast's payload (and so one row).
    for (let i = 0; i < this.rows.length; i++) {
      const g = this.rows[i].f;
      if (g === f || (f.kind === 'fire' && g?.kind === 'fire' && g.p === f.p)) return this.rows[i];
    }
    return null;
  }
  // Is a sphere of radius r at (x, y, z) in the camera's view? (Always, before the first frame has a frustum.)
  inView(x, y, z, r) {
    const frustum = this.enemies.frustum;
    if (!frustum) return true;
    this.sphere.center.set(x, y, z);
    this.sphere.radius = r;
    return frustum.intersectsSphere(this.sphere);
  }
  // A patch wholly outside the camera's view costs nothing.
  visible(f) {
    return this.inView(f.x, 0.5, f.z, f.r + 1);
  }
  // The scorched ground, the coals, the flame tongues and the sparks of one ember patch. Tier II (a wider patch) has more of each, taller
  // and hotter (white-yellow cores, brighter coals).
  ember(f, tier, calm) {
    const { fx } = this, ground = this.terrain.height(f.x, f.z), y = ground + 0.05, k = this.step;
    const heat = Math.max(0, Math.min(1, (f.r - 2.2) / 0.6)), fade = Math.min(1, f.t * 2);
    let born = this.born.get(f);
    if (born === undefined) this.born.set(f, born = this.clock);
    const rise = Math.min(1, (this.clock - born) * 5) * fade, hot = heat > 0.5 ? 1 : 0;
    fx.mark(f.x, y, f.z, f.r * 1.04, SCORCH, 0.8 * fade, 0);
    fx.mark(f.x, y + 0.003, f.z, f.r * 0.64, SCORCH_CORE, 0.5 * fade, 0);
    // Coals: small hot spots lying on the char, flickering out of step.
    const coals = COALS[tier][hot];
    for (let j = 0; j < coals; j++) {
      const a = j * 2.39996 + f.x * 1.7, rr = f.r * 0.9 * Math.sqrt((j + 0.5) / coals);
      const glow = calm ? 0.8 : 0.55 + 0.45 * Math.abs(Math.sin(k * 0.13 + j * 1.3 + f.z));
      fx.mark(f.x + Math.cos(a) * rr, y + 0.006, f.z + Math.sin(a) * rr, 0.17 + 0.2 * ((j * 7) % 5) / 4 + 0.05 * heat,
        j % 3 === 0 ? COAL_HOT : j % 3 === 1 ? COAL : COAL_DEEP, (0.5 + 0.4 * heat) * glow * fade, 0);
    }
    fx.glow(f.x, y + 0.2, f.z, f.r * 0.5, hot ? HOT_GLOW : EMBER_GLOW, 0.22 * rise);
    const n = TONGUES[tier][hot];
    for (let j = 0; j < n; j++) {
      // Tongues stand round the edge (so the size of the patch reads), on an inner ring, and a few in the middle.
      const ring = j % 3 === 0 ? 0.5 : j % 7 === 6 ? 0.1 : 0.88, a = j * 2.39996 + f.z + (calm ? 0 : 0.12 * Math.sin(k * 0.02 + j));
      const rr = f.r * ring * (0.94 + (calm ? 0 : 0.06 * Math.sin(k * 0.11 + j * 2.3)));
      const lick = calm ? 0.7 : 0.5 + 0.5 * Math.abs(Math.sin(k * 0.19 + j * 1.9 + f.x));
      const h = (0.65 + 0.75 * lick) * (1 + 0.45 * heat) * rise, w = 0.22 + 0.07 * lick + 0.05 * heat;
      const x = f.x + Math.cos(a) * rr, z = f.z + Math.sin(a) * rr, lean = calm ? 0 : 0.18 * Math.sin(k * 0.09 + j * 1.7);
      fx.flame(x, y, z, w, h, 0xffffff, lean, 0.12 * Math.cos(k * 0.07 + j), j * 1.9);
      fx.flame(x, y, z, w * 0.55, h * 0.66, hot ? TONGUE_WHITE : TONGUE_CORE, lean, 0.12 * Math.cos(k * 0.07 + j), j * 1.9);
      if (j % 2 === 0) fx.glow(x, y + h * 0.35, z, 0.55 + 0.2 * heat, EMBER_GLOW, 0.5 * rise * (calm ? 0.8 : 0.7 + 0.3 * lick));
    }
    // Sparks rise off the patch (the particle budget decides: the phone rungs give fewer, the crowded one none).
    if (k % (tier ? 6 : 3) === 0 && fx.room(false) > 0 && rise > 0.5) {
      const a = (k * 2.4 + f.x * 5) % 6.28, r = f.r * 0.85 * ((k * 0.37 + f.z) % 1);
      fx.particle('star', f.x + Math.cos(a) * r, y + 0.2, f.z + Math.sin(a) * r, 0.25 * Math.cos(k), 1.7 + 0.5 * heat, 0.25 * Math.sin(k),
        SPARK[k % 3], 0.1, 0.8, 0);
    }
  }
  // One patch of the burning log's fire: char on the road, flame tongues standing round it and in it, a hot glow and a spark now and then.
  trail(f, tier, calm) {
    const { fx } = this, ground = this.terrain.height(f.x, f.z), y = ground + 0.05, k = this.step;
    const fade = Math.min(1, f.t * 2);
    let born = this.born.get(f);
    if (born === undefined) {
      this.born.set(f, born = this.clock);
      fx.burst('smoke', f.x, ground + 0.3, f.z, 2, 0x2e1c14, 1);
    }
    const rise = Math.min(1, (this.clock - born) * 6) * fade, big = f.r > 1.4 ? 1 : 0;
    fx.mark(f.x, y, f.z, f.r * 1.05, ROAD_CHAR, 0.78 * fade, 0);
    fx.mark(f.x, y + 0.003, f.z, f.r * 0.62, ROAD_HOT, 0.55 * fade, 0);
    fx.mark(f.x, y + 0.006, f.z, f.r * 0.85, FIRE_GLOW, 0.32 * fade * (calm ? 0.9 : 0.75 + 0.25 * Math.sin(k * 0.17 + f.x)), 0.4);
    fx.glow(f.x, y + 0.25, f.z, f.r * 0.8, FIRE_GLOW, 0.3 * rise);
    const n = FIRE_TONGUES[tier] + (tier === 0 ? big : 0);
    for (let j = 0; j < n; j++) {
      const ring = j === 0 ? 0.1 : 0.62, a = j * 2.39996 + f.z + (calm ? 0 : 0.14 * Math.sin(k * 0.025 + j));
      const rr = f.r * ring * (0.92 + (calm ? 0 : 0.08 * Math.sin(k * 0.12 + j * 2.1)));
      const lick = calm ? 0.7 : 0.5 + 0.5 * Math.abs(Math.sin(k * 0.21 + j * 1.7 + f.x));
      const h = (1.05 + 1.0 * lick) * (1 + 0.35 * big) * rise, w = 0.38 + 0.08 * lick + 0.06 * big;
      const x = f.x + Math.cos(a) * rr, z = f.z + Math.sin(a) * rr, lean = calm ? 0 : 0.2 * Math.sin(k * 0.1 + j * 1.5);
      fx.flame(x, y, z, w, h, FIRE_OUT, lean, 0.1 * Math.cos(k * 0.08 + j), j * 1.7);
      fx.flame(x, y, z, w * 0.55, h * 0.64, FIRE_CORE, lean, 0.1 * Math.cos(k * 0.08 + j), j * 1.7);
    }
    if (k % (tier ? 7 : 4) === 0 && fx.room(false) > 0 && rise > 0.5) {
      const a = (k * 2.1 + f.x * 5) % 6.28, r = f.r * 0.8 * ((k * 0.31 + f.z) % 1);
      fx.particle('star', f.x + Math.cos(a) * r, y + 0.25, f.z + Math.sin(a) * r, 0.3 * Math.cos(k), 2 + 0.6 * big, 0.3 * Math.sin(k),
        FIRE_SPARK[k % 3], 0.11, 0.85, 0);
    }
  }
  // A body standing in a patch burns: a flame on its back and a spark now and then (the amber tint is Enemies' own, see `burning`).
  bodyFlames(list, cap, calm) {
    const { fx } = this, k = this.step;
    let n = 0;
    for (let i = 0; i < list.length && n < cap; i++) {
      const b = list[i];
      if (!this.burning(b) || b.hp <= 0) continue;
      if (!this.visibleBody(b)) continue;
      n++;
      const lick = calm ? 0.7 : 0.5 + 0.5 * Math.abs(Math.sin(k * 0.23 + b.id * 1.7)), head = this.enemies.headHeight(b);
      const ground = this.terrain.height(b.x, b.z) + (b.y ?? 0), w = 0.16 + 0.1 * b.size, h = (0.3 + 0.28 * lick) * (0.8 + 0.5 * b.size);
      const x = b.x + 0.25 * b.size * Math.sin(b.id + k * 0.05), z = b.z + 0.25 * b.size * Math.cos(b.id + k * 0.05), y = ground + head * 0.5;
      fx.flame(x, y, z, w, h, 0xffffff, 0.15 * Math.sin(k * 0.1 + b.id), 0.15 * Math.cos(k * 0.08 + b.id), b.id);
      fx.flame(x, y, z, w * 0.5, h * 0.66, TONGUE_CORE, 0, 0, b.id);
      if ((k + b.id) % 9 === 0 && fx.room(false) > 0)
        fx.particle('star', x, y + h, z, 0.2 * Math.sin(b.id + k), 1.5, 0.2 * Math.cos(b.id + k), SPARK[(k + b.id) % 3], 0.08, 0.55, 0);
    }
  }
  visibleBody(b) {
    return this.inView(b.x, 0.7, b.z, Math.max(1.2, b.size * 2));
  }
  // Each patch's burn since its last number: one amber "불씨 N" over the patch, about once a second (or at once when the patch is gone).
  flushBurn() {
    const rows = this.rows;
    let keep = 0;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r.sum > 0 && this.numbers && (!r.alive || this.clock >= r.due)) {
        this.numbers.add(r.id, r.sum, r.x, this.terrain.height(r.x, r.z) + 1.9, r.z, 'burn', false, 0, false, false, false, 0.2);
        r.sum = 0; r.due = 0;
      }
      if (!r.alive && r.sum === 0) { r.f = null; this.freeRows.push(r); continue; }
      rows[keep++] = r;
    }
    rows.length = keep;
  }
  // One skunk cloud: a green haze that swells over its first third of a second and fades over the last half second, a soft glow over it, and a wisp now
  // and then (the particle budget decides: the phone rungs give fewer).
  musk(f, tier, calm) {
    const { fx } = this, y = this.terrain.height(f.x, f.z) + 0.05, k = this.step, fade = Math.min(1, f.t * 2);
    let born = this.born.get(f);
    if (born === undefined) this.born.set(f, born = this.clock);
    const rise = Math.min(1, (this.clock - born) * 3) * fade, swell = f.r * (0.6 + 0.4 * Math.min(1, (this.clock - born) * 3)) * (calm ? 1 : 1 + 0.025 * Math.sin(k * 0.12 + f.x));
    fx.mark(f.x, y, f.z, swell, MUSK_DEEP, 0.3 * fade, 0.3);
    fx.mark(f.x, y + 0.004, f.z, swell * 0.7, MUSK_COLOR, 0.24 * fade, 0.55);
    fx.glow(f.x, y + 0.8, f.z, swell * 0.9, MUSK_GLOW, 0.14 * rise);
    if (k % (tier ? 9 : 5) === 0 && fx.room(false) > 0 && rise > 0.4) {
      const a = (k * 2.3 + f.x * 3) % 6.28, r = f.r * 0.8 * ((k * 0.31 + f.z) % 1);
      fx.particle('smoke', f.x + Math.cos(a) * r, y + 0.25, f.z + Math.sin(a) * r, 0.15 * Math.cos(k), 0.7, 0.15 * Math.sin(k), MUSK_WISP, 0.45, 1.2, -0.1);
    }
  }
  ice(f) {
    const { fx } = this, y = this.terrain.height(f.x, f.z) + 0.05, fade = Math.min(1, f.t * 2);
    fx.mark(f.x, y, f.z, f.r, 0xbfe8ff, 0.5 * fade, 0);
    fx.mark(f.x, y + 0.004, f.z, f.r, 0xffffff, 0.9 * fade, 0.9);
    if (this.step % 9 === 0) {
      const a = (this.step * 1.7 + f.z) % 6.28, r = f.r * 0.8 * ((this.step * 0.29 + f.x) % 1);
      fx.particle('star', f.x + Math.cos(a) * r, y + 0.15, f.z + Math.sin(a) * r, 0, 1.1, 0, 0xe4faff, 0.1, 0.5, 0);
    }
  }
}
