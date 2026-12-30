import { rng, clamp, smooth, lerp, TAU } from './course.js';
import { poly, line } from './primitives.js';
import { PALETTES } from './trails.js';
import { CityRun, paintCityObject } from './city2d.js';

// CPU renderer for devices with no accelerated WebGL. The same 3D racing
// surface is projected into strips; rider poses are baked from RiderModel.
// Distance sorting also handles overhangs, jumps and changes in grade.
const CUT = 206;
const segments = [
  -8, -7, -6, -5.25, -4.5, -3.75, -3.1, -2.5, -2, -1.5, -1, -0.5, 0, 0.6, 1.2, 1.8, 2.4, 3, 4, 5, 6, 7, 8, 9, 10, 12,
  14, 16, 18, 20, 22, 24, 27, 30, 33, 36, 40, 44, 48, 52, 57, 62, 68, 74, 80, 86, 92, 98, 105, 112, 119, 126, 134, 142,
  150, 158, 166, 174, 182, 190, 198, 206,
];
const circ = (g, x, y, w, h, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, TAU);
  g.fill();
};
function decorations(c) {
  let r = rng(c.data.seed * 13),
    items = [];
  const add = (s, x, type, props) => items.push({ s, x, type, ...props });
  const w = (s) => c.width(s);
  for (let s = -10; s < c.length + 209; s += 3 + r() * 2.6) {
    let region = c.sector(s)[2];
    if (region === 'bridge' || region === 'ice') continue;
    for (let side of [-1, 1]) {
      let outside = region === 'ridge' && side === (c.zone === 1 ? -1 : 1);
      if (outside) continue;
      const walls = region === 'canyon' || region === 'ridge';
      if ((walls && r() < 0.79) || r() < 0.16) {
        const idx = Math.floor(4 * r());
        add(s, side * (w(s) + (walls ? 9 : 19) + r() * 8), 'crag', {
          h: walls ? 17 + 17 * r() : 12 + 15 * r(),
          idx,
          offset: -1.1,
        });
      }
      const density = region === 'woods' ? 0.979 : walls ? 0.55 : 0.83;
      for (let j = 0; j < 2; j++)
        if (r() < (j === 1 ? density * 0.61 : density)) {
          const dist = j * 8 + 2.3 + r() * 5.2;
          const h = 6.5 + r() * 8 + j * 4.8;
          add(s, side * (w(s) + dist), 'fir', {
            h,
            idx: Math.floor(3 * r()),
            offset: Math.sin(s * 0.15) * 0.5 + 0.38 + j * 0.42,
          });
          if (j === 0 && side === c.data.shadeSide && h > 9) add(s - 1, side * (w(s) + dist), 'shade', { h, side });
        }
      if (r() < 0.37)
        add(s + 1, side * (w(s) + 1.9 + r() * 2.3), 'stone', {
          h: 1.94 + r() * 2.2,
          idx: Math.floor(4 * r()),
          offset: 0.26,
        });
    }
  }
  for (let s = 0; s < c.length + 90; s += 6) {
    const [st, , kind] = c.sector(s),
      event = ['finish', 'start', 'park'].includes(kind);
    const bridge = kind === 'bridge',
      ice = kind === 'ice';
    if (bridge && (s - st) % 66 < 6) add(s, 0, 'arch');
    if (ice && (s - st) % 18 < 6) {
      const stop = c.data.sectors.find(([p]) => p > s)?.[0] ?? c.length;
      add(s, 0, 'ice', { entry: s - st < 6, stop: Math.min(s + 18, stop) });
    }
    for (let side of [-1, 1]) {
      const x = w(s) * side;
      if (!bridge && !ice) {
        if ((event && s % 24 === 0) || (!event && s % 48 === 0)) add(s, x, 'flag', { side });
        if (event && s % 60 < 24) add(s, x, 'sign', { side });
        else if ((event || kind === 'ridge' || kind === 'canyon' || kind === 'village') && s % 60 < 42)
          add(s, x, 'net', { side });
        if (s % 36 === 12 && Math.abs(c.curvature(s)) > 0.007 && Math.sign(c.curvature(s)) !== side)
          add(s, x, 'turn', { side });
        if ((kind === 'village' && s % 18 === 0) || s === 60 || (kind === 'finish' && s % 42 === 0))
          add(s, x + side * 9, 'cabin', { h: 8 + r() * 3, side, offset: 0.71 });
        if (event && s % 48 === 0 && s > 0) add(s, x + side * 0.77, 'light', { side });
      }
      if (bridge || ice) add(s, x, 'rail', { side, bridge, st });
      if ((bridge || ice || c.zone === 2) && s % 18 === 0) add(s, x, 'beacon', { side });
    }
  }
  // Small, recognisable landmarks flank the route. No extra textures
  // are allocated for the original three alpine tracks.
  const fuji = c.data.sky === 'fuji',
    himalaya = c.data.sky === 'himalaya';
  if (fuji || himalaya) {
    for (let i = 0, s = 12; s < c.length + 50; i++, s += 19) {
      const zone = c.sector(s)[2];
      if (zone === 'ice' || zone === 'bridge') continue;
      const side = i % 2 ? 1 : -1;
      if (fuji) {
        for (let sign of [-1, 1]) add(s, sign * (w(s) + 0.84), 'stoneLamp', { offset: 0.17, h: 3.88 });
        if (i % 3 === 1) add(s + 3, side * (w(s) + 6.8), 'torii', { offset: 0.3, h: 9 });
      } else {
        if (i % 3 === 0) add(s, side * (w(s) + 3.4), 'stupa', { offset: 0.27, h: 8.75 });
        if (i % 5 === 2 && !c.gates.some((a) => Math.abs(a.s - s) < 22)) add(s, 0, 'bunting', { offset: 14.2 });
      }
    }
  }
  for (let s of [
    [96, 390, 1120, 1572],
    [92, 848, 1743, 2130],
    [74, 286, 1120, 1908, 2635],
  ][c.zone])
    add(s, 0, 'cable');
  for (const { s, kind, height } of c.gates) add(s, 0, 'gate', { label: kind, height });
  return items.sort((a, b) => a.s - b.s);
}
export class TrackPainter {
  configure(c) {
    this.id = c.id;
    this.zone = c.zone;
    this.course = c;
    this.city = c.data.city ? new CityRun(c) : null;
    if (this.city) {
      this.items = this.city.items;
      this.props = this.ridges = [];
      return;
    }
    const objects = decorations(c),
      land = (o) => ['fir', 'cabin', 'stone', 'crag'].includes(o.type);
    this.items = objects.filter((o) => !land(o));
    this.props = objects.filter(land);
    this.ridges = c.data.sectors.flatMap(([s, , kind], i) => (kind === 'ridge' ? [[s, c.data.sectors[i + 1][0]]] : []));
  }
  resetState(race) {
    this.race = race;
    this.course = race.course;
    this.height = null;
    this.airView = this.airTurn = this.sway = 0;
    this.landing = null;
    this.launchFade = this.pull = 0;
    this.spray = [];
    this.records = race.riders.map(() => []);
    this.shakes = 0;
    this.lens = 0;
    this.rand = rng(496);
  }
  size(w, h) {
    this.w = this.canvas.width = w;
    this.h = this.canvas.height = h;
    this.g.imageSmoothingQuality = 'low';
    this.g.imageSmoothingEnabled = false;
  }
  update(dt, events) {
    const r = this.race,
      p = r.me,
      c = this.course,
      s = p.s;
    const stance = clamp((1.31 - this.w / this.h) / 0.8),
      start = smooth((r.time + 3.3) / 1.89),
      end = smooth(r.finishTime / 1.6);
    this.intro = start;
    this.outro = end;
    const speed = clamp(p.v / 56),
      perspective = this.settings.motion ? 1 : 0.28;
    const kick = perspective * p.boostEase;
    const bend = (c.center(s + 18) - c.center(s - 6)) / 24;
    if (this.city) {
      this.landing = this.city.aim(c, p, r.done);
      // Only steer the lens gently. The projected touchdown can move from
      // alley to tiles in one simulation step as the player steers across.
      const t = this.landing,
        flight = p.air ? smooth(p.air * 4.1) * smooth((p.vy + 19.5) / 12) : 0;
      const d = t ? t.s - s : 0;
      const cross = t ? (c.center(t.s) - c.center(s) - d * bend) / Math.sqrt(1 + bend * bend) + t.x - p.x : 0;
      const lead = t && t.t > 0.13 ? clamp(Math.atan2(cross, d + 8), -0.245, 0.245) : 0;
      const mix = dt ? 1 - Math.exp(-dt * 8.7) : 1;
      this.airView += mix * (flight - this.airView);
      this.airTurn += mix * (lead - this.airTurn);
    }
    const lifted = this.airView * (0.76 + 0.24 * perspective);
    const fov =
      lerp(48 + stance * 12, 58 + 10 * speed + 5 * kick + 5.9 * p.rushEase * perspective + stance * 11, start) -
      end * 8 +
      lifted * 3.4 * perspective;
    this.pull = r.aiming ? clamp(-s / 4.2) : (this.pull || 0) * Math.exp(-18 * dt);
    const aiming = r.aiming ? 1 : this.launchFade * Math.exp(-9 * dt) || 0;
    this.launchFade = aiming;
    this.lens = (this.h * 0.5) / Math.tan((fov * Math.PI) / 360);
    this.back = lerp(5.02 + stance * 0.72, 5.84 + stance * 1.13 + speed * 0.45, start);
    this.back += 0.7 * aiming + this.pull * (0.77 + 0.2 * stance) + (this.city ? 0.37 : 0) + lifted * 0.55;
    this.theta = Math.atan(bend) + this.airTurn * lifted * 0.84;
    this.sin = Math.sin(this.theta);
    this.cos = Math.cos(this.theta);
    this.slope = (c.base(s + 16) - c.base(s - 6)) / 22;
    this.pitch =
      Math.atan(this.slope * this.cos) -
      0.156 -
      (this.city ? 0.014 : 0) -
      lifted * 0.121 -
      aiming * 0.016 +
      0.016 * speed -
      0.025 * stance -
      (1 - start) * 0.031;
    this.cosP = Math.cos(this.pitch);
    this.sinP = Math.sin(this.pitch);
    // Keep both launch posts inside the safe part of narrow phones.
    // Ease the camera back to its race position after release.
    if (aiming) {
      const clearance = (this.lens * 6.74) / this.w + (3.19 + (p.deck || 0)) * this.sinP;
      this.back += aiming * Math.max(0, clearance / this.cosP - this.back);
    }
    this.cameraY =
      c.base(s) +
      p.x * c.bank(s) +
      3.16 -
      0.4 * speed +
      0.15 * stance -
      this.slope * this.back +
      p.y * 0.69 +
      p.onRamp * 0.47 -
      (0.46 + 0.26 * stance) * (1 - start) -
      p.land * 0.12;
    this.cameraY += (0.16 + stance * 0.19) * aiming + this.pull * 0.22;
    if (this.city) {
      // Ground can drop five metres in a single step. Use the absolute rider
      // altitude for the follow spring so crossing a lip never kicks the lens.
      const altitude = (p.deck || 0) + p.y;
      // Look over the rider towards the next roof. Extra height keeps
      // the touchdown ring clear of a twisting sled near the apex.
      const target = altitude + 0.38 + lifted * (3.88 + Math.max(0, altitude - 6) * 0.13);
      const height = this.height;
      this.height =
        height == null || !dt ? target : height + (target - height) * (1 - Math.exp(-dt * (height > target ? 16 : 24)));
      this.cameraY += this.height - p.y * 0.69;
    }
    this.x0 = c.center(s);
    this.offset = p.x * 0.977 - p.vx * 0.041 + 0.32 * (1 - stance * 0.57) * (1 - start);
    this.offset -= p.x * aiming * (0.43 - stance * 0.15);
    if (this.city) {
      this.offset += p.vx * lifted * 0.058;
      // Ease lateral rig motion independently of steering. Recovery
      // from a wall contact must not snap the eye across a narrow screen.
      if (dt && !aiming) this.offset = p.x - lerp(this.sway, p.x - this.offset, 1 - Math.exp(-dt * 14));
      const wall = c.roof(s);
      if (wall && (p.x < wall.lo || p.x > wall.hi)) {
        // The inside of a tight turn can curl around the chase camera.
        // Keep the near plane in the alley so a strip of roof never
        // sweeps across the sled, then release as the tub clears the eave.
        const behind = this.back + 1.4;
        const drift = (c.center(s - behind) - this.x0) * this.cos + behind * this.sin;
        const margin = clamp((c.deck(s, wall.lo) - p.y) * 1.5);
        const edge =
          p.x < wall.lo
            ? Math.min(this.offset, wall.lo - 0.44 + Math.min(0, drift))
            : Math.max(this.offset, wall.hi + 0.44 + Math.max(0, drift));
        this.offset = lerp(this.offset, edge, margin);
      }
      this.sway = r.aiming ? 0 : p.x - this.offset;
    }
    this.roll =
      (1 - aiming) * perspective * (p.carve * 0.049 + 0.47 * c.bank(s) + r.shake * Math.cos(r.time * 80) * 0.045);
    this.bx = this.w * 0.5 + this.h * r.shake * 0.018 * Math.sin(r.time * 82) * perspective;
    this.by = this.h * 0.5 + this.h * r.shake * 0.013 * Math.cos(r.time * 64) * perspective;
    if (this.city && !r.aiming) {
      // Keep even a steep dive clear of the bottom controls. Compress
      // only the last part of the follow spring rather than clipping it.
      const foot = this.project(s, p.x, p.deck + p.y + p.onRamp).y / this.h;
      const extra = Math.max(0, foot - 0.7);
      this.by -= this.h * (extra - 0.058 * Math.tanh(extra / 0.058));
    }
    this.rampState = !!p.onRamp;
    if (r.aiming) {
      const peg = (x) => this.project(0, x, this.city ? c.deck(0, x) : 0);
      this.sling = {
        left: peg(-2.8),
        right: peg(2.8),
        rider: this.project(s, p.x, (p.deck || 0) + p.y + p.onRamp),
        w: this.w,
        h: this.h,
      };
    } else this.sling = null;
    for (let a of r.riders) {
      const list = this.records[a.id];
      if (!list.length || a.s - list[list.length - 1].s > 0.54) {
        list.push({
          s: a.s,
          x: a.x,
          air: !!a.air || a.onRamp > 0.05,
          blue: a.boostEase,
          gold: a.rush,
          deck: a.deck || 0,
          bank: this.city && !a.air ? this.city.incline(c, a.s, a.x) : 0,
          alt: (a.deck || 0) + a.y + a.onRamp,
        });
        if (list.length > 42) list.shift();
      }
    }
    for (let e of events) {
      if (['land', 'boost', 'launch', 'pad'].includes(e.type))
        this.puff(0.68, e.type === 'boost' || e.type === 'pad', true);
    }
    if (!p.air && p.v > 3) this.puff(dt, !!(p.boost || p.burst));
    for (let q of this.spray) {
      q.life -= dt;
      q.x += dt * q.dx;
      q.y += dt * q.dy;
      q.s += dt * q.ds;
      q.dy -= dt * 10;
    }
    this.spray = this.spray.filter((q) => q.life > 0 && q.s > p.s - this.back + 1.2);
  }
  puff(dt, blue, big = false) {
    const r = this.rand,
      p = this.race.me;
    const count = big ? 52 : Math.round((168 + Math.abs(p.carve) * 126) * dt);
    for (let j = 0; j < count; j++) {
      const side = -p.carve,
        sz = r();
      this.spray.push({
        x: p.x - 0.44 * p.carve + (r() - 0.5) * 1.09,
        s: p.s - r() * 0.83,
        y: (p.deck || 0) + p.y + p.onRamp + 0.1,
        dx: (r() - 0.5) * (big ? 16 : 6) + side * 6 * r(),
        dy: r() * (big ? 5.8 : 1.95 + Math.abs(side) * 2.1),
        ds: p.v * (0.08 + 0.47 * r()),
        life: 0.21 + r() * 0.32,
        sz: sz > 0.73 ? 0.28 + sz * 0.377 : 0.032 + r() * 0.072,
        blue: blue && r() > 0.46,
        gold: p.rush,
      });
    }
  }
  // Points on a cross section share a tangent and scale. Banking is retained
  // in the projected X axis so markers sit on the slope.
  sample(s) {
    const c = this.course,
      x = c.center(s) - this.x0,
      z = s - this.race.me.s;
    const dz = this.back + z * this.cos + x * this.sin,
      dy = c.base(s) - this.cameraY;
    const depth = dz * this.cosP + dy * this.sinP;
    const k = this.lens / Math.max(this.city ? 0.18 : 1, depth);
    return {
      s,
      k,
      w: c.width(s),
      depth,
      x: this.bx + (x * this.cos - z * this.sin - this.offset) * k,
      y: this.by + (dz * this.sinP - dy * this.cosP) * k,
      b: c.bank(s),
      region: c.sector(s)[2],
    };
  }
  project(s, x, h = 0) {
    const row = this.sample(s);
    return { x: row.x + row.k * x, y: row.y - row.k * (x * row.b + h), k: row.k };
  }
  draw() {
    const g = this.g,
      c = this.course,
      r = this.race,
      p = r.me,
      s = p.s,
      w = this.w,
      h = this.h;
    g.save();
    let rows = segments.map((d) => this.sample(s + d));
    if (this.city) this.city.paint(this, rows);
    else this.drawFloor(rows);
    this.railsAndTracks(rows);
    if (this.landing) this.city.mark(this, this.landing);
    // Sort all vertical silhouettes together, including other racers.
    const batch = [];
    for (let o of this.items) {
      if ((o.stop ?? o.s) < s - 4.1) continue;
      if (o.s > s + CUT) break;
      batch.push(o);
    }
    for (let o of c.items) {
      if (o.s > s + CUT) break;
      if (o.s < s - 5.5 || o.used) continue;
      // Workers receive poses, not the complete per-item pickup bitset.
      // A passed bolt is behind the sled and must never pop over the rider.
      if (o.type !== 'spark' || o.s <= s) continue;
      batch.push(o);
    }
    if (r.shadow?.alpha > 0.05) batch.push({ s: r.shadow.s, type: 'rider', x: r.shadow.x, p: r.shadow });
    for (let person of r.riders) {
      if (person.s > s + 140 || person.s < s - 2.37) continue;
      batch.push({ s: person.s, type: 'rider', x: person.x, p: person });
    }
    batch.sort((a, b) => b.s - a.s);
    for (let o of batch) {
      const row = this.sample(o.type === 'ice' ? Math.max(s - 3.93, o.s) : o.s);
      if (row.depth < 1.05) continue;
      let alpha = clamp(1 - (o.s - s - 17) / 226, 0.17, 1);
      if (o.type === 'rider' && o.p !== p && o.s < s) {
        alpha *= smooth((o.s - s + 2.37) / 1.62);
        if (Math.abs(o.x - p.x) < 1.8) alpha *= 0.23 + 0.77 * smooth(Math.abs(p.x - o.x) / 1.8);
      }
      if (alpha < 0.025) continue;
      g.globalAlpha = alpha;
      if (!this.city) this.object(row, o);
      else {
        const clip = this.city.cover(this, row, o);
        if (clip <= 0) continue;
        if (clip < h) {
          g.save();
          g.beginPath();
          g.rect(0, 0, w, clip);
          g.clip();
        }
        if (!paintCityObject(this, row, o)) this.object(row, o);
        if (clip < h) g.restore();
      }
    }
    g.globalAlpha = 1;
    for (let q of this.spray) {
      const a = this.project(q.s, q.x, q.y),
        sz = a.k * q.sz;
      if (a.y > h + sz || a.y < -sz || q.s > p.s + 0.14) continue;
      g.globalAlpha = clamp(q.life * 3) * (q.sz > 0.25 ? 0.57 : 0.89);
      if (sz > 17)
        g.drawImage(
          q.blue ? (q.gold ? this.sprites.gold : this.sprites.glow) : this.sprites.dust,
          a.x - sz * 0.5,
          a.y - sz * 0.5,
          sz,
          sz,
        );
      else circ(g, a.x, a.y, sz * 0.66, sz * 0.52, q.blue ? (q.gold ? '#ffcf24' : '#46f7ff') : '#ffffff');
    }
    g.restore();
  }
  drawFloor(rows) {
    const g = this.g,
      r = this.race;
    this.ground.paint(this, rows);
    for (const side of [-1, 1]) {
      g.fillStyle = this.zone === 2 ? '#39faffb8' : '#0089d573';
      g.beginPath();
      for (let i = 0; i < rows.length; i++) {
        const { x, y, w, k, b, depth } = rows[i];
        if (depth < 0.7) continue;
        const d = (w - 0.377) * k * side;
        g.lineTo(x + d, y - d * b);
      }
      for (let i = rows.length - 1; i >= 0; i--) {
        const { x, y, w, k, b, depth } = rows[i];
        if (depth < 0.7) continue;
        const d = (w - 0.549) * k * side;
        g.lineTo(x + d, y - d * b);
      }
      g.closePath();
      g.fill();
    }
    // Soft diagonal tree shadows and contact occlusion.
    for (let o of this.items) {
      const z = o.s - r.me.s;
      if (z < -4 || o.type !== 'shade') continue;
      if (z > 101) break;
      const a = this.project(o.s, o.x);
      if (a.k > this.h * 0.39) continue;
      const hi = o.h * a.k * 1.41;
      g.save();
      g.globalAlpha = 0.67;
      g.translate(a.x, a.y);
      g.transform(0.52, 0.231 * o.side, 1.04 * o.side, -0.194, 0, 0);
      g.drawImage(this.sprites.treeShadow, -hi * 0.196, -hi, hi * 0.41, hi);
      g.restore();
    }
  }
  railsAndTracks(rows) {
    const g = this.g,
      r = this.race,
      palette = PALETTES[r.trail] || PALETTES[0];
    for (let j = 0; j < this.records.length; j++) {
      const path = this.records[j];
      if (!path.length || path[path.length - 1].s < r.me.s - 4) continue;
      for (let i = 1; i < path.length; i++) {
        const p = path[i - 1],
          q = path[i];
        if (p.s < r.me.s - 6.5 || p.s > r.me.s + 63) continue;
        if (!j && p.blue > 0.08) {
          const a = this.project(p.s, p.x, p.alt + 0.13),
            b = this.project(q.s, q.x, q.alt + 0.13);
          g.globalAlpha = p.blue * 0.87 * clamp(1 - (r.me.s - q.s) / 8);
          for (let s of [-1, 1]) {
            const x0 = a.x + s * 0.44 * a.k,
              x1 = b.x + s * 0.44 * b.k;
            line(
              g,
              (p.gold ? palette.rush : s < 0 ? palette.left : palette.right) + 'd8',
              b.k * 0.23,
              x0,
              a.y + 1,
              x1,
              b.y,
            );
            line(g, p.gold ? '#fff69b' : '#e4ffff', b.k * 0.064, x0, a.y + 1, x1, b.y);
          }
        }
        if (p.air || q.air || p.s < r.me.s - 5.27) continue;
        if (Math.abs(p.deck - q.deck) > 1.6) continue;
        const a = this.project(p.s, p.x, p.deck),
          b = this.project(q.s, q.x, q.deck);
        g.globalAlpha = clamp(i / path.length + 0.07) * 0.65;
        line(
          g,
          p.gold
            ? (j ? '#ffb514' : palette.rush) + '99'
            : p.blue > 0.38
              ? (j ? '#27d9ff' : palette.left) + '99'
              : '#578bc555',
          b.k * 0.58,
          a.x,
          a.y,
          b.x,
          b.y,
        );
        for (let s of [-1, 1])
          line(
            g,
            '#ecfeffca',
            b.k * 0.082,
            a.x + s * a.k * 0.29,
            a.y - p.bank * s * a.k * 0.29,
            b.x + s * b.k * 0.29,
            b.y - q.bank * s * b.k * 0.29,
          );
      }
    }
    g.globalAlpha = 1;
  }
  object(q, o) {
    const g = this.g,
      A = this.sprites,
      k = q.k;
    const x = q.x + o.x * k,
      y = q.y - k * (o.x * q.b + (o.offset || 0)),
      w = this.w,
      h = this.h,
      side = o.side;
    switch (o.type) {
      case 'rider':
        this.rider(o.p, q);
        break;
      case 'spark': {
        const oscillation = Math.cos(this.race.time * 3 + 0.066 * o.s);
        const s = k * 1.18,
          ww = s * (0.861 + 0.139 * oscillation);
        const yy = y - k * (o.h + Math.sin(this.race.time * 4 + o.s * 0.087) * 0.109);
        if (o.s < this.race.me.s - 0.07) return;
        g.drawImage(A.shadow, x - s * 0.52, y - s * 0.12, s, 0.23 * s);
        g.drawImage(A.coin, x - ww / 2, yy - s * 0.5, ww, s);
        break;
      }
      case 'sign':
      case 'net': {
        const b = this.project(o.s + 6, side * this.course.width(o.s + 6));
        if ((side === 1 && x > w && b.x > w) || (side === -1 && x < 0 && b.x < 0)) break;
        const sh = o.type === 'sign' ? A['fence' + (side === -1 ? 0 : 1)] : A.net;
        const ax = side === 1 ? b.x : x,
          ay = side === 1 ? b.y : y,
          bx = side === 1 ? x : b.x,
          by = side === 1 ? y : b.y;
        const sx = bx - ax;
        if (Math.abs(sx) < 1.6) break;
        g.save();
        g.translate(ax, ay);
        g.transform(1, (by - ay) / sx, 0, 1, 0, 0);
        g.drawImage(sh, 0, -k * 1.17, sx, k * 1.18);
        g.restore();
        line(g, '#95263d', Math.max(1, k * 0.125), x, y, x, y - 1.37 * k);
        break;
      }
      case 'flag': {
        if (x < -k * 2 || x > w + k * 2) break;
        const height = k * (q.region === 'start' || q.region === 'finish' ? 6.9 : 5.63);
        line(g, '#083763', Math.max(1, k * 0.128), x, y, x, y - height);
        g.drawImage(
          A['flag' + (side > 0 ? 1 : 0)],
          x + (side < 0 ? -1.31 * k : 0),
          y - height,
          1.25 * k,
          height - 1.04 * k,
        );
        break;
      }
      case 'turn': {
        if (x < -k * 3 || x > w + k * 3) break;
        for (let j of [1, -1]) line(g, '#162443', k * 0.19, x + j * k * 1.25, y, x + j * k * 1.25, y - 2.3 * k);
        g.save();
        g.translate(x, y);
        g.scale(-side, 1);
        g.drawImage(A.turn, -2.14 * k, -3.1 * k, 4.28 * k, 1.68 * k);
        g.restore();
        break;
      }
      case 'stoneLamp':
      case 'torii':
      case 'stupa': {
        const img = A[o.type];
        const hh = k * o.h,
          ww = (hh * img.width) / img.height;
        if (x + ww * 0.5 < 0 || x - ww * 0.5 > w) break;
        g.save();
        g.imageSmoothingEnabled = true;
        g.drawImage(img, x - ww * 0.5, y - hh, ww, hh);
        if (o.type === 'stoneLamp') g.drawImage(A.gold, x - 1.8 * k, y - hh * 0.73 - 1.8 * k, 3.6 * k, 3.6 * k);
        g.restore();
        break;
      }
      case 'bunting': {
        const radius = q.w * k + 1.24 * k;
        for (const sign of [-1, 1]) line(g, '#4e3734', k * 0.14, x + sign * radius, y, x + sign * radius, q.y);
        g.drawImage(A.bunting, x - radius, y - 0.37 * k, 2 * radius, 4.8 * k);
        break;
      }
      case 'cable': {
        const m = y - 13 * k;
        g.strokeStyle = '#123452';
        g.lineWidth = Math.max(0.84, 0.062 * k);
        g.beginPath();
        g.moveTo(x - k * 66, m - 4.8 * k);
        g.quadraticCurveTo(x, m + 5 * k, x + 66 * k, m - 4.8 * k);
        g.stroke();
        for (let j = 0; j < 8; j++) {
          const off = ((this.race.time * 1.62 + j * 16.5 + 132) % 132) - 66;
          g.drawImage(A.car, x + (off - 1.38) * k, m + (0.05 - off * off * 0.00112) * k, k * 2.76, k * 3.89);
        }
        break;
      }
      case 'gate': {
        if (q.depth < 1.7) break;
        const width = k * q.w,
          ht = o.height * k;
        for (let dir of [-1, 1]) {
          let xv = x + dir * width;
          line(g, '#0a2240', k * 1.39, xv, y - dir * q.b * width, xv, y - ht);
          line(g, '#0874b5', k * 0.83, xv, y - dir * q.b * width, xv, y - ht);
          line(g, '#28f3ff', k * 0.15, xv - dir * k * 0.47, y - dir * q.b * width, xv - dir * k * 0.47, y - ht);
          line(g, '#061834', k * 0.48, xv, y - ht + 3.74 * k, xv - dir * k * 3.65, y - ht + 1.06 * k);
          line(g, '#53dcff', k * 0.15, xv, y - ht + 3.51 * k, xv - dir * k * 3.65, y - ht + 1.06 * k);
          line(g, '#051636', k * 1.98, xv, y - dir * q.b * width, xv, y - dir * q.b * width - 2.11 * k);
          line(g, '#ffb500', k * 1.99, xv, y - dir * q.b * width - 1.93 * k, xv, y - dir * q.b * width - 2.2 * k);
        }
        g.drawImage(A[o.label], x - width - 0.68 * k, y - ht - 1.48 * k, width * 2 + 1.36 * k, 2.97 * k);
        if (o.label !== 'gate') {
          g.save();
          g.translate(x, y);
          g.transform(1, -q.b, 0, 1, 0, 0);
          g.drawImage(A.check, -width, -0.42 * k, width * 2, 0.86 * k);
          g.restore();
        }
        break;
      }
      case 'arch': {
        const half = q.w * k + k * 0.84,
          col = this.zone === 1 ? '#b42622' : '#095899';
        for (let sign of [-1, 1]) {
          const px = x + sign * half;
          line(g, col, 1.14 * k, px, y - sign * q.b * half, px, y - 18 * k);
          line(g, col, 0.58 * k, px, y - 8.2 * k, px - sign * k * 5.21, y - 13 * k);
        }
        line(g, col, k * 1.06, x - half, y - 13 * k, x + half, y - 13 * k);
        line(g, '#f3fcff', 0.24 * k, x - half, y - 13.37 * k, x + half, y - 13.37 * k);
        break;
      }
      case 'rail': {
        const b = this.project(o.s + 6, this.course.width(o.s + 6) * side);
        line(g, '#163254', k * 0.18, x, y, x, y - k * 1.38);
        line(g, '#102847', k * 0.24, x, y, b.x, b.y);
        line(g, '#24f9ff', k * 0.126, x, y - k, b.x, b.y - b.k);
        if (o.bridge) {
          const t = (Math.floor((o.s - o.st) / 6) * 6) % 66;
          const height = (l) => 3.42 + 14.8 * (l / 33 - 1) ** 2;
          line(g, '#0d223b', Math.max(0.8, k * 0.115), x, y, x, y - k * height(t));
          line(g, '#0f243f', Math.max(0.9, k * 0.24), x, y - k * height(t), b.x, b.y - b.k * height(t + 6));
        }
        break;
      }
      case 'light': {
        line(g, '#142543', k * 0.298, x, y, x, y - 9.55 * k);
        g.fillStyle = '#0b1630';
        g.fillRect(x - 1.55 * k, y - 10.1 * k, 3.1 * k, 1.51 * k);
        g.fillStyle = '#fff';
        for (let i = 0; i < 8; i++)
          g.fillRect(x + ((i % 4) - 2) * k * 0.716, y - 10 * k + Math.floor(i / 4) * 0.736 * k, 0.599 * k, 0.528 * k);
        g.drawImage(A.glow, x - 2.6 * k, y - 11.9 * k, k * 5.2, k * 5.2);
        break;
      }
      case 'beacon': {
        g.drawImage(A.glow, x - k * 1.68, y - 3.66 * k, 3.36 * k, 3.36 * k);
        line(g, '#16304b', k * 0.16, x, y, x, y - 2 * k);
        line(g, '#82ffff', k * 0.183, x, y - 1.52 * k, x, y - 2.26 * k);
        break;
      }
      case 'ice': {
        this.cavern(q, o);
        break;
      }
    }
  }
  // The ceiling and sides are continuous ruled surfaces between cross
  // sections, so even steep jumps and banked approaches have no open seams.
  vault(row) {
    const pts = [],
      { s, x, y, k, w, b } = row,
      a = (w + 0.12) * k;
    // Continue the shell behind the near plane even after a tall launch.
    const near = smooth((this.race.me.s + 4.2 - s) / 8);
    const headroom = 1 + near * (0.25 + 0.076 * this.race.me.y);
    for (let i = 0; i <= 16; i++) {
      const angle = (i * Math.PI) / 16;
      const dx = Math.cos(angle),
        factor = 0.988 + 0.022 * Math.sin(i * 4 + s * 0.203);
      const dy = i === 0 || i === 16 ? -0.04 : 0.94 * Math.pow(Math.sin(angle), 0.65) * factor;
      pts.push([x + dx * a * (1 + 0.46 * near), y - (dy * headroom + dx * b) * a]);
    }
    return pts;
  }
  cavern(q, o) {
    if (o.stop <= q.s) return;
    const g = this.g,
      front = this.vault(q),
      end = this.vault(this.sample(o.stop));
    const { x, y, k, w } = q,
      a = k * w;
    const fill = (ring, alpha = 1) => {
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      g.save();
      g.globalAlpha *= alpha;
      g.beginPath();
      for (let [x, y] of ring) {
        g.lineTo(x, y);
        x0 = Math.min(x, x0);
        y0 = Math.min(y, y0);
        x1 = Math.max(x, x1);
        y1 = Math.max(y, y1);
      }
      g.closePath();
      // Avoid rasterizing a large, entirely offscreen arch.
      if (x1 > 0 && x0 < this.w && y1 > 0 && y0 < this.h) {
        g.strokeStyle = '#1d6495';
        g.lineWidth = 1.7;
        g.stroke();
        g.clip('evenodd');
        g.drawImage(this.sprites.cave, x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
      }
      g.restore();
    };
    fill([...front, ...end.slice().reverse()]);
    for (let i = 0; i < 16; i++) {
      const hi = Math.sin(i * 4.37 + o.s * 0.22);
      const p = front[i],
        b = front[i + 1],
        c = end[i + 1],
        d = end[i];
      if ((i <= 3 || i >= 12) && Math.max(p[1], d[1], c[1], b[1]) < 0) continue;
      poly(g, hi < 0 ? '#0614444e' : '#4febff29', ...p, ...b, ...c, ...d);
      if (i % 2 === 0) line(g, '#97fbff57', Math.max(0.72, k * 0.03), ...b, ...c);
    }
    if (o.entry && q.s === o.s) {
      const c = [
        [-2.76, 0.34],
        [-2.44, -0.97],
        [-1.94, -1.18],
        [-1.62, -1.73],
        [-1.36, -1.51],
        [-0.9, -1.91],
        [-0.43, -1.57],
        [0.09, -1.74],
        [0.53, -1.39],
        [1.08, -1.79],
        [1.41, -1.57],
        [1.56, -1.23],
        [2.24, -1.38],
        [2.43, -0.75],
        [2.83, 0.34],
      ].map(([u, v]) => [x + u * a, y + v * a]);
      fill([...front, ...c]);
      line(g, '#ecfcff', k * 0.78, ...c.slice(2, -2).flat());
      line(g, '#b6edff', k * 0.18, ...c.slice(2, -2).flat());
      for (let i = 1; i < 15; i++) {
        const l = front[i],
          b = front[i + 1],
          m = c[14 - i];
        poly(g, i % 2 ? '#16bdec59' : '#0053846d', ...l, ...b, ...m);
      }
    }
    if (o.s >= this.race.me.s - 3.9) {
      line(g, '#0f398eb8', k * 0.53, ...front.flat());
      line(g, '#22ecff', Math.max(k * 0.211, 1.06), ...front.flat());
      line(g, '#bafbff', Math.max(k * 0.08, 0.6), ...front.flat());
    }
  }
  rider(p, q) {
    const g = this.g,
      k = q.k,
      t = this.race.time,
      v = this.race.me.v;
    const x = q.x + p.x * k,
      y = q.y - (p.x * q.b + p.onRamp + (p.deck || 0) + p.y) * k;
    if (x < -k * 2 || x > this.w + k * 2) return;
    // The jumper's altitude is absolute over the street. Cast onto the
    // roof below, also for ghosts recorded in world coordinates.
    const air = Math.max(0, p.y + (p.deck || 0) - (this.city ? this.course.deck(p.s, p.x) : 0));
    const foot = y + air * k;
    const incline = this.city ? this.city.incline(this.course, p.s, p.x) : 0;
    if (p.ghost) g.globalAlpha *= p.alpha * 0.73;
    g.save();
    g.globalAlpha *= clamp(0.9 - air * 0.065);
    if (incline) g.transform(1, -incline, 0, 1, 0, x * incline);
    g.drawImage(
      this.sprites.shadow,
      x - k * 1.26 - this.course.data.shadeSide * k * (1 + air * 0.53),
      foot - 0.28 * k,
      k * 2.76,
      k * 0.94,
    );
    g.globalAlpha *= clamp(1 - air * 0.76);
    g.drawImage(this.sprites.shadow, x - k * 1.23, foot - k * 0.43, 2.48 * k, 0.97 * k);
    g.restore();
    let row = Math.round(2 + 2 * p.carve),
      col = Math.floor(t * 23 + 1024) % 8;
    let rotate = -q.b + 0.11 * p.carve + (p.bump || 0) * (p.bumpSide || 0) * 0.26;
    let pos = y - 0.91 * k,
      size = k * 3.29;
    if (p.id) {
      row = 9;
      col = p.id - 1;
      rotate += p.carve * 0.15;
      size *= 0.94;
      if (p.air && p.trick) rotate += p.trick === 2 ? p.tilt : p.spin;
      if (!p.air && v > 6) {
        g.save();
        g.globalAlpha *= 0.65;
        for (let n = 0; n < 6; n++) {
          const u = (n / 6 + t * 3.4) % 1;
          const m = k * (0.39 + 0.26 * u);
          g.drawImage(this.sprites.dust, x + (Math.sin(n * 9) * 0.27 + 0.1) * k, y + 0.74 * k * u - m * 0.55, m, m);
        }
        g.restore();
      }
    } else if (t < -1.4) {
      row = 5;
      col = Math.round(3.75 * (1 - this.intro)) % 8;
    } else if (this.race.done) {
      row = 5;
      col = Math.round(3.85 * this.outro);
    } else if (p.air) {
      const spin = (p.spin || 0) / TAU;
      let z = ((Math.round(-spin * 16) % 16) + 16) % 16;
      row = 6 + Math.floor(z / 8);
      col = z % 8;
      rotate += p.tilt;
    } else if (p.boostEase > 0.72 && Math.abs(p.carve) < 0.22) row = 8;
    g.save();
    g.translate(x, pos);
    if (incline && !p.air) {
      g.translate(0, y - pos);
      g.rotate(-Math.atan(incline));
      g.translate(0, pos - y);
    }
    g.rotate(rotate);
    g.imageSmoothingEnabled = true;
    g.scale(1, 1 - p.land * 0.112);
    const tile = this.riders.width / 8;
    if (p.ghost) {
      if (!this.echo) {
        const tile =
          typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(144, 144);
        tile.width = tile.height = 144;
        this.echo = tile.getContext('2d');
      }
      const layer = this.echo;
      layer.globalCompositeOperation = 'copy';
      layer.drawImage(this.riders, tile * col, tile * row, tile, tile, 0, 0, 144, 144);
      layer.globalCompositeOperation = 'source-atop';
      layer.fillStyle = '#009effa6';
      layer.fillRect(0, 0, 144, 144);
      g.drawImage(layer.canvas, -size / 2, -size / 2, size, size);
    } else g.drawImage(this.riders, tile * col, tile * row, tile, tile, -size / 2, -size / 2, size, size);
    g.restore();
    if (p.ghost) {
      const badge = Math.max(k * 0.92, this.h * 0.032);
      g.globalAlpha = p.alpha;
      g.drawImage(this.sprites.pb, x - badge * 0.5, pos - 1.85 * k - badge * 0.17, badge, (badge * 7) / 16);
    }
  }
}
