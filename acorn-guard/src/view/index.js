import { MAP } from '../data/map.js';
import { Sphere, Vector3 } from 'three';
import { billboard } from './instances.js';
import { campaignOf, rulesOf } from '../data/campaigns.js';
import { GEAR } from '../data/gear.js';
import { boardOfPaths, lastBoard, slotOnStage } from '../data/spring/layout.js';
import { levelStartsAt } from '../data/burrows.js';
import { LEVEL_UP } from '../data/burrow-looks.js';
import { ENEMIES, TRANSFORMS } from '../data/enemies.js';
import { leavesGear } from '../data/bars.js';
// 3.8.0 봄 꾸밈: the barn's mushroom roof (art/village.js mushroomRoof: its cap at y 4.19, 3.16 m across the dome, 2.12 m high) and the four flowers
// on it, [angle, metres from the middle, size, petal colour] each, set toward the camera's side; every flower has the same yellow heart.
const ROOF = Object.freeze({ y: 4.19, r: 3.16, rise: 2.12, heart: 0xffcf3a });
const ROOF_FLOWERS = Object.freeze([0.5, 1.9, 0.34, 0xfff4f8, 1.25, 2.3, 0.3, 0xffb8cf, -0.35, 2.1, 0.32, 0xd9c8ff, 0.95, 1.2, 0.28, 0xf7b6c8]);
import { LAST_STAND, PAD, STAR } from '../data/constants.js';
import { TOWERS } from '../data/towers.js';
import { Assets, RigBatches, towerStarHeight } from './art.js';
import { PortableRigs } from './portable.js';
import { FEEL, Feel, SHAKING_ABILITIES, SYNERGY_HIT } from './feel.js';
import { transformCue } from './transform-cue.js';
import { Stage } from './renderer.js';
import { CameraFollow, routesOf, sampleRoute } from './camera.js';
import { Terrain } from './terrain.js';
import { Effects, PULSE_TINT } from './effects.js';
import { Enemies, bearSits, EXIT } from './enemies.js';
import { Items, PUFFS } from './items.js';
import { LogRollPlayback } from './log-roll.js';
import { Village, RALLY_TINT, RALLY_LIGHT, GUARD_TINT, wardCircles } from './village.js';
import { BarnSign } from './barn-sign.js';
import { wardOf, sheltered } from './status-cues.js';
import { DisableBook, leaderLook, lookOf } from './disable-looks.js';
import { DisableMarks } from './disable-marks.js';
import { AwakenFx } from './awaken-fx.js';
import { hitStyle, isBurn, synOf } from './number-style.js';
import { tierAt } from '../data/abilities.js';
import { awakenAt, v6Of } from '../data/v6/index.js';
import { AFFIXES, WANTED } from '../data/omens.js';
import { Numbers, hudBoxes } from './numbers.js';
import { jackpotCue, multiShows } from './reward-cues.js';
import { CrowdFx } from './crowd.js';
import { CardFx } from './card-fx.js';
// dust
import { DustFx } from './dust.js';
// hands
import { HandsFx, HANDS_LOOK } from './hands.js';
// feel
import { BeatsFx } from './beats.js';
import { FinaleFx } from './finale-fx.js';
import { WildFx } from './wild/index.js';
import { SceneryFade } from './scenery-fade.js';
import { Ambient } from './ambient.js';
import { Mood } from './mood.js';
import { RoadCues } from './roads.js';
import { SNOW, SOIL, digPins } from './guest-looks.js';
import { drawLogAim, logAimTag } from './log-aim.js';
import { ZoneMarks } from './zones.js';
import { ThrowHold, drawCheerAura, pongFor, throwRouting } from './hand-feel.js';
import './level-up.css';

function findId(list, id) {
  for (const row of list) if (row.id === id) return row;
}
// The shared empty list update() defaults its `fields` to (no ground fields).
const NO_FIELDS = [];
// One tint per hero stage (levels 1, 5, 10, 15, 20, 25, 29): the pulsing ring, the evolve burst and the orbiting sparks.
const STAGE_COLORS = [0xffffff, 0x8fe3ff, 0xa8f07a, 0xffa94d, 0xffd23f, 0xc9ecff, 0xfff0a8];
const HONEY = 0xf2a62a, HONEY_DARK = 0xb8661c, HONEY_LIGHT = 0xffe29a;
// The frost fox's two colours: its stars and its pale drops.
const FROST = 0xbfeaff, FROST_PALE = 0xdaf8ff;
// The ring a boss's ability throws (view/feel.js SHAKING_ABILITIES): the roar's peach, the ant king's call, then the colour of each
// late leader's cast (taken from the disable look the leader already owns, so the two cannot drift). The casts' bursts reuse them.
const BOSS_RING = (() => {
  const acid = lookOf('antking', 'stun').color, ice = lookOf('frostfox', 'bury').color, dark = lookOf('owl', 'dark').color,
    thorn = lookOf('hedgeking', 'stun').color;
  return { roar: 0xffab86, howl: 0xffab86, acid, call: 0xff7a5c, blink: ice, freeze: ice, hunt: dark, thorns: thorn, rain: thorn };
})();
// The spark of a hit a pairing made stronger (same colours as the numbers in feel.js NUMBER_STYLE).
const SYNERGY_COLOR = Object.fromEntries(Object.entries(SYNERGY_HIT).map(([id, hit]) => [id, parseInt(hit.color.slice(1), 16)]));
// v2.1 rally horn: its call sweeps the map at HORN.speed m/s and pings each tower as it passes.
const HORN = { speed: 36, draw: 34, reach: 110 };
// v3 marks over a tower: two kinds of star in two rows and two looks. Lucky stars (행운 ★, LUCK.maxStars at most, +15%
// damage each) stay gold with a brown rim and bob on top. Bought star upgrades (별 강화 ★1..★5) are smaller violet stars
// with an indigo rim and a pale core that hold still in the row below; at ★5 they rise into a crown with a steady glow.
// size: one bought star's radius; pop: how long the newest star swells.
const STAR_MARK = { violet:0x7b6cf2, light:0xb9adff, glow:0x8a78ff,
  size: 0.2, gap: 2.25, crown: 0.17, pop: 0.45 };
// 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the snowball's crumbs and steam, and the 오소리's 삽 ring on the road where it will
// dig (one per road: the forecast's squad and the badgers walking there), drawn on the shared marks layer.
// 3.5.0 review: the dig ring's brown dashes were lost on the tan road under a late stage's numbers: they lie on a cream band (the minimap pin's
// DIG_LOOK ink, ui/world.js) a little wider than they are.
const BALL_CRUMB = 0xdfe8f3, STEAM = 0xe9eef5, DIG_RING = { r: 1.15, dashes: 12, ink: 0xfff4d2 };
export function createView(canvas, options = {}) {
  // Reduced motion: marks hold still and nothing bursts or swells (Feel halves shakes and flashes on its own).
  const calm = !!options.reducedMotion;
  // 3.4.0: the board the view draws is the sim's map (sim.map: the story's, or the endless forest's own board), swapped in init (useBoard).
  // The parts read `routes` through this binding, so they follow a swap; story to story keeps everything.
  const firstMap = options.map ?? MAP;
  let routes = routesOf(firstMap), source = null;
  const camera = new CameraFollow(firstMap, routes),
    feel = new Feel(options.reducedMotion);
  const scenery = new SceneryFade(),
    stage = new Stage(canvas, camera.camera, options, scenery.uniforms),
    assets = new Assets();
  const batches = stage.renderer.extensions.has('WEBGL_multi_draw')
    ? new RigBatches(stage.scene, scenery)
    : new PortableRigs(stage.scene, scenery);
  const fx = new Effects(stage.scene, assets, camera, feel);
  const terrain = new Terrain(stage.scene, firstMap, routes, assets, batches, fx, scenery);
  // The ground's height as a plain function, made once (3.6.0 log-aim.js reads it every frame).
  const groundAt = (x, z) => terrain.height(x, z);
  const restoreMasks = terrain.ground.restoreMasks;
  canvas.addEventListener('webglcontextrestored', restoreMasks);
  const ambient = new Ambient(stage.scene, terrain, fx, scenery);
  // 3.4.0 the endless forest changes (terrain's forest plays it once the field is in sight: the fronts, the gate, the burrows). The camera takes
  // a 2.5 s look at the first new mouth, unless motion is reduced (the design: "With reduced motion it stays where it is").
  // While it looks, the scenery in front of the mouth thins out as it does in front of a boss (the southern burrows open by the treeline). The
  // thinning stops 2.5 m short of the mouth, toward the camera, so the burrow's own mounds stay whole.
  let lookAt = null;
  const look = (x, z, seconds) => {
    camera.shot(x, z, seconds);
    lookAt = { x, z, at: new Vector3(x, 0, z + 2.5) };
  };
  // 3.8.0 봄숲 the share beat at the stage-4 clear (M2-build §3.c.2): the boots the 수달 대장 left (enemies.bootsAt, its pickup), or the barn's
  // when it leaked, fly to the hero over BOOTS_BEAT.flight s on an arc, the camera eases to him, and they pop onto his feet with a gold '퐁!'
  // (art/hero.js: arms up and a hop). The pickup may still be diving out when the clear lands: the beat waits up to BOOTS_BEAT.wait s for it.
  // It is due only after a clear seen here (village.bootsHeld): a load past the clear, the waiting save, wears them at once. Then the HUD's toast
  // (ui/index.js BOOTS_TOAST_LEFT holds it until the beat is done). 3.9.0 솔숲: the feather the eagle dropped at the stage-8 clear (`id`).
  const BOOTS_BEAT = Object.freeze({ wait: 1.6, flight: 0.8, arc: 2.2, tint: 0x6fb4ff, trail: 0xd4ebff });
  let bootsBeat = null;
  function bootsFly(s, dt) {
    const b = bootsBeat, h = s.hero;
    if (b.age < 0) {
      const pick = enemies.bootsAt;
      b.wait -= dt;
      if (!pick && b.wait > 0) return;
      if (pick) { b.x = pick.x; b.y = pick.y + 0.5; b.z = pick.z; pick.live = false; }
      else { b.x = s.barn.x; b.y = terrain.height(s.barn.x, s.barn.z) + 2.6; b.z = s.barn.z; }
      b.age = 0;
      if (!calm) camera.shot(h.x, h.z, BOOTS_BEAT.flight + 1.2);
    }
    const u = Math.min(1, (b.age += dt) / BOOTS_BEAT.flight), k = u * u * (3 - 2 * u), ground = terrain.height(h.x, h.z);
    if (u < 1) {
      const x = b.x + (h.x - b.x) * k, z = b.z + (h.z - b.z) * k, y = b.y + (ground + 0.5 - b.y) * k + BOOTS_BEAT.arc * Math.sin(Math.PI * u);
      fx.facingStar(x, y, z, 0.7, BOOTS_BEAT.tint);
      fx.facingStar(x, y + 0.02, z, 0.38, BOOTS_BEAT.trail);
      fx.glow(x, y, z, 1.3, BOOTS_BEAT.tint);
      fx.particle('star', x, y, z, 0.6 * Math.sin(clock * 9), 0.4, 0.6 * Math.cos(clock * 9), BOOTS_BEAT.trail, 0.16, 0.5, 1, true);
      return;
    }
    bootsBeat = null;
    village[b.id + 'Held'] = false;
    numbers.pong(b.id, h.x, ground + 2.2, h.z, true);
    fx.burst('star', h.x, ground + 0.4, h.z, 14, BOOTS_BEAT.tint, 2.4, true);
    fx.ring(h.x, h.z, 2.6, BOOTS_BEAT.tint, 0.6, 0.82);
  }
  terrain.onForestChange = sites => {
    const mouth = sites.length && terrain.routes.get(sites[0])?.points[0];
    if (mouth && !calm) look(mouth[0], mouth[1], 2.5);
  };
  // 3.7.0 솔숲's first wave: the 송진 spot the camera looks at next (the zoneEnter event). It waits for a look already under way (k25's new burrow
  // mouth, which terrain plays when the field comes back in sight, in the same frame as the wave's start), then the word '송진' floats again.
  let spotLook = null;
  // 3.2.0 arc: the looks of the stage's omen rules (view/mood.js); the snow and the ambient leaves and lamps read what it publishes.
  const mood = new Mood(stage, terrain);
  fx.mood = ambient.mood = mood.out;
  const enemies = new Enemies(stage.scene, assets, batches, terrain, fx, camera.camera, feel);
  enemies.routes = routes;
  const items = new Items(stage.scene, assets, batches, terrain, fx);
  const logPlayback=new LogRollPlayback(options.logRumble);
  const roads = new RoadCues(stage.scene, routes, terrain, fx, camera.camera);
  // v3.1.2 boss disable colours: which look each stopped tower wears (events set it, the tower's own seconds clear it).
  const disableBook = new DisableBook(), disableMarks = new DisableMarks(fx, terrain, disableBook, enemies.frustum);
  enemies.marks = disableMarks;
  const village = new Village(assets, batches, terrain, fx, enemies, disableMarks),
    numbers = new Numbers(canvas, camera, calm);
  // 3.1.5 awakened towers: the cue of each ability and its ground patches (embers, ice sheets).
  const awaken = new AwakenFx(fx, terrain, enemies, numbers);
  enemies.fire = awaken;
  // 6.0.0 the crowd's show (its dust, the chain of pops, the big count, the acorns of a sweep, the barn in danger) and what the rule cards do.
  const crowd = new CrowdFx({ fx, terrain, numbers, feel, camera, enemies, village, calm }),
    cards = new CardFx({ fx, terrain, numbers, feel, enemies, village, calm });
  // 6.0.0 docs/V6.md section 12: the layers of the four features (the cards' is card-fx.js). Called in a new run only, but for their reset.
  const layer = { fx, terrain, numbers, feel, camera, enemies, village, calm };
  // dust
  const dust = new DustFx(layer);
  // hands
  const hands = new HandsFx(layer);
  // He holds a crowd now, or his pot or his step aside has just brought one down.
  const handsBusy = () => { const h = source?.hold; return !!h?.on && h.n >= 3 || clock - hands.busyAt < HANDS_LOOK.busy; };
  cards.busy = handsBusy;
  let lastCritStop = -9;
  // feel
  const beats = new BeatsFx(layer);
  // late
  const ending = new FinaleFx(layer, crowd);
  // wild: the new animals and the things of the forest (view/wild).
  const wild = new WildFx({ ...layer, scene: stage.scene, assets, batches, material: items.material });
  // 6.0.0 the thrown bodies' pops feed the acorn stream, a falling leader shakes the field; a spark and the count ask where things are drawn.
  enemies.onPop = (x, y, z) => crowd.pop(x, y, z);
  enemies.onThud = (x, y, z, size) => { crowd.thud(x, y, z, size); options.onThud?.(); };
  enemies.onBurst = (x, y, z, size) => crowd.burstLeader(x, y, z, size);
  fx.place = (x, z) => enemies.nearest(x, z);
  numbers.boxes = list => hudBoxes(canvas, list);
  items.raised = village.raised;
  items.bodies = enemies;
  // 3.7.0 솔숲: the zones layer (view/zones.js): the resin spots of the board on show and the 독수리 대장's wind telegraph.
  const zones = new ZoneMarks(stage.scene, assets, fx, terrain, numbers, items.material);
  // 3.7.0 숲의 한 해: the '숲지기 N년' plank on the barn from the first festival (view/barn-sign.js); it follows the wave being played.
  const barnSign = new BarnSign(stage.scene);

  // 3.4.0: show `map`'s board (terrain builds it the first time: main.js holds the loading cover for that) and point every part at its routes.
  function useBoard(map) {
    if (!map || !terrain.useMap(map)) return false;
    routes = terrain.routes;
    camera.useMap(map, routes);
    enemies.routes = routes;
    roads.routes = routes;
    roads.reset();
    ambient.useMap?.(map);
    return true;
  }
  function wheel(e) {
    if (camera.overview || e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
    camera.zoom = Math.min(1.6, Math.max(0.75, camera.zoom * Math.exp(-pixels * 0.0015)));
  }
  canvas.addEventListener('wheel', wheel, { passive: false });
  const transformExpires = new Float64Array(3);
  // 3.6.0 review: the tier a slot just landed on (slotLanded), burst around the hero at the next frame: a big crate wider, a jackpot's pillar.
  let slotLand = null;
  function slotBurst(tier, h) {
    if (tier === 'normal') return;
    fx.burst('confetti', h.x, 1, h.z, tier === 'jackpot' ? 48 : 26, 0xffbd5b, 3, true);
    fx.sparkles(h.x, 1, h.z, 18, 3, false, 0, true);
    fx.ring(h.x, h.z, tier === 'jackpot' ? 5.5 : 3.8, 0xffd15c, 0.7, 0.8);
    if (tier === 'jackpot') fx.levelUp(h.x, h.z);
  }
  const pending = [],
    bossIds = new Set(),
    goldWaves = new Set(),
    starBursts = new Set(),
    // v3: tower id → view clock of its last bought star (the newest violet star swells for STAR_MARK.pop).
    starPops = new Map(),
    locations = new Map(),
    // Honey pools live in the view from their event; enemies read the same list for the amber tint.
    pools = enemies.pools,
    heroShots = new Map();
  let latestWave = 0, lastSimTime = 0, lastMultiStop = -Infinity, digs = 0, barnPulsed = false, levelShot = null;
  const digRows = [];
  let previewPlot = null, previewRange = 0, previewWard = null;
  // 3.4.0 the towers a standing scarecrow shelters (status-cues sheltered, refreshed a few times a second) and its scratch list.
  const shelteredIds = new Set(), shelterScratch = [];
  let shelterStep = -1;
  let horn = null;
  // v3.1.8 the ambush warnings still counting down: {pathId, left, total} (a burrow pulses red until its burst).
  const ambushes = [];
  // 3.6.0 손맛 한 방: what the thrown log's landing waits for (view/hand-feel.js): taken from each batch as it is delivered (handle), played when
  // the log lands (update), and handed to the HUD and the audio then (options.onLand, main.js).
  const hold = new ThrowHold();
  const throws = throwRouting({ hold, pending, locations, enemies, items, logPlayback, awaken, event, gild, restart,
    settle: () => { blast = null; }, onLand: batch => options.onLand?.(batch), stop: () => { if (!calm) feel.hitStop(FEEL.throwStop); } });
  // A fall in a gold wave (or a toad's) gilds the acorns it dropped: the coinSpawns just before it in the batch.
  function gild(e, i) {
    if (e.decoy) return;
    const wave = (enemies.find(e.id) ?? locations.get(e.id))?.wave ?? latestWave;
    if (e.enemy !== 'toad' && !goldWaves.has(wave) && !e.paid) return;   // (paid: 6.0.0 길막, twice its acorns)
    for (let k = i - 1; k >= 0; k--) {
      const drop = pending[k];
      if (drop.type !== 'coinSpawn' || drop.x !== e.x || drop.z !== e.z) break;
      items.gildDrop(drop.ids);
    }
  }
  let gen = null,
    needsReset = true,
    load = false,
    ready = false,
    disposed = false,
    clock = 0,
    renderDt = 0, blast = null;
  let warmTimer = 0;
  const warmKeys = new Set();
  function warmChapter(s) {
    clearTimeout(warmTimer);
    if (s.phase !== 'chapterIntro') return;
    const jobs = [];
    for (const boss of rulesOf(s).data.CHAPTERS[s.chapter - 1]?.bosses ?? []) jobs.push(['makeBoss', boss]);
    for (const family of s.unlocked) {
      jobs.push(['makeTower', family, 1, null, !batches.portable, !!v6Of(s)]);
      for (const t of s.towers) {
        if (t.type !== family || t.level >= 5) continue;
        const level = t.level + 1;
        for (const branch of level === 4 ? ['A', 'B'] : [t.branch])
          jobs.push(['makeTower', family, level, branch, !batches.portable, !!v6Of(s)]);
      }
    }
    const run = () => {
      if (disposed || document.hidden || s.phase !== 'chapterIntro') return;
      while (jobs.length) {
        const args = jobs.shift(), key = args.join('/');
        if (warmKeys.has(key)) continue;
        warmKeys.add(key);
        assets.rig(...args);
        // At most one template per task while the player reads the briefing.
        if (jobs.length) warmTimer = setTimeout(run, 32);
        break;
      }
    };
    warmTimer = setTimeout(run, 32);
  }
  function clear(s) {
    clearTimeout(warmTimer);
    gen = s.gen;
    needsReset = false;
    clock = 0;
    levelShot = null;
    bootsBeat = null;
    transformExpires.fill(0);
    previewPlot = null;
    horn = null;
    logPlayback.rolls.clear();
    hold.clear();
    latestWave = s.wave.latest;
    lastSimTime = s.t;
    goldWaves.clear();
    starBursts.clear();
    starPops.clear();
    pools.length = 0;
    ambushes.length = 0;
    heroShots.clear();
    disableBook.clear();
    ambient.reset();
    feel.reset();
    lastMultiStop = -Infinity;
    delete canvas.dataset.levelBurst;
    camera.reset();
    scenery.reset();
    numbers.reset();
    fx.reset();
    enemies.reset();
    items.reset();
    zones.reset();
    spotLook = null;
    roads.reset();
    terrain.reset(s);
    village.reset(s);
    awaken.reset();
    crowd.reset();
    cards.reset();
    // dust
    dust.reset();
    // hands
    hands.reset();
    // feel
    beats.reset();
    // late
    ending.reset();
    // wild
    wild.reset();
    locations.clear();
    bossIds.clear();
    if (s.phase === 'victory') startFinale();
  }
  function startFinale() {
    camera.overview = false;
    fx.finale = true;
    fx.festivalAge = 0;
    fx.firework = 0;
  }
  function resize(w, h) {
    if (disposed) return;
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    stage.resize(w, h);
    camera.resize(w, h);
    scenery.resize(w, h);
    numbers.resize(w, h);
  }
  function poolRecord(x, z, r, life, id) {
    // Blobs around the rim make the pool read as poured honey, not a range ring.
    const seed = Math.abs(x * 12.9898 + z * 78.233) % 1;
    const blobs = [];
    for (let i = 0; i < 6; i++) {
      const a = (seed + i / 6 + 0.07 * Math.sin(i * 2.3)) * Math.PI * 2;
      blobs.push([Math.cos(a), Math.sin(a), 0.2 + 0.12 * ((i * 0.618 + seed) % 1)]);
    }
    return { id, x, z, y: terrain.height(x, z), r, life, age: 0, drip: 0, blobs, seen: 0 };
  }
  function honeyPool(e, s) {
    if (!Number.isFinite(e.x) || !Number.isFinite(e.z)) return;
    const r = Number.isFinite(e.r) && e.r > 0 ? e.r : 3.5;
    const evolved = (s.hero.stage ?? 0) >= 4;
    const life = [e.dur, e.life].find(v => Number.isFinite(v) && v > 0) ??
      (evolved ? FEEL.honeyEvolvedTime : FEEL.honeyTime);
    const y = terrain.height(e.x, e.z);
    // Without the sim's pool list, keep our own from the event.
    if (!Array.isArray(s.pools)) {
      pools.push(poolRecord(e.x, e.z, r, life, null));
      if (pools.length > 6) pools.shift();
    }
    // Animals caught by the drop keep the slow for the pool's whole time, even after walking out.
    for (const m of s.enemies)
      if ((m.x - e.x) ** 2 + (m.z - e.z) ** 2 <= (r + (m.size ?? 0.5)) ** 2) enemies.sticky.set(m.id, enemies.clock + life);
    // The pot tips over: honey pours from above and splashes.
    for (let i = 0; i < 10; i++) {
      const a = i * 2.39996, d = 0.25 * r * Math.sqrt((i + 0.5) / 10);
      fx.particle('drop', e.x + d * Math.cos(a), y + 2.4 + 0.25 * (i % 3), e.z + d * Math.sin(a),
        0, -1.5, 0, i % 2 ? HONEY : HONEY_LIGHT, 0.11, 0.42, 9);
    }
    fx.burst('drop', e.x, y + 0.15, e.z, 12, HONEY, 2.2);
    fx.ring(e.x, e.z, r * 1.05, HONEY, 0.45, 0.88, y + 0.07);
    if (camera.project(e.x, 0.3, e.z).onScreen) feel.bump(0.12);
  }
  // The sim keeps `s.pools` ({ id, x, z, r, t, dur }); mirror it so drips and blobs persist per pool.
  function syncPools(s) {
    if (!Array.isArray(s.pools)) return;
    const mark = ++syncPools.frame;
    for (const sp of s.pools) {
      if (!Number.isFinite(sp.x) || !Number.isFinite(sp.z)) continue;
      let p = pools.find(row => row.id === sp.id);
      if (!p) {
        p = poolRecord(sp.x, sp.z, sp.r > 0 ? sp.r : 3.5, sp.dur > 0 ? sp.dur : FEEL.honeyTime, sp.id);
        pools.push(p);
      }
      p.r = sp.r > 0 ? sp.r : p.r;
      p.life = sp.dur > 0 ? sp.dur : p.life;
      if (Number.isFinite(sp.t)) p.age = Math.max(0, p.life - sp.t);
      p.seen = mark;
    }
    let n = 0;
    for (const p of pools) if (p.seen === mark) pools[n++] = p;
    pools.length = n;
  }
  syncPools.frame = 0;
  function drawPools(s, dt) {
    syncPools(s);
    const own = !Array.isArray(s.pools);
    let n = 0;
    for (const p of pools) {
      if (own) p.age += dt;
      if (p.age >= p.life) continue;
      pools[n++] = p;
      const grow = Math.min(1, p.age / FEEL.honeyGrow);
      const fade = Math.min(1, (p.life - p.age) / 0.5);
      const r = p.r * (0.55 + 0.45 * (1 - (1 - grow) ** 2));
      const y = p.y + 0.031;
      fx.mark(p.x, y, p.z, r, HONEY, 0.5 * fade, 0.001);
      fx.mark(p.x, y + 0.002, p.z, r, HONEY_DARK, 0.62 * fade, 0.9);
      for (const [cx, cz, size] of p.blobs)
        fx.mark(p.x + cx * r * 0.93, y + 0.001, p.z + cz * r * 0.93, r * size, HONEY, 0.5 * fade, 0.001);
      fx.mark(p.x - r * 0.22, y + 0.004, p.z - r * 0.18, r * 0.24, HONEY_LIGHT, 0.42 * fade, 0.001);
      fx.mark(p.x + r * 0.3, y + 0.004, p.z + r * 0.12, r * 0.12, HONEY_LIGHT, 0.36 * fade, 0.001);
      // Slow bubbles and drips keep the pool alive without new draw calls.
      p.drip -= dt;
      if (p.drip <= 0 && fade > 0.3) {
        p.drip = 0.11 / feel.motion;
        const a = Math.random() * Math.PI * 2, d = r * Math.sqrt(Math.random()) * 0.85;
        fx.particle('drop', p.x + d * Math.cos(a), y + 0.02, p.z + d * Math.sin(a), 0, 0.7, 0,
          Math.random() < 0.5 ? HONEY : HONEY_LIGHT, 0.075, 0.34, 3.5);
      }
    }
    pools.length = n;
  }
  function heroGlow(s, time) {
    const stage = Math.max(0, Math.min(STAGE_COLORS.length - 1, s.hero.stage | 0));
    if (!stage || s.phase === 'victory') return;
    const tint = STAGE_COLORS[stage], h = s.hero;
    const y = terrain.height(h.x, h.z);
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
    fx.mark(h.x, y + 0.058, h.z, 1.05 + 0.04 * pulse, tint, 0.42 + 0.2 * pulse, 0.9);
    fx.glow(h.x, y + 0.75, h.z, 0.75 + 0.12 * pulse, tint, 0.35 * feel.flash);
    // 3.1.3 level 20, the forest king: a crisp golden ring under the feet beside the pulsing stage ring.
    if (stage >= 4) fx.mark(h.x, y + 0.066, h.z, 0.96 + 0.025 * pulse, 0xfff0a8, 0.96, 0.9);
    // 3.2.0 level 29, the golden acorn crown: a wide soft golden glow around the hero (art/hero.js adds the halo and the motes).
    if (stage >= 6) fx.glow(h.x, y + 0.95, h.z, 1.5 + 0.18 * pulse, 0xffe9a0, 0.3 * feel.flash);
    // One orbiting spark per stage: a quiet rank badge around the feet.
    for (let i = 0; i < stage; i++) {
      const a = time * 1.7 + i * Math.PI * 2 / stage;
      fx.facingStar(h.x + 0.82 * Math.cos(a), y + 0.22 + 0.05 * Math.sin(time * 4 + i), h.z + 0.82 * Math.sin(a), 0.07, tint);
    }
  }
  // v2.1 rally horn. The call is a thin ring racing outward from where the hero blew it; every tower it
  // passes answers with a ring and a note, so the player sees the whole village take the buff.
  function hornCall(s) {
    const h = s.hero, y = terrain.height(h.x, h.z);
    horn = { x: h.x, z: h.z, y: y + 0.075, age: 0, seen: new Set() };
    fx.ring(h.x, h.z, 6.5, RALLY_TINT, 0.7, 0.8, y + 0.07);
    fx.transient('pillar', h.x, 0, h.z, 1.15, RALLY_TINT, 0.62);
    fx.sparkles(h.x, y + 1.1, h.z, 22, 3.8, false, 0.5);
    fx.burst('note', h.x, y + 1.7, h.z, 8, RALLY_LIGHT, 2.2);
    village.horn();
    feel.bump(0.14);
  }
  function hornWave(s, dt) {
    if (!horn) return;
    horn.age += dt;
    const r = horn.age * HORN.speed;
    if (r >= HORN.reach) { horn = null; return; }
    if (r < HORN.draw) {
      const fade = 1 - r / HORN.draw;
      fx.mark(horn.x, horn.y, horn.z, r, RALLY_LIGHT, 0.85 * fade, 1 - 0.7 / Math.max(1.4, r));
      fx.mark(horn.x, horn.y, horn.z, r * 0.94, RALLY_TINT, 0.45 * fade, 1 - 0.35 / Math.max(1.4, r));
    }
    for (const t of s.towers) {
      if (horn.seen.has(t.id) || (t.x - horn.x) ** 2 + (t.z - horn.z) ** 2 > r * r) continue;
      horn.seen.add(t.id);
      const lift = village.towers.get(t.id)?.lift ?? 0;
      fx.ring(t.x, t.z, 2.1, RALLY_LIGHT, 0.5, 0.82, lift + 0.07);
      fx.burst('note', t.x, lift + 2, t.z, 2, RALLY_LIGHT, 1.3);
      fx.burst('star', t.x, lift + 1.7, t.z, 3, RALLY_TINT, 1.5);
    }
  }
  // ---- 3.4.0 the dandelion and the scarecrow (owner: "초소 2종류 발굴해봐") ----
  // A seed puff's burst: at the height the puff was last drawn (items.puffAt), else over the body nearest the burst, else a metre up. A Lv5
  // 솜털 폭죽's burst adds its ribbon of sparkles.
  function puffBurst(e, s) {
    const r = items.puffAt(e), owner = r ? findId(s.towers, r.owner) : null;
    let y = r?.y;
    if (y === undefined) {
      let best = null, d = (e.r + 1) ** 2;
      for (const b of s.enemies) {
        const dd = (b.x - e.x) ** 2 + (b.z - e.z) ** 2;
        if (dd < d) { d = dd; best = b; }
      }
      y = best ? (best.flying ? Math.max(2.2, best.y) : best.y ?? 0) + 0.5 * (best.size ?? 0.5) : 1;
    }
    fx.puffBurst(e.x, y, e.z, e.r, e.kind, owner?.level === 5 && owner.branchId === 'fluff');
    ambient.life.disturb(e.x, e.z, e.r + 2);
  }
  function rattle(e, s) {
    const tint = PULSE_TINT[e.kind], lift = village.towers.get(e.towerId)?.lift ?? 0, g = lift + terrain.height(e.x, e.z);
    fx.ring(e.x, e.z, e.r, tint, 0.5, 0.94, g + 0.07);
    fx.ring(e.x, e.z, e.r * 0.55, tint, 0.36, 0.9, g + 0.072);
    if (!fx.crowded) fx.burst('straw', e.x, g + 1.4, e.z, fx.economy ? 1 : 2, 0xffffff, 0.9);
    if (e.kind === 'chime') fx.burst('note', e.x, g + 2.1, e.z, 2, tint, 1.1);
  }
  // 3.5.0 오소리: a dashed soil ring on the road where each forecast or walking badger will dig (sim/guests.digSpot, view/guest-looks.js), so
  // the trunk's towers are seen not to reach it before it starts; it breathes while the squad is only forecast. A digging badger draws its own.
  function digRings(s) {
    const n = digPins(s, routes, digRows);
    for (let i = 0; i < n; i++) {
      const p = digRows[i];
      if (p.digging) continue;
      const pulse = p.live ? 1 : 0.5 + 0.5 * Math.sin(clock * 4) * feel.motion, g = terrain.height(p.x, p.z);
      fx.mark(p.x, g + 0.072, p.z, DIG_RING.r * 1.07, DIG_RING.ink, 0.5 + 0.3 * pulse, 0.76);
      fx.dashed(p.x, g + 0.075, p.z, DIG_RING.r, SOIL, 0.55 + 0.4 * pulse, 0.84, DIG_RING.dashes);
    }
  }
  function grounded(e) {
    const m = enemies.find(e.id) ?? locations.get(e.id);
    if (!m) return;
    const y = (m.y ?? 0) + (m.size ?? 0.5) + terrain.height(m.x, m.z);
    if (e.on) fx.burst('feather', m.x, y + 0.6, m.z, 3, 0xfffaf1, 0.8);
    else fx.burst('feather', m.x, y, m.z, 6, 0xfffaf1, 1.5);
  }
  function decoyFall(e, s) {
    const lift = village.towers.get(e.tower)?.lift ?? 0, g = lift + terrain.height(e.x, e.z);
    fx.burst('straw', e.x, g + 1.1, e.z, 8, 0xffffff, 1.8, true);
    fx.burst('dust', e.x, g + 0.1, e.z, 6, 0xd8b789, 1.4);
    fx.ring(e.x, e.z, 1.7, GUARD_TINT, 0.42, 0.85, g + 0.07);
    for (const id of e.spared ?? []) {
      const t = findId(s.towers, id);
      if (!t) continue;
      const tl = village.towers.get(id)?.lift ?? 0;
      fx.wardLink(t.x, tl + terrain.height(t.x, t.z) + 1.3, t.z, e.x, g + 1.5, e.z);
      fx.burst('star', t.x, tl + 1.9, t.z, 3, 0xffd45a, 1.2);
    }
  }
  // 풍경 허수아비 woke tower t: a soft blue ripple across its ring from the chime (by), and the woken tower flashes.
  function chimeWake(t, by) {
    if (by) {
      const w = wardOf('scarecrow', by.level, by.branch), g = terrain.height(by.x, by.z) + (village.towers.get(by.id)?.lift ?? 0);
      fx.ring(by.x, by.z, w?.ring || 6, PULSE_TINT.chime, 0.6, 0.93, g + 0.075);
      fx.ripples(by.x, by.z, 1.4, g + 0.07, fx.economy ? 2 : 3);
    }
    if (t) {
      const lift = village.towers.get(t.id)?.lift ?? 0;
      fx.glow(t.x, lift + 1.3, t.z, 1.6, PULSE_TINT.chime);
      fx.burst('star', t.x, lift + 1.8, t.z, 4, PULSE_TINT.chime, 1.4);
    }
  }
  // The straw-hat badge over each tower a standing scarecrow shelters (the set is refreshed about six times a second).
  function shelterBadges(s) {
    const step = Math.floor(clock * 6);
    if (step !== shelterStep) {
      shelterStep = step;
      let any = false;
      for (const t of s.towers) if (t.type === 'scarecrow') { any = true; break; }
      if (any) sheltered(s.towers, shelteredIds, shelterScratch);
      else shelteredIds.clear();
    }
    if (!shelteredIds.size) return;
    for (const t of s.towers) {
      if (!shelteredIds.has(t.id)) continue;
      const rec = village.towers.get(t.id);
      if (!rec) continue;
      const y = towerStarHeight(rec) - 0.25;
      starBounds.center.set(t.x, y, t.z);
      if (!enemies.frustum.intersectsSphere(starBounds)) continue;
      disableMarks.badge(t.x + 0.75 * view[0], y + 0.05 * Math.sin(clock * 3 + t.id) * feel.motion, t.z + 0.75 * view[2]);
    }
  }
  function event(e, s, index) {
    const h = s.hero, six = !!s.run?.v6;
    if (six) { beats.event(e, s, clock); wild.event(e, s, clock); }
    switch (e.type) {
      case 'waveStart':
        latestWave = e.globalIndex;
        break;
      case 'waveMod':
        if (e.kind === 'gold') goldWaves.add(e.wave);
        break;
      case 'chapterStart': {
        warmChapter(s);
        // The seated bear belongs to the last stage's victory scene; a stage that goes on never keeps one. 3.8.0: nor the boots a finale left.
        if (s.phase !== 'victory') enemies.dropSeated();
        enemies.boots.live = false;
        camera.snap = true;
        logPlayback.rolls.clear();
        if ((!load || e.chapter > 1) && s.mode !== 'endless') {
          // 3.8.0 봄숲: a 2부 stage reveals its new roads' dealt heads (the event's) and any head that moved since the last stage, and tours its
          // stage row's slots as dealt; its burrows grow by opening slot from stage 5 (3.9.0). 4.0.0 풍차 언덕: the board the state shows (a load can
          // come after a burrow move), against the last board of the stage before (after its moves).
          const rules = rulesOf(s), deal = rules.deal ? boardOfPaths(s.run.seed, e.chapter, s.openPaths) : null,
            before = deal && e.chapter > 1 ? lastBoard(s.run.seed, e.chapter - 1).openPaths : [];
          const fresh = deal ? [...new Set([...(e.newPaths ?? []), ...deal.openPaths.filter(id => !before.includes(id))])] : e.newPaths;
          if (fresh?.length) terrain.start(s, fresh, e.chapter);
          // 3.1.4: a stage that levels burrows up. The mouths burst. The camera tour (a player's overview) rests on one of them
          // first; with the camera on the captain, the shot comes when the player starts the stage (the 'phase' event).
          // 3.9.0 솔숲: 2부 levels its burrows by opening slot, so the dealt heads' mouths burst (a head not dealt has no slot).
          const slotOf = deal ? id => slotOnStage(s.run.seed, e.chapter, id) : id => id;
          const ups = terrain.map.burrows.filter(b => levelStartsAt(slotOf(b.pathId), e.chapter));
          let hold = null;
          levelShot = null;
          if (ups.length) {
            const paths = ups.map(b => b.pathId), level = levelStartsAt(slotOf(paths[0]), e.chapter);
            const mouth = ups.find(b => slotOf(b.pathId) === LEVEL_UP.path[level]) ?? ups[0];
            // (A 2부 board has no level props to grow, and levelUp's reset would cut short the roads it just started opening.)
            if (!deal) terrain.levelUp(s, e.chapter, paths);
            terrain.levelBurst(e.chapter, paths, slotOf);
            hold = { x: mouth.x, z: mouth.z, seconds: LEVEL_UP.hold };
            levelShot = { x: mouth.x, z: mouth.z, chapter: e.chapter, paths, slotOf };
          }
          const tour = rules.data.CHAPTERS[e.chapter - 1]?.tour;
          camera.open(fresh, deal && tour ? { ...tour, paths: tour.paths.map(slot => deal.heads[slot] ?? slot) } : tour, hold);
        }
        break;
      }
      case 'phase':
        if (levelShot && e.prev === 'chapterIntro') {
          camera.shot(levelShot.x, levelShot.z, LEVEL_UP.hold);
          terrain.levelBurst(levelShot.chapter, levelShot.paths, levelShot.slotOf);
          levelShot = null;
        }
        break;
      case 'bossAbility':
        if (e.ability === 'intro') {
          // 6.0.0: not while he holds a crowd in the road or a big pot has just landed: that is the picture then, and a leader is told by his panel, his sting
          // and his arrow at the edge (ui/pointers.js).
          // (And not over a 합체 that has the screen.)
          // (Nor over a herd that is going over: a file of boards, a rolling ball.)
          if (!(s.run?.v6 && (handsBusy() || cards.forms.making.some(m => m.seen) || s.wild?.plank?.some(r => r.chain > 0) || s.wild?.ball?.some(b => b.state === 'roll')))) {
            camera.boss(e.id, e.x, e.z);
            feel.bossIntro();
          }
        } else {
          if (SHAKING_ABILITIES.has(e.ability)) {
            feel.bump(FEEL.bossAbility);
            fx.ring(e.x, e.z, Math.max(1.8, e.r), BOSS_RING[e.ability] ?? 0xf2ce8c, 0.56);
          }
          lateBossCue(e);
          // 3.2.0 마지막 질주: a ring in the leader's own colour as it braces and as it sets off.
          if (e.ability === 'brace' || e.ability === 'sprint') {
            const type = enemies.find(e.id)?.type;
            if (type) fx.ring(e.x, e.z, e.ability === 'brace' ? 3.2 : 4.4, leaderLook(type).color, 0.6);
            feel.bump(FEEL.bossAbility);
          }
          if (e.ability === 'dig' || e.ability === 'surface' || e.ability === 'burrow')
            fx.burst('dust', e.x, 0.2, e.z, 12, 0xc6a57a, 2);
          // 3.8.0 the 수달 대장 tried to dive while wet: a small splash and '첨벙!' over it (ui/index.js says why, once a fight).
          if (e.ability === 'splash') {
            const y = terrain.height(e.x, e.z);
            fx.ripples(e.x, e.z, 1.4, y + 0.07, 2);
            fx.burst('drop', e.x, y + 0.5, e.z, 8, EXIT.water, 1.8);
            const b = enemies.find(e.id);
            numbers.add('splash' + e.id, 0, e.x, (b?.y ?? 0) + enemies.headHeight(b) + y + 0.2, e.z, 'splash');
          }
          // 4.0.0 the 큰뿔 사슴 put down by a log: a puff of dust and '콰당!' over it.
          if (e.ability === 'down') {
            const y = terrain.height(e.x, e.z), b = enemies.find(e.id);
            fx.burst('dust', e.x, y + 0.3, e.z, 14, 0xc6a57a, 2.2);
            numbers.add('thud' + e.id, 0, e.x, (b?.y ?? 0) + enemies.headHeight(b) + y + 0.2, e.z, 'thud');
          }
          // v3.1.2: the bear's rage (below 30% health): a red ring and a shake, then it keeps a red glow (enrageGlow).
          if (e.ability === 'enrage') {
            feel.bump(FEEL.bossAbility);
            fx.ring(e.x, e.z, 4.2, 0xff4b36, 0.7);
            fx.burst('smoke', e.x, 1.2, e.z, 8, 0xff6a4d, 2.4, true);
          }
        }
        break;
      case 'shot':
        if (e.kind === 'ultCone') items.fallingCone(e, s);
        else {
          fx.shot(e, village.muzzle(e.owner), s.fever.t > 0);
          // 3.3.0 a cannon going off sends the perched birds near it up; a fountain's jet leaves ripples where it lands.
          if (e.family === 'cannon') ambient.life.disturb(e.x, e.z, 10);
          else if (e.kind === 'jet') fx.ripples(e.tx, e.tz, 0.8, terrain.height(e.tx, e.tz) + 0.07, fx.crowded ? 1 : fx.economy ? 2 : 3);
        }
        if (e.owner === 'hero' && e.targetId != null) heroShots.set(e.targetId, clock);
        break;
      case 'honey':
        honeyPool(e, s);
        if (six) hands.event(e, s, clock);
        break;
      case 'rally':
        hornCall(s);
        break;
      case 'logEnd':logPlayback.end(e);break;
      case 'bossCue': zones.cue(e); break;
      // 3.9.0 꽃밭: a bush lets its line go (petals), holds a body ('냠냠'); the 도롱뇽's slime is laid and washed (view/zones.js).
      case 'bushRelease': zones.release(e); break;
      case 'bushYum': zones.yum(e); break;
      case 'slime': zones.slimeAdd(e); break;
      case 'slimeWash': zones.slimeWash(e); break;
      case 'logRoll': {
        // 3.6.0 손맛 한 방: the log is thrown (e.from: where the hero stood): it flies from his hands to its spot (items.logArc, trailing embers) while
        // everything it makes waits for it to land (hold, view/hand-feel.js; handle took it from the batch).
        logPlayback.start(e, hold.waiting && hold.logId === e.id && items.logArc(e));
        fx.burst('dust', h.x, terrain.height(h.x, h.z) + 0.12, h.z, 4, 0xd2b48a, 1.2);
        // 3.2.3 the log is alight: a few sparks leave the hero's hands with it.
        fx.burst('star', h.x, terrain.height(h.x, h.z) + 0.9, h.z, 6, 0xffb347, 1.6);
        break;
      }
      case 'shieldBreak': {
        // v2.1 black tier: the first hit only pops the bubble: a short white flash, and its shards fly off the
        // bubble's rim (from inside the body they hid behind the fur for half their life).
        const m = enemies.find(e.id), head = enemies.headHeight(m), ground = terrain.height(e.x, e.z);
        const y = ground + (m?.y ?? 0) + head * 0.5, rim = 0.62 * head + 0.22;
        fx.transient('flash', e.x, y, e.z, 1.5, 0xf4f8ff, 0.14);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 + 0.4, c = Math.cos(a), n = Math.sin(a);
          fx.particle('star', e.x + rim * c, y + 0.2 * (i % 3 - 1), e.z + rim * n, 2.4 * c, 1.1 + 0.5 * (i % 3), 2.4 * n,
            i % 2 ? 0xffffff : 0xcfe6ff, 0.15, 0.42, 5);
        }
        fx.burst('chip', e.x, y, e.z, 4, 0xdcebff, 2.2);
        fx.ring(e.x, e.z, 1.25, 0xf4f8ff, 0.26, 0.8, ground + 0.065);
        break;
      }
      case 'rush': {
        const m = enemies.find(e.id);
        if (m) {
          const y = terrain.height(m.x, m.z);
          fx.burst('dust', m.x, y + 0.1, m.z, 5, 0xc9a477, 1.4);
          fx.ring(m.x, m.z, 0.9, 0xff5a3c, 0.32, 0.8, y + 0.06);
        }
        break;
      }
      case 'heroEvolve': {
        const tint = STAGE_COLORS[Math.min(STAGE_COLORS.length - 1, Math.max(1, e.stage | 0))];
        fx.levelUp(h.x, h.z);
        fx.ring(h.x, h.z, 4.2, tint, 0.8, 0.82);
        fx.sparkles(h.x, 1.1, h.z, 22, 3.4, false, 0.6);
        // 3.1.3: the new look pops on (art/hero.js raises both arms); a burst of stars crowns the moment.
        fx.burst('star', h.x, terrain.height(h.x, h.z) + 1.9, h.z, 14, tint, 2.6, true);
        break;
      }
      case 'transform':
        transformCue(fx,e.x,e.z,calm,clock,transformExpires);
        break;
      case 'hit': {
        const enemy = enemies.find(e.id) ?? locations.get(e.id);
        const height = enemies.headHeight(enemy);
        const y = e.y + height + terrain.height(e.x, e.z);
        // 6.0.0 a small body of a new run is struck where it is drawn (view/crowd-lanes.js).
        const at = enemy && enemies.byId.has(e.id) ? enemies.shown(enemy) : e, hx = at === e ? e.x : e.x + at.x - enemy.x, hz = at === e ? e.z : e.z + at.z - enemy.z;
        if (e.dust) { dust.stop(hx, terrain.height(e.x, e.z), hz); break; }   // (stopped by a ball of dust: no number, no flash)
        const group = e.dtype === 'blast' && blast &&
          (e.x-blast.x)**2+(e.z-blast.z)**2 <= (blast.r+(enemy?.size ?? 1.8))**2 ? blast : null;
        const def = ENEMIES[enemy?.enemy ?? enemy?.type];
        const maxHp = enemy?.maxHp ?? (def?.hp ?? e.dmg)*s.wave.hpMul*(enemy?.elite ? 4 : 1);
        // A crit that a pairing strengthened keeps the pairing's word beside "치명!" (number-style.js).
        const style = hitStyle(e), syn = synOf(e);
        const boss = enemy?.boss || bossIds.has(e.id);
        // wild: while the tiger crouches and leaps its ring speaks, not the numbers on its back.
        if (enemy?.type === 'tiger' && (enemy.trick === 'crouch' || enemy.trick === 'leap')) { enemies.hit(e.id); break; }
        // 3.5.0 a worm's 둘로! and a snowball's ❄ number stand on their own, never folded into a blast's total.
        if (group && !boss && style !== 'split' && style !== 'ball') numbers.addBlast(group, e.dmg, y, style, e.blocked, maxHp, !!e.resist, syn);
        else numbers.add(e.id, e.dmg, hx, y, hz, style, e.blocked, maxHp, false, !!e.resist, boss, undefined, syn);
        enemies.hit(e.id);
        if (e.by==='log') {
          enemies.hop([e.id]);
          fx.burst('chip',hx,y-height*0.6,hz,3,0xdeaa63,1.8);
        }
        // Hero throws stagger their target (§20.15). Hits name their source in `by`; an event
        // without it falls back to matching the hero's recent shot at this target.
        const thrown = heroShots.get(e.id);
        const fromHero = e.by !== undefined ? e.by === 'hero'
          : e.owner === 'hero' || (thrown !== undefined && clock - thrown <= FEEL.heroShotWindow);
        if (fromHero) {
          heroShots.delete(e.id);
          enemies.stagger(e.id);
        }
        fx.hit(e, y - height * 0.25, group, hx, hz);
        if (e.syn) fx.burst('star', hx, y - height * 0.3, hz, 3, SYNERGY_COLOR[e.syn], 1.3);
        feel.impact(e,boss);
        if (e.crit && boss) {
          feel.hitStop();
        }
        // (6.0.0: one in a while. Late fields crit four times a second, and a picture that always stops is a judder, not a blow.)
        else if (e.crit && enemy?.elite && !(source?.state?.run?.v6 && feel.clock - lastCritStop < FEEL.multiStopGap / 2)) { lastCritStop = feel.clock; feel.hitStop(FEEL.bigCritStop); }
        break;
      }
      case 'dot':
      case 'heal': {
        const m = enemies.find(e.id) ?? locations.get(e.id);
        if (!m) break;
        const y = (m.y ?? 0) + enemies.headHeight(m) + terrain.height(m.x, m.z), at = enemies.shown(m);
        if (e.type === 'heal') fx.particle('star', at.x, y, at.z, 0, 0.8, 0, 0x82ed92, 0.18, 0.32, 0);
        // 3.2.0: the ember's tick is the player's own fire (damage type blast), not a venom: it is summed per patch into one amber 불씨 number.
        else if (isBurn(e)) awaken.burnDot(m, e.dmg);
        // 3.5.0 a tick the 쇠똥구리's snowball took prints snow white (❄).
        else numbers.add(e.id, e.dmg, at.x, y, at.z, e.ball ? 'ball' : 'poison', false, m.maxHp);
        break;
      }
      case 'kill': {
        // 3.6.0 a toad the leader caught does not fall: its toadCatch (below) sends it hopping home, with the one big '퐁!'. First in the case, so no
        // cue of a fall (a cheer, a gilded pile, the white '퐁!' the fun package's hand feel puts on a kill by:'hero') plays for it on top.
        if (e.caught) break;
        // v3.1.7 a look-alike of the frost fox only bursts into frost (it is no kill and no boss).
        if (e.decoy) {
          frostPuff(e.x, e.y, e.z);
          break;
        }
        // 3.8.0 a gear stage's finale does not fall: it takes its acorns and swims off (view/enemies.js EXIT). 3.9.0: or flies off (the eagle).
        const gearRow = s.mode === 'story' ? rulesOf(s).data.CHAPTERS[s.chapter - 1] : null;
        enemies.exit = leavesGear(gearRow, e) ? e.enemy : null;
        enemies.gear = enemies.exit ? gearRow.gear : null;
        // 3.3.0 the hero cheers when a leader falls.
        if (e.boss) {
          village.cheer(2.6);
          fx.burst('star', h.x, terrain.height(h.x, h.z) + 1.9, h.z, 8, 0xffe27a, 2.4, true);
        }
        // 6.0.0 a fall joins the sweep: many at once go off as a chain from the first, and the one big count climbs (view/crowd.js).
        if (e.boss || TRANSFORMS[e.enemy]) enemies.chain = 0;
        else {
          const body = enemies.find(e.id), at = body ? enemies.shown(body) : e;
          const near = enemies.marching && blast && !PUFFS.has(blast.kind) && (e.x - blast.x) ** 2 + (e.z - blast.z) ** 2 <= (blast.r + 1) ** 2 ? blast : null;
          enemies.chain = crowd.fell(e, clock, at.x, at.z, near);
          // (hands: one that fell gnawing at the door is thrown back from it.)
          enemies.blow = body?.gnaw !== undefined ? hands.thrown(s.barn) : crowd.blow;
        }
        // 3.6.0 손맛 한 방: '퐁!' over a fall the hero's own hand made (his throw, the log, its burst, its fire), gold over a leader's (hand-feel.js
        // pongFor; a tower's kill keeps its poof). A fall the thrown log made plays when the log lands, or reaches it, '퐁!' and all (hand-feel.js
        // throwRouting). (Its acorns were gilded before it played: gild.)
        pongFor(numbers, e, (e.y ?? 0) + enemies.headHeight(enemies.find(e.id) ?? locations.get(e.id)) + terrain.height(e.x, e.z) + 0.2);
        if (!TRANSFORMS[e.enemy]) enemies.kill(e, bearSits(s));
        break;
      }
      // 3.8.0 a 2부 visit broke its bar and went home (sim/phase.js retreat): it dives off with a splash (its rig goes with its body).
      // 3.9.0 솔숲: a flyer (the eagle's stage-7 visit) beats off in a burst of feathers at its height.
      case 'bossRetreat': {
        const ground = terrain.height(e.x, e.z), b = enemies.find(e.id) ?? locations.get(e.id);
        enemies.leave(e.enemy, e.x, e.z, ground, ground + (b?.y ?? 0));
        break;
      }
      // 3.7.0 숲의 우두머리: a leader's bar broke (sim/phase.js): '퐁!' over its head, gold over a paid break, white over one that paid nothing
      // (the acorns of a paid one come as coins).
      case 'phaseBreak': {
        const b = enemies.find(e.id) ?? locations.get(e.id);
        numbers.pong(e.id, e.x, (b?.y ?? 0) + enemies.headHeight(b) + terrain.height(e.x, e.z) + 0.2, e.z, e.pay === true);
        break;
      }
      // 3.7.0 숲의 한 해: 솔숲's first wave (k25) looks at the 송진 spot nearest the barn, the zone's word floating over it (view/zones.js tell),
      // once the look at the wave's new burrow mouth is done (spotLook, below the frame's terrain). The second year's 솔숲 (k145) leaves the
      // camera to the festival's crate.
      case 'zoneEnter': {
        if (e.zone !== 'pine' || e.year !== 1 || calm) break;
        const spots = zones.tableOf(s)?.spots;
        let best = null;
        for (const p of spots ?? []) if (!best || (p.x - s.barn.x) ** 2 + (p.z - s.barn.z) ** 2 < (best.x - s.barn.x) ** 2 + (best.z - s.barn.z) ** 2) best = p;
        if (best) spotLook = { x: best.x, z: best.z, left: 6 };
        break;
      }
      // 3.7.0 the 숲지기 festival (sim/year.js): its forced 777 crate by the barn's door: the camera goes to it, a mega coin fountain over it and the
      // village cheers (the HUD's line says to run to its light).
      case 'festival': {
        const q = s.crates?.find(c => c.force === 'jackpot') ?? s.crates?.at(-1);
        if (!q) break;
        if (!calm) look(q.x, q.z, 2.2);
        fx.jackpot({ x: q.x, z: q.z, tier: 'mega' }, terrain.height(q.x, q.z));
        village.cheer(2.6);
        break;
      }
      // 3.6.0 겨울 황금 두꺼비: the leader caught a slick toad. A coin fountain where it was and coins flying to the leader (the acorns are poured at
      // the leader's feet: sim pourAcorns), the leader's hop with both arms up, the big gold '퐁!', the amount in gold, and the toad hops home
      // (view/leak-runners.js home). The '퐁!' is the fun package's hand feel (numbers.pong, a leader's pongBig, its glyph preloaded): until that
      // feature is in, or when the numbers' budget has no room for it, a burst of stars stands in.
      case 'toadCatch': {
        const y = terrain.height(e.x, e.z), hy = terrain.height(h.x, h.z);
        fx.jackpot(e, y);
        for (let i = 0; i < 6; i++) fx.zip(e.x + Math.sin(i * 2.4) * 0.3, y + 0.6, e.z + Math.cos(i * 2.4) * 0.3, h.x, hy + 0.9, h.z, 0.12 + i * 0.05, h);
        village.hop();
        if (!numbers.pong?.(e.id, e.x, y + 1.1, e.z, true)) fx.burst('star', e.x, y + 1.1, e.z, e.king ? 16 : 11, 0xffe27a, 2.6, true);
        feel.bump(FEEL.jackpot);
        numbers.add(e, e.amount, e.x, y + 1.6, e.z, 'gold');
        enemies.home(e, s);
        break;
      }
      case 'toadEscape':
        enemies.home(e, s);
        break;
      // 3.8.0 봄숲 아기 다람쥐 (sim/events.js): it pops up at its spot; brought home, it hops to the hero under a gold '퐁!' with a shower of
      // stars (the pouch's acorns fall on their own: coinSpawn); left too long, it walks off (view/items.js draws all three).
      case 'eventStart': {
        const y = terrain.height(e.x, e.z);
        fx.ring(e.x, e.z, 1.2, 0xfff1cf, 0.5, 0.8, y + 0.06);
        fx.burst('star', e.x, y + 0.6, e.z, 6, 0xfff0c0, 1.4);
        break;
      }
      case 'eventSaved': {
        const y = terrain.height(e.x, e.z);
        items.squirrelSaved(e, h);
        fx.sparkles(e.x, y + 0.6, e.z, 10, 2.4, false, 0, true);
        if (!numbers.pong?.('squirrel', e.x, y + 1.1, e.z, true)) fx.burst('star', e.x, y + 1.1, e.z, 11, 0xffe27a, 2.6, true);
        village.hop();
        feel.bump(FEEL.jackpot);
        if (e.reward === 'pouch') numbers.add('squirrel', e.amount, h.x, terrain.height(h.x, h.z) + 1.6, h.z, 'gold');
        break;
      }
      case 'eventLost':
        items.squirrelHome(e);
        break;
      case 'jackpot': {
        // A lucky toad can emit both its rolled tier and its toad tier for the same drop.
        const next = pending[index + 1];
        if (next?.type === 'jackpot' && next.tier === 'toad' && next.x === e.x &&
            next.z === e.z && next.amount === e.amount) break;
        const y = terrain.height(e.x, e.z);
        // 3.6.0 a mega jackpot always bursts (reward-cues.js jackpotCue); a gold one only when it buys something.
        if (jackpotCue(s, e)) {
          fx.jackpot(e, y);
        }
        feel.impact(e);
        numbers.add(e, e.amount, e.x, y + 1.6, e.z, 'gold');
        break;
      }
      case 'luckyUpgrade':
        starBursts.add(e.towerId);
        if (!calm) village.pop(e.towerId, clock);
        break;
      // v3 star upgrade: acorns fly to the tower, a violet ring, and "★n!" over it. The result itself is the reel's to
      // tell (ui/stars.js), so a jackpot is not given away here before that reel lands.
      case 'starRoll': {
        const p = findId(s.plots, e.plotId);
        if (!p) break;
        const g = terrain.height(p.x, p.z), top = e.star >= STAR.max;
        if (!calm) {
          for (let i = 0; i < 4; i++)
            fx.zip(h.x + Math.sin(i * 2) * 0.27, 0.74, h.z + Math.cos(i) * 0.2, p.x, g + 0.5, p.z, i * 0.036);
          if (feel.flash > 0) {
            fx.ring(p.x, p.z, top ? 3.2 : 2.3, STAR_MARK.violet, top ? 0.7 : 0.55, 0.86, g + 0.067);
            fx.burst('star', p.x, g + 1.7, p.z, top ? 12 : 6, STAR_MARK.light, top ? 2.2 : 1.5);
          }
          starPops.set(e.towerId, clock);
          village.pop(e.towerId, clock);
        }
        if (e.star>0) numbers.add(e.towerId, e.star, p.x, g + 2.9, p.z, 'starUp');
        break;
      }
      case 'multiKill':
        // 3.6.0 the common pops are quieter: the ×N word, its ring and its freeze only for a real sweep (reward-cues.js multiShows: ×6 and up in
        // stages 1-3, ×12 and up later and in the endless forest), as the HUD's pill.
        if (!multiShows(s, e.count)) break;
        // 6.0.0 and while the sweep's running count is up, that one says it.
        if (crowd.says(e.count)) break;
        // Cannons clear ant swarms several times a second late in a fight: freeze at most every 1.2 s.
        if (camera.project(e.x, 0.3, e.z).onScreen && feel.clock - lastMultiStop >= FEEL.multiStopGap) {
          feel.hitStop(FEEL.multiStop);
          lastMultiStop = feel.clock;
        }
        fx.ring(e.x,e.z,2.2,0xffe580,.45,.90);
        fx.sparkles(e.x,.98,e.z,16,3.65,false,.82);
        numbers.add(e,e.count,e.x,2.35,e.z,'multi');
        break;
      case 'chain': {
        const origin = e.points[0];
        const tower = s.towers.find(t => t.type === 'shroom' && t.x === origin[0] && t.z === origin[2]);
        fx.chain(e.points, e.kind, tower && village.muzzle(tower.id), e.shock, e.awake);
        break;
      }
      // 6.0.0 the horde (docs/V6.md section 4): the mouth rumbles and smokes, the crowd bursts out, the sweep's tiers and the clean finish.
      case 'hordeWarn':
        crowd.warn(e, routes.get(e.pathId)?.points[0]);
        dust.event(e, s, clock);
        break;
      case 'hordeStart':
        crowd.start(e);
        dust.event(e, s, clock);
        break;
      case 'sweep':
        crowd.sweep(e, h);
        break;
      case 'hordeSwept':
        crowd.swept(e, h);
        break;
      // 6.0.0 휘청!: a stage leader lost a quarter of its health (docs/V6.md): { id, n, time }, `staggerT` on the body while it lasts.
      case 'bossStagger': {
        const b = enemies.find(e.id);
        if (!b) break;
        enemies.stumble(e.id, e.time);
        crowd.stagger(e, b, b.x, b.y + terrain.height(b.x, b.z), b.z, enemies.headHeight(b), h);
        break;
      }
      case 'awakening':
        awakens(e, s);
        break;
      case 'cardEffect':
        cards.event(e, s, clock, beats.cardSize(e, s, clock));
        break;
      // dust
      case 'dustOpen':
        dust.event(e, s, clock);
        break;
      // the last few of a wave bolt: a word over the first of them and dust at everybody's heels.
      case 'tailRun': {
        for (const b of s.enemies) if (b.wave === e.wave && b.hp > 0 && !b.boss) fx.burst('dust', b.x, terrain.height(b.x, b.z) + 0.25, b.z, calm ? 2 : 5, 0xe2cba0, 1.6);
        numbers.add('tail', 0, e.x, terrain.height(e.x, e.z) + 2.1, e.z, 'tail');
        break;
      }
      // a finale's leader calls for more: his word, and the burrow they come from smokes.
      case 'escortCall': {
        const mouth = routes.get(e.pathId)?.points[0];
        numbers.add('escort', 0, e.x, terrain.height(e.x, e.z) + 4.2, e.z, 'escort');
        fx.ring(e.x, e.z, 4.6, 0xffb45a, 0.7, 0.84, terrain.height(e.x, e.z) + 0.1);
        if (mouth) { fx.burst('dust', mouth[0], terrain.height(mouth[0], mouth[1]) + 0.4, mouth[1], calm ? 4 : 10, 0xe2cba0, 2.4, true); fx.ring(mouth[0], mouth[1], 4.2, 0xffb45a, 0.8, 0.84, terrain.height(mouth[0], mouth[1]) + 0.08); }
        break;
      }
      // late: the last leader calls his crowd, and takes the field down with him
      case 'finaleCall':
      case 'finaleFall':
      case 'finaleEnd':
        ending.event(e, s, routes);
        break;
      // hands
      case 'rout':
      case 'holdStart':
      case 'holdEnd':
      case 'doorStart':
      case 'doorSaved':
        hands.event(e, s, clock);
        break;
      // combine
      case 'sweepGift':
      case 'formMade':
      case 'cardLink':
        cards.moment(e, s, clock);
        break;
      // v3.1.8 매복: the named burrow pulses red until the burst (disableMarks.ambush); the burst itself is dust and a ring. A wanted elite's fall is
      // a gold ring with sparkles, its escape a puff; a split elite's litter is a burst of orange.
      case 'ambushWarn':
        ambushes.push({ pathId: e.pathId, left: e.in, total: e.in });
        break;
      case 'ambush': {
        for (let i = ambushes.length - 1; i >= 0; i--) if (ambushes[i].pathId === e.pathId) ambushes.splice(i, 1);
        const mouth = routes.get(e.pathId)?.points[0];
        if (mouth) {
          const y = terrain.height(mouth[0], mouth[1]);
          fx.ring(mouth[0], mouth[1], 3.4, 0xe8453c, 0.6, 0.8, y + 0.08);
          fx.burst('dust', mouth[0], y + 0.3, mouth[1], 10, 0xc9a477, 2.2);
          feel.bump(0.08);
        }
        break;
      }
      case 'wantedKill': {
        const y = terrain.height(e.x, e.z);
        fx.ring(e.x, e.z, 3.4, WANTED.color, 0.7, 0.8, y + 0.08);
        fx.sparkles(e.x, y + 1.2, e.z, 16, 3.2, false, 0.5);
        fx.burst('coin', e.x, y + 0.9, e.z, 10, 0xffffff, 2.8);
        break;
      }
      case 'wantedLost':
        fx.burst('smoke', e.x, terrain.height(e.x, e.z) + 0.8, e.z, 4, 0xd9cfae, 1.4);
        break;
      case 'split': {
        const y = terrain.height(e.x, e.z);
        // 3.5.0 지렁이: a worm splitting throws soil, not the elite litter's stars; the two halves hop apart through the hit pose.
        if (e.worm) {
          fx.burst('leaf', e.x, y + 0.3, e.z, 8, SOIL, 1.8);
          fx.ring(e.x, e.z, 1.1, SOIL, 0.35, 0.8, y + 0.07);
          enemies.hop([e.id]);
          break;
        }
        fx.burst('star', e.x, y + 0.8, e.z, 8, AFFIXES.split.color, 2.2);
        fx.ring(e.x, e.z, 1.8, AFFIXES.split.color, 0.4, 0.84, y + 0.07);
        break;
      }
      // 3.5.0 쇠똥구리: the snowball bursts into snow (a big hit broke it) or melts into steam (the hero's log, an ember patch).
      case 'ballBreak': {
        const y = terrain.height(e.x, e.z);
        fx.burst('smoke', e.x, y + 0.5, e.z, 10, SNOW, 2.4);
        fx.burst('chip', e.x, y + 0.5, e.z, 6, BALL_CRUMB, 2.2);
        fx.ring(e.x, e.z, 1.4, BALL_CRUMB, 0.35, 0.8, y + 0.07);
        break;
      }
      case 'ballMelt': {
        const y = terrain.height(e.x, e.z);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          fx.particle('smoke', e.x + 0.3 * Math.cos(a), y + 0.4, e.z + 0.3 * Math.sin(a), 0.25 * Math.cos(a), 1.3 + 0.15 * i, 0.25 * Math.sin(a), STEAM, 0.3, 0.9, -0.9);
        }
        break;
      }
      // 3.5.0 오소리: it starts digging at its spot (a spray of dirt), then breaks out at the barn's door 8 s later (dirt and a ring at the door,
      // a small shake: the bite is the leak event's, which follows).
      case 'digStart': {
        const y = terrain.height(e.x, e.z);
        fx.burst('dust', e.x, y + 0.15, e.z, 6, 0xc6a57a, 1.2);
        fx.burst('leaf', e.x, y + 0.2, e.z, 6, SOIL, 1.6);
        break;
      }
      case 'breach': {
        // A road's last point is its barn door (MAP.barn.doors).
        const door = routes.get(e.pathId)?.points.at(-1), x = door?.[0] ?? e.x, z = door?.[1] ?? e.z, g = terrain.height(x, z);
        fx.burst('leaf', x, g + 0.25, z, 10, SOIL, 2.2, true);
        fx.burst('dust', x, g + 0.15, z, 8, 0xc6a57a, 1.8, true);
        fx.ring(x, z, 1.6, SOIL, 0.45, 0.8, g + 0.07);
        feel.bump(0.1);
        break;
      }
      case 'explode':
        blast = e;
        // 3.4.0 a seed puff bursts in the air, at the height it reached (or over the body it met): seeds, not a blast.
        if (PUFFS.has(e.kind)) { puffBurst(e, s); break; }
        ambient.life.disturb(e.x, e.z, e.r + 7);
        if (!items.deferImpact(e)) fx.explode(e);
        break;
      case 'pulse':
        // 3.4.0 the scarecrow's rattle (kind scarecrow / decoy / chime) rings in its own tint, with straw instead of water.
        if (PULSE_TINT[e.kind] !== undefined) { rattle(e, s); break; }
        fx.ring(e.x, e.z, e.r, e.kind === 'freeze' ? 0xc7f4ff : 0x7fdbff, 0.52, 0.944);
        if (e.kind !== 'freeze') fx.ripples(e.x, e.z, 1.35, terrain.height(e.x, e.z) + 0.07, fx.economy ? 2 : 3);
        fx.burst('drop', e.x, 0.44, e.z, 5, 0x98e2f5, 1.2);
        break;
      // v2.1 leaf trap: the arm flicks a leaf bundle onto the road; a pop goes 퐁 and tosses whatever stood on it.
      case 'trapLay':
        items.leafArc(e, village.muzzle(e.towerId));
        break;
      case 'ability':
        awaken.event(e, s);
        // 3.4.0 짚 분신: the second straw figure falls in the scarecrow's place (its rig, village.twin).
        if (e.id === 'strawTwin') village.twin(e.towerId, clock);
        break;
      case 'trapPop': {
        const owner = findId(s.towers, e.towerId), g = terrain.height(e.x, e.z);
        const pop = owner?.level >= 4 ? TOWERS.trap.branches[owner.branch]?.levels[owner.level - 4]?.pop ?? 0 : 0;
        fx.ring(e.x, e.z, Math.max(0.6, pop), 0xe0592f, 0.35, 0.87, g + 0.067);
        // 3.1.5 거대 덫: a gold ring as wide as the giant trap's reach and a heavier burst; 지뢰밭: a second small spark.
        if (e.giant) {
          fx.ring(e.x, e.z, e.giant * 1.25, 0xffd45a, 0.55, 0.78, g + 0.075);
          fx.burst('dust', e.x, g + 0.2, e.z, 8, 0xd9b482, 2.2);
          fx.burst('star', e.x, g + 0.5, e.z, 6, 0xffd45a, 2);
        }
        if (e.mine) fx.ring(e.x, e.z, 1.1, 0xffe27a, 0.3, 0.8, g + 0.075);
        fx.burst('leaf', e.x, g + 0.3, e.z, 12, 0xf48c34, 2.2);
        fx.sparkles(e.x, g + 0.3, e.z, 6, 2, true);
        enemies.hop(e.ids);
        if (e.rearm) fx.burst('star', e.x, g + 0.4, e.z, 3, 0xffe27a, 1.2);
        break;
      }
      case 'status': {
        // 3.4.0 홀씨 그물: the seeds puff off a bird as it takes off again.
        if (e.status === 'grounded') { grounded(e); break; }
        // 3.8.0 the 수달 대장 goes under and comes up: a splash each way.
        if (e.status === 'dive') {
          const m = enemies.find(e.id);
          if (m) { const y = terrain.height(m.x, m.z); fx.ripples(m.x, m.z, 1.6, y + 0.07, 2); fx.burst('drop', m.x, y + 0.4, m.z, e.on ? 10 : 6, EXIT.water, 2); }
          break;
        }
        if (!e.on) break;
        const m = enemies.find(e.id) ?? locations.get(e.id);
        if (!m) break;
        const y = (m.y ?? 0) + (m.size ?? 0.5);
        if (e.status === 'shellBreak') {
          fx.burst('chip', m.x, y, m.z, 9, 0x7e6290, 2.6);
          if (m.type === 'kingbeetle') enemies.shells.set(e.id, (enemies.shells.get(e.id) ?? 0) + 1);
        } else if (e.status === 'stun' || e.status === 'revealed') fx.burst('star', m.x, y, m.z, 4, 0xffce65, 1.2);
        // v2.1 red tier: the moment a hurt animal turns angry and speeds up.
        else if (e.status === 'enrage' && !m.boss) {
          fx.ring(m.x, m.z, 0.55 + (m.size ?? 0.5), 0xff5a3c, 0.3, 0.78, terrain.height(m.x, m.z) + 0.06);
          if ((m.size ?? 0.5) > 0.4) fx.burst('dust', m.x, 0.12, m.z, 2, 0xd9a58a, 1.1);
        }
        else if (e.status === 'bare') fx.burst('chip', m.x, y, m.z, 6, 0x9fd3ff, 1.8);
        // v3.0.7 sting: the venom has flaked half, then all, of its armour off.
        else if (e.status === 'shred') fx.burst('chip', m.x, y, m.z, e.cut >= 1 ? 12 : 6, 0xe0a23c, e.cut >= 1 ? 2.4 : 1.6);
        // v2.1: whole mole columns duck and peek on one beat; a few puffs of dirt each, capped per frame.
        else if ((e.status === 'surface' || e.status === 'burrow') && !m.boss && digs < 12) {
          digs++;
          fx.burst('dust', m.x, 0.15, m.z, 4, 0xc6a57a, 1.0);
        }
        // 3.5.0 고라니: held, it pants (the pose drops its head; view/enemies.js breath keeps the small puffs coming).
        else if (e.status === 'winded') fx.burst('smoke', m.x, y + 0.5, m.z, 2, 0xd6ecff, 0.7);
        else if (e.status === 'wet' || e.status === 'frozen')
          fx.burst('drop', m.x, y * 0.7, m.z, 6, e.status === 'wet' ? 0x64c6ee : 0xcffaff, 1.6);
        // 3.3.0 산토끼: a small puff where a leap ends (the same per-frame budget as the moles' dirt).
        else if (e.status === 'land' && digs < 12) {
          digs++;
          fx.burst('dust', m.x, terrain.height(m.x, m.z) + 0.1, m.z, 2, 0xd2b88f, 0.8);
        }
        break;
      }
      // 3.3.0 스컹크: the cloud itself is drawn from the sim's field list (AwakenFx); the spray is the puff at its tail and the handstand.
      case 'musk': {
        enemies.sprays.set(e.id, enemies.clock);
        const g = terrain.height(e.x, e.z);
        fx.burst('smoke', e.x, g + 0.5, e.z, 8, 0xa6cf6b, 1.8);
        break;
      }
      case 'knock': {
        // 3.6.0 a push the landing held: the body is drawn where it is now (enemies.pushed).
        if (enemies.pushed.size) enemies.pushed.delete(e.id);
        const m = enemies.find(e.id) ?? locations.get(e.id);
        if (m) fx.burst('dust', m.x, 0.15, m.z, 4, 0xc19970, 1 + e.dist);
        break;
      }
      case 'ult':
        camera.ultimate(e.x,e.z,e.r);
        feel.bump(FEEL.ultImpact);
        fx.ring(e.x, e.z, e.r * 1.45, 0xffb242, 0.64, 0.945);
        break;
      case 'coinPick':
        fx.burst('star', h.x, 0.62, h.z, e.golden ? 5 : 2, e.golden ? 0xffce42 : 0xffe69f, 0.95);
        break;
      case 'coinSteal':
        items.steal(e, enemies.find(e.thiefId), s);
        break;
      case 'build':
      case 'upgrade':
      case 'pay': {
        const p = findId(s.plots, e.plotId);
        if (!p) break;
        const count = e.type === 'pay' ? 1 : 4;
        for (let i = 0; i < count; i++)
          fx.zip(h.x + Math.sin(i * 2) * 0.27, 0.74, h.z + Math.cos(i) * 0.2, p.x, terrain.height(p.x, p.z) + 0.5, p.z, i * 0.036);
        if (e.type !== 'pay' && e.level !== 5) fx.build(p.x, p.z, e.level ?? 1, terrain.height(p.x, p.z));
        if (e.type === 'upgrade') {
          const y = terrain.height(p.x,p.z) + 2.9;
          numbers.add(e.towerId,e.level,p.x,y,p.z,'upgrade');
        }
        break;
      }
      case 'sell': {
        const p = findId(s.plots, e.plotId);
        if (p) fx.burst('dust', p.x, terrain.height(p.x, p.z) + 0.32, p.z, 9, 0xcfad87, 1.6);
        break;
      }
      case 'wake': {
        const t = findId(s.towers, e.towerId);
        // 3.4.0 the horn stood a fallen scarecrow up (its own straw puff comes from the village); a chime's ring woke a tower.
        if (e.what === 'straw') break;
        village.wakeAt(t);
        if (e.what === 'chime') chimeWake(t, findId(s.towers, e.by));
        break;
      }
      // 3.4.0 짚 허수아비 took a leader's stop for the towers it shelters: it topples (its rig), sheds straw, and a gold dashed link flashes
      // from each tower it spared to it.
      case 'decoy':
        decoyFall(e, s);
        break;
      // 3.4.0 the chime's ring blew a skunk's cloud away (the cloud itself goes with the sim's field).
      case 'muskClear': {
        const g = terrain.height(e.x, e.z);
        fx.burst('smoke', e.x, g + 0.6, e.z, 6, 0xc9e39a, 2.4);
        fx.ring(e.x, e.z, e.r ?? 2, PULSE_TINT.chime, 0.45, 0.86, g + 0.07);
        break;
      }
      case 'spawn':
        disableBook.see(e);
        // 3.3.0 a leader walks in: the picture steps toward the entrance and pushes in (not under reduced motion or with the shake off), and
        // a ring in its colour opens where it came from (the sting is the audio's).
        if (e.boss && !e.decoy) {
          camera.kick(e.x, e.z, feel.shake);
          fx.ring(e.x, e.z, 3, leaderLook(e.enemy).color, 0.6, 0.82, terrain.height(e.x, e.z) + 0.07);
        }
        // v3.1.7 a frost fox's look-alike steps out of the snow beside it.
        if (e.decoy) {
          fx.burst('star', e.x, 1, e.z, 10, FROST, 2.2);
          fx.ring(e.x, e.z, 1.9, BOSS_RING.blink, 0.5, 0.84, terrain.height(e.x, e.z) + 0.07);
        }
        break;
      // v3.1.7 the fox leaps (a frost burst where it was and where it lands), the ant king calls every burrow, the owl's circle starts to fall.
      case 'blink':
        // 3.9.0 the 꽃사마귀 여왕's leap (`petals`) leaves and lands in petals, not frost.
        if (e.petals) { for (const [x, z] of [[e.fromX, e.fromZ], [e.x, e.z]]) enemies.petals(x, z, terrain.height(x, z)); break; }
        for (const [x, z] of [[e.fromX, e.fromZ], [e.x, e.z]]) {
          frostPuff(x, 0, z);
          fx.ring(x, z, 2.2, BOSS_RING.blink, 0.5, 0.84, terrain.height(x, z) + 0.07);
        }
        break;
      case 'queenCall':
        feel.bump(FEEL.bossAbility);
        for (const id of e.pathIds) {
          const at = routes.get(id)?.points[0];
          if (!at) continue;
          fx.ring(at[0], at[1], 2.8, BOSS_RING.call, 0.7, 0.8, terrain.height(at[0], at[1]) + 0.07);
          fx.burst('dust', at[0], 0.3, at[1], 8, 0xc6a57a, 1.8);
        }
        break;
      case 'bossDarkWarn':
        fx.ring(e.x, e.z, e.r, BOSS_RING.hunt, 0.9, 0.92, terrain.height(e.x, e.z) + 0.07);
        break;
      case 'decoyGone':
        fx.burst('star', e.x, 1, e.z, 8, FROST, 1.6);
        break;
      // v3.1.2: the boss's roar or burial lands on each tower it names: a ring and a burst in the boss's colour, once.
      case 'stun': {
        const look = disableBook.note(e, s.bosses, clock);
        for (const id of e.towerIds) {
          const t = findId(s.towers, id), lift = village.towers.get(id)?.lift ?? 0;
          if (!t) continue;
          fx.ring(t.x, t.z, 2.6, look.color, 0.5, 0.82, lift + terrain.height(t.x, t.z) + 0.07);
          fx.burst('star', t.x, lift + 1.8, t.z, 5, look.color, 1.8);
        }
        break;
      }
      case 'disable': {
        const t = findId(s.towers, e.towerId), look = disableBook.note(e, s.bosses, clock);
        if (t) {
          const g = terrain.height(t.x, t.z) + (village.towers.get(t.id)?.lift ?? 0);
          fx.burst('dust', t.x, g + 0.15, t.z, 10, look.dust, 1.7);
          fx.ring(t.x, t.z, 2.6, look.color, 0.5, 0.82, g + 0.07);
        }
        break;
      }
      case 'leak':
      case 'bossLeak':
        if (e.type === 'leak' && ENEMIES[e.enemy]?.boss) break;
        enemies.leak(e, s, locations.get(e.id));
        feel.bump(e.type === 'bossLeak' ? FEEL.maxFrameTrauma : FEEL.leak * Math.min(1.5, Math.sqrt((e.bite || 1) / 2)));
        // A leak must read as damage: a red pulse around the barn and the bite above it (§20 threat feedback).
        if (!barnPulsed) {
          fx.burst('chip', s.barn.x, 1.4, s.barn.z, 5, 0xb88253, 2, true);
          fx.ring(s.barn.x, s.barn.z, terrain.map.barn.r + 1.1, 0xff4b36, 0.5, 0.84);
          barnPulsed = true;
        }
        numbers.wholeBites = s.run?.v6 === true;
        // 6.0.0 a leader's bite shows its size (it had no number on the field: only the panel and a line in the notice band).
        if (e.type === 'bossLeak' && e.bite > 0) crowd.bite(e.bite, s.barn, terrain.map.barn.r);
        if (e.type === 'leak' && e.bite > 0)
          numbers.add('barn', e.bite, s.barn.x, terrain.height(s.barn.x, s.barn.z) + 3.4, s.barn.z, 'bite', false, s.barn.maxHp);
        break;
      case 'levelUp':
        feel.level = FEEL.levelTime;
        canvas.dataset.levelBurst = '';
        fx.levelUp(h.x,h.z);
        break;
      // 3.0.9: the slot's tier shows on the field too: a big crate bursts wider, a jackpot sends a pillar up around the hero. 3.6.0 review: the crate
      // opens with the plain burst; the tier's (slotBurst) waits for the reels to land (ui/luck.js makeSlot onLand: slotLanded), as a star's
      // result waits for its reel, so a 777 is not given away before its third reel stops.
      case 'crateOpen':
        fx.burst('confetti', h.x, 1, h.z, 12, 0xffbd5b, 2, true);
        fx.sparkles(h.x, 1, h.z, 8, 3, false, 0, true);
        break;
      case 'crateExpire':
        fx.poof(e.x, terrain.height(e.x, e.z) + 0.3, e.z, false);
        break;
      case 'chapterClear':
        // feel: no fanfare for a leader that got in: a few leaves come down by the barn.
        if (e.leader === 'walked') fx.burst('leaf', s.barn.x, 2.4, s.barn.z, 8, 0xf48c34, 1.4);
        else {
          fx.burst('coin', s.barn.x, 3, s.barn.z, 22, 0xffffff, 3.4);
          fx.sparkles(h.x,1,h.z,20,3.8);
          // 3.3.0 a stage clear: a burst of paper over the barn and a few seconds of confetti falling over the field; the hero cheers.
          fx.burst('confetti', s.barn.x, 3.2, s.barn.z, 40, 0xffc368, 4, true);
          fx.burst('confetti', h.x, 2.2, h.z, 20, 0x8ddbed, 3.2, true);
          if (!calm) fx.rainConfetti(3.4);
        }
        village.cheer(e.leader === 'walked' ? 0.8 : 3);
        // 3.8.0 봄숲: the boots come with this clear (data/gear.js); they stay off the hero until the share beat brings them (gearGain).
        if (campaignOf(s) === 'spring' && e.chapter === GEAR.boots.storyAfter) village.bootsHeld = true;
        // 3.9.0 솔숲: the feather with the stage-8 clear, flown in by the same beat from the pickup the eagle dropped.
        if (campaignOf(s) === 'spring' && e.chapter === GEAR.feather.storyAfter) village.featherHeld = true;
        break;
      case 'gearGain':
        if ((e.id === 'boots' || e.id === 'feather') && village[e.id + 'Held'] && !bootsBeat) bootsBeat = { id: e.id, wait: BOOTS_BEAT.wait, age: -1, x: 0, y: 0, z: 0 };
        break;
      // 3.3.0 the acorn pop where an animal's coins land.
      case 'coinSpawn':
        fx.acornPop(e.x, terrain.height(e.x, e.z), e.z);
        break;
      case 'victory':
        startFinale();
        break;
    }
  }
  // 3.6.0 손맛 한 방: what a thrown log's landing waits for leaves the batch here (view/hand-feel.js throwRouting), in place: the HUD and the audio
  // read the same batch after the view (main.js deliver) and get those events with the landing (options.onLand).
  function handle(events) {
    if (disposed) return;
    throws.handle(events);
  }
  // A 'reset' in a batch (throws.handle has emptied pending and the hold).
  function restart(e) {
    slotLand = null;
    needsReset = true;
    load = e.reason !== 'start';
    feel.reset();
    fx.reset();
    numbers.reset();
    camera.reset();
  }
  function towerAccents(s) {
    numbers.starMarks.length=0;
    for (const id of starPops.keys())
      if (clock - starPops.get(id) >= STAR_MARK.pop || !village.towers.has(id)) starPops.delete(id);
    for (const tower of s.towers) {
      const rec = village.towers.get(tower.id);
      if (!rec) continue;
      if (tower.level===5 && tower.overdrive>0) {
        const y=terrain.height(tower.x,tower.z)+0.09;
        fx.mark(tower.x,y,tower.z,1.63,0x5a482d,0.66,0.89);
        fx.mark(tower.x,y+0.006,tower.z,1.63,0xffcf46,0.98,0.89,tower.overdrive/PAD.boostCap);
      }
      if (tower.fireT < FEEL.recoilTime && !tower.disabled && !tower.stunned) {
        if (s.fever.t > 0) {
          const tip = village.muzzle(tower.id);
          if (tip) fx.glow(tip.x, tip.y, tip.z, 0.8 * (1 - tower.fireT / FEEL.recoilTime), 0xffb727);
        }
      }
      const bought = tower.starUps?.length ?? 0, lucky = tower.stars ?? 0;
      if (!bought && !lucky) continue;
      const base = towerStarHeight(rec);
      starBounds.center.set(tower.x,base+.4,tower.z);
      if (!enemies.frustum.intersectsSphere(starBounds)) continue;
      const tier = tower.level === 5 ? tierAt(bought, awakenAt(v6Of(s))) : 0;
      if (tier) awakenedGlow(tower, rec, tier);
      // The violet row (별 강화) sits lowest; the gold row (행운 ★) rides above it.
      const y = bought ? boughtStars(tower, bought, base) : base;
      if (!lucky) continue;
      if (starBursts.has(tower.id) && !calm) fx.sparkles(tower.x, y, tower.z, 5, 0.9);
      for (let i = 0; i < lucky; i++) {
        const offset = (i - (lucky - 1) * 0.5) * FEEL.starRadius * 2.15;
        const top = y + (calm ? 0 : 0.04 * Math.sin(clock * 3 + i));
        fx.lucky.add(billboard(camera.camera,tower.x+offset*view[0],top,tower.z+offset*view[2],FEEL.starRadius));
      }
    }
    starBursts.clear();
  }
  // 3.1.5 각성: an awakened tower (★5, ★8) stands in a soft gold glow over a gold ring on the ground, a second ring at ★8 (the
  // gold trim on the tower itself is its rig's own, village.js). Two marks and a glow: no particles.
  function awakenedGlow(tower, rec, tier) {
    const lift = rec.lift ?? 0, y = lift + terrain.height(tower.x, tower.z) * (lift ? 0 : 1) + 0.075;
    const beat = calm ? 1 : 0.85 + 0.15 * Math.sin(clock * 2.4 + tower.id);
    fx.mark(tower.x, y, tower.z, 1.55, 0xffd45a, 0.5 * beat, 0.9);
    if (tier > 1) fx.mark(tower.x, y + 0.004, tower.z, 1.95, 0xfff0a8, 0.42 * beat, 0.93);
    fx.glow(tower.x, lift + 1.2, tower.z, tier > 1 ? 2.5 : 1.9, 0xffcf52, 0.42 * beat * feel.flash);
    // 6.0.0 gold stars circle it, two and then four: the step reads from across the field.
    const top = lift + 1.15, n = tier > 1 ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const a = (calm ? 0 : clock * 1.5) + tower.id + i * 6.2832 / n, r = tier > 1 ? 1.65 : 1.45;
      fx.facingStar(tower.x + r * Math.cos(a), top + 0.16 * Math.sin(a * 2 + i), tower.z + r * Math.sin(a), tier > 1 ? 0.3 : 0.26, 0xffd23f);
    }
  }
  // 6.0.0 a tower wakes (event `awakening`): light falls on it, gold rings run out to its reach, stars and paper fly, it hops to its bigger self, and it
  // glows for as long as its first surge lasts. Its name is the notice band's (ui/index.js).
  function awakens(e, s) {
    const t = findId(s.towers, e.towerId);
    if (!t) return;
    const lift = village.towers.get(t.id)?.lift ?? 0, y = lift || terrain.height(t.x, t.z), big = e.tier > 1, reach = Math.min(9, e.r || 4.5);
    fx.transient('pillar', t.x, y, t.z, big ? 2 : 1.6, 0xffd05c, 0.8);
    fx.ring(t.x, t.z, reach, 0xffd34a, 0.75, 0.9, y + 0.08);
    fx.ring(t.x, t.z, reach * 0.62, 0xfff0a8, 0.55, 0.8, y + 0.082);
    fx.ring(t.x, t.z, 2.1, 0xffffff, 0.3, 0.6, y + 0.084);
    fx.burst('star', t.x, y + 1.5, t.z, big ? 22 : 16, 0xffe27a, 3.6, true);
    fx.burst('confetti', t.x, y + 2, t.z, big ? 20 : 12, 0xffc368, 3, true);
    // combine: the two halves met in this very tick, and that moment is the card's (view/form-fx.js made): the light stays, the words and the shots step back.
    if (e.form) return;
    numbers.add('awaken' + t.id, 0, t.x, y + 3.3, t.z, big ? 'awaken2' : 'awaken');   // feel: 각성 II has its own word
    cards.glow(t.id, e.time ?? 2.5, 0xffcf45, calm ? 0 : 0.9);
    if (calm) return;
    village.pop(t.id, clock);
    village.hop();
    feel.bump(0.4);
    feel.hitStop(0.09);
    if (e.first) camera.shot(t.x, t.z, 1.1);
  }
  // The camera's axes (column-major): [0],[2] its right along the ground, [8..10] back toward the viewer.
  const view = camera.camera.matrixWorld.elements;
  const starBounds = new Sphere(undefined,3);
  // A tower's bought stars, centred over it at height y: a straight row, or at ★5 a crown (the middle star highest and
  // biggest) over a steady violet glow. The newest one swells for a moment. Returns the height for the gold row above.
  function boughtStars(tower, count, y) {
    if (count>STAR.max) {
      const rec = village.towers.get(tower.id);
      const mark = rec.starLabel ??= {};
      mark.x=tower.x;mark.y=y;mark.z=tower.z;mark.count=count;
      numbers.starMarks.push(mark);
      return y+0.74;
    }
    const crown = count === STAR.max, popAt = starPops.get(tower.id);
    const age = popAt === undefined ? Infinity : clock - popAt;
    if (crown) fx.glow(tower.x - view[8] * 0.12, y + STAR_MARK.crown - view[9] * 0.12, tower.z - view[10] * 0.12, 0.9, STAR_MARK.glow);
    for (let i = 0; i < count; i++) {
      const k = i - (count - 1) * 0.5, offset = k * STAR_MARK.size * STAR_MARK.gap;
      const x = tower.x + offset * view[0], z = tower.z + offset * view[2];
      const top = y + (crown ? STAR_MARK.crown * (1 - (k / 2.6) ** 2) : 0);
      let size = STAR_MARK.size * (crown && k === 0 ? 1.3 : 1);
      if (i === count - 1 && age < STAR_MARK.pop) size *= 1 + 0.8 * (1 - age / STAR_MARK.pop) ** 2;
      fx.bought.add(billboard(camera.camera,x,top,z,size));
    }
    return y + (crown ? 0.74 : 0.52);
  }
  // v3.1.7 what the late leaders' casts leave in the air: acid drops, a frost burst, thorn chips, a dusk puff (the towers' own marks come with the stun and disable events).
  function lateBossCue(e) {
    const y = terrain.height(e.x, e.z);
    switch (e.ability) {
      case 'acid': fx.burst('drop', e.x, y + 1.6, e.z, 10, BOSS_RING.acid, 2.4); break;
      case 'freeze': fx.burst('star', e.x, y + 1.1, e.z, 10, FROST, 2.4); break;
      case 'crouch': fx.burst('drop', e.x, y + 0.5, e.z, 5, FROST_PALE, 1.2); break;
      case 'thorns': case 'rain': fx.burst('chip', e.x, y + 1.2, e.z, 10, BOSS_RING.thorns, 2.6); break;
      case 'hunt': case 'dark': fx.burst('smoke', e.x, y + 2.4, e.z, 6, BOSS_RING.hunt, 1.8, true); break;
      default: break;
    }
  }
  // A frost burst at (x, y, z): twelve stars and six pale drops (the fox's look-alike pops, and its leap leaves one at each end).
  function frostPuff(x, y, z) {
    fx.burst('star', x, y + 1, z, 12, FROST, 2.4);
    fx.burst('drop', x, y + 0.6, z, 6, FROST_PALE, 1.6);
  }
  // A leader's rig root while it is in sight (the mole king under the ground has none), else null.
  function bossRoot(boss) {
    const root = enemies.bosses.get(boss.id)?.rig.root;
    return root?.visible ? root : null;
  }
  // The ant king's pheromone: a faint warm ring on the ground at the reach in which its ants run faster and take less damage.
  function pheromone(boss) {
    const root = bossRoot(boss);
    if (!root) return;
    const p = root.position, pulse = 0.5 + 0.5 * Math.sin(clock * 3);
    fx.mark(p.x, terrain.height(p.x, p.z) + 0.06, p.z, ENEMIES.antking.ability.aura, 0xff8a5c, 0.16 + 0.06 * pulse, 0.94);
  }
  // 3.2.0 what every leader wears in its own colour: the roar's soft disc while some animals of its wave are quickened (boss.roar), and in its last stand the
  // telegraph of the dash (boss.stand 1) or the '!' and glow of the run (2). Skipped while the leader is out of sight (the mole king under the ground).
  function leaderMarks(boss) {
    if (!(boss.roar > 0) && !(boss.stand > 0)) return;
    const root = bossRoot(boss);
    if (!root) return;
    const e = enemies.find(boss.id);
    if (!e) return;
    const p = root.position, color = leaderLook(boss.type).color;
    if (boss.roar > 0) disableMarks.roar(p.x, p.z, e.size, color, clock, boss.id);
    if (boss.stand > 0) {
      disableMarks.stand(routes.get(e.pathId), e.d, p.x, p.y, p.z, p.y + enemies.headHeight(e) + 0.6, color,
        boss.stand === 1 ? 1 - Math.max(0, boss.standT) / LAST_STAND.brace : 1, boss.stand === 2, clock, boss.id, boss.reach);
    }
  }
  // The enraged bear glows red (its sim phase is 1; the rig itself has no enrage pose).
  // v3.1.7: the owl wears the same kind of glow in its night colour while it hunts.
  function enrageGlow(boss, color = 0xff3b24) {
    const root = bossRoot(boss);
    if (!root) return;
    const pulse = 0.5 + 0.5 * Math.sin(clock * 7), p = root.position;
    fx.glow(p.x, p.y + 1.4, p.z, 3.3 + 0.5 * pulse, color);
    fx.mark(p.x, terrain.height(p.x, p.z) + 0.07, p.z, 2.7 + 0.25 * pulse, color, 0.55, 0.78);
  }
  // fields: the sim's ground fields (sim.fields, read only): the ember patches and ice sheets are drawn from it every frame.
  function update(s, dt, realDt = dt, frameTime = realDt, fields = NO_FIELDS) {
    if (disposed) return;
    if (!needsReset && s.gen !== gen) pending.length = 0;
    if (needsReset || s.gen !== gen) clear(s);
    ready = true;
    dt = Math.max(0, Math.min(0.25, dt || 0));
    realDt = Math.max(0, Math.min(0.25, realDt || 0));
    // Result cards can stay open indefinitely while the simulation stands still.
    if (s.phase === 'victory') dt = realDt;
    renderDt = realDt;
    clock += dt;
    feel.update(realDt);
    if (!feel.level && canvas.hasAttribute('data-level-burst')) delete canvas.dataset.levelBurst;
    enemies.index(s);
    if (bossIds.size) bossIds.clear();
    if (locations.size) locations.clear();
    for (const e of pending)
      if (e.type === 'spawn' || e.type === 'kill') {
        locations.set(e.id, e);
        if (e.boss) bossIds.add(e.id);
      }
    blast = null;
    digs = 0;
    barnPulsed = false;
    fx.beginFrame(stage.economy, stage.crowded);
    numbers.tagCount = 0;   // hands: per-frame labels (numbers.tag), also when a frame was not drawn
    numbers.setBudget(stage.economy, stage.crowded);
    numbers.calmCrowd(v6Of(s) ? s.enemies.length : 0);
    // Which bodies stand in an ember patch, before the events (their ticks) and the bodies are handled. 3.6.0: not in the fire of a log in the air.
    if (hold.waiting) awaken.holdFire(fields, hold.x, hold.z);
    awaken.mark(fields, s.enemies);
    for (const w of s.wave.running) if (w.mod === 'gold') goldWaves.add(w.globalIndex);
    // The frame's events, then (3.6.0) the thrown log's landing once FEEL.throwFlight s of game time have passed (this frame's included).
    throws.frame(s, dt);
    if (slotLand) { slotBurst(slotLand, s.hero); slotLand = null; }
    if (bootsBeat) bootsFly(s, dt);
    for (const id of heroShots.keys()) if (clock - heroShots.get(id) > FEEL.heroShotWindow) heroShots.delete(id);
    // (A gold wave stays known while a log is in the air: the falls it holds may be that wave's last.)
    if (!hold.waiting) for (const id of goldWaves) {
      let alive = false;
      for (const w of s.wave.running) if (id === w.globalIndex) { alive = true; break; }
      if (!alive) goldWaves.delete(id);
    }
    load = false;
    // 3.4.0: the endless forest's camera keeps to the ground open now (the story's regions and the open clearings).
    camera.regions = source?.openRegions ?? null;
    camera.update(s, realDt, feel);
    stage.lightAt();
    terrain.setOuterShadows(!stage.economy);
    terrain.update(s, dt, clock);
    mood.update(s, realDt, camera.overview || !!camera.wide);
    // Scale the marker in world units to about 18 CSS pixels.
    const markerScale=18 * 2 * camera.distance * camera.halfFov / (camera.h * 1.35);
    roads.update(s, dt, clock, markerScale, enemies.frustum);
    ambient.update(s,clock*feel.motion,camera.point,stage.crowded);
    drawPools(s, dt);
    hornWave(s, dt);
    enemies.update(s, dt, s.t, realDt);
    terrain.cullHorizon(enemies.frustum, camera.overview);
    village.update(s, dt, clock, camera.overview);
    barnSign.update(s);
    heroGlow(s, clock);
    // 3.6.0 the cheer made visible: a faint circle at the edge of the hero's reach while he cheers a tower (view/hand-feel.js).
    drawCheerAura(fx, s, groundAt);
    if (previewPlot && previewRange>0 && previewPlot===s.hero.padPlotId) {
      const plot=findId(s.plots,previewPlot);
      // The reach lies on the field: measure the ground at the pad, not on a hill plot's mound (v2.1).
      if (plot && (plot.towerId==null || findId(s.towers,plot.towerId)?.level===3)) {
        const y=terrain.height(plot.padX,plot.padZ)+0.07;
        fx.mark(plot.x,y,plot.z,previewRange,0x8ee9ff,0.84,0.977);
        // 3.4.0 a scarecrow card also shows its guard (dashed straw) and the chime's wake ring (pale blue).
        if (previewWard) wardCircles(fx,plot.x,y,plot.z,previewWard);
      }
    }
    disableMarks.warnings(s, village.towers, clock);
    digRings(s);
    // 3.6.0 where 불 통나무 would be set down while its gauge is full (view/log-aim.js; the sim drops the pick outside a wave or its countdown).
    if (s.phase === 'wave' || s.phase === 'countdown') drawLogAim(fx, s.hero, groundAt, clock, feel.motion, feel.flash);
    // 3.7.0 솔숲: '송진!' over that ring as the aim moves onto resin (view/log-aim.js).
    logAimTag(numbers, s.phase === 'wave' || s.phase === 'countdown' ? s.hero : null, groundAt);
    for (let i = ambushes.length - 1; i >= 0; i--) {
      const a = ambushes[i], route = routes.get(a.pathId);
      a.left -= dt;
      if (a.left <= -0.5 || !route) { ambushes.splice(i, 1); continue; }
      disableMarks.ambush(route, Math.max(0, Math.min(1, 1 - a.left / a.total)), clock);
    }
    for (const boss of s.bosses) {
      if (boss.type === 'bear' && boss.phase > 0) enrageGlow(boss);
      else if (boss.type === 'owl' && enemies.find(boss.id)?.high) enrageGlow(boss, BOSS_RING.hunt);
      else if (boss.type === 'antking') pheromone(boss);
      leaderMarks(boss);
    }
    towerAccents(s);
    shelterBadges(s);
    enemies.stickySeed = village.stickySeed;
    awaken.update(dt, fields, s.enemies);
    crowd.update(s, dt, routes, clock);
    cards.update(s, dt, routes, clock, fields);
    if (s.run?.v6) {
      // dust
      dust.update(s, dt, routes, clock, source);
      // hands
      hands.update(s, dt, routes, clock, source);
      // feel
      beats.update(s, dt, routes, clock, source);
      // late
      ending.update(s, dt);
      // wild
      wild.update(s, dt, routes, clock, source);
    }
    village.alarm = Math.max(crowd.near.on ? Math.min(1, crowd.near.bite / 14) : 0, hands.alarm);
    fx.runner(s.hero, village.hero.rig.root.position.y, s.fever.t > 0, Math.max(0, s.t - lastSimTime));
    lastSimTime = s.t;
    scenery.focus(scenery.uniforms.heroFocus, camera.camera, village.hero.rig.root.position, 0.85, realDt);
    // (wild: a tiger that hunts him is the one to see, whoever else leads the wave.)
    const hunter = s.wild?.tiger?.find(r => r.state !== 'road'), boss = hunter && s.bosses.find(b => b.id === hunter.id) || s.bosses[0], root = boss && enemies.bosses.get(boss.id)?.rig.root;
    if (lookAt && !(camera.bossTime > 0 && camera.bossX === lookAt.x && camera.bossZ === lookAt.z)) lookAt = null;
    // 6.0.0 문 앞: whoever gnaws at the door stands behind the barn's roof on most roads, and it is the tensest moment there is: the roof gives way to them.
    const gnawAt = s.run?.v6 ? hands.gnawAt : null, bossAt = !gnawAt && root?.visible && root.position;
    scenery.uniforms.doorOpen.value = Math.max(0, Math.min(0.94, scenery.uniforms.doorOpen.value + (gnawAt ? 1 : -1) * realDt * 4));
    scenery.focus(scenery.uniforms.bossFocus, camera.camera, gnawAt || bossAt || lookAt?.at,
      bossAt ? enemies.headHeight(enemies.find(boss.id)) * 0.5 : gnawAt || lookAt ? 0.6 : 0, realDt);
    const logs=logPlayback.frame(s.logs,dt>0?realDt:0,
      log=>sampleRoute(routes.get(log.pathId),log.d,log),
      log=>fx.logBreak(log,terrain.height(log.x,log.z)),e=>event(e,s,-1));
    // The spot's look, once no other look holds the camera (at most 6 s late, and only in the wave).
    if (spotLook && ((spotLook.left -= realDt) <= 0 || s.phase !== 'wave')) spotLook = null;
    if (spotLook && !(camera.bossTime > 0)) {
      look(spotLook.x, spotLook.z, 1.8);
      zones.tell();
      spotLook = null;
    }
    zones.update(s, dt);
    // 3.8.0 봄 꾸밈: flowers on the barn's mushroom roof in 2부: five petals round a heart, drops of the effects' own layer set in the camera's
    // plane (no draw call of their own; a sphere looks the same from every side).
    if (s.mode === 'story' && s.run?.campaign === 'spring') {
      const b = s.barn, eye = camera.camera, m = eye.matrixWorld.elements;
      for (let i = 0; i < ROOF_FLOWERS.length; i += 4) {
        const a = ROOF_FLOWERS[i], r = ROOF_FLOWERS[i + 1], size = ROOF_FLOWERS[i + 2];
        const x = b.x + r * Math.sin(a), y = ROOF.y + ROOF.rise * Math.sqrt(1 - (r / ROOF.r) ** 2) + 0.1, z = b.z + r * Math.cos(a);
        for (let k = 0; k < 5; k++) {
          const u = 0.55 * size * Math.cos(k * 1.2566 + i), v = 0.55 * size * Math.sin(k * 1.2566 + i);
          fx.pieces.drop.add(billboard(eye, x + u * m[0] + v * m[4], y + u * m[1] + v * m[5], z + u * m[2] + v * m[6], 0.4 * size), ROOF_FLOWERS[i + 3]);
        }
        fx.pieces.drop.add(billboard(eye, x + 0.05 * m[8], y + 0.05 * m[9], z + 0.05 * m[10], 0.3 * size), ROOF.heart);
      }
    }
    items.update(s, dt, clock, enemies.frustum, logs);
    if (fx.finale) terrain.festival(fx.festivalAge);
    fx.update(s.phase === 'lost' ? realDt : dt, s, camera.point);
    batches.present?.(camera.camera);
    numbers.update(dt);
    stage.watchPerf(frameTime);
  }
  resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  return {
    // 6.0.0 how near the barn an ordinary crowd is (view/danger.js), read once a frame here: the HUD and the alarm take the same one.
    get danger() { return crowd.near; },
    // sim: the sim handle (main.js). 3.4.0: its map picks the board, and its forestK and openRegions drive the endless forest and the camera.
    init(s, sim = null) {
      source = sim;
      terrain.source = sim;
      useBoard(sim?.map);
      needsReset = true;
      // Entry delivers reset/chapterStart before init, so this first pose also consumes the opening events.
      update(s, 0, 0);
    },
    async warmup() {
      enemies.model('mouse');
      enemies.model('mole', true);
      items.layer('acornCoin');
      await stage.warmup();
    },
    // 3.4.0: would showing `map` build a board (a third of a second of lane painting on a phone: worth the loading cover)?
    needsBoard(map) {
      return !!map && !terrain.boards.get(map)?.props;
    },
    handle,
    update,
    resize,
    introAnimating() { return !!camera.tour || terrain.opening.size > 0; },
    // The 0.3 s burst of a level-up is playing (main.js lets it run behind a card sheet, which it hides: view/level-up.css).
    levelBursting() { return canvas.hasAttribute('data-level-burst'); },
    replayFinale() {
      if (fx.finale && !needsReset && !disposed) startFinale();
    },
    render() {
      if (ready && !disposed) {
        stage.render(renderDt);
        numbers.draw();
        if (numbers.glyphs) stage.drawOverlay(numbers.overlay, numbers.overlayCamera);
      }
    },
    worldToScreen(x, y, z) {
      return camera.project(x, y, z);
    },
    // The number and star labels placed in the last frame (text, centre in CSS pixels, opacity, size), for tools and tests.
    numberLabels() {
      return numbers.snapshot();
    },
    // 3.2.0 flow: the pixels a left side panel (the short landscape tray) takes the hero's place from, 0 when it is closed.
    setSideShift(px) {
      camera.sideShift = Number.isFinite(px) ? Math.max(0, Math.min(px, camera.w * 0.3)) : 0;
    },
    setOverview(on) {
      camera.overview = !!on;
      if (!on) camera.tour = null;
    },
    // 3.6.0 review: the slot's reels have landed on `tier` (ui/index.js onSlotLand): its burst plays at the next frame, where the hero stands then.
    slotLanded(tier) {
      if (tier === 'big' || tier === 'jackpot') slotLand = tier;
    },
    // 3.4.0: a short close look at a place, as the forest's change takes (tools: tools/shot-game.mjs --endless).
    look(x, z, seconds) {
      look(x, z, seconds);
    },
    setRecommend(plotId) {
      village.recommend = plotId ?? null;
    },
    // 3.4.0 family, level, branch: the card's or branch's tower, so a scarecrow's guard and ring show beside its reach (none for others).
    setBuildPreview(plotId,range,family=null,level=1,branch=null) {
      previewPlot=plotId;
      previewRange=range;
      previewWard=family ? wardOf(family,level,branch) : null;
    },
    setSettings(settings) {
      feel.settings(settings);
      if (settings.quality && settings.quality !== stage.quality) stage.setQuality(settings.quality);
    },
    timeScale() {
      return feel.scale();
    },
    // Presentations per second the automatic graphics settled on: 60, or 30 for a phone that cannot hold 60 (tiers.js).
    paceHz() {
      return stage.hz;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clearTimeout(warmTimer);
      delete canvas.dataset.levelBurst;
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('webglcontextrestored', restoreMasks);
      pending.length = 0;
      locations.clear();
      bossIds.clear();
      numbers.dispose();
      village.clear();
      barnSign.dispose();
      items.dispose();
      zones.dispose();
      wild.dispose();
      roads.dispose();
      enemies.dispose();
      ambient.dispose();
      mood.dispose();
      terrain.dispose();
      fx.dispose();
      batches.dispose();
      scenery.dispose();
      assets.dispose();
      stage.dispose();
    },
  };
}
