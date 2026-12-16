// 3.7.0 숲의 한 해 · 솔숲 (docs/SEQUEL.md F4, F6), drawn. The zones layer: each 송진 spot of the board on show (sim/zones.js resinSpots, a pure
// function of the seed and the zone, so the view derives the sim's own spots) is a deep amber puddle with a gloss off its middle and a dark rim,
// three marks on the effects' ring layer (fx.mark: no layer of its own), and two pine cones at the road's edges, one instanced layer of at most
// ZONE.marks; the word '송진' floats over the spots once a zone from the number layer, at the zone's first wave frame, and again when the camera
// comes to the spot nearest the barn (view/index.js zoneEnter: after k25's look at its new burrow mouth). It also draws the 독수리 대장's wind
// telegraph (the sim's bossCue): filled mint marks down the stretch behind it for the warning, then a gust of leaves along it. Nothing
// allocates per frame. View only: nothing reaches the sim.
// 3.8.0 봄숲 여울 (docs/SEQUEL.md F2, F4): a shallows band (sim/zones.js brookSpots in the endless 버섯 개울, storyShallows on a 2부 stage whose row
// says zone 'shallows') is a strip of water across the road on the stream, three blue marks along the road with a ripple ring spreading from its
// middle, or a puddle (one mark, a gloss and the ripple) where an endless band is off the stream; all on the ring layer (fx.mark), at most
// ZONE.marks bands, placed once a board. '여울' floats over them once a stage or zone, as '송진' does. The 수달 대장's dive cue (bossCue 'ripple')
// is a row of rings in its blue down the stretch it will swim, then a splash of drops along it.
// 3.9.0 꽃밭 (docs/SEQUEL.md F4): a flower bush (sim/zones.js storyFlowers on a 2부 stage whose row says zone 'flower', flowerSpots in the endless
// 꽃밭) is a green disc with five petals round it and a pink ring that closes on it over the bush's beat (ZONE.flower.beat, from the table's beats,
// on the sim's clock), so the release reads; a release throws petals, a hold floats '냠냠' (sim: at most once per ZONE.flower.yum s a bush), and
// '꽃' floats over the bushes once a stage or zone. The 도롱뇽's slime (sim 'slime' events) is a glossy dark mark for its life, gone at a wash.
import { ZONE } from '../data/zones.js';
import { resinSpots, brookSpots, flowerSpots, STORY_ZONES } from '../sim/zones.js';
import { CAMPAIGNS, campaignOf } from '../data/campaigns.js';
import { sampleRoute } from '../sim/world.js';
import { ENDLESS_MAP } from '../data/endless-forest.js';
import { ENEMIES } from '../data/enemies.js';
import { Layer, place } from './instances.js';
import { leaderLook } from './disable-looks.js';
import { stateForestK } from './forest.js';

// The puddle (deep amber, a light gloss off its middle, a dark `rim`), the cones (pinecone art at `cone` scale, `side` × the spot's radius from
// its middle, across the road), how high the word floats, and the wind: a filled mark every `step` m, `fade` s after the gust, at most `cues` at once.
export const ZONE_LOOK = Object.freeze({ amber: 0xb35f12, alpha: 0.8, sheen: 0xffd27a, sheenAlpha: 0.5, rim: 0x6b3a0c, rimAlpha: 0.55, cone: 2.7,
  side: 0.95, word: 1.4, wind: Object.freeze({ step: 1.1, r: 0.32, alpha: 0.8, fade: 0.5, cues: 4, leaves: 3 }),
  // 3.8.0 the water: three marks `step` m apart along the road of radius r, the puddle's one of `puddleR`, a ripple ring that spreads to `ripple` m
  // every `period` s; the dive cue's rings every `step` m of radius `ringR`.
  water: Object.freeze({ deep: 0x3f9fd0, alpha: 0.55, foam: 0xe6f8ff, foamAlpha: 0.6, puddle: 0x5d95ad, step: 1, r: 0.95, puddleR: 1.25, ripple: 1.4,
    period: 1.7, ringR: 0.42, drops: 3 }),
  // 3.9.0 the bush (a disc of radius r), its petals (`petalR` each, `ring` m from its middle), the beat ring (from the hold radius to r), the
  // slime (a mark of `slimeR`, faded over its life).
  flower: Object.freeze({ bush: 0x4f9a36, alpha: 0.85, r: 0.62, petals: Object.freeze([0xff9fcf, 0xfff4fa, 0xffd15c, 0xff9fcf, 0xfff4fa]),
    petalR: 0.2, ring: 0.5, beat: 0xffb3d9, beatAlpha: 0.6, burst: 0xff9fcf, slime: 0x2b2326, slimeR: 0.32, slimeAlpha: 0.55, sheen: 0x8f8a8c }) });
const SPRING_ROWS = CAMPAIGNS.spring.data.CHAPTERS;
// The phases a full panel covers the field in (forest.js BEHIND): no puddles then. The word waits for a wave: in the countdown before the zone the
// camera is looking at the forest's new mouth (view/index.js onForestChange), and the word would be gone before it came back.
const BEHIND = new Set(['perk', 'chapterIntro', 'chapterClear', 'victory']), TELL = new Set(['wave']);
const WORD_IDS = Array.from({ length: ZONE.marks }, (_, i) => 'resin' + i);
// 4.0.0: the endless board's ground at wave k: one kind's table, or (more than one live at once: the third year's overlap) a table of `parts`, each
// drawn by its kind. Asked only when the seed or the wave moves. The same parts object while its tables hold (a zone's 24 waves), so the zone's
// words float once a zone, as one table's do (update's `told`).
let overlap = null;
function endlessTable(seed, k) {
  const resin = resinSpots(seed, k), brook = brookSpots(seed, k), flower = flowerSpots(seed, k);
  if (!!resin + !!brook + !!flower <= 1) return resin ?? brook ?? flower;
  if (overlap?.resin !== resin || overlap.brook !== brook || overlap.flower !== flower) overlap = { resin, brook, flower, table: { parts: [resin, brook, flower].filter(Boolean) } };
  return overlap.table;
}
const at = { x: 0, z: 0, yaw: 0 };
const SLIME = ENEMIES.salamander.ability.slime;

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
    this.parts = [];
    this.told = null;
    this.seed = this.k = this.asked = null;
    this.wind = Array.from({ length: ZONE_LOOK.wind.cues }, () => ({ live: false, path: null, d0: 0, d1: 0, t: 0, left: 0, gust: false, ripple: false, color: 0 }));
    this.color = leaderLook('eagle').color;
    // 4.0.0 the 큰뿔 사슴's charge cue: the wind's marks in its own colour.
    this.stag = leaderLook('stag').color;
    // 3.8.0 the shallows bands of the board on show: [x, y, z] of the three points along the road, and whether it is on the stream, a band each.
    this.bands = new Float32Array(ZONE.marks * 10);
    this.bandCount = 0;
    this.clock = 0;
    this.otter = leaderLook('otterking').color;
    // 3.9.0 the slime pieces on show, [x, y, z, left] each (a ring of ZONE_LOOK's cap), and the '냠냠' ids in turn.
    this.slime = new Float32Array(SLIME.cap * 4);
    this.slimeAt = 0;
    this.yums = 0;
  }
  // The resin of the board on show: the sim's wave when there is one (terrain.source.forestK), else the state's. Asked again only when the seed or
  // the wave moves (resinSpots builds a key), so a frame allocates nothing.
  // 3.8.0: the endless board's 여울 the same way (a zone has one kind), and a 2부 stage's by its row (k is the stage, negative).
  tableOf(s) {
    if (s.mode === 'story') {
      // 3.9.0: any 2부 ground by its row (sim/zones.js STORY_ZONES: 여울, 송진, 꽃).
      const make = campaignOf(s) === 'spring' ? STORY_ZONES[SPRING_ROWS[s.chapter - 1]?.zone] : null;
      if (!make) return null;
      if (s.run.seed !== this.seed || -s.chapter !== this.k) { this.seed = s.run.seed; this.k = -s.chapter; this.asked = make(this.seed, s.chapter); }
      return this.asked;
    }
    if (s.mode !== 'endless' || this.terrain.map !== ENDLESS_MAP) return null;
    const seed = s.run.seed, k = this.terrain.source?.forestK ?? stateForestK(s);
    if (seed !== this.seed || k !== this.k) { this.seed = seed; this.k = k; this.asked = endlessTable(seed, k); }
    return this.asked;
  }
  // 4.0.0: a table's parts (its own `parts`, or the table itself), kept once a table for the frames that draw them.
  use(table) {
    this.table = table;
    this.parts = table?.parts ?? (table ? [table] : []);
    this.count = this.bandCount = 0;
    for (const part of this.parts) this.usePart(part);
  }
  usePart(table) {
    if (table.kind === 'shallows') { this.useBands(table); return; }
    if (table.kind === 'flower') return;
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
  // 3.8.0 the bands' points, once a board: three along the road through each band's middle (one for a puddle), and its kind.
  useBands(table) {
    const routes = this.terrain.routes, w = ZONE_LOOK.water;
    for (const spot of table.spots) {
      const route = routes.get(spot.road);
      if (!route || this.bandCount >= ZONE.marks) continue;
      const i = this.bandCount++ * 10;
      for (let j = 0; j < 3; j++) {
        sampleRoute(route, spot.d + (j - 1) * w.step, at);
        this.bands[i + j * 3] = at.x; this.bands[i + j * 3 + 1] = this.terrain.height(at.x, at.z) + 0.03; this.bands[i + j * 3 + 2] = at.z;
      }
      this.bands[i + 9] = spot.stream ? 1 : 0;
    }
  }
  // A bossCue (sim/enemies.js eagle): the wind's stretch behind the leader, `t` s before it blows. 3.8.0: the 수달 대장's dive ('ripple'), the
  // stretch ahead of it that it will swim. 4.0.0: the 큰뿔 사슴's charge ('charge'), the metres ahead it will run, drawn as the wind in its colour.
  cue(e) {
    if (e.kind !== 'wind' && e.kind !== 'ripple' && e.kind !== 'charge') return;
    let slot = this.wind.find(w => !w.live);
    if (!slot) slot = this.wind.reduce((a, b) => (a.left < b.left ? a : b));
    Object.assign(slot, { live: true, path: e.path, d0: e.d0, d1: e.d1, t: e.t, left: e.t, gust: false, ripple: e.kind === 'ripple', color: e.kind === 'charge' ? this.stag : this.color });
  }
  // The bands' water each frame: three marks and a spreading ring on the stream, a puddle and its gloss off it.
  water() {
    const w = ZONE_LOOK.water, fx = this.fx;
    for (let b = 0; b < this.bandCount; b++) {
      const i = b * 10, x = this.bands[i + 3], y = this.bands[i + 4], z = this.bands[i + 5], k = (this.clock / w.period + b * 0.37) % 1;
      if (this.bands[i + 9]) for (let j = 0; j < 3; j++) fx.mark(this.bands[i + j * 3], this.bands[i + j * 3 + 1], this.bands[i + j * 3 + 2], w.r, w.deep, w.alpha, 0);
      else {
        fx.mark(x, y, z, w.puddleR, w.puddle, w.alpha, 0);
        fx.mark(x - 0.3 * w.puddleR, y + 0.002, z - 0.25 * w.puddleR, 0.3 * w.puddleR, w.foam, w.foamAlpha * 0.7, 0);
      }
      fx.mark(x, y + 0.004, z, 0.25 + k * w.ripple, w.foam, w.foamAlpha * (1 - k), 0.86);
    }
  }
  update(s, dt) {
    const table = this.tableOf(s), fx = this.fx;
    if (table !== this.table) this.use(table);
    this.clock += dt;
    if (table && !BEHIND.has(s.phase)) {
      const r = ZONE.resin.r, parts = this.parts;
      for (const part of parts) {
        if (part.kind === 'shallows') this.water();
        else if (part.kind === 'flower') this.flowers(part, s.t);
        else for (const spot of part.spots) {
          const y = this.terrain.height(spot.x, spot.z) + 0.028;
          fx.mark(spot.x, y, spot.z, r, ZONE_LOOK.amber, ZONE_LOOK.alpha, 0);
          fx.mark(spot.x - 0.35 * r, y + 0.002, spot.z - 0.25 * r, 0.3 * r, ZONE_LOOK.sheen, ZONE_LOOK.sheenAlpha, 0);
          fx.mark(spot.x, y + 0.001, spot.z, r, ZONE_LOOK.rim, ZONE_LOOK.rimAlpha, 0.88);
        }
      }
      for (let i = 0; i < this.count; i++) {
        const j = i * 4, k = ZONE_LOOK.cone;
        this.cones.add(place(this.place[j], this.place[j + 1] + 0.12, this.place[j + 2], k, k, k, this.place[j + 3], 1.35));
      }
      // '송진' once a zone, over each of its spots, the first time the field shows it (3.8.0: '여울' over the bands, once a stage or zone).
      if (this.told !== table && TELL.has(s.phase)) {
        this.told = table;
        let n = 0;
        for (const part of parts) for (let i = 0; i < part.spots.length && n < ZONE.marks; i++, n++) {
          const spot = part.spots[i];
          this.numbers.add(WORD_IDS[n], 0, spot.x, this.terrain.height(spot.x, spot.z) + ZONE_LOOK.word, spot.z, part.kind === 'shallows' ? 'shallows' : part.kind === 'flower' ? 'flower' : 'resin');
        }
      }
    }
    this.cones.flush();
    this.windMarks(dt);
    this.slimeMarks(dt, BEHIND.has(s.phase));
  }
  // 3.9.0 the bushes each frame: the disc, its petals, and the beat ring closing from the hold radius onto the bush until the release.
  flowers(table, t) {
    const f = ZONE_LOOK.flower, fx = this.fx, beat = ZONE.flower.beat;
    for (let i = 0; i < table.spots.length; i++) {
      const spot = table.spots[i], y = this.terrain.height(spot.x, spot.z) + 0.03, k = (((t - (table.beats?.[i] ?? 0)) / beat) % 1 + 1) % 1;
      fx.mark(spot.x, y, spot.z, f.r, f.bush, f.alpha, 0);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.2566 + i;
        fx.mark(spot.x + f.ring * Math.cos(a), y + 0.003, spot.z + f.ring * Math.sin(a), f.petalR, f.petals[j], 0.95, 0);
      }
      fx.mark(spot.x, y + 0.006, spot.z, f.r + (ZONE.flower.r - f.r) * (1 - k), f.beat, f.beatAlpha * (0.35 + 0.65 * k), 0.84);
    }
  }
  // A release (sim 'bushRelease': n bodies went on at once): petals off the bush. A hold (sim 'bushYum'): '냠냠' over it.
  release(e) {
    this.fx.burst('leaf', e.x, 0.5, e.z, Math.min(6, 2 + e.n), ZONE_LOOK.flower.burst, 1.8);
  }
  yum(e) {
    this.yums = (this.yums + 1) % 8;
    this.numbers.add('yum' + this.yums, 0, e.x, this.terrain.height(e.x, e.z) + ZONE_LOOK.word, e.z, 'yum');
  }
  // The slime: a piece per sim 'slime' event, kept SLIME.life s (the sim's own life), dropped early by a wash (sim 'slimeWash' within r).
  slimeAdd(e) {
    const i = this.slimeAt++ % SLIME.cap * 4;
    this.slime[i] = e.x; this.slime[i + 1] = this.terrain.height(e.x, e.z) + 0.02; this.slime[i + 2] = e.z; this.slime[i + 3] = SLIME.life;
  }
  slimeWash(e) {
    for (let i = 0; i < this.slime.length; i += 4) if ((this.slime[i] - e.x) ** 2 + (this.slime[i + 2] - e.z) ** 2 <= e.r * e.r) this.slime[i + 3] = 0;
    this.fx.burst('drop', e.x, 0.4, e.z, Math.min(6, 2 + e.n), 0x9be8ff, 1.4);
  }
  slimeMarks(dt, hidden) {
    const f = ZONE_LOOK.flower, fx = this.fx;
    for (let i = 0; i < this.slime.length; i += 4) {
      if (this.slime[i + 3] <= 0) continue;
      this.slime[i + 3] -= dt;
      if (hidden) continue;
      const k = Math.min(1, this.slime[i + 3] / 1);
      fx.mark(this.slime[i], this.slime[i + 1], this.slime[i + 2], f.slimeR, f.slime, f.slimeAlpha * k, 0);
      fx.mark(this.slime[i] - 0.08, this.slime[i + 1] + 0.002, this.slime[i + 2] - 0.06, f.slimeR * 0.35, f.sheen, 0.5 * k, 0);
    }
  }
  windMarks(dt) {
    const w = ZONE_LOOK.wind, routes = this.terrain.routes, fx = this.fx;
    for (const cue of this.wind) {
      if (!cue.live) continue;
      cue.left -= dt;
      const route = routes.get(cue.path);
      if (!route || cue.left <= -w.fade) { cue.live = false; continue; }
      // The warning fills from the leader backward; after the gust the marks fade. 3.8.0: a dive's rings fill from the leader forward.
      const fill = cue.left > 0 ? 1 - cue.left / Math.max(0.01, cue.t) : 1, alpha = cue.left > 0 ? w.alpha : w.alpha * (1 + cue.left / w.fade);
      if (cue.ripple) {
        const to = cue.d0 + (cue.d1 - cue.d0) * fill, water = ZONE_LOOK.water;
        for (let d = cue.d0; d <= to; d += water.step) {
          sampleRoute(route, d, at);
          fx.mark(at.x, this.terrain.height(at.x, at.z) + 0.06, at.z, water.ringR * (1 + 0.25 * Math.sin(this.clock * 9 + d)), this.otter, alpha, 0.72);
        }
      } else {
        const from = cue.d1 - (cue.d1 - cue.d0) * fill;
        for (let d = cue.d1; d >= from; d -= w.step) {
          sampleRoute(route, d, at);
          fx.mark(at.x, this.terrain.height(at.x, at.z) + 0.06, at.z, w.r, cue.color, alpha, 0);
        }
      }
      if (cue.left <= 0 && !cue.gust) {
        cue.gust = true;
        for (let i = 0; i < w.leaves; i++) {
          sampleRoute(route, cue.d0 + (cue.d1 - cue.d0) * (i + 0.5) / w.leaves, at);
          if (cue.ripple) fx.burst('drop', at.x, 0.3, at.z, ZONE_LOOK.water.drops, this.otter, 1.6);
          else fx.burst('leaf', at.x, 0.5, at.z, 3, cue.color, 2.2);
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
    this.count = this.bandCount = 0;
    for (const cue of this.wind) cue.live = false;
    this.slime.fill(0);
    this.cones.clear();
  }
  dispose() {
    this.cones.dispose();
  }
}
