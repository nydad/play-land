// Find good seats for the tower sites (a design aid, not part of the game): keeps the sites that already
// cover 20 m of road or more and re-seats the rest on a 0.5 m grid, greedily by how much road a Lv1 sling
// (6.6 m; high ground x1.35) would cover from there, counting road that earlier picks already cover for less.
// Prints the new `beds` rows for src/data/map.js and a before/after summary.
//   node tools/site-seats.mjs [--spacing=3.2] [--keep=20]
import { MAP, BURROW } from '../src/data/map.js';
import { routes, coverage } from '../src/sim/world.js';
import { TOWERS } from '../src/data/towers.js';
import { NOMINAL_ENEMY_RADIUS, PAD } from '../src/data/constants.js';

const arg = (name, fallback) => Number(process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1] ?? fallback);
const SPACING = arg('spacing', 3.2), KEEP = arg('keep', 20), RANGE = 6.6, HIGH = 1.35, ROAD = arg('road', 2.7), HIGH_ROAD = arg('highroad', 5.6);
const PLAIN_MIN = arg('min', 11.5), HIGH_MIN = arg('highmin', 16), STEP = arg('step', 0.25);
const path = MAP.paths[0].points;
const segs = path.slice(1).map((b, i) => [path[i], b]);
const toSeg = (x, z, [[ax, az], [bx, bz]]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};
const toRoad = (x, z, from = 0) => Math.min(...segs.slice(from).map(s => toSeg(x, z, s)));
const inRect = (x, z, [l, t, r, b], m) => x >= l + m && x <= r - m && z >= t + m && z <= b - m;
const wet = (x, z, m) => MAP.water.some(w => inRect(x, z, w.rect, -m)) || MAP.bridges.some(w => inRect(x, z, w.rect, -m));
const route = ch => routes(MAP, ch).get('N');
const entry = ch => MAP.burrows.find(b => b.chapter === ch);
function samples(ch) {
  const r = route(ch), out = [];
  for (const s of r.segments) for (let d = s.start; d < s.end; d += 0.5) out.push([s.x + s.dx * (d - s.start), s.z + s.dz * (d - s.start)]);
  return out;
}
function legal(x, z, ch, high, placed) {
  if (!MAP.regions.some(r => r.chapter <= ch && inRect(x, z, r.rect, 1.3))) return false;
  if (wet(x, z, 1.7) || Math.hypot(x - MAP.barn.x, z - MAP.barn.z) < 4.8) return false;
  const road = toRoad(x, z);
  if (road < (high ? HIGH_ROAD : ROAD)) return false;
  if (!high && toRoad(x, z, entry(ch).entryPointIndex) > 5.0) return false;
  for (const b of MAP.burrows) if (b.chapter >= ch && Math.hypot(x - b.x, z - b.z) < BURROW.plotClearance + 0.2) return false;
  // The hero must not start within reach of a site (its panel would open at once).
  if (Math.hypot(x - MAP.heroStart[0], z - MAP.heroStart[1]) < PAD.reach + 0.6) return false;
  return placed.every(p => Math.hypot(x - p.x, z - p.z) >= (p.orchard ? 4 : SPACING));
}
// The validator's rule for high ground: two separate stretches of at least 2 m, one of them on the new fold.
function twoStretches(x, z, ch) {
  const r = route(ch), spans = [], oldFrom = MAP.burrows.find(b => b.chapter === ch - 1)?.spawnD ?? r.length;
  coverage(r, x, z, TOWERS.sling.levels[0].range * HIGH + NOMINAL_ENEMY_RADIUS, spans);
  const useful = spans.filter(([a, b]) => b - a >= 2);
  const total = useful.reduce((n, [a, b]) => n + b - a, 0);
  return (useful.length >= 2 || total >= 20) && useful.some(([a, b]) => Math.min(b, oldFrom) - a >= 2);
}
const cov = (p, ch = p.chapter) => coverage(route(ch), p.x, p.z, RANGE * (p.high ? HIGH : 1));

const before = MAP.plots.map(p => ({ id: p.id, chapter: p.chapter, x: p.x, z: p.z, high: !!p.high, orchard: !!p.orchard, pad: p.pad }));
for (const p of before) p.cover = p.orchard ? 0 : cov(p);
const placed = before.filter(p => p.orchard || p.cover >= KEEP).map(p => ({ ...p, kept: true }));
const result = [...placed];
for (let ch = 1; ch <= 5; ch++) {
  const pts = samples(ch), n = pts.map(([x, z]) => placed.filter(p => !p.orchard && p.chapter <= ch && Math.hypot(p.x - x, p.z - z) <= RANGE * (p.high ? HIGH : 1)).length);
  const movers = before.filter(p => p.chapter === ch && !p.orchard && p.cover < KEEP);
  const region = MAP.regions.filter(r => r.chapter <= ch).reduce((b, r) => [Math.min(b[0], r.rect[0]), Math.min(b[1], r.rect[1]), Math.max(b[2], r.rect[2]), Math.max(b[3], r.rect[3])], [99, 99, -99, -99]);
  const seats = [];
  for (const high of [true, false]) {
    let count = movers.filter(p => p.high === high).length;
    while (count-- > 0) {
      let best = null;
      for (let x = Math.ceil(region[0]); x <= region[2]; x += STEP) for (let z = Math.ceil(region[1]); z <= region[3]; z += STEP) {
        if (!legal(x, z, ch, high, placed)) continue;
        const reach = RANGE * (high ? HIGH : 1);
        let raw = 0, score = 0;
        for (let i = 0; i < pts.length; i++) if (Math.hypot(pts[i][0] - x, pts[i][1] - z) <= reach) { raw += 0.5; score += 0.5 / (1 + 0.4 * n[i]); }
        if (raw < (high ? HIGH_MIN : PLAIN_MIN)) continue;
        if (high && !twoStretches(x, z, ch)) continue;
        // Raw cover decides between seats that would add about the same new cover.
        const value = score + 0.25 * raw;
        if (!best || value > best.value + 1e-9) best = { x, z, high, raw, value };
      }
      if (!best) { console.error(`chapter ${ch}: no ${high ? 'high' : 'plain'} seat left for ${count + 1} more site(s)`); break; }
      const seat = { chapter: ch, x: best.x, z: best.z, high, orchard: false };
      placed.push(seat); seats.push(seat);
      pts.forEach(([x, z], i) => { if (Math.hypot(x - best.x, z - best.z) <= RANGE * (high ? HIGH : 1)) n[i]++; });
    }
  }
  // Hand the old ids to the nearest new seats so garrisons and habits stay roughly where they were.
  for (const high of [true, false]) {
    const free = seats.filter(s => s.high === high), ids = movers.filter(p => p.high === high);
    while (free.length && ids.length) {
      let pair = null;
      for (const s of free) for (const p of ids) {
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (!pair || d < pair.d) pair = { s, p, d };
      }
      Object.assign(pair.s, { id: pair.p.id });
      free.splice(free.indexOf(pair.s), 1); ids.splice(ids.indexOf(pair.p), 1);
      result.push(pair.s);
    }
    for (const p of ids) { console.error('kept in place (no seat):', p.id); result.push({ ...p, kept: true }); placed.push(p); }
  }
}
// The standing spot: 2.25 m from the centre, on the side of the nearest road, on dry open ground and clear of posts.
for (const p of result) {
  let best = null;
  for (let a = 0; a < 24; a++) {
    const x = +(p.x + 2.25 * Math.sin(a * Math.PI / 12)).toFixed(2), z = +(p.z + 2.25 * Math.cos(a * Math.PI / 12)).toFixed(2);
    if (!MAP.regions.some(r => r.chapter <= p.chapter && inRect(x, z, r.rect, 1.0)) || wet(x, z, 1.0)) continue;
    if (Math.hypot(x - MAP.barn.x, z - MAP.barn.z) < 4.3) continue;
    // Nearer this site's centre than any other by a clear margin: standing there means this site.
    if (result.some(q => q !== p && Math.hypot(x - q.x, z - q.z) < 2.25 + 0.65)) continue;
    if (Math.hypot(x - MAP.heroStart[0], z - MAP.heroStart[1]) < 1.2) continue;
    const d = toRoad(x, z, entry(p.chapter).entryPointIndex);
    // Not on the middle of the road if a spot beside it exists (the hero should not block himself there).
    const cost = d < 1.0 ? 3 + (1 - d) : Math.abs(d - 1.3);
    if (!best || cost < best.cost - 1e-9) best = { x, z, d, cost };
  }
  if (!best) { console.error('no standing spot for', p.id); best = { x: p.x, z: p.z + 2.25 }; }
  p.pad = [best.x, best.z];
}
const order = new Map(before.map((p, i) => [p.id, i]));
result.sort((a, b) => order.get(a.id) - order.get(b.id));
const fmt = n => String(+n.toFixed(2));
for (let ch = 1; ch <= 5; ch++) {
  console.log(`  ...beds(${ch}, [`);
  console.log('    ' + result.filter(p => p.chapter === ch).map(p => `['${p.id}',${fmt(p.x)},${fmt(p.z)},${fmt(p.pad[0] - p.x)},${fmt(p.pad[1] - p.z)}]`).join(', ') + ',');
  console.log('  ]),');
}
const stat = list => { const v = list.map(p => p.cover).sort((a, b) => a - b); return `n ${v.length} min ${v[0].toFixed(1)} median ${v[v.length >> 1].toFixed(1)} mean ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} at20 ${v.filter(x => x >= 20).length}`; };
for (const p of result) if (!p.orchard) p.cover = cov(p);
for (let ch = 1; ch <= 5; ch++) console.error(`ch${ch} before: ${stat(before.filter(p => p.chapter === ch && !p.orchard))} | after: ${stat(result.filter(p => p.chapter === ch && !p.orchard))}`);
const all = l => l.filter(p => !p.orchard);
console.error(`all before: ${stat(all(before))} | after: ${stat(all(result))}`);
console.error('moved:', result.filter(p => !p.kept).map(p => `${p.id}(${fmt(p.x)},${fmt(p.z)} ${p.cover.toFixed(0)}m)`).join(' '));
