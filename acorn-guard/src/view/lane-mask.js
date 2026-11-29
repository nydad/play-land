// The road surface as the ground shader reads it, painted again whenever the set of open roads changes.
// One texel: B = how much road (soft edge), A = how worn (the bright middle), G = the road that was there
// before an opening began, R = when the texel changes from G to B during an opening (0: it never does,
// 1..255: at that share of the reveal). Roads are painted as a union, so a trunk that two roads share is
// one surface with one pair of edges.
const TEXEL = 132 / 1536; // metres: the grain the road's wobbly edge was drawn for
const REACH = 1.45; // no road edge lies further from its centre line (1.22 + wobble)
const HALO = REACH + 2 * TEXEL; // texels this near an opening stretch wait for it, or its edge would bleed
const FILLET = 3.6; // how far from a junction its inner corner starts to round
const NONE = [];

function vertexAt(route, d) {
  for (let i = 0; i < route.lengths.length; i++) if (Math.abs(route.lengths[i] - d) < 1e-6) return i;
  return -1;
}
export class LaneMask {
  constructor(routes) {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const route of routes.values()) {
      if (route.air) continue;
      for (const [x, z] of route.points) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
      }
    }
    if (minX > maxX) minX = maxX = minZ = maxZ = 0;
    const pad = HALO + 3 * TEXEL;
    this.x0 = minX - pad;
    this.z0 = minZ - pad;
    this.w = maxX - minX + 2 * pad;
    this.h = maxZ - minZ + 2 * pad;
    this.cols = Math.min(2048, Math.ceil(this.w / TEXEL));
    this.rows = Math.min(2048, Math.ceil(this.h / TEXEL));
    this.data = new Uint8Array(this.cols * this.rows * 4);
  }
  // One straight piece of road. g0, g1: when its two ends appear during an opening (0..1); a piece
  // that is simply there passes -1.
  piece(ax, az, bx, bz, g0 = -1, g1 = -1) {
    const { data, cols, rows, x0, z0 } = this,
      tx = this.w / cols,
      tz = this.h / rows;
    const opening = g0 >= 0,
      reach = opening ? HALO : REACH;
    const dx = bx - ax,
      dz = bz - az,
      dd = dx * dx + dz * dz;
    const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / tx)),
      c1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / tx)),
      r0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - z0) / tz)),
      r1 = Math.min(rows - 1, Math.ceil((Math.max(az, bz) + reach - z0) / tz));
    for (let row = r0; row <= r1; row++) {
      const pz = z0 + (row + 0.5) * tz - az;
      for (let col = c0; col <= c1; col++) {
        const px = x0 + (col + 0.5) * tx - ax;
        const u = dd ? Math.min(1, Math.max(0, (px * dx + pz * dz) / dd)) : 0;
        const ex = px - dx * u,
          ez = pz - dz * u,
          d2 = ex * ex + ez * ez;
        if (d2 >= reach * reach) continue;
        const k = (row * cols + col) * 4;
        let alpha = 0,
          center = 0;
        if (d2 < REACH * REACH) {
          const d = Math.sqrt(d2);
          const noise = Math.sin(col * 2.42 + row * 4.13) * 0.052 + Math.sin(col * 0.33 + row * 0.22) * 0.065
            + Math.sin(col * 0.078 - row * 0.12) * 0.048;
          alpha = Math.round(255 * Math.min(1, Math.max(0, (1.22 + noise - d) / 0.19)));
          if (alpha) center = Math.round(255 * Math.min(1, Math.max(0, 1 - (d - noise * 0.8) / 1.24)));
        }
        const wins = alpha > data[k + 2] || (alpha > 0 && alpha === data[k + 2] && center > data[k + 3]);
        if (wins) {
          data[k + 2] = alpha;
          data[k + 3] = center;
          if (!opening) data[k + 1] = alpha;
        }
        // The neighbours of an opening piece keep showing the old road (G) until it arrives.
        if (opening && (wins || !data[k])) data[k] = Math.min(255, Math.max(1, Math.ceil(255 * (g0 + (g1 - g0) * u))));
      }
    }
  }
  // The stretch [from, to) of a road. turn: 0 it is there, 1 it appears from `from` toward `to`,
  // -1 from `to` back toward `from`.
  stroke(route, from, to, turn = 0) {
    const span = to - from;
    if (!(span > 0)) return;
    const { points, lengths } = route;
    for (let i = 1; i < points.length; i++) {
      const l0 = lengths[i - 1],
        len = lengths[i] - l0;
      const a = Math.max(from, l0),
        b = Math.min(to, lengths[i]);
      if (!(len > 0) || b <= a) continue;
      const [px, pz] = points[i - 1],
        [qx, qz] = points[i];
      const ua = (a - l0) / len,
        ub = (b - l0) / len;
      const ga = turn > 0 ? (a - from) / span : turn < 0 ? (to - a) / span : -1;
      const gb = turn > 0 ? (b - from) / span : turn < 0 ? (to - b) / span : -1;
      this.piece(px + (qx - px) * ua, pz + (qz - pz) * ua, px + (qx - px) * ub, pz + (qz - pz) * ub, ga, gb);
    }
  }
  // Round the inside of the bend at point i of a road: the corner where another road runs into it.
  fillet(route, i, gate) {
    const p = route.points;
    if (i < 1 || i > p.length - 2) return;
    const [jx, jz] = p[i];
    let ix = jx - p[i - 1][0],
      iz = jz - p[i - 1][1],
      ox = p[i + 1][0] - jx,
      oz = p[i + 1][1] - jz;
    const li = Math.hypot(ix, iz),
      lo = Math.hypot(ox, oz);
    if (!li || !lo) return;
    ix /= li;
    iz /= li;
    ox /= lo;
    oz /= lo;
    if (Math.abs(ix * oz - iz * ox) < 0.17) return; // straight on: nothing to round
    const cut = Math.min(FILLET, 0.8 * li, 0.8 * lo);
    const ax = jx - ix * cut,
      az = jz - iz * cut,
      bx = jx + ox * cut,
      bz = jz + oz * cut;
    let px = ax,
      pz = az;
    for (let n = 1; n <= 8; n++) {
      const t = n / 8,
        a = (1 - t) ** 2,
        b = 2 * t * (1 - t),
        c = t * t;
      const x = a * ax + b * jx + c * bx,
        z = a * az + b * jz + c * bz;
      this.piece(px, pz, x, z, gate, gate);
      px = x;
      pz = z;
    }
  }
  // Where a road runs into another's trunk, both round their inner corner: two paths joining.
  corners(roads, openings, opening) {
    for (const road of roads) {
      const owner = road.owner;
      if (!owner || road.ownEnd <= road.spawnD) continue;
      if (openings.some((x) => x.road === road || x.road === owner) !== opening) continue;
      const gate = opening ? 0 : -1;
      this.fillet(road.route, vertexAt(road.route, road.ownEnd), gate);
      const at = owner.route.joins.get(road.pathId);
      if (at > owner.spawnD) this.fillet(owner.route, vertexAt(owner.route, at), gate);
    }
  }
  // roads: the open roads (openRoads). openings: [{ road, from, to, out }], the stretches that an
  // opening is about to reveal; `out` appears from `to` (where it meets the old road) out to `from`.
  paint(roads, openings = NONE) {
    this.data.fill(0);
    for (const road of roads) {
      let from = road.spawnD;
      for (const x of openings) if (x.road === road) from = Math.max(from, x.to);
      this.stroke(road.route, from, road.ownEnd);
    }
    this.corners(roads, openings, false);
    for (const x of openings) this.stroke(x.road.route, x.from, x.to, x.out ? -1 : 1);
    this.corners(roads, openings, true);
  }
}
