import * as THREE from 'three';
import { ENEMIES } from '../data/enemies.js';
import { FLIGHT, GROUNDED } from '../data/constants.js';
import { isFinal } from '../data/late.js';
import { WANTED } from '../data/omens.js';
import { Layers, billboard, place, pose } from './instances.js';
import { FEEL } from './feel.js';
import { HIT_TIME, hitPose, fidget } from './animal-fx.js';
import { armourCut, shredLevel, groundedLift } from './status-cues.js';
import { LeakRunners } from './leak-runners.js';
import { mergeAt } from '../sim/world.js';
import { SOIL, SNOW, sacColor } from './guest-looks.js';
import { glance, marchAt, marchOf, shadeOf, sizeOf, throwOf } from './crowd-lanes.js';
import { trickPlace } from './wild/poses.js';
// 3.6.0 겨울 황금 두꺼비: a slick toad's gold ground ring (m) and the period of the glint on its back (s).
const SLICK_RING = 0.9, SLICK_GLINT = 0.6;

// 3.2.0 방어↓: the chevrons over a body whose armour is reduced (a V pointing down, orange like the word), with a dark rim for the grass.
const SHRED_TINT = 0xffb347, SHRED_RIM = 0x3a2418, SHRED_BODIES = [14, 7, 3];
// 3.4.0 홀씨 그물: a seed-glued bird wears white seed dots and a round shadow under it; this many bodies a frame (full, phone, crowded),
// and the amber glow of an awakened seednet (끈끈 홀씨) on each of them. GROUND_SEEDS: where the dots sit on the body (x, y, z over its size).
const GROUND_BODIES = [16, 8, 4], GROUND_SEEDS = [[0.35, 0.55, 0.3], [-0.4, 0.7, 0.1], [0.1, 0.85, -0.35], [-0.15, 0.45, 0.42]];
const forward = new THREE.Vector3(0, 0, 1);
// The chevron's two arms lean TILT from the vertical: the roll of each side (-1, then 1) and the arm's height and sideways share of its length.
const TILT = 0.72, TILT_COS = Math.cos(TILT), TILT_SIN = Math.sin(TILT);
const SIDE_ROLL = [-1, 1].map(side => new THREE.Quaternion().setFromAxisAngle(forward, side * TILT));
const hitAttributes = [['aHit', 3]];
// v2.1 tier coats (붉은, 푸른, 보랏빛, 검은), indexed by tier - 1: [r, g, b, strength]. The data's pale
// TIERS tint multiplied into the fur turned blue and purple to grey on the orange animals, so the view
// recolours instead: the coat moves toward the tier's hue and keeps the model's own light and dark, so a
// blue weasel reads blue and still shows its belly, ears and eyes.
// v3.1.6: two late coats follow the black one by stage: 은빛 (pale steel, 13-16) and 그림자 (near-black violet with a violet rim, 17-20).
const TIER_COATS = [
  [0.95, 0.15, 0.1, 0.74],
  [0.13, 0.42, 1, 0.78],
  [0.62, 0.27, 0.98, 0.76],
  [0.16, 0.15, 0.24, 0.86],
  [0.86, 0.9, 0.97, 0.8],
  [0.1, 0.05, 0.19, 0.95],
];
function furMaterial(ghost = false) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.83,
    transparent: ghost,
    opacity: ghost ? 0.49 : 1,
    depthWrite: !ghost,
  });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 aHit; varying vec3 vHit;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHit=aHit;');
    const coats = TIER_COATS.map((c, i) => `if(vHit.z>${i + 0.5})coat=vec4(${c.map(v => v.toFixed(3))});`)
      .reverse().join('else ');
    shader.fragmentShader =
      'varying vec3 vHit;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        float lum=dot(diffuseColor.rgb,vec3(.28,.58,.14));
        vec4 coat=vec4(0.);
        ${coats}
        diffuseColor.rgb=mix(diffuseColor.rgb,coat.rgb*(.42+.9*lum),coat.a);
        lum=dot(diffuseColor.rgb,vec3(.28,.58,.14));
        if(vHit.y>8.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.5,.1)*(.45+lum*1.3),.5);
        else if(vHit.y>7.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.66,1.)*(.55+lum),.82);
        else if(vHit.y>6.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.2,.12)*(.62+lum),.52);
        else if(vHit.y>5.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.14)*(.55+lum),.6);
        else if(vHit.y>4.5) diffuseColor.rgb=vec3(.12,.074,.068);
        else if(vHit.y>3.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*vec3(.94,.89,1.03),.89);
        else if(vHit.y>2.5) diffuseColor.rgb*=vec3(.54,.73,.96);
        else if(vHit.y>1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.60,.08)*(.45+lum),.58);
        else if(vHit.y>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.78,1.)*(.62+lum),.76);`,
        )
        .replace(
          '#include <opaque_fragment>',
          // 그림자 (coat 6): a violet rim light, so the near-black body keeps its outline on the dark road.
          'outgoingLight=mix(outgoingLight,vec3(1.85,1.79,1.64),vHit.x);\n' +
            'if(vHit.z>5.5){float rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.8);outgoingLight+=vec3(.4,.15,.7)*rim*.7;}\n#include <opaque_fragment>',
        );
  };
  return m;
}
// 3.3.0 박쥐: the wing beat swaps two models, up and down, five times a second, each body on a beat of its own (by id); the other animals have one pose.
const BEAT = 5;
function variant(e, t = 0) {
  if (e.hidden && !e.dusty) return 'mound';
  if (e.type === 'bat') return Math.floor(t * BEAT * 2 + e.id * 0.37) & 1 ? 'bat_down' : 'bat';
  if (e.flying && e.type === 'glider') return 'glider_spread';
  if (e.rolling && e.type === 'hedgehog') return 'hedgehog_ball';
  if (e.type === 'snail' && (e.armor === 0 || e.hp / e.maxHp < 0.5)) return 'snail_cracked';
  // 4.0.0 풍차 언덕: a 거북 in its shell draws the dome alone (a flipped one is its whole body on its back: the belly pose).
  if (e.shelled && e.type === 'turtle') return 'turtle_shell';
  return e.type;
}
// The ant and the soldier ant (v3.1.6) march shoulder to shoulder: their own lanes, hop and pace, and a smaller art scale.
const antLike = type => type === 'ant' || type === 'soldierAnt';
// 3.5.0: the 쇠똥구리 and the 청개구리 a little smaller than the 1.6 of the other ground animals (the beetle's snowball makes it wide).
function artScale(type, boss) {
  return boss ? 1.15 : type === 'ant' ? 1.27 : type === 'soldierAnt' ? 1.2 : type === 'bat' ? 1.25 : type === 'dungBeetle' || type === 'treeFrog' ? 1.5 : 1.6;
}
// ---- 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): the guests' poses and what they carry (view/guest-looks.js) ----
// 쇠똥구리: the snowball's radius over the body's own (bodyRadius) at no ball and at a full one (ENEMIES.dungBeetle.ability.max): it never grows past
// 1.4 bodies, so a big ball on a crowded trunk still lets its neighbours show. The ball model (art snowball) is a sphere of radius .5 standing on
// the origin: BALL_DROP moves its centre onto the origin, so it spins about its own centre and not about its foot.
const BALL = { min: 0.55, grow: 0.85, full: ENEMIES.dungBeetle.ability.max }, BALL_DROP = new THREE.Matrix4().makeTranslation(0, -0.5, 0);
// 청개구리: where its throat sac sits on the frog model (its centre, model units) and how big it is (the sac model is one unit across); deflated
// (no tower has painted it yet) it is DEFLATED of that; a new colour pops it from nothing past full and back over SAC_POP s. 3.5.0 review: at 0.2 the
// sac was 4-5 CSS px on a 390 px phone and the colour, the whole rule, did not read: it is 0.3 now, and a painted frog stands on a ring of its colour
// (RING: radius over the body's size, with a dark rim so the pale families show on the dirt; the effects' shared ring decals, no new layer).
const SAC_AT = { y: 0.17, z: 0.31, size: 0.3 }, DEFLATED = 0.6, SAC_POP = 0.25, RING = { r: 0.35, by: 0.55, rim: 0x2a1d14 };
// 오소리: at most this many digging badgers a frame throw dirt and draw the tunnel line, of DIG_MARKS dashes toward the barn door; 고라니: the snow
// plumes of the running deer, at most PLUMES a frame (full, phone; none on the crowded rung).
const DIGGERS = 4, DIG_MARKS = 10, PLUMES = [12, 6];
// 3.3.0 산토끼: where a hare is in its leap cycle (the sim's own phase, sim/enemies.js moveEnemies): `u` 0..1 through the air of a leap, or the share
// 0..1 of the crouch before the next one when it stands (`crouch` true).
function leapOf(e, out) {
  const a = ENEMIES.hare.ability, phase = (e.spawnT + (e.id * 0.61803398875 % 1) * a.interval) % a.interval;
  out.crouch = phase >= a.air;
  out.u = out.crouch ? (phase - a.air) / (a.interval - a.air) : phase / a.air;
  return out;
}
const leap = { u: 0, crouch: false };
// v3.1.6 갑옷 변종: where the shared helmet-and-plates accessory sits on each species' head, in model units before the body scale:
// height of the cap's base, how far forward, and its size. A rolling hedgehog wears it on top of the ball.
const PLATE_FIT = {
  mouse: { y: 0.74, z: 0.15, s: 0.95 }, weasel: { y: 0.76, z: 0.3, s: 0.8 }, raccoon: { y: 0.9, z: 0.17, s: 1.05 },
  hedgehog: { y: 0.43, z: 0.28, s: 0.68 }, hedgehog_ball: { y: 0.78, z: -0.07, s: 0.85 },
};
// A stable lane for each ant at both life and death. Successive ids sample
// separate sides of the path even when several spawn on the same sim tick.
// 6.0.0 a flock has width: each bird of a new run keeps a place to the side of its road's line (picture only), so a file of crows is a flock and not one bird.
const FLASH_GAP = 0.4, FLOCK = 2.6;
const flockLane = e => e.flying && !e.boss && !e.elite ? Math.min(1, e.d / 4) * ((e.id * 0.61803398875 % 1) - 0.5) * FLOCK : 0;
function antLane(id) {
  return ((id * 0.61803398875 % 1) - 0.5) * 1.72;
}
// v2.2: past a junction the animals of merged roads walk one stretch (the sim has no crowding), so two that arrive
// together would stand in one spot. Each spreads to a stable side of the road by its id, easing out over the first
// MERGE_EASE m past the junction. Ants keep their own lanes; bosses and flyers keep to the middle.
const MERGE_EASE = 1.5;
function mergeLane(e, ends) {
  if (!e || e.boss || e.flying || antLike(e.type)) return 0;
  const k = (e.d - (ends.get(e.pathId) ?? Infinity)) / MERGE_EASE;
  return k > 0 ? Math.min(1, k) * ((e.id * 0.7548776662 % 1) - 0.5) * 0.9 : 0;
}
// 3.7.0 제비: how far 0..1 a swallow is through the warning before its dip (1 in the dip itself), by the sim's own phase (sim/enemies.js
// moveEnemies), and its height 0..1 between the road (GROUNDED.y) and flight while it dips (-1 at flight height: drawn as a flyer).
const DIP = ENEMIES.swallow.ability.dip;
function dipWarnOf(e) {
  if (e.dipped === true) return 1;
  const u = (e.spawnT + (e.id * 0.37) % DIP.every) % DIP.every;
  return Math.max(0, Math.min(1, (u - (DIP.every - DIP.time - DIP.warn)) / DIP.warn));
}
const dipLift = e => e.y < FLIGHT.height - 0.01 ? Math.max(0, Math.min(1, (e.y - GROUNDED.y) / (FLIGHT.height - GROUNDED.y))) : -1;
function flyingHeight(y, id, t) {
  return Math.max(2.2, y) + 0.105 * Math.sin(t * 6 + id);
}
// v2.1 tier trait cues: the regen plus (with a dark rim: a pale green plus alone vanished on the grass at
// phone size), the shield bubble (pale against the black tier's dark coat) and the angry heat and steam.
const HEAL_TINT = 0x86f593, HEAL_RIM = 0x174f24, HEAL_GLOW = 0x1f8a3a, SHIELD_TINT = 0xdcebff, ANGRY_GLOW = 0xb3200c,
  STEAM = 0xffffff;
// Whether a boss kill in this state ends with the bear seated: the story's last stage only (its victory scene). Stage
// 8's bear (the story goes on to stage 20) and any endless bear die like every other boss.
export function bearSits(s) {
  return s.mode !== 'endless' && isFinal(s.chapter);
}
const quarterTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
// v2.1 leaf trap pop: a popped animal hops this long (seconds, view only).
const HOP_TIME = 0.45, TUMBLE = 0.6;
// 3.6.0 손맛 한 방: a held fall (kill's `held`) stands at most this many seconds before it falls on its own (its fall was lost with the log's playback).
export const HELD_MAX = 1.5;
// 3.8.0 봄숲: a gear stage's finale (data/bars.js leavesGear: act 1's 수달 대장) does not fall. It sits up at once (`sit` s), six acorns arc to it
// from the barn from `acorns` s, one every `gap` s (fx.zip, view only: no money moves), it dives off at `dive` s with the retreat splash and sinks
// for `sink` s, and the boots it leaves stand on its spot, bobbing, until the stage changes ((c) flies them to the hero at the clear: bootsAt).
// 3.9.0 솔숲: a flyer's exit (act 2's 독수리 대장) hovers for its acorns, then beats up `rise` m over `climb` s in a burst of feathers, and its
// 깃털 어깨받이 drops to the ground under it (`pickup`: the model the gear leaves, by the stage row's gear). 3.9.0 꽃밭: the stage-12 꽃사마귀
// 여왕 takes its acorns the same way and ducks into the flowers in a burst of petals (`petal`), leaving the 꽃 바구니.
export const EXIT = Object.freeze({ acorns: 0.6, count: 6, gap: 0.09, dive: 1.2, sink: 0.4, water: 0x8fd4f2, boots: 1.5, climb: 0.9, rise: 9,
  feathers: 0xf4f1ea, petal: 0xff9fcf, pickup: Object.freeze({ boots: 'bootsPickup', feather: 'featherPickup', basket: 'basketPickup', pinwheel: 'pinwheelPickup' }) });
// 6.0.0 a leader's fall in a new run, seconds of game time (the slow beat of a leader's death plays over its first part): it totters, topples, lies.
export const GRAND = Object.freeze({ totter: 0.26, topple: 0.3, lie: 0.26 });
const flyer = type => ENEMIES[type]?.traits?.includes('flying') === true;
export class Enemies {
  constructor(scene, assets, batches, terrain, fx, camera, feel) {
    this.assets = assets;
    this.batches = batches;
    this.terrain = terrain;
    this.fx = fx;
    this.camera = camera;
    this.feel = feel;
    this.layers = new Layers(scene);
    this.fur = this.layers.own(furMaterial());
    this.ghost = this.layers.own(furMaterial(true));
    const gold = this.layers.own(
      new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.28, roughness: 0.46 }),
    );
    this.crowns = this.layers.layer('crowns', assets.geometry('makeCrownGeometry'), gold, 32);
    // v3.1.6: one shared layer for every armoured body's helmet and plates (one draw call while any is on the field).
    this.plates = this.layers.layer('plates', assets.geometry('makePlateGeometry'), gold, 64);
    this.runners = new LeakRunners(this, gold);
    // v3.1.8: set by view/index.js (the DisableMarks that draws an affix's aura and a wanted elite's ring).
    this.marks = null;
    // 3.2.0: set by view/index.js (the AwakenFx that knows which bodies stand in an ember patch: `fire.burning(e)`).
    this.fire = null;
    this.shredded = 0;
    this.grounded = 0;
    // 3.4.0: set by view/index.js while an awakened seednet (끈끈 홀씨) stands on the field.
    this.stickySeed = false;
    this.bars = this.layers.layer(
      'bars',
      this.layers.own(new THREE.PlaneGeometry(1, 1)),
      this.layers.own(new THREE.MeshBasicMaterial()),
      640,
    );
    this.bars.mesh.renderOrder = 3;
    this.barCells = new Uint32Array(1024).fill(0xffffffff);
    this.byId = new Map();
    this.last = new Map();
    this.bosses = new Map();
    this.dead = [];
    this.free = [];
    this.params = {};
    // 3.8.0 the gear stage's finale type whose kill is an exit (view/index.js sets it from the stage's row), and the boots it left (EXIT).
    // 3.9.0: `gear`, the stage row's gear (EXIT.pickup picks the model it leaves).
    this.exit = this.gear = null;
    this.boots = { live: false, x: 0, y: 0, z: 0, age: 0, model: 'bootsPickup' };
    this.knownBosses = new Set();
    this.clock = 0;
    this.hitClock = 0;
    this.hits = new Map();
    // v1.2 controller feedback. Routes give the distance left to the barn for the rush "!".
    this.routes = null;
    this.ownEnds = new Map();
    this.open = [];
    this.pools = [];
    this.staggered = new Map();
    this.sticky = new Map();
    // 6.0.0 leaders sitting dazed: until when, and since when (view clock).
    this.stumbles = new Map();
    this.stumbled = new Map();
    this.tick = 0;
    this.shells = new Map();
    this.hops = new Map();
    this.tumbles = new Map();
    // 3.6.0 손맛 한 방: a body the thrown log's burst or its roll pushed back while the log is still in the air is drawn this many metres ahead along its
    // way, where it stood, until its push plays (view/hand-feel.js; the view deletes it).
    this.pushed = new Map();
    // 6.0.0 길막, 문 앞 3초 (view/hands.js): how many metres ahead along its way a body that shoves or gnaws is drawn now.
    this.shove = new Map();
    // 3.3.0 스컹크: when each skunk last sprayed (view clock); it stands on its front paws for a moment.
    this.sprays = new Map();
    // 3.5.0 청개구리: each frog's sac, { family, at }: the colour it wears and when it last changed (the pop), made when the frog is first drawn.
    this.sacs = new Map();
    // 6.0.0 the small animals of a new run spread over the road (view/crowd-lanes.js): `marching` while such a run is on, the scratch answers of
    // where one is drawn and how one is thrown, and what the view tells just before a fall (the blast that made it) and hears at its pop.
    this.marching = false;
    this.at = { x: 0, z: 0, yaw: 0 };
    this.seen = { x: 0, z: 0, yaw: 0 };
    this.thrown = { dx: 0, dz: 0, high: 0, time: 0, wait: 0 };
    this.blow = null;
    this.onPop = this.onThud = this.onBurst = null;
    this.frame = new THREE.Matrix4();
    this.sacLocal = new THREE.Matrix4();
    this.diggers = 0;
    this.plumes = 0;
    this.stamps = new WeakMap();
    this.indexFrame = 0;
    this.frustum = new THREE.Frustum();
    this.matrix = new THREE.Matrix4();
    this.sphere = new THREE.Sphere();
    // Turns the flat ground-decal quad to face the camera (the shield bubble); the camera's right axis.
    this.facing = new THREE.Quaternion();
    this.toCamera = new THREE.Vector3();
    this.right = new THREE.Vector3();
    this.up = new THREE.Vector3();
  }
  reset() {
    this.runners.clear();
    for (const rec of this.bosses.values()) this.batches.remove(rec);
    for (const d of this.dead) {
      this.batches.remove(d.rig);
      this.batches.remove(d.basket);
      d.rig = d.basket = null;
      this.free.push(d);
    }
    this.dead.length = 0;
    this.boots.live = false;
    this.bosses.clear();
    this.knownBosses.clear();
    this.last.clear();
    this.hits.clear();
    this.staggered.clear();
    this.sticky.clear();
    this.stumbles.clear();
    this.stumbled.clear();
    this.blow = null;
    this.hitClock = 0;
    this.byId.clear();
    this.layers.clear();
    this.shells.clear();
    this.hops.clear();
    this.tumbles.clear();
    this.pushed.clear();
    this.shove.clear();
    this.sprays.clear();
    this.sacs.clear();
    this.clock = 0;
    this.tick = 0;
  }
  index(s) {
    const frame = ++this.indexFrame;
    if (this.last.size) this.last.clear();
    for (const e of s.enemies) {
      this.byId.set(e.id, e);
      this.stamps.set(e, frame);
    }
    for (const e of this.byId.values())
      if (this.stamps.get(e) !== frame) {
        this.byId.delete(e.id);
        this.last.set(e.id, e);
      }
    const known = this.knownBosses;
    if (known.size !== s.bosses.length || s.bosses.some(b => !known.has(b.id))) {
      known.clear();
      for (const b of s.bosses) known.add(b.id);
    }
  }
  find(id) {
    return this.byId.get(id) ?? this.last.get(id);
  }
  // 6.0.0 where body e is drawn (its lane, without the shove of a hit): { x, z, yaw }, one shared answer. Every other animal stands where the sim has it.
  shown(e) {
    const at = this.seen;
    if (this.marching && marchOf(e)) return marchAt(e, this.routes?.get(e.pathId), at);
    at.x = e.x; at.z = e.z; at.yaw = e.yaw;
    return at;
  }
  // The same for a place the sim names without saying whose it is (a spark's arc): the nearest small body's own offset, or null.
  nearest(x, z) {
    if (!this.marching) return null;
    let best = null, d = 0.36;
    for (const map of [this.byId, this.last]) for (const e of map.values()) {
      if (!marchOf(e)) continue;
      const dd = (e.x - x) ** 2 + (e.z - z) ** 2;
      if (dd < d) { d = dd; best = e; }
    }
    return best && this.shown(best);
  }
  // How big a small animal is drawn: in a new run its own size, smaller than the old one so a horde shows its faces.
  art(type, boss, id, mass = false) {
    const march = this.marching && !boss ? marchOf({ type, mass }) : undefined;
    return march ? march.art * sizeOf(type, id) : artScale(type, boss);
  }
  hit(id) {
    // (6.0.0: one flash a body every 0.4 s, or a crowd under twenty towers is a white flicker nobody can look at.)
    if (this.marching && this.hitClock - (this.hits.get(id) ?? -9) < FLASH_GAP) return;
    this.hits.set(id, this.hitClock);
  }
  // v2.1: a leaf trap popped under these animals. View-only: the hop plays even when control recovery (D3)
  // blocks the sim's toss.
  hop(ids) {
    for (const id of ids ?? []) this.hops.set(id, this.clock);
  }
  // How far into its hop an animal is, 0..1 (null when it is not hopping).
  // 6.0.0 they come tumbling out of a burst ball of dust (view/dust.js): a hop each, thrown wide across the road and back into their lanes over TUMBLE s.
  tumble(ids) {
    if (!(this.feel.motion > 0.6)) return;
    this.hop(ids);
    for (const id of ids) this.tumbles.set(id, this.clock);
  }
  tumbled(id) {
    const start = this.tumbles.get(id);
    if (start === undefined) return 1;
    const u = (this.clock - start) / (TUMBLE * (0.75 + 0.5 * (id * 0.618034 % 1)));
    if (!(u < 1)) { this.tumbles.delete(id); return 1; }
    return 0.62 + 0.38 * u + 1.1 * Math.sin(Math.PI * u ** 0.6);
  }
  hopPhase(id) {
    const start = this.hops.get(id);
    if (start === undefined) return null;
    const f = (this.clock - start) / HOP_TIME;
    if (f >= 1 || f < 0) { this.hops.delete(id); return null; }
    return f;
  }
  // Does body `e` stand in an ember patch this frame? (`fire` is the AwakenFx, not its stamp map.)
  burning(e) {
    return this.fire !== null && this.fire.burning(e);
  }
  // A flipped animal (e.bare) shows a pale ring underfoot while its armour does not count.
  bareMark(e, x, z, ground) {
    if (e.bare > 0) this.fx.mark(x, ground + 0.04, z, 0.3 + 0.5 * e.size, 0x9fd3ff, 0.5, 0.8);
  }
  // 3.2.0 방어↓: a persistent cue over a body whose armour is reduced, for as long as it lasts: one to three orange chevrons (a V pointing
  // down, billboards of the shared confetti layer with a dark rim: no mesh and no state per body), by how much of the armour is off.
  // At most SHRED_BODIES a frame (fewer on the phone rungs): the first bodies in the list that are in view get one.
  shredMark(e, x, y, z, scale, t) {
    const level = shredLevel(armourCut(e));
    if (!level) return;
    const fx = this.fx, cap = SHRED_BODIES[fx.crowded ? 2 : fx.economy ? 1 : 0];
    if (this.shredded >= cap) return;
    this.shredded++;
    const R = this.right, back = this.toCamera, bob = 0.035 * Math.sin(t * 5 + e.id), size = 0.2 * Math.max(0.85, scale);
    for (let i = 0; i < level; i++) {
      const lift = y + 0.1 + bob + i * 0.115 * Math.max(0.85, scale);
      for (let rim = 1; rim >= 0; rim--) {
        const grow = rim ? 1.5 : 1, d = rim ? -0.05 : 0;
        for (let side = -1; side <= 1; side += 2) {
          pose.quaternion.copy(this.camera.quaternion).multiply(SIDE_ROLL[(side + 1) >> 1]);
          // The two arms meet at the bottom: each is centred half an arm out from the point, up and to its side.
          const half = size * 0.5 * TILT_COS, out = size * 0.5 * TILT_SIN * side;
          pose.position.set(x + R.x * out + back.x * d, lift + half + back.y * d, z + R.z * out + back.z * d);
          pose.scale.set(size * grow, size * 0.3 * grow, size * 0.1);
          pose.updateMatrix();
          fx.pieces.confetti.add(pose.matrix, rim ? SHRED_RIM : SHRED_TINT);
        }
      }
    }
  }
  // 3.4.0 홀씨 그물: a bird the seeds brought down wears four white seed dots stuck on its body and a round drop shadow under it (the
  // effects' own drop layer and one mark: no state per body); an awakened seednet (끈끈 홀씨, this.stickySeed, set by the view) adds an
  // amber glow. At most GROUND_BODIES a frame.
  groundedMark(e, x, y, z, ground, height, scale, t) {
    const fx = this.fx, cap = GROUND_BODIES[fx.crowded ? 2 : fx.economy ? 1 : 0];
    if (this.grounded >= cap) return;
    this.grounded++;
    fx.mark(x, ground + 0.045, z, 0.32 + 0.35 * e.size, 0x2b2a22, 0.42, 0);
    // A ring of white fluff on the road round it: the seeds that hold it down (it reads from far off, where the dots do not).
    fx.mark(x, ground + 0.05, z, 0.5 + 0.4 * e.size, 0xfffaf1, 0.75, 0.72);
    const r = 0.5 * height, d = 0.085 * Math.max(0.8, scale);
    for (let i = 0; i < GROUND_SEEDS.length; i++) {
      const [sx, sy, sz] = GROUND_SEEDS[i], bob = 0.02 * Math.sin(t * 4 + e.id + i);
      fx.pieces.drop.add(place(x + sx * r, y + sy * height + bob, z + sz * r, d, d, d), 0xfffaf1);
    }
    if (this.stickySeed) fx.glow(x, y + 0.5 * height, z, 0.55 + 0.4 * e.size, 0xffb43a, 0.5 * fx.feel.flash);
  }
  // ---- 3.5.0 다섯 손님: what a guest carries, drawn right after its body (one shared layer each for the ball and the sac; the rest are the
  // effects' own pools and decals: no mesh and no state per body but the frog's sac record) ----
  // 쇠똥구리: the snowball ahead of it (where its raised hind legs push), as big as the share of its health the ball still holds (e.ball, sim/
  // guests.js), rolled forward by the metres walked. It flashes with the body (the ball takes the hit first: the white ❄ number says so).
  snowball(e, x, ground, z, scale, bodyR, flash) {
    const R = bodyR * scale * (BALL.min + BALL.grow * Math.min(1, e.ball / BALL.full)), ahead = bodyR * scale + R;
    const bx = x + Math.sin(e.yaw) * ahead, bz = z + Math.cos(e.yaw) * ahead;
    this.body(this.model('snowball'), place(bx, ground + R, bz, 2 * R, 2 * R, 2 * R, e.yaw, e.d / R).multiply(BALL_DROP), flash);
    this.fx.mark(bx, ground + 0.036, bz, R * 1.05, 0x33213c, 0.45, 0);
  }
  // 청개구리: the throat sac under its chin, in the colour of the tower family it wears (pale and deflated before the first tower hit). A new colour
  // pops the sac from nothing past full and back, with four drops of the old colour. `this.frame` is the body's pose of this frame.
  sac(e, x, y, z, scale, flash, ground) {
    if (e.tint != null) {
      const r = (RING.r + RING.by * e.size) * Math.max(0.85, scale / 1.5);
      this.fx.mark(x, ground + 0.038, z, r * 1.12, RING.rim, 0.42, 0.7);
      this.fx.mark(x, ground + 0.042, z, r, sacColor(e.tint), 0.88, 0.6);
    }
    let rec = this.sacs.get(e.id);
    if (!rec) this.sacs.set(e.id, rec = { family: e.tint, at: -9 });
    else if (rec.family !== e.tint) {
      const s = Math.sin(e.yaw), c = Math.cos(e.yaw);
      this.fx.burst('drop', x + s * SAC_AT.z * scale, y + SAC_AT.y * scale, z + c * SAC_AT.z * scale, 4, sacColor(rec.family), 1.2);
      rec.family = e.tint;
      rec.at = this.clock;
    }
    const age = this.clock - rec.at, u = age / SAC_POP;
    const pop = u >= 1 || u < 0 ? 1 : u < 0.5 ? 1.15 * u / 0.5 : 1.15 - 0.15 * (u - 0.5) / 0.5;
    const k = SAC_AT.size * pop * (e.tint == null ? DEFLATED : 1);
    if (k <= 0.001) return;
    this.sacLocal.makeScale(k, k, k).setPosition(0, SAC_AT.y - 0.5 * k, SAC_AT.z);
    const layer = this.model('frogSac'), i = layer.add(this.frame.multiply(this.sacLocal), sacColor(e.tint));
    layer.mesh.geometry.attributes.aHit.setXYZ(i, flash, 0, 0);
  }
  // 고라니: running free it kicks up a plume of snow behind its hooves (about every 0.2 s, PLUMES a frame at most, through the particle room);
  // winded it stops, and a small pale puff of breath leaves its muzzle every half second instead.
  breath(e, x, y, z, ground, scale, tick) {
    const fx = this.fx, s = Math.sin(e.yaw), c = Math.cos(e.yaw);
    if (e.winded === true) {
      if ((tick + e.id) % 7 !== 0) return;
      fx.particle('smoke', x + s * 0.55 * scale, y + 0.82 * scale, z + c * 0.55 * scale, s * 0.5, 0.25, c * 0.5, 0xd6ecff,
        0.1 + 0.03 * scale, 0.5, -0.3);
      return;
    }
    if (fx.crowded || this.plumes >= PLUMES[fx.economy ? 1 : 0] || (tick + e.id) % (fx.economy ? 5 : 3) !== 0) return;
    this.plumes++;
    fx.particle('smoke', x - s * 0.4 * scale, ground + 0.12, z - c * 0.4 * scale, -s * 0.7, 0.45, -c * 0.7, SNOW, 0.18 + 0.05 * scale, 0.55, -0.4);
  }
  // 오소리 at its dig spot: dirt flying from its paws (about every 0.25 s), a ring round it that fills as the dig does (e.dig, 0..1), and the
  // tunnel: a dashed line of dirt from it straight toward the barn door of its road, as long as the dig is done. DIGGERS badgers a frame at most.
  digging(e, x, z, ground, scale, emit, tick) {
    if (this.diggers >= DIGGERS) return;
    this.diggers++;
    const fx = this.fx, s = Math.sin(e.yaw), c = Math.cos(e.yaw), dig = Math.max(0, Math.min(1, e.dig ?? 0));
    if (emit && (tick + e.id) % (fx.crowded ? 6 : 3) === 0)
      fx.burst('leaf', x + s * 0.45 * scale, ground + 0.15, z + c * 0.45 * scale, fx.crowded ? 1 : 3, SOIL, 1.3);
    fx.mark(x, ground + 0.05, z, 0.62 * scale, 0x2e1d12, 0.35, 0.82);
    fx.mark(x, ground + 0.052, z, 0.62 * scale, 0xffc65d, 0.9, 0.82, dig);
    const door = this.routes?.get(e.pathId)?.points.at(-1);
    if (!door) return;
    const dx = door[0] - x, dz = door[1] - z, shown = Math.ceil(dig * DIG_MARKS - 1e-6);
    for (let i = 1; i <= shown; i++) {
      const k = i / DIG_MARKS, px = x + dx * k, pz = z + dz * k, head = i === shown;
      // Hard-edged dots (a near-zero inner radius: the decal's soft fill fades a small disc away), the newest one bigger.
      fx.mark(px, this.terrain.height(px, pz) + 0.045, pz, head ? 0.4 : 0.25, SOIL, head ? 0.95 : 0.8, 0.0005);
    }
  }
  // A hero hit slows and dazes its target (§20.15); the sim flag wins when it exists.
  stagger(id, time = FEEL.staggerTime) {
    this.staggered.set(id, this.clock + time);
  }
  dazed(e) {
    // (6.0.0 a leader's broken quarter, `staggerT`, is a daze of its own; the leader's throw still dizzies one that is not in it.)
    if (e.staggerT > 0) return true;
    const own = e.stagger ?? e.dazed;
    if (typeof own === 'number') return own > 0;
    if (typeof own === 'boolean') return own;
    const until = this.staggered.get(e.id);
    return until !== undefined && until > this.clock;
  }
  // Amber while honey holds an enemy: the sim's own timer if it reports one, else being in a pool.
  honeyed(e) {
    if (e.trick === 'perch') return false;   // (wild: in the tree, over the honey)
    const own = e.honey ?? e.honeyT ?? e.sticky;
    if (typeof own === 'number') return own > 0;
    if (typeof own === 'boolean') return own;
    for (const p of this.pools)
      if (p.age < p.life && (e.x - p.x) ** 2 + (e.z - p.z) ** 2 <= (p.r + (e.size ?? 0.5)) ** 2) {
        this.sticky.set(e.id, this.clock + FEEL.honeyLinger);
        return true;
      }
    const until = this.sticky.get(e.id);
    return until !== undefined && until > this.clock;
  }
  remaining(e) {
    const route = this.routes?.get(e.pathId);
    return route ? route.length - (e.d ?? 0) : Infinity;
  }
  // A small red "!" drawn from the shared particle layers (no extra draw call, no text).
  warn(x, y, z, t, id) {
    const bob = 0.05 * Math.sin(t * 9 + id);
    const pieces = this.fx.pieces;
    pieces.confetti.add(place(x, y + 0.27 + bob, z, 0.075, 0.25, 0.075), 0xff3324);
    pieces.drop.add(place(x, y + 0.075 + bob, z, 0.052, 0.052, 0.052), 0xff3324);
    this.fx.glow(x, y + 0.2 + bob, z, 0.36, 0xff4a2e, 0.8 * this.feel.flash + 0.2);
  }
  // v2.1 regen (보랏빛): a green plus rises above a healing animal every half second. It is drawn from the
  // shared confetti and glow layers and placed by the clock, so it costs five instances and no state.
  plus(x, y, z, id, scale) {
    const beat = this.clock * 2 + id * 0.37, cycle = Math.floor(beat), k = beat - cycle;
    const size = (0.34 + 0.1 * scale) * Math.min(1, k * 6, (1 - k) * 2.5);
    const drift = 0.2 * scale * Math.sin(cycle * 12.9898 + id);
    const R = this.right, back = this.toCamera;
    const px = x + drift * R.x, py = y + 0.1 + 0.6 * k, pz = z + drift * R.z;
    this.fx.glow(px, py, pz, size * 1.5, HEAL_GLOW, 1);
    pose.quaternion.copy(this.camera.quaternion);
    // The rim: the same plus a little larger, just behind the bright one.
    for (let i = 0; i < 2; i++) {
      const grow = i ? 1 : 1.3, pad = i ? 0 : 0.12 * size, rim = i ? HEAL_TINT : HEAL_RIM, d = i ? 0 : -0.06;
      pose.position.set(px + back.x * d, py + back.y * d, pz + back.z * d);
      pose.scale.set(size * grow, size * 0.34 + 2 * pad, size * 0.2);
      pose.updateMatrix();
      this.fx.pieces.confetti.add(pose.matrix, rim);
      pose.scale.set(size * 0.34 + 2 * pad, size * grow, size * 0.2);
      pose.updateMatrix();
      this.fx.pieces.confetti.add(pose.matrix, rim);
    }
  }
  // v2.1 shield (검은): a pale bubble facing the camera until the first hit breaks it (two decals).
  bubble(x, y, z, r, id, t) {
    const rings = this.fx.ringLayer;
    const shimmer = 0.5 + 0.5 * Math.sin(t * 4.2 + id * 1.9);
    // Slightly toward the camera so the film lies over the body, not through it.
    pose.position.set(x, y, z).addScaledVector(this.toCamera, r * 0.55);
    pose.quaternion.copy(this.facing);
    pose.scale.set(r, 1, r);
    pose.updateMatrix();
    // add() may grow the layer into a new mesh: read the attribute after it.
    let i = rings.add(pose.matrix, SHIELD_TINT);
    rings.mesh.geometry.attributes.aMark.setXYZ(i, 0.001, 1, 0.08 + 0.06 * shimmer);
    i = rings.add(pose.matrix, SHIELD_TINT);
    rings.mesh.geometry.attributes.aMark.setXYZ(i, 0.86, 1, 0.66 + 0.3 * shimmer);
    // A glint that slides round the rim (in the camera's plane, like the film).
    const c = 0.93 * r * Math.cos(t * 2.4 + id), n = 0.93 * r * Math.sin(t * 2.4 + id), R = this.right, U = this.up;
    this.fx.facingStar(pose.position.x + c * R.x + n * U.x, pose.position.y + c * R.y + n * U.y,
      pose.position.z + c * R.z + n * U.z, 0.07 + 0.04 * shimmer, 0xffffff);
  }
  headHeight(e) {
    if (!e) return 1;
    const type = e.enemy ?? e.type;
    if (e.boss) return (ENEMIES[type]?.size ?? 1.4) * 2 * artScale(type, true);
    const shape = this.model(e.type === type ? variant(e) : type);
    return shape.height * this.art(type, false, e.id, e.mass) * (e.elite ? 1.35 : 1);
  }
  model(type, ghost = false) {
    const key = ghost ? 'moleGhost' : type;
    let layer = this.layers.map.get(key);
    if (!layer) {
      const art = this.assets.geometry('makeEnemyGeometry', type);
      layer = this.layers.layer(key, art.geometry, ghost ? this.ghost : this.fur, ghost ? 32 : 128, hitAttributes);
      layer.height = art.height;
      layer.radius = art.size;
    }
    return layer;
  }
  // tier: the animal's colour tier (v2.1), recoloured in the fur shader (TIER_COATS).
  body(layer, matrix, flash = 0, tint = 0, tier = 0, shade = 0xffffff) {
    const i = layer.add(matrix, shade),
      attr = layer.mesh.geometry.attributes;
    attr.aHit.setXYZ(i, flash, tint, tier);
  }
  // Champions (crowned elites) get a thicker, gold-framed bar (§20.6).
  // 6.0.0 a packed crowd's bars lay over each other until they hid the animals: an ordinary body's bar is drawn only when no other one was drawn in its
  // half-metre this frame (a stamp per hashed cell, so nothing is cleared or allocated).
  // (`cells` a metre: a crowd of small ones shows fewer still, about one a metre and a half: their faces are what is looked at.)
  bar(x, y, z, width, hp, champion = false, cells = 1.7) {
    if (!champion) {
      const cell = (Math.floor(x * cells) * 73 + Math.floor(z * cells) * 149) & 1023;
      if (this.barCells[cell] === this.indexFrame) return;
      this.barCells[cell] = this.indexFrame;
    }
    const tall = champion ? 0.25 : 0.145, inner = champion ? 0.17 : 0.088;
    if (champion) this.bars.add(billboard(this.camera,x,y,z-.006,width+.07,tall+.07,1),0xffcf4a);
    this.bars.add(billboard(this.camera,x,y,z,width,tall,1),champion ? 0x3c1f26 : 0x503a40);
    const w = (width - 0.038) * Math.min(1, Math.max(0.008, hp));
    this.bars.add(billboard(this.camera,x+(w-width+.038)/2,y+.004,z+.008,w,inner,1),
      hp < 0.28 ? 0xff755b : champion ? 0xff9c3a : 0xffc65d);
  }
  // v3.1.6 갑옷 변종: the shared helmet-and-plates instance on the head of an armoured body.
  plate(e, type, x, base, z, scale, walk, yaw = e.yaw) {
    const fit = PLATE_FIT[type] ?? PLATE_FIT[e.type];
    if (!fit) return;
    const k = scale * fit.s;
    this.plates.add(place(x + Math.sin(yaw) * fit.z * scale, base + fit.y * scale, z + Math.cos(yaw) * fit.z * scale, k, k, k,
      yaw, 0, walk * 0.06));
  }
  boss(e, dt, t, ground, hp, hitAge, x, z) {
    let rec = this.bosses.get(e.id);
    if (!rec) {
      rec = this.batches.attach(this.assets.rig('makeBoss', e.type), 'boss/' + e.type);
      this.bosses.set(e.id, rec);
      rec.baseY = e.hidden ? -1.6 : 0;
    }
    const rig = rec.rig,
      root = rig.root;
    rec.baseY += ((e.hidden ? (e.revealed ? -0.88 : -3.1) : 0) - rec.baseY) * (1 - Math.exp(-dt * 13));
    root.visible = !e.hidden || e.revealed || rec.baseY > -2.6;
    root.position.set(x, e.y * Math.min(1,e.spawnT/.45) + rec.baseY + ground, z);
    root.rotation.y = e.yaw;
    const k = Math.max(0, 1 - hitAge / FEEL.squashTime);
    // A leaf trap under a boss only makes it squash (bosses are not tossed).
    const hop = this.hopPhase(e.id), squash = hop === null ? 1 : 1 - 0.12 * Math.sin(Math.PI * hop);
    root.scale.set(1 + 0.08 * k, (1 - 0.12 * k) * squash, 1 + 0.08 * k).multiplyScalar(artScale(e.type, true));
    this.bareMark(e, x, z, ground);
    const p = this.params;
    p.speed = e.stunned || e.frozen ? 0 : (ENEMIES[e.type]?.speed ?? 1);
    // The owl's night hunt (e.high) is a pose of its own while it lasts.
    // 3.2.0: a leader in its last stand's run (hud.stand 2) runs in the charge pose for all six seconds, not only the 1.2 s its event shows.
    // 4.0.0 the 큰뿔 사슴: horns low through the warning and the run, on its side while it is down.
    // (wild: a word of its own rules, e.trick, comes first.)
    p.ability = e.trick ? e.trick : e.high ? 'hunt' : this.sprinting ? 'charge' : e.down ? 'down' : e.horns || e.charging ? 'charge' : e.ability;
    p.abilityT = e.abilityT;
    p.hpFrac = hp;
    // 6.0.0 휘청!: a quarter of its health broke (event bossStagger, `staggerT` while it lasts): it stumbles back, sits down and sways.
    const until = this.stumbles.get(e.id), down = e.staggerT > 0 || (until !== undefined && until > this.clock);
    rec.daze = (rec.daze ?? 0) + ((down ? 1 : 0) - (rec.daze ?? 0)) * (1 - Math.exp(-dt * (down ? 16 : 7)));
    if (rec.daze < 0.004) rec.daze = 0;
    p.daze = rec.daze;
    if (rec.daze) {
      if (!e.hidden) p.ability = '';
      p.speed = 0;
      // It reels round toward the camera (south), so its dizzy face is what is seen.
      const south = Math.atan2(-Math.sin(e.yaw), Math.cos(e.yaw));
      root.rotation.y = e.yaw + 0.8 * rec.daze * south;
      const since = this.clock - (this.stumbled.get(e.id) ?? -9), back = 0.5 * rec.daze;
      // It is knocked back a step with a hop, and a flyer drops to the road.
      root.position.x -= back * Math.sin(e.yaw);
      root.position.z -= back * Math.cos(e.yaw);
      root.position.y += 0.7 * Math.max(0, Math.sin(Math.PI * Math.min(1, since / 0.28))) - 0.8 * rec.daze * e.y;
      root.rotation.z = 0.1 * rec.daze * Math.sin(this.clock * 4.6);
    } else root.rotation.z = 0;
    p.flying = e.flying;
    p.hitT = hitAge;
    p.t = t;
    rig.update(dt, p);
    if (e.type === 'kingbeetle') {
      // HUD phase retains the number of broken shells even if a ladybug heals the boss.
      const shells = Math.max(this.shellPhase, this.shells.get(e.id) ?? 0);
      if (rig.parts.shell1) rig.parts.shell1.visible = shells < 1;
      if (rig.parts.shell2) rig.parts.shell2.visible = shells < 2;
      if (rig.parts.shell3) rig.parts.shell3.visible = shells < 3;
    }
    // Bosses show honey (amber) and the hero's stagger (dizzy stars) like any animal (§20.15–16).
    const sticky = this.honeyed(e);
    // v3.1.7 a frost fox's look-alike (e.decoy) is its twin in every way but one: once a second it blinks out for a moment and comes back
    // with a flash (the real fox never does). The blink runs on the view's own clock (real seconds, whatever the play speed), and a frame
    // drawn with dt 0 (paused, a still) shows the twin, so a pause never leaves one hidden.
    let shimmer = 0;
    if (e.decoy && dt > 0) {
      const blink = (this.hitClock + e.id * 0.37) % 1 - 0.14;
      if (blink < 0) root.visible = false;
      else if (blink < 0.25) shimmer = 0.55 * (1 - blink / 0.25);
    }
    const burning = this.burning(e);
    // (wild: a tiger under twenty towers was a white shape through its very tell: it keeps its stripes, and while it crouches and leaps nothing flashes.)
    const hurt = Math.max(0, 1 - hitAge / FEEL.flash) * (e.type !== 'tiger' ? 1 : e.trick === 'crouch' || e.trick === 'leap' ? 0 : 0.3);
    this.batches.sync(rec, sticky ? 0xffc56a : burning ? 0xffb066 : 0xffffff, Math.max(hurt, shimmer) * this.feel.flash);
    // 3.8.0 a diving 수달 대장 leaves no molehill: drops rise where it swims (view/zones.js drew the stretch before it went under).
    if (e.diving) { if (dt > 0 && Math.random() < 0.3) this.fx.burst('drop', x, ground + 0.1, z, 1, EXIT.water, 0.7); }
    else if (e.hidden) this.body(this.model('mound'), place(e.x, ground, e.z, 2.3, 1.4, 2.3, e.yaw));
    if (root.visible && (!e.hidden || e.revealed)) {
      const head = root.position.y + this.headHeight(e) + 0.25;
      if (e.shred > 0 || e.bare > 0) this.shredMark(e, x, head + 0.1, z, 1.6, t);
      if (rec.daze > 0.15) this.birds(root.position.x, head - 0.55 * rec.daze, root.position.z, e.size, rec.daze, t);
      else if (this.dazed(e))
        for (let i = 0; i < 4; i++) {
          const a = t * 5 + i * Math.PI / 2;
          this.fx.facingStar(x + 0.75 * Math.cos(a), head + 0.06 * Math.sin(a * 2), z + 0.75 * Math.sin(a), 0.12, 0xffe27a);
        }
      if (sticky && dt > 0 && Math.random() < 0.12) this.fx.burst('drop', x, ground + 0.15, z, 1, 0xf0a52a, 0.5);
    }
  }
  // 6.0.0 the stars that circle a dazed leader's head: five big ones on a tilted ring and the small sparks between them.
  birds(x, y, z, size, k, t) {
    const r = (0.62 + 0.3 * size) * k, s = 0.2 + 0.05 * size;
    for (let i = 0; i < 10; i++) {
      const a = t * 4.2 + i * Math.PI / 5, big = i % 2 === 0;
      this.fx.facingStar(x + r * Math.cos(a), y + 0.13 * Math.sin(a + 0.6) + 0.04 * Math.sin(t * 9 + i), z + r * 0.8 * Math.sin(a),
        (big ? s : s * 0.42) * k, big ? 0xffd94f : 0xfff3c0);
    }
    this.fx.glow(x, y, z, 1.1 * r, 0xffc23d, 0.35 * k * this.feel.flash);
  }
  // A leader's quarter broke: it stumbles for `time` s from now (the sim's own `staggerT` holds it longer if it says so).
  stumble(id, time) {
    this.stumbles.set(id, this.clock + Math.max(0.3, time || 0));
    this.stumbled.set(id, this.clock);
  }
  cacheJunctions(open) {
    if (this.mergeRoutes === this.routes && this.open.length === open.length &&
        this.open.every((id, i) => id === open[i])) return;
    this.mergeRoutes = this.routes;
    this.open = [...open];
    this.ownEnds.clear();
    if (this.routes) {
      for (const id of this.routes.keys()) this.ownEnds.set(id, mergeAt(this.routes, id, open));
    }
  }
  update(s, dt, t, realDt) {
    this.cacheJunctions(s.openPaths);
    this.marching = s.run?.v6 === true;
    this.clock += dt;
    const tick = Math.floor(this.clock * 14);
    const emit = tick !== this.tick;
    this.tick = tick;
    this.matrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.matrix);
    this.facing.copy(this.camera.quaternion).multiply(quarterTurn);
    // The camera's world matrix is current (camera.update ended with updateMatrixWorld); getWorldDirection would update it again.
    const axes = this.camera.matrixWorld.elements;
    this.toCamera.set(axes[8], axes[9], axes[10]).normalize();
    this.right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    this.up.setFromMatrixColumn(this.camera.matrixWorld, 1);
    let warned = 0;
    this.shredded = 0;
    this.grounded = 0;
    this.diggers = 0;
    this.plumes = 0;
    for (const e of s.enemies) {
      const boss = e.boss || this.knownBosses.has(e.id);
      this.sphere.center.set(e.x, e.y + 0.7, e.z);
      this.sphere.radius = boss ? 5 : Math.max(2.2, e.size * 3.5);
      if (!boss && !this.frustum.intersectsSphere(this.sphere)) continue;
      // 6.0.0 a ball of dust (view/dust.js): one in four shows, close to the road's middle, smaller and bobbing half out of the cloud: ears and tails say who is coming.
      if (e.dusty && e.id % 4) continue;
      if (e.trick && e.hidden) continue;   // wild: its own layer draws it (view/wild)
      const ground = this.terrain.height(e.x, e.z),
        hp = e.hp / e.maxHp;
      const size = this.art(e.type, boss, e.id, e.mass) * (e.dusty ? 0.8 : 1), march = this.marching && !boss ? marchOf(e) : undefined;
      const hitStart = this.hits.get(e.id);
      const hitAge = hitStart === undefined ? 99 : this.hitClock - hitStart;
      const k = Math.max(0, 1 - hitAge / FEEL.squashTime);
      const offset = size * k * THREE.MathUtils.clamp(e.size * FEEL.hitOffsetRadius, FEEL.hitOffsetMin, FEEL.hitOffsetMax);
      const norm = Math.hypot(e.hitX, e.hitZ) || 1;
      const ant = antLike(e.type), emergence = Math.min(1,e.d);
      const lateral = e.trick ? 0 : (ant ? emergence*antLane(e.id) : mergeLane(e, this.ownEnds)) + (this.marching ? flockLane(e) : 0);
      const along = ant && !e.trick ? emergence * .13 * Math.sin(e.id * 17.17) : 0;
      const push = (this.pushed.size ? this.pushed.get(e.id) ?? 0 : 0) + (this.shove.size ? this.shove.get(e.id) ?? 0 : 0);
      // 6.0.0 a small animal of a new run has its own place across the road (view/crowd-lanes.js) and wheels round the corners.
      const at = march ? marchAt(e, this.routes?.get(e.pathId), this.at) : null, heading = at ? at.yaw : e.yaw, yaw = at ? heading + glance(e.id, heading, t) * this.feel.motion : e.yaw;
      if (at && !e.dusty && this.tumbles.size) { const k = this.tumbled(e.id); at.x = e.x + k * (at.x - e.x); at.z = e.z + k * (at.z - e.z); }
      if (e.dusty && at) { at.x = e.x + 0.62 * (at.x - e.x); at.z = e.z + 0.62 * (at.z - e.z); }
      const x = at ? at.x + offset * e.hitX / norm + push*Math.sin(heading) : e.x + offset * e.hitX / norm + lateral*Math.cos(e.yaw) + (along + push)*Math.sin(e.yaw);
      const z = at ? at.z + offset * e.hitZ / norm + push*Math.cos(heading) : e.z + offset * e.hitZ / norm - lateral*Math.sin(e.yaw) + (along + push)*Math.cos(e.yaw);
      // (The shadows of a crowd lay over each other into one dark pool: a marcher's is small and light.)
      if (!e.dusty) this.fx.mark(x, ground + 0.037, z, e.size * size * (march ? 0.86 : 1.2), 0x33213c, e.flying ? 0.31 : march ? 0.36 : 0.53, 0);
      // 3.7.0 제비: the shadow darkens and grows through the warning, so a player sees where the bird will skim the road.
      if (e.dipWarn === true || e.dipped === true) {
        const w = dipWarnOf(e);
        this.fx.mark(x, ground + 0.04, z, e.size * size * (0.6 + 0.8 * w), 0x140d1c, 0.3 + 0.4 * w, 0);
      }
      if (boss) {
        this.shellPhase = 0;
        this.sprinting = false;
        for (const b of s.bosses) if (b.id === e.id) {
          if (e.type === 'kingbeetle') this.shellPhase = b.phase;
          this.sprinting = b.stand === 2;
        }
        this.boss(e, dt, t, ground, hp, hitAge, x, z);
        continue;
      }
      const phase = e.dusty ? e.d * 2.1 + e.id * 2.39996 : ant || march ? e.d*(6.5+.6*Math.sin(e.id))+e.id*2.39996 : e.d*5.9+e.id*1.73,
        walk = Math.sin(phase),
        // 3.7.0 제비: a dipping swallow is a ground body to the sim but still beats its wings.
        fly = e.flying || e.dipped === true;
      const hare = e.type === 'hare', skunk = e.type === 'skunk', bat = e.type === 'bat';
      // 3.5.0: the worm crawls and the deer and the frog bound in their own gaits (below): no walking hop.
      const hop = e.dusty ? 1.6 : march ? march.hop : e.type === 'toad' ? 0.38 : ant ? 0.19 : e.type === 'worm' || e.type === 'waterDeer' || e.type === 'treeFrog' ? 0 : 0.067;
      const sticky = this.honeyed(e);
      const rushing = e.rush === true && e.type !== 'toad';
      // Honey drags the feet: a lower hop and a slight squat (§20.16).
      const gliding = fly && e.type === 'glider';
      // 3.4.0 홀씨 그물: a glued bird is drawn between the road (GROUNDED.y, the sim's) and its flight height by the sim's eased e.y.
      // 3.7.0 제비: a dipping swallow by the same eased e.y (not glued: it keeps its wings spread).
      const lift = e.type === 'swallow' && e.grounded !== true ? dipLift(e) : groundedLift(e);
      const base = lift >= 0 ? ground + GROUNDED.y + (flyingHeight(FLIGHT.height, e.id, t) - GROUNDED.y) * lift :
        gliding || hare || e.trick && fly ? ground + e.y : fly ? ground + Math.min(1,e.spawnT / .45) * flyingHeight(e.y, e.id, t) - (sticky ? 0.25 : 0) :
        // 3.6.0 a slick toad's leap is the sim's arc (e.y), without the walking hop.
        (e.slick === true || e.trick) && e.y > 0 ? ground + e.y : ground + (e.dusty ? 0.25 : 0) + Math.abs(walk) * hop * (sticky ? 0.35 : 1);
      // v2.1 enrage (붉은): a hurt red animal runs faster, wears the rush red and throbs.
      const angry = e.angry === true;
      // v3.1.6 그림자: a blurred body shimmers pale violet (tint 8) and cannot be aimed at.
      const blur = e.blur === true;
      const flash = Math.max(Math.max(0, 1 - hitAge / FEEL.flash), angry ? 0.08 + 0.06 * Math.sin(t * 15 + e.id) : 0,
        blur ? 0.2 + 0.12 * Math.sin(t * 24 + e.id) : 0) * this.feel.flash;
      const type = variant(e, t),
        layer = this.model(type);
      // Respect the gameplay radius, including elite size; artist radii include tails and wings.
      const scale = size * e.size / (ENEMIES[e.type]?.size || e.size);
      // 3.3.0 a hit is a squash-and-stretch hop with a lean away from the blow (view/animal-fx.js); a body held still (frozen, stunned, in honey, flipped)
      // fidgets instead of standing like a statue. Both fade to nothing under reduced motion's half-strength clock (feel.motion).
      const motion = this.feel.motion, struck = hitAge < HIT_TIME ? hitPose(hitAge, e.hitX, e.hitZ, e.yaw, layer.height * scale) : null;
      const held = e.frozen > 0 || e.stunned > 0 || sticky ? fidget(e, sticky, t) : null;
      const hsx = struck ? 1 + (struck.sx - 1) * motion : 1, hsy = struck ? 1 + (struck.sy - 1) * motion : 1;
      const fsx = held ? held.sx : 1, fsy = held ? held.sy : 1;
      // 3.4.0 a glued bird (e.grounded) folds its wings in (narrower) and struggles: a quick shiver of the wings and a rock from side to side
      // (the 3.4.0 screenshots: spread wings on the road read as a bird still flying, only lower).
      const glued = lift >= 0 && e.grounded === true;
      let sx = scale * hsx * fsx * (glued ? 0.72 + 0.05 * Math.sin(t * 23 + e.id) * motion :
        fly && !gliding && !bat ? 1 + 0.13 * Math.sin(t * 15 + phase) * (sticky ? 0.4 : 1) : 1);
      let sy = scale * hsy * fsy * (sticky ? 0.93 : 1);
      let sz = scale * hsx * fsx;
      // 산토끼: stretched through the air, nose up at the take-off and down at the landing; squashed in the crouch before and just after a leap.
      // 3.5.0 the guests: `turn` is added to the heading (the worm's S), `bound` to the height (the deer's gallop, the frog's hop).
      let pitch = 0, roll = walk * 0.06, turn = 0, bound = 0;
      if (hare) {
        leapOf(e, leap);
        if (!leap.crouch) { sy *= 1 + 0.16 * Math.sin(Math.PI * leap.u); pitch = -0.5 * Math.cos(Math.PI * leap.u); }
        else sy *= 1 - 0.2 * Math.max(0, Math.min(1, (leap.u - 0.55) * 2.2), Math.max(0, 1 - leap.u * 6));
      } else if (skunk) {
        // The waddle: a bigger sway than the others'; and for half a second after a spray it stands on its front paws, tail high.
        roll = walk * 0.16;
        const since = this.clock - (this.sprays.get(e.id) ?? -9);
        if (since < 0.6) pitch = 0.9 * Math.sin(Math.PI * since / 0.6);
      } else if (bat) {
        // The weave banks the body into each turn (the sim's zigzag, sim/enemies.js weave).
        const w = ENEMIES.bat.ability, k2 = Math.PI * 2 / w.length;
        roll = -0.9 * Math.atan(Math.cos(e.d * k2 + e.id * 2.399963) * w.amp * k2 * Math.min(1, e.d / 3));
      } else if (e.ball !== undefined) roll = walk * 0.08;
      else if (e.gen !== undefined) {
        // 지렁이: an S that sways from side to side as it goes, and the body bunching and stretching along its length (peristalsis).
        roll = 0;
        if (!held) {
          const crawl = Math.sin(phase * 2);
          turn = 0.35 * Math.sin(t * 6 + e.id) * motion;
          sz *= 1 + 0.12 * crawl * motion;
          sx *= 1 - 0.06 * crawl * motion;
        }
      } else if (e.winded !== undefined) {
        // 고라니: a bounding gallop, nose up as it leaves the ground and down as it lands; winded (held, and a moment after), a slow trot with the
        // head hung low.
        const winded = e.winded === true, k = winded ? 0.45 : 0.7, b = phase * k;
        if (!held) bound = (winded ? 0.04 : 0.12) * Math.abs(Math.sin(b)) * motion;
        pitch = (winded ? 0.25 : 0) - (winded ? 0.05 : 0.15) * Math.cos(2 * b) * motion;
        roll = walk * 0.03;
      } else if (e.dig !== undefined) {
        // 오소리: a waddle; digging, the head down in the road and the front paws going at 6 Hz (the body shakes with them).
        if (e.digging) { pitch = 0.6; roll = 0.07 * Math.sin(t * 37.7 + e.id) * motion; sy *= 1 + 0.03 * Math.sin(t * 75.4 + e.id) * motion; }
        else roll = walk * 0.1;
      } else if (e.tint !== undefined && !held) {
        // 청개구리: a hop every half second (view only: the sim walks it), squashed for a moment on landing.
        const u = ((t + e.id * 0.37) / 0.5) % 1;
        if (u < 0.6) { const k = Math.sin(Math.PI * u / 0.6); bound = 0.12 * k * motion; pitch = -0.22 * Math.cos(Math.PI * u / 0.6) * motion; }
        else { const k = Math.sin(Math.PI * (u - 0.6) / 0.4) * motion; sy *= 1 - 0.14 * k; sx *= 1 + 0.07 * k; sz *= 1 + 0.07 * k; }
        roll = 0;
      }
      // 9 (3.2.0): standing in an ember patch, a warm amber glow under the poison and wet tints' place.
      const burning = this.burning(e);
      // (A dizzy fox or spider keeps its own colours: that is who was caught.)
      const tint = e.frozen ? 1 : e.stunned ? (e.trick === 'dizzy' ? 0 : 4) : blur ? 8 : sticky ? 6 : rushing || angry ? 7 : burning ? 9 : e.poison ? 2 : e.wet ? 3 : 0;
      let y = base + bound + (struck ? struck.hop * motion * (fly ? 0.4 : 1) : 0) + (held ? held.hop * layer.height * scale : 0),
        rx = e.rolling ? phase * 1.4 : pitch,
        rz = roll + (held ? held.rz : 0) + (glued ? 0.14 * Math.sin(t * 7 + e.id) * motion : 0);
      // v2.1 leaf trap: popped animals hop and somersault; a flipped one lands on its back and stays belly-up
      // while it is stopped and bare.
      const toss = fly ? null : this.hopPhase(e.id), belly = toss === null && ((e.bare > 0 && e.stunned > 0) || e.flipped);
      if (toss !== null) {
        y += 0.9 * 4 * toss * (1 - toss);
        rx += Math.PI * toss * (e.bare > 0 ? 1 : 2);
      } else if (belly) rx = Math.PI;
      else if (struck && !e.rolling) {
        rx += struck.rx * motion;
        rz += struck.rz * motion;
      }
      // The model stands on its feet: lift it while it turns so it never dips into the ground.
      if (e.rolling || toss !== null || belly) y += layer.height * scale * 0.5 * (1 - Math.cos(rx));
      if (!fly) this.bareMark(e, x, z, ground);
      const facing = (held ? yaw + held.yaw : yaw) + turn;
      // wild: a word of the new things' rules on this body sets its pose last (view/wild).
      const drawn = e.trick ? trickPlace(e, t, motion, x, y, z, sx, sy, sz, facing, rx, rz) : place(x, y, z, sx, sy, sz, facing, rx, rz);
      // 청개구리: the sac rides the body's own pose (its hop, squash and lean), so keep that pose.
      if (e.tint !== undefined) this.frame.copy(drawn);
      const under = e.hidden && !e.dusty;   // (6.0.0 a body in its dust runs over the ground)
      this.body(layer, drawn, flash, tint, under ? 0 : e.tier ?? 0, march ? shadeOf(e.id, march.mass) : 0xffffff);
      if (e.ball > 0) this.snowball(e, x, ground, z, scale, layer.radius, flash);
      else if (e.tint !== undefined) this.sac(e, x, y, z, scale, flash, ground);
      else if (e.winded !== undefined && emit) this.breath(e, x, y, z, ground, scale, tick);
      else if (e.digging === true) this.digging(e, x, z, ground, scale, emit, tick);
      if (under && e.revealed)
        this.body(this.model('mole', true), place(x, y + 0.08, z, scale, scale, scale, e.yaw), flash, tint, e.tier ?? 0);
      const top = base + (under && e.revealed ? this.model('mole', true).height : layer.height) * scale;
      if (e.shred > 0 || e.bare > 0) this.shredMark(e, x, top + (e.elite ? 0.55 : 0.12) * scale + (e.plated === true ? 0.1 : 0), z, scale, t);
      if (e.grounded === true) this.groundedMark(e, x, y, z, ground, layer.height * scale, scale, t);
      if (e.elite || e.king === true) this.crowns.add(place(x, top + 0.02, z, scale * 1.15, scale * 1.15, scale * 1.15, yaw));
      // 3.6.0 겨울 황금 두꺼비: a slick toad (no tower finds it: the leader catches it) has a soft gold ring under it (SLICK_RING m, a king's as much
      // bigger as it is) and a glint on its back every SLICK_GLINT s; a king wears the elite crown (above).
      if (e.slick === true) {
        const k = e.size / (ENEMIES.toad.size || e.size), u = ((t + e.id * 0.37) % SLICK_GLINT) / SLICK_GLINT;
        this.fx.mark(x, ground + 0.045, z, SLICK_RING * k, 0xffd34b, 0.35, 0.74);
        if (u < 0.3) this.fx.facingStar(x + 0.1 * scale, top - 0.04 * scale, z, 0.34 * k * Math.sin(Math.PI * u / 0.3), 0xfff1a6);
      }
      if (e.plated === true) this.plate(e, type, x, base, z, scale, walk, yaw);
      // v3.1.8 an affix's aura and icon, a wanted elite's gold ring (view/disable-marks.js), told how far it is from escaping.
      if (this.marks && (e.affix !== undefined || e.wanted === true))
        this.marks.elite(e, x, z, ground, top, scale, t, e.wanted === true ? this.escapeLeft(e) : 0);
      // Champions always show their (thicker) bar so the threat reads before the first hit.
      const barY = top + (e.elite ? 0.42 * scale + 0.06 : 0.24);
      // (Not over a board: sixty bars on sixty boards are a ladder. data/v6/wild/plank.js)
      if ((hp < 1 || e.elite) && !e.dusty && e.trick !== 'plank' && e.trick !== 'brace' && e.trick !== 'under') this.bar(x, barY, z, Math.max(0.86, e.size * size * 1.35) * (e.elite ? 1.18 : 1), hp, e.elite, march ? 0.7 : 1.7);
      const visibleBody = !under || e.revealed;
      // Bosses never rush (they returned above). A long leaking column shows a capped number of marks.
      // The sim flags the telegraph (`rushWarn`, D5); the route distance is the fallback.
      const warning = typeof e.rushWarn === 'boolean' ? e.rushWarn || e.rush === true : this.remaining(e) <= FEEL.rushWarn;
      if (visibleBody && warning && e.type !== 'toad' && warned < FEEL.maxWarnings) {
        warned++;
        this.warn(x, hp < 1 || e.elite ? barY + 0.1 : top + 0.1, z, t, e.id);
      }
      if (visibleBody && this.dazed(e)) {
        const ring = 0.26 * Math.max(0.8, scale), y = top + 0.14;
        for (let i = 0; i < 3; i++) {
          const a = t * 7 + e.id + i * 2.0944;
          this.fx.facingStar(x + ring * Math.cos(a), y + 0.04 * Math.sin(a * 2), z + ring * Math.sin(a), 0.075, 0xffe27a);
        }
      }
      // v2.1 enrage (붉은): a red heat throbbing round the body.
      if (visibleBody && angry)
        this.fx.glow(x, base + layer.height * scale * 0.45, z,
          (0.55 + 0.4 * layer.radius * scale) * (0.85 + 0.15 * this.feel.flash * Math.sin(t * 15 + e.id)),
          ANGRY_GLOW, 0.55 + 0.45 * this.feel.flash);
      if (visibleBody && e.healing) this.plus(x, hp < 1 || e.elite ? barY + 0.12 : top + 0.1, z, e.id, scale);
      if (visibleBody && e.shield)
        this.bubble(x, base + layer.height * scale * 0.5, z, 0.62 * layer.height * scale + 0.22, e.id, t);
      if (emit && e.type === 'toad') this.fx.burst('star', x, base + 0.2, z, 1, 0xffd34b, 0.72);
      if (emit && rushing && (tick + e.id) % 2 === 0)
        this.fx.burst('dust', x - 0.3 * Math.sin(e.yaw), ground + 0.08, z - 0.3 * Math.cos(e.yaw), 1, 0xc9a477, 0.7);
      // An angry animal kicks up dust now and then (ants come in dozens: half as often).
      else if (emit && angry && !fly && (tick + e.id) % (ant ? 10 : 5) === 0)
        this.fx.burst('dust', x - 0.3 * Math.sin(e.yaw), ground + 0.08, z - 0.3 * Math.cos(e.yaw), 1, 0xd9a58a, 0.6);
      // ...and fumes: a pair of steam puffs from its head. The red heat alone is red on a red coat (the tier's
      // own colour), so the steam is what reads as angry on a phone.
      if (emit && visibleBody && angry && (tick + e.id) % (ant ? 8 : 4) === 0)
        for (let side = -1; side <= 1; side += 2) {
          const R = this.right, w = 0.2 * scale * side;
          this.fx.particle('smoke', x + w * R.x, top, z + w * R.z, 1.1 * side * R.x, 1.4, 1.1 * side * R.z, STEAM,
            0.22 + 0.08 * scale, 0.45, -1.5);
        }
      // 그림자: a puff of dark smoke when a body slips out of focus.
      if (emit && blur && (tick + e.id) % 8 === 0)
        this.fx.particle('smoke', x, base + layer.height * scale * 0.5, z, 0, 0.5, 0, 0x6c4fa8, 0.2 + 0.1 * scale, 0.5, -0.4);
      if (emit && sticky && (tick + e.id) % 3 === 0)
        this.fx.burst('drop', x, (fly ? base : ground) + 0.12, z, 1, 0xf0a52a, 0.35);
      if (emit && (tick + e.id) % 4 === 0) {
        if (e.wet || e.frozen) this.fx.burst('drop', x, base + 0.2, z, 1, e.frozen ? 0xbcefff : 0x5eaace, 0.55);
        if (e.stunned) this.fx.burst('star', x, top, z, 1, 0xffda6b, 0.48);
      }
    }
    for (const id of this.bosses.keys())
      if (!this.byId.has(id)) {
        this.batches.remove(this.bosses.get(id));
        this.bosses.delete(id);
        this.stumbles.delete(id);
        this.stumbled.delete(id);
      }
    for (const id of this.staggered.keys()) if (this.staggered.get(id) <= this.clock) this.staggered.delete(id);
    for (const id of this.sticky.keys()) if (this.sticky.get(id) <= this.clock) this.sticky.delete(id);
    for (const id of this.hops.keys()) if (this.clock - this.hops.get(id) >= HOP_TIME) this.hops.delete(id);
    for (const id of this.tumbles.keys()) if (this.clock - this.tumbles.get(id) >= 2 * TUMBLE) this.tumbles.delete(id);
    for (const id of this.sprays.keys()) if (this.clock - this.sprays.get(id) >= 1) this.sprays.delete(id);
    for (const id of this.sacs.keys()) if (!this.byId.has(id)) this.sacs.delete(id);
    this.updateDead(dt, s.phase === 'victory' ? this.fx.festivalAge : t, s);
    this.drawBoots(dt);
    this.runners.update(dt > 0 || s.phase === 'lost' ? realDt : 0);
    this.hitClock += realDt;
    const hitDuration = Math.max(FEEL.squashTime, FEEL.flash, FEEL.bossFlinchTime, HIT_TIME);
    for (const id of this.hits.keys()) if (this.hitClock - this.hits.get(id) >= hitDuration) this.hits.delete(id);
    this.layers.flush();
  }
  // How much of a wanted body's road is left before it escapes the bounty: 1 at the burrow, 0 at WANTED.escape of the road.
  escapeLeft(e) {
    const route = this.routes?.get(e.pathId);
    return route ? Math.max(0, Math.min(1, 1 - e.d / (WANTED.escape * route.length))) : 1;
  }
  takeBoss(id, type) {
    const rig = this.bosses.get(id) ?? this.batches.attach(this.assets.rig('makeBoss', type), 'boss/' + type);
    this.bosses.delete(id);
    this.shells.delete(id);
    return rig;
  }
  // 3.6.0 a slick toad the leader caught, or one that reached the barn, hops home (view/leak-runners.js home); a king at its own size.
  home(e, s) {
    const old = this.find(e.id);
    this.runners.home(e, old, s, artScale('toad', false) * (old?.size ?? ENEMIES.toad.size) / ENEMIES.toad.size);
  }
  leak(e, s, spawn) {
    const old = this.find(e.id) ?? spawn;
    const boss = e.type === 'bossLeak';
    const scale = this.art(e.enemy, boss, e.id, old?.mass) * (old?.elite ? 1.35 : 1);
    const flying = old?.flying ?? ENEMIES[e.enemy]?.traits.includes('flying');
    const y = old?.y ?? FLIGHT.height;
    const altitude = flying ? (boss ? y : flyingHeight(y, e.id, s.t)) : 0;
    this.runners.start(e, old, s, scale, altitude);
  }
  // final: the story's last stage. Only there does the bear sit down at its death (the victory scene's seat); on any
  // other stage (stage 8's bear, an endless run) it dies like the other bosses, and the bear retreats into the snow. A
  // caller that leaves it out gets that ordinary death, never the seat.
  // 3.6.0 손맛 한 방 held: a fall the view plays later (one the thrown log made while it was still in the air, view/hand-feel.js, or one the rolling
  // log made before its playback reaches the body): the body stands where it fell, as it was, until the same fall comes unheld and it tumbles from
  // there; the moment of the fall (fall below) waits with it. One left standing HELD_MAX s falls on its own.
  // 6.0.0 this.chain: a fall of many at once plays this much later (view/crowd.js sets it just before): the body stands till then.
  kill(e, final = false, held = false) {
    const wait = held ? 0 : this.chain ?? 0, blow = this.blow;
    this.chain = 0;
    this.blow = null;
    // A body falls once: the same fall again (held again, or after a held one fell on its own) adds nothing.
    for (let i = 0; i < this.dead.length; i++) {
      const d = this.dead[i];
      if (d.id !== e.id || d.sit) continue;
      if (held || !d.held) return;
      d.held = false;
      d.exit = !!e.boss && this.exit === e.enemy;
      d.sit = e.boss && final && e.enemy === 'bear';
      d.snow = e.boss && !d.sit && e.enemy === 'bear';
      this.fall(e, d);
      return;
    }
    const old = this.find(e.id),
      d = this.free.pop() || {};
    d.id = e.id;
    d.type = e.enemy;
    d.variant = old && !e.boss ? variant(old) : e.enemy;
    d.tier = old?.tier ?? 0;
    d.x = e.x;
    d.y = e.y + this.terrain.height(e.x, e.z);
    d.z = e.z;
    d.yaw = old?.yaw ?? 0;
    if (this.marching && !e.boss && old && marchOf(old)) {
      // 6.0.0 it falls where it was drawn.
      const at = this.shown(old);
      d.x += at.x - old.x; d.z += at.z - old.z; d.yaw = at.yaw;
    } else {
      const lane = antLike(e.enemy) ? antLane(e.id) : mergeLane(old, this.ownEnds);
      d.x += lane*Math.cos(d.yaw);
      d.z -= lane*Math.sin(d.yaw);
    }
    d.scale = this.art(e.enemy, e.boss, e.id, old?.mass) * (e.elite ? 1.35 : 1);
    d.shade = this.marching && !e.boss && old && marchOf(old) ? shadeOf(e.id, marchOf(old).mass) : 0xffffff;
    d.age = wait ? -wait : 0;
    d.big = !!(e.elite || e.boss || (ENEMIES[e.enemy]?.size ?? 0) >= 0.75);
    d.boss = e.boss;
    d.exit = !held && !!e.boss && this.exit === e.enemy;
    d.acorns = d.dived = false;
    d.sit = e.boss && final && e.enemy === 'bear';
    d.snow = e.boss && !d.sit && e.enemy === 'bear';
    d.rig = e.boss ? this.takeBoss(e.id, e.enemy) : null;
    d.popped = false;
    d.ball = old?.ball > 0;
    d.held = held;
    d.wait = 0;
    d.event = held ? e : null;
    if (d.rig) d.rig.rig.root.visible = true;
    const length = Math.hypot(e.x, e.z) || 1;
    d.dx = length === 1 && e.x === 0 ? 0.6 : e.x / length;
    d.dz = e.z / length;
    // 6.0.0 a new run throws what falls: an animal out of the blast (or off the shot), a leader up and over onto its side.
    d.fly = this.marching && !e.boss;
    d.grand = this.marching && !!e.boss && !d.exit && !d.sit;
    d.landed = false;
    if (d.grand) d.yaw *= 0.35;   // (its face toward the camera, as it sat)
    d.runs = true;
    if (d.fly) {
      const t = throwOf(e.id, d.x, d.z, blow?.from ?? null, old?.hitX ?? 0, old?.hitZ ?? 0, this.thrown), heavy = d.big ? 1.25 : 1, calm = this.feel.motion < 1 ? 0.4 : 1;
      d.dx = calm * t.dx / heavy; d.dz = calm * t.dz / heavy; d.high = calm * t.high; d.time = t.time * heavy;
      d.age = held ? 0 : -t.wait;
      // In a sweep one in three of the little shadows that scurry off is enough: a hundred of them were a dark carpet over the pops.
      d.runs = !blow?.many || e.id % 3 === 0;
      d.floor = this.terrain.height(d.x + d.dx, d.z + d.dz);
    }
    this.dead.push(d);
    if (!held) this.fall(e, d);
  }
  // The moment of a fall: a snowball's puff, a leader's slow fall and its bursts, an elite's stop.
  fall(e, d) {
    d.event = null;
    // 3.5.0 쇠똥구리: a beetle that falls with its snowball still whole leaves it in a puff of snow.
    if (d.ball) {
      this.fx.burst('smoke', d.x, d.y + 0.4, d.z, 5, SNOW, 1.6);
      this.fx.burst('chip', d.x, d.y + 0.4, d.z, 5, 0xffffff, 2);
    }
    // 3.8.0 the finale's exit (EXIT) keeps the slow beat and has no puff (no coins, ring or paper: it swims off, exitFrame).
    if (e.boss) {
      this.feel.bossDeath();
      if (d.exit) return;
      if (d.grand) {
        // 6.0.0 the blow that ends it: a flash and its stars; the rest comes as it hits the ground and as it bursts (grandFall).
        this.fx.transient('flash', e.x, e.y + 1.2 + this.terrain.height(e.x, e.z), e.z, 2.6, 0xfff6d8, 0.16);
        this.fx.burst('star', e.x, e.y + 1.4, e.z, 14, 0xffe27a, 3.6, true);
        return;
      }
      this.fx.burst('coin', e.x, e.y + 0.7, e.z, 28, 0xffffff, 4.4);
      this.fx.ring(e.x, e.z, 3.8, 0xffcf70, 0.6);
      this.fx.burst('confetti', e.x, e.y + 1, e.z, 22, 0xffc368, 3.4);
    } else if (e.elite) this.feel.hitStop();
  }
  // The bear of a stage that goes on retreats into the snow: a cloud of white puffs and flakes where it pops.
  retreat(x, z, y) {
    this.fx.burst('smoke', x, y + 0.5, z, 10, 0xeaf4ff, 2.2);
    this.fx.burst('snow', x, y + 0.7, z, 18, 0xf6fbff, 3);
    this.fx.ring(x, z, 3.2, 0xdff1ff, 0.55, 0.8);
  }
  // 3.8.0 a 수달 대장 dives off (a visit's retreat, the finale's exit): a splash of drops, spreading ripples and a blue ring.
  splash(x, z, y) {
    this.fx.burst('drop', x, y + 0.6, z, 14, EXIT.water, 2.6);
    this.fx.ripples(x, z, 2.2, y + 0.07);
    this.fx.ring(x, z, 2.8, EXIT.water, 0.5, 0.8);
  }
  // 3.9.0 솔숲: a flying leader beats off instead (a visit's retreat, the finale's exit): white feathers and a pale ring under it. `type`: the
  // leader's species, so a swimmer still splashes (view/index.js bossRetreat).
  leave(type, x, z, ground, y = ground) {
    if (!flyer(type)) return this.splash(x, z, ground);
    this.fx.burst('feather', x, y + 0.4, z, 16, EXIT.feathers, 2.4);
    this.fx.burst('leaf', x, y + 0.2, z, 6, 0x6fe3c4, 1.8);
    this.fx.ring(x, z, 2.8, EXIT.feathers, 0.45, 0.8);
  }
  // 3.9.0 the 꽃사마귀 여왕 ducks into the flowers (its exit) or leaps (its landing): pink and white petals and a pink ring.
  petals(x, z, y) {
    this.fx.burst('confetti', x, y + 0.8, z, 16, EXIT.petal, 2.4);
    this.fx.burst('confetti', x, y + 0.6, z, 8, 0xffffff, 2);
    this.fx.ring(x, z, 2.6, EXIT.petal, 0.5, 0.8);
  }
  // The finale's exit (EXIT), drawn in updateDead while it lasts: false once it has dived and the boots stand on its spot.
  exitFrame(d, dt, t, s) {
    const p = this.params, root = d.rig.rig.root;
    if (!d.acorns && d.age >= EXIT.acorns) {
      d.acorns = true;
      for (let i = 0; i < EXIT.count; i++) this.fx.zip(s.barn.x, 1.2, s.barn.z, d.x + 0.3 * Math.sin(i * 1.7), d.y + 1.6, d.z + 0.3 * Math.cos(i * 1.7), i * EXIT.gap);
    }
    const fly = flyer(d.type), ground = fly ? this.terrain.height(d.x, d.z) : d.y;
    if (d.age >= EXIT.dive && !d.dived) {
      d.dived = true;
      if (d.type === 'mantis') this.petals(d.x, d.z, d.y);
      // 4.0.0 the 큰뿔 사슴 bounds off into the hill's grass: leaves and a pale ring.
      else if (d.type === 'stag') { this.fx.burst('leaf', d.x, d.y + 0.6, d.z, 14, 0x9bc46a, 2.2); this.fx.ring(d.x, d.z, 2.6, 0xe8d6a8, 0.5, 0.8); }
      else this.leave(d.type, d.x, d.z, ground, d.y);
      const b = this.boots;
      b.x = d.x; b.z = d.z; b.y = ground; b.live = true; b.age = 0; b.model = EXIT.pickup[this.gear] ?? 'bootsPickup';
    }
    const sink = d.dived ? Math.min(1, (d.age - EXIT.dive) / (fly ? EXIT.climb : EXIT.sink)) : 0;
    if (sink >= 1) return false;
    p.speed = fly ? 1 : 0; p.ability = d.dived || fly ? '' : 'sit'; p.abilityT = 0; p.hpFrac = 1; p.flying = fly; p.hitT = 99; p.t = t;
    // It turns to face the barn while it sits, and goes nose first into the water; a flyer beats up and away, smaller as it goes.
    root.position.set(d.x, fly ? d.y + EXIT.rise * sink * sink : d.y - 2.4 * sink * sink, d.z);
    root.rotation.set(fly ? -0.5 * sink : sink * 0.9, Math.atan2(s.barn.x - d.x, s.barn.z - d.z), 0);
    root.scale.setScalar(fly ? d.scale * (1 - 0.6 * sink) : d.scale);
    d.rig.rig.update(dt, p);
    this.batches.sync(d.rig);
    return true;
  }
  // The boots the finale left, standing on its spot with a little bob and a glint (until reset: (c)'s share beat takes them to the hero).
  get bootsAt() { return this.boots.live ? this.boots : null; }
  drawBoots(dt) {
    const b = this.boots;
    if (!b.live) return;
    b.age += dt;
    // Full size from its first frame (the clear's card can stop the clock at once), a quarter bigger as it lands.
    const k = EXIT.boots * (1 + 0.25 * Math.max(0, 1 - b.age / 0.3)), bob = 0.08 * Math.sin(b.age * 3);
    this.body(this.model(b.model), place(b.x, b.y + 0.05 + bob, b.z, k, k, k, b.age * 0.6));
    if (dt > 0 && Math.random() < 0.06) this.fx.burst('star', b.x, b.y + 0.9, b.z, 1, 0xfff1a0, 0.6);
  }
  // A seated bear is the victory scene's: any left from before (a stage that is not the last) goes with its rig.
  dropSeated() {
    let n = 0;
    for (const d of this.dead) {
      if (!d.sit) {
        this.dead[n++] = d;
        continue;
      }
      this.batches.remove(d.rig);
      this.batches.remove(d.basket);
      d.rig = d.basket = null;
      d.sit = false;
      this.free.push(d);
    }
    this.dead.length = n;
  }
  // 6.0.0 a thrown body: it stands until the blast's front reaches it, flies out turning over, swells and pops where it lands (its acorn leaves from
  // there: onPop), and its little shadow runs for it. False once it is done.
  flyFrame(d) {
    const time = d.time, layer = this.model(d.variant);
    if (d.age < time) {
      const u = Math.max(0, d.age / time), out = 1 - (1 - u) ** 1.7, swell = Math.max(0, (u - 0.8) / 0.2);
      const k = d.scale * (1 + 0.42 * swell), half = layer.height * d.scale * 0.5, turn = (d.big ? 1 : 1.5) * Math.PI * 2 * u;
      // It turns about its middle, so it never dips into the road.
      const lift = half * (1 - Math.cos(turn));
      this.body(layer, place(d.x + d.dx * out, d.y + (d.floor - d.y) * u * u + 4 * d.high * u * (1 - u) + lift, d.z + d.dz * out, k, k * (1 - 0.15 * swell), k,
        d.yaw, turn, 0.5 * Math.sin(turn)), 0.35 * swell * this.feel.flash, 0, d.tier, d.shade);
      return true;
    }
    const x = d.x + d.dx, z = d.z + d.dz;
    if (!d.popped) {
      d.popped = true;
      this.fx.poof(x, d.floor, z, d.big, d.type);
      this.onPop?.(x, d.floor, z, d.big);
      if (!d.runs) return false;
    }
    const k = (d.age - time) / FEEL.escapeTime;
    if (k >= 1) return false;
    const n = Math.hypot(d.dx, d.dz) || 1, far = k * 2.6, scale = (1 - k) * 0.44 * d.scale;
    this.body(this.model(d.type), place(x + d.dx / n * far, d.floor + 0.04 + 0.14 * Math.abs(Math.sin(k * 14)), z + d.dz / n * far, scale, scale, scale, Math.atan2(d.dx, d.dz)), 0, 5);
    return true;
  }
  // 6.0.0 a leader goes down: it totters, heaves itself up, crashes onto its side (the ground jumps) and bursts into acorns. False once it is done.
  grandFall(d, dt, t) {
    const G = GRAND, u = d.age, root = d.rig.rig.root, ground = this.terrain.height(d.x, d.z), size = (ENEMIES[d.type]?.size ?? 1.4);
    const over = Math.max(0, Math.min(1, (u - G.totter) / G.topple)), lean = over * over, air = Math.max(0, d.y - ground);
    if (!d.landed && over >= 1) { d.landed = true; this.onThud?.(d.x, ground, d.z, size); }
    const since = d.landed ? u - G.totter - G.topple : 0, end = G.totter + G.topple + G.lie;
    if (u >= end) {
      this.fx.poof(d.x, ground + 0.3, d.z, true, d.type);
      if (d.snow) this.retreat(d.x, d.z, ground);
      this.onBurst?.(d.x, ground, d.z, size);
      this.batches.remove(d.rig);
      d.rig = null;
      return false;
    }
    const swell = Math.max(0, (u - end + 0.12) / 0.12), bounce = d.landed ? 0.28 * Math.max(0, Math.sin(Math.PI * Math.min(1, since / 0.16))) : 0;
    const p = this.params, side = d.id % 2 ? 1 : -1;
    p.speed = 0; p.ability = ''; p.abilityT = 0; p.hpFrac = 0.01; p.flying = false; p.hitT = 99; p.t = t; p.daze = over < 1 ? 1 - over : 0;
    d.rig.rig.update(dt, p);
    root.rotation.set(0, d.yaw, side * (1.42 * lean + 0.16 * (1 - over) * Math.sin(u * 26)));
    root.position.set(d.x, ground + air * (1 - lean) + 1.5 * 4 * over * (1 - over) + 0.42 * size * lean + bounce, d.z);
    root.scale.setScalar(d.scale * (1 + 0.28 * swell));
    this.batches.sync(d.rig, 0xffffff, 0.8 * swell * this.feel.flash);
    return true;
  }
  updateDead(dt, t, s) {
    this.params.daze = 0;
    // A view attached after the victory tick has no bear kill event to replay.
    if (s.phase === 'victory' && !this.dead.some(d => d.sit)) {
      const rig = this.batches.attach(this.assets.rig('makeBoss', 'bear'), 'boss/bear');
      this.dead.push({ sit: true, age: 0, scale: artScale('bear', true), rig });
    }
    let n = 0;
    for (const d of this.dead) {
      // 3.6.0 a held fall stands still (its age stays 0: upright, as it was) until it plays.
      if (!d.held) d.age += dt;
      else if ((d.wait += dt) >= HELD_MAX) { d.held = false; this.fall(d.event, d); }
      if (d.sit) {
        const p = this.params;
        p.speed = 0;
        p.ability = '';
        p.abilityT = 0;
        p.hpFrac = 0;
        p.flying = false;
        p.hitT = 99;
        p.t = t;
        if (s.phase === 'victory') {
          d.x = s.barn.x + 3.25;
          d.z = s.barn.z + 6.7;
          d.yaw = -0.95;
          if (!d.basket) {
            const basket = this.assets.rig('makeCrate');
            if (basket.parts.chute) {
              basket.parts.chute.visible = false;
              basket.parts.chute.scale.setScalar(0);
            }
            basket.root.position.set(d.x - 0.94, 0, d.z + 0.53);
            d.basket = this.batches.attach(basket, 'crate', false);
          }
        }
        d.rig.rig.root.position.set(d.x, 0, d.z);
        d.rig.rig.root.rotation.set(0, d.yaw, 0);
        d.rig.rig.root.scale.setScalar(d.scale);
        d.rig.rig.update(dt, p);
        this.batches.sync(d.rig);
        this.dead[n++] = d;
        continue;
      }
      if (d.exit && d.rig) {
        if (this.exitFrame(d, dt, t, s)) { this.dead[n++] = d; continue; }
        this.batches.remove(d.rig);
        d.rig = null;
        this.free.push(d);
        continue;
      }
      if (d.fly) { if (this.flyFrame(d)) this.dead[n++] = d; else this.free.push(d); continue; }
      if (d.grand) { if (this.grandFall(d, dt, t)) this.dead[n++] = d; else this.free.push(d); continue; }
      const tumble = d.big ? FEEL.tumbleTime : 0,
        popEnd = tumble + FEEL.popTime;
      const arc = tumble ? Math.max(0, Math.min(1, d.age / tumble)) : 0;
      const x = d.x + d.dx * arc * 0.97,
        z = d.z + d.dz * arc * 0.97,
        y = d.y + 4 * arc * (1 - arc) * 1.4;
      if (d.age < popEnd) {
        const k = Math.max(0, (d.age - tumble) / FEEL.popTime);
        const swell = 1-(1-k)**2;
        const pulse = (1+(FEEL.popSize-1)*swell)*d.scale;
        const height = (1-.19*swell)*d.scale;
        if (d.rig) {
          const root = d.rig.rig.root;
          root.position.set(x, y, z);
          root.rotation.set(arc * 2.6, d.yaw, arc * 1.7);
          root.scale.set(pulse,height,pulse);
          this.batches.sync(d.rig);
        } else this.body(this.model(d.variant), place(x, y, z, pulse, height, pulse, d.yaw, arc * 3.4, arc * 1.2), 0, 0, d.tier);
      } else {
        if (!d.popped) {
          this.fx.poof(x, y, z, d.big, d.type);
          if (d.snow) this.retreat(x, z, d.y);
          this.batches.remove(d.rig);
          d.rig = null;
          d.popped = true;
        }
        const k = (d.age - popEnd) / FEEL.escapeTime;
        if (k >= 1) {
          this.free.push(d);
          continue;
        }
        const layer = this.model(d.boss ? 'mouse' : d.type);
        const scale = (1 - k) * 0.44 * d.scale;
        this.body(
          layer,
          place(
            x + d.dx * k * 2.6,
            0.04 + 0.14 * Math.abs(Math.sin(k * 14)),
            z + d.dz * k * 2.6,
            scale,
            scale,
            scale,
            Math.atan2(d.dx, d.dz),
          ),
          0,
          5,
        );
      }
      this.dead[n++] = d;
    }
    this.dead.length = n;
  }
  dispose() {
    this.reset();
    this.layers.dispose();
  }
}
