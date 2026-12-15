// 3.7.0 숲의 한 해 · 솔숲 (docs/SEQUEL.md F4, F6), drawn. The zones layer: each 송진 spot of the board on show (sim/zones.js resinSpots, a pure
// function of the seed and the zone, so the view derives the sim's own spots) is a deep amber puddle with a gloss off its middle and a dark rim,
// three marks on the effects' ring layer (fx.mark: no layer of its own), and two pine cones at the road's edges, one instanced layer of at most
// ZONE.marks; the word '송진' floats over the spots once a zone from the number layer, at the zone's first wave frame, and again when the camera
// comes to the spot nearest the barn (view/index.js zoneEnter: after k25's look at its new burrow mouth). It also draws the 독수리 대장's wind
// telegraph (the sim's bossCue): filled mint marks down the stretch behind it for the warning, then a gust of leaves along it. Nothing
// allocates per frame. View only: nothing reaches the sim.
import { ZONE } from '../data/zones.js';
import { resinSpots } from '../sim/zones.js';
import { sampleRoute } from '../sim/world.js';
import { ENDLESS_MAP } from '../data/endless-forest.js';
import { Layer, place } from './instances.js';
import { leaderLook } from './disable-looks.js';
import { stateForestK } from './forest.js';

// The puddle (deep amber, a light gloss off its middle, a dark `rim`), the cones (pinecone art at `cone` scale, `side` × the spot's radius from
// its middle, across the road), how high the word floats, and the wind: a filled mark every `step` m, `fade` s after the gust, at most `cues` at once.
export const ZONE_LOOK = Object.freeze({ amber: 0xb35f12, alpha: 0.8, sheen: 0xffd27a, sheenAlpha: 0.5, rim: 0x6b3a0c, rimAlpha: 0.55, cone: 2.7,
  side: 0.95, word: 1.4, wind: Object.freeze({ step: 1.1, r: 0.32, alpha: 0.8, fade: 0.5, cues: 4, leaves: 3 }) });
// The phases a full panel covers the field in (forest.js BEHIND): no puddles then. The word waits for a wave: in the countdown before the zone the
// camera is looking at the forest's new mouth (view/index.js onForestChange), and the word would be gone before it came back.
const BEHIND = new Set(['perk', 'chapterIntro', 'chapterClear', 'victory']), TELL = new Set(['wave']);
const WORD_IDS = Array.from({ length: ZONE.marks }, (_, i) => 'resin' + i);
const at = { x: 0, z: 0, yaw: 0 };

export class ZoneMarks {
  // material: the items' vertex-coloured standard material (the cone art is the projectile pinecone's).
  constructor(scene, assets, fx, terrain, numbers, material) {
    this.fx = fx;
    this.terrain = terrain;
    this.numbers = numbers;
    this.cones = new Layer(scene, assets.geometry('makeProjectileGeometry', 'pinecone'), material, ZONE.marks);
    this.cones.mesh.castShadow = true;
    // The cones of the zone on show, [x, y, z, yaw] each, set when the zone changes.
    this.place = new Float32Array(ZONE.marks * 4);
    this.count = 0;
    this.table = null;
    this.told = null;
    this.seed = this.k = this.asked = null;
    this.wind = Array.from({ length: ZONE_LOOK.wind.cues }, () => ({ live: false, path: null, d0: 0, d1: 0, t: 0, left: 0, gust: false }));
    this.color = leaderLook('eagle').color;
  }
  // The resin of the board on show: the sim's wave when there is one (terrain.source.forestK), else the state's. Asked again only when the seed or
  // the wave moves (resinSpots builds a key), so a frame allocates nothing.
  tableOf(s) {
    if (s.mode !== 'endless' || this.terrain.map !== ENDLESS_MAP) return null;
    const seed = s.run.seed, k = this.terrain.source?.forestK ?? stateForestK(s);
    if (seed !== this.seed || k !== this.k) { this.seed = seed; this.k = k; this.asked = resinSpots(seed, k); }
    return this.asked;
  }
  use(table) {
    this.table = table;
    this.count = 0;
    if (!table) return;
    const routes = this.terrain.routes, r = ZONE.resin.r * ZONE_LOOK.side;
    for (const spot of table.spots) {
      const route = routes.get(spot.road);
      if (!route) continue;
      sampleRoute(route, spot.d, at);
      const cx = Math.cos(at.yaw), sz = -Math.sin(at.yaw);
      for (const side of [-1, 1]) {
        if (this.count >= ZONE.marks) return;
        const x = spot.x + side * r * cx, z = spot.z + side * r * sz, i = this.count++ * 4;
        this.place[i] = x; this.place[i + 1] = this.terrain.height(x, z); this.place[i + 2] = z; this.place[i + 3] = at.yaw + side * 0.9;
      }
    }
  }
  // A bossCue (sim/enemies.js eagle): the wind's stretch behind the leader, `t` s before it blows.
  cue(e) {
    if (e.kind !== 'wind') return;
    let slot = this.wind.find(w => !w.live);
    if (!slot) slot = this.wind.reduce((a, b) => (a.left < b.left ? a : b));
    Object.assign(slot, { live: true, path: e.path, d0: e.d0, d1: e.d1, t: e.t, left: e.t, gust: false });
  }
  update(s, dt) {
    const table = this.tableOf(s), fx = this.fx;
    if (table !== this.table) this.use(table);
    if (table && !BEHIND.has(s.phase)) {
      const r = ZONE.resin.r;
      for (const spot of table.spots) {
        const y = this.terrain.height(spot.x, spot.z) + 0.028;
        fx.mark(spot.x, y, spot.z, r, ZONE_LOOK.amber, ZONE_LOOK.alpha, 0);
        fx.mark(spot.x - 0.35 * r, y + 0.002, spot.z - 0.25 * r, 0.3 * r, ZONE_LOOK.sheen, ZONE_LOOK.sheenAlpha, 0);
        fx.mark(spot.x, y + 0.001, spot.z, r, ZONE_LOOK.rim, ZONE_LOOK.rimAlpha, 0.88);
      }
      for (let i = 0; i < this.count; i++) {
        const j = i * 4, k = ZONE_LOOK.cone;
        this.cones.add(place(this.place[j], this.place[j + 1] + 0.12, this.place[j + 2], k, k, k, this.place[j + 3], 1.35));
      }
      // '송진' once a zone, over each of its spots, the first time the field shows it.
      if (this.told !== table && TELL.has(s.phase)) {
        this.told = table;
        for (let i = 0; i < table.spots.length; i++) {
          const spot = table.spots[i];
          this.numbers.add(WORD_IDS[i], 0, spot.x, this.terrain.height(spot.x, spot.z) + ZONE_LOOK.word, spot.z, 'resin');
        }
      }
    }
    this.cones.flush();
    this.windMarks(dt);
  }
  windMarks(dt) {
    const w = ZONE_LOOK.wind, routes = this.terrain.routes, fx = this.fx;
    for (const cue of this.wind) {
      if (!cue.live) continue;
      cue.left -= dt;
      const route = routes.get(cue.path);
      if (!route || cue.left <= -w.fade) { cue.live = false; continue; }
      // The warning fills from the leader backward; after the gust the marks fade.
      const fill = cue.left > 0 ? 1 - cue.left / Math.max(0.01, cue.t) : 1, alpha = cue.left > 0 ? w.alpha : w.alpha * (1 + cue.left / w.fade);
      const from = cue.d1 - (cue.d1 - cue.d0) * fill;
      for (let d = cue.d1; d >= from; d -= w.step) {
        sampleRoute(route, d, at);
        fx.mark(at.x, this.terrain.height(at.x, at.z) + 0.06, at.z, w.r, this.color, alpha, 0);
      }
      if (cue.left <= 0 && !cue.gust) {
        cue.gust = true;
        for (let i = 0; i < w.leaves; i++) {
          sampleRoute(route, cue.d0 + (cue.d1 - cue.d0) * (i + 0.5) / w.leaves, at);
          fx.burst('leaf', at.x, 0.5, at.z, 3, this.color, 2.2);
        }
      }
    }
  }
  // Float the word over the spots again at the next frame of the wave (view/index.js: the camera has just come to the spot).
  tell() {
    this.told = null;
  }
  reset() {
    this.told = null;
    this.table = null;
    this.seed = this.k = this.asked = null;
    this.count = 0;
    for (const cue of this.wind) cue.live = false;
    this.cones.clear();
  }
  dispose() {
    this.cones.dispose();
  }
}
