import * as THREE from 'three';
import { ENEMIES } from '../data/enemies.js';
import { FLIGHT } from '../data/constants.js';
import { Layers, billboard, place } from './instances.js';
import { FEEL } from './feel.js';
import { LeakRunners } from './leak-runners.js';
import { mergeAt } from '../sim/world.js';

const hitAttributes = [['aHit', 3]];
// v2.1 tier coats (붉은, 푸른, 보랏빛, 검은), indexed by tier - 1: [r, g, b, strength]. The data's pale
// TIERS tint multiplied into the fur turned blue and purple to grey on the orange animals, so the view
// recolours instead: the coat moves toward the tier's hue and keeps the model's own light and dark, so a
// blue weasel reads blue and still shows its belly, ears and eyes.
const TIER_COATS = [
  [0.95, 0.15, 0.1, 0.74],
  [0.13, 0.42, 1, 0.78],
  [0.62, 0.27, 0.98, 0.76],
  [0.16, 0.15, 0.24, 0.86],
];
export function furMaterial(ghost = false, batched = false) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.83,
    transparent: ghost,
    opacity: ghost ? 0.49 : 1,
    depthWrite: !ghost,
  });
  m.onBeforeCompile = (shader) => {
    if (batched) shader.vertexShader = 'varying vec3 vHit;\n' + shader.vertexShader.replace('#include <color_vertex>',
      THREE.ShaderChunk.color_vertex.replace('vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );',
        'vHit = getBatchingColor(getIndirectIndex(gl_DrawID)).rgb;'));
    else shader.vertexShader =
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
        if(vHit.y>6.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.2,.12)*(.62+lum),.52);
        else if(vHit.y>5.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.14)*(.55+lum),.6);
        else if(vHit.y>4.5) diffuseColor.rgb=vec3(.12,.074,.068);
        else if(vHit.y>3.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*vec3(.94,.89,1.03),.89);
        else if(vHit.y>2.5) diffuseColor.rgb*=vec3(.54,.73,.96);
        else if(vHit.y>1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.60,.08)*(.45+lum),.58);
        else if(vHit.y>.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.78,1.)*(.62+lum),.76);`,
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight=mix(outgoingLight,vec3(1.85,1.79,1.64),vHit.x);\n#include <opaque_fragment>',
        );
  };
  m.customProgramCacheKey = () => batched ? 'batch-fur' : 'instanced-fur';
  return m;
}
function variant(e) {
  if (e.hidden) return 'mound';
  if (e.rolling && e.type === 'hedgehog') return 'hedgehog_ball';
  if (e.type === 'snail' && (e.armor === 0 || e.hp / e.maxHp < 0.5)) return 'snail_cracked';
  return e.type;
}
function artScale(type, boss) {
  return boss ? 1.15 : type === 'ant' ? 1.27 : 1.6;
}
// A stable lane for each ant at both life and death. Successive ids sample
// separate sides of the path even when several spawn on the same sim tick.
function antLane(id) {
  return ((id * 0.61803398875 % 1) - 0.5) * 1.72;
}
// v2.2: past a junction the animals of merged roads walk one stretch (the sim has no crowding), so two that arrive
// together would stand in one spot. Each spreads to a stable side of the road by its id, easing out over the first
// MERGE_EASE m past the junction. Ants keep their own lanes; bosses and flyers keep to the middle.
const MERGE_EASE = 1.5;
function mergeLane(e, ends) {
  if (!e || e.boss || e.flying || e.type === 'ant') return 0;
  const k = (e.d - (ends.get(e.pathId) ?? Infinity)) / MERGE_EASE;
  return k > 0 ? Math.min(1, k) * ((e.id * 0.7548776662 % 1) - 0.5) * 0.9 : 0;
}
function flyingHeight(y, id, t) {
  return Math.max(2.2, y) + 0.105 * Math.sin(t * 6 + id);
}
// v2.1 tier trait cues: the regen plus (with a dark rim: a pale green plus alone vanished on the grass at
// phone size), the shield bubble (pale against the black tier's dark coat) and the angry heat and steam.
const HEAL_TINT = 0x86f593, HEAL_RIM = 0x174f24, HEAL_GLOW = 0x1f8a3a, SHIELD_TINT = 0xdcebff, ANGRY_GLOW = 0xb3200c,
  STEAM = 0xffffff;
const quarterTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
// v2.1 leaf trap pop: a popped animal hops this long (seconds, view only).
const HOP_TIME = 0.45;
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
    this.runners = new LeakRunners(this, gold);
    this.bars = this.layers.layer(
      'bars',
      this.layers.own(new THREE.PlaneGeometry(1, 1)),
      this.layers.own(new THREE.MeshBasicMaterial()),
      640,
    );
    this.bars.mesh.renderOrder = 3;
    this.byId = new Map();
    this.last = new Map();
    this.bosses = new Map();
    this.dead = [];
    this.free = [];
    this.params = {};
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
    this.tick = 0;
    this.shells = new Map();
    this.hops = new Map();
    this.stamps = new WeakMap();
    this.indexFrame = 0;
    this.poses = new WeakMap();
    this.frustum = new THREE.Frustum();
    this.matrix = new THREE.Matrix4();
    this.sphere = new THREE.Sphere();
    // Turns the flat ground-decal quad to face the camera (the shield bubble); the camera's right axis.
    this.facing = new THREE.Quaternion();
    this.shieldMatrix = new THREE.Matrix4();
    this.shieldBasis = new THREE.Matrix4();
    this.shieldScale = new THREE.Vector3();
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
    this.bosses.clear();
    this.knownBosses.clear();
    this.last.clear();
    this.hits.clear();
    this.staggered.clear();
    this.sticky.clear();
    this.hitClock = 0;
    this.byId.clear();
    this.layers.clear();
    this.shells.clear();
    this.hops.clear();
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
  hit(id) {
    this.hits.set(id, this.hitClock);
  }
  // v2.1: a leaf trap popped under these animals. View-only: the hop plays even when control recovery (D3)
  // blocks the sim's toss.
  hop(ids) {
    for (const id of ids ?? []) this.hops.set(id, this.clock);
  }
  // How far into its hop an animal is, 0..1 (null when it is not hopping).
  hopPhase(id) {
    const start = this.hops.get(id);
    if (start === undefined) return null;
    const f = (this.clock - start) / HOP_TIME;
    if (f >= 1 || f < 0) { this.hops.delete(id); return null; }
    return f;
  }
  // A flipped animal (e.bare) shows a pale ring underfoot while its armour does not count.
  bareMark(e, x, z, ground) {
    if (e.bare > 0) this.fx.mark(x, ground + 0.04, z, 0.3 + 0.5 * e.size, 0x9fd3ff, 0.5, 0.8);
  }
  // A hero hit slows and dazes its target (§20.15); the sim flag wins when it exists.
  stagger(id, time = FEEL.staggerTime) {
    this.staggered.set(id, this.clock + time);
  }
  dazed(e) {
    const own = e.stagger ?? e.staggerT ?? e.dazed;
    if (typeof own === 'number') return own > 0;
    if (typeof own === 'boolean') return own;
    const until = this.staggered.get(e.id);
    return until !== undefined && until > this.clock;
  }
  // Amber while honey holds an enemy: the sim's own timer if it reports one, else being in a pool.
  honeyed(e) {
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
    // The rim: the same plus a little larger, just behind the bright one.
    for (let i = 0; i < 2; i++) {
      const grow = i ? 1 : 1.3, pad = i ? 0 : 0.12 * size, rim = i ? HEAL_TINT : HEAL_RIM, d = i ? 0 : -0.06;
      const x=px+back.x*d, y=py+back.y*d, z=pz+back.z*d;
      const length=size*grow, width=size*.34+2*pad;
      this.fx.pieces.confetti.add(billboard(this.camera,x,y,z,length,width,size*.2),rim);
      this.fx.pieces.confetti.add(billboard(this.camera,x,y,z,width,length,size*.2),rim);
    }
  }
  // v2.1 shield (검은): a pale bubble facing the camera until the first hit breaks it (two decals).
  bubble(x, y, z, r, id, t, lean = false) {
    const rings = this.fx.ringLayer;
    const shimmer = 0.5 + 0.5 * Math.sin(t * 4.2 + id * 1.9);
    // Slightly toward the camera so the film lies over the body, not through it.
    const d=r*.55, px=x+this.toCamera.x*d, py=y+this.toCamera.y*d, pz=z+this.toCamera.z*d;
    const matrix=this.shieldMatrix.copy(this.shieldBasis).scale(this.shieldScale.set(r,1,r)).setPosition(px,py,pz);
    if (!lean) {
      const film=rings.add(matrix,SHIELD_TINT);
      rings.mesh.geometry.attributes.aMark.setXYZ(film,0.001,1,0.08+0.06*shimmer);
    }
    const rim=rings.add(matrix,SHIELD_TINT);
    rings.mesh.geometry.attributes.aMark.setXYZ(rim,0.86,1,0.66+0.3*shimmer);
    if (lean) return;
    const c = 0.93 * r * Math.cos(t * 2.4 + id), n = 0.93 * r * Math.sin(t * 2.4 + id), R = this.right, U = this.up;
    this.fx.facingStar(px + c * R.x + n * U.x, py + c * R.y + n * U.y,
      pz + c * R.z + n * U.z, 0.07 + 0.04 * shimmer, 0xffffff);
  }
  headHeight(e) {
    if (!e) return 1;
    const type = e.enemy ?? e.type;
    if (e.boss) return (ENEMIES[type]?.size ?? 1.4) * 2 * artScale(type, true);
    const shape = this.model(e.type === type ? variant(e) : type);
    return shape.height * artScale(type, false) * (e.elite ? 1.35 : 1);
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
  body(layer, matrix, flash = 0, tint = 0, tier = 0) {
    const i = layer.add(matrix),
      attr = layer.mesh.geometry.attributes;
    attr.aHit.setXYZ(i, flash, tint, tier);
  }
  // Champions (crowned elites) get a thicker, gold-framed bar (§20.6).
  bar(x, y, z, width, hp, champion = false) {
    const tall = champion ? 0.25 : 0.145, inner = champion ? 0.17 : 0.088;
    if (champion) this.bars.add(billboard(this.camera,x,y,z-.006,width+.07,tall+.07,1),0xffcf4a);
    this.bars.add(billboard(this.camera,x,y,z,width,tall,1),champion ? 0x3c1f26 : 0x503a40);
    const w = (width - 0.038) * Math.min(1, Math.max(0.008, hp));
    this.bars.add(billboard(this.camera,x+(w-width+.038)/2,y+.004,z+.008,w,inner,1),
      hp < 0.28 ? 0xff755b : champion ? 0xff9c3a : 0xffc65d);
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
    p.ability = e.ability;
    p.abilityT = e.abilityT;
    p.hpFrac = hp;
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
    this.batches.sync(rec, sticky ? 0xffc56a : 0xffffff, Math.max(0, 1 - hitAge / FEEL.flash) * this.feel.flash);
    if (e.hidden) this.body(this.model('mound'), place(e.x, ground, e.z, 2.3, 1.4, 2.3, e.yaw));
    if (root.visible && (!e.hidden || e.revealed)) {
      const head = root.position.y + this.headHeight(e) + 0.25;
      if (this.dazed(e))
        for (let i = 0; i < 4; i++) {
          const a = t * 5 + i * Math.PI / 2;
          this.fx.facingStar(x + 0.75 * Math.cos(a), head + 0.06 * Math.sin(a * 2), z + 0.75 * Math.sin(a), 0.12, 0xffe27a);
        }
      if (sticky && dt > 0 && Math.random() < 0.12) this.fx.burst('drop', x, ground + 0.15, z, 1, 0xf0a52a, 0.5);
    }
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
  update(s, dt, t, realDt, lean = false) {
    this.cacheJunctions(s.openPaths);
    this.clock += dt;
    const tick = Math.floor(this.clock * 14);
    const emit = tick !== this.tick;
    this.tick = tick;
    this.matrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.matrix);
    this.facing.copy(this.camera.quaternion).multiply(quarterTurn);
    this.shieldBasis.makeRotationFromQuaternion(this.facing);
    this.camera.getWorldDirection(this.toCamera).negate();
    this.right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    this.up.setFromMatrixColumn(this.camera.matrixWorld, 1);
    let warned = 0;
    for (const e of s.enemies) {
      const boss = e.boss || this.knownBosses.has(e.id);
      this.sphere.center.set(e.x, e.y + 0.7, e.z);
      this.sphere.radius = boss ? 5 : Math.max(2.2, e.size * 3.5);
      if ((!boss || lean) && !this.frustum.intersectsSphere(this.sphere)) {
        const rig = boss && this.bosses.get(e.id);
        if (rig && rig.rig.root.visible) {
          rig.rig.root.visible=false;
          this.batches.sync(rig);
        }
        continue;
      }
      // Keep every small body moving, even between gait samples. Active hits,
      // flips, warnings and status changes take the current pose immediately.
      const small = lean && !boss && !e.elite && (this.camera.position.y>32 || e.type==='ant' || e.type==='mouse')
        && !e.hidden && !e.rolling && !e.bare && !e.rushWarn && !e.angry && !e.healing && !this.dazed(e)
        && !this.hits.has(e.id) && !this.hops.has(e.id);
      const cached = small && this.poses.get(e);
      const strideMask = e.type==='ant' || e.type==='mouse' ? 3 : 1;
      if (cached && this.indexFrame-cached.frame<=strideMask && ((this.indexFrame+e.id)&strideMask)) {
        const x=e.x+cached.dx,z=e.z+cached.dz,y=cached.y;
        this.body(cached.layer,cached.matrix.setPosition(x,y,z),0,cached.tint,e.tier);
        if (e.flying) this.fx.mark(x,cached.ground+.037,z,cached.radius,0x33213c,.31,0);
        if (e.hp<e.maxHp) this.bar(x,cached.top+.24,z,cached.width,e.hp/e.maxHp);
        if (e.shield) this.bubble(x,y+cached.height*.5,z,.62*cached.height+.22,e.id,t,true);
        continue;
      }
      const ground = this.terrain.height(e.x, e.z),
        hp = e.hp / e.maxHp;
      const size = artScale(e.type, boss);
      const hitStart = this.hits.get(e.id);
      const hitAge = hitStart === undefined ? 99 : this.hitClock - hitStart;
      const k = Math.max(0, 1 - hitAge / FEEL.squashTime);
      const offset = size * k * THREE.MathUtils.clamp(e.size * FEEL.hitOffsetRadius, FEEL.hitOffsetMin, FEEL.hitOffsetMax);
      const norm = offset ? Math.hypot(e.hitX, e.hitZ) || 1 : 1;
      const ant = e.type === 'ant', emergence = Math.min(1,e.d);
      const lateral = ant ? emergence*antLane(e.id) : mergeLane(e, this.ownEnds);
      const along = ant ? emergence * .13 * Math.sin(e.id * 17.17) : 0;
      const x = e.x + offset * e.hitX / norm + lateral*Math.cos(e.yaw) + along*Math.sin(e.yaw);
      const z = e.z + offset * e.hitZ / norm - lateral*Math.sin(e.yaw) + along*Math.cos(e.yaw);
      if (!small || e.flying) this.fx.mark(x, ground + 0.037, z, e.size * size * 1.2, 0x33213c, e.flying ? 0.31 : 0.53, 0);
      if (boss) {
        this.shellPhase = 0;
        if (e.type === 'kingbeetle') for (const b of s.bosses) if (b.id === e.id) this.shellPhase = b.phase;
        this.boss(e, dt, t, ground, hp, hitAge, x, z);
        continue;
      }
      const phase = ant ? e.d*(6.5+.6*Math.sin(e.id))+e.id*2.39996 : e.d*5.9+e.id*1.73,
        walk = Math.sin(phase),
        fly = e.flying;
      const hop = e.type === 'toad' ? 0.38 : ant ? 0.19 : 0.067;
      const sticky = this.honeyed(e);
      const rushing = e.rush === true && e.type !== 'toad';
      // Honey drags the feet: a lower hop and a slight squat (§20.16).
      const base = fly ? ground + Math.min(1,e.spawnT / .45) * flyingHeight(e.y, e.id, t) - (sticky ? 0.25 : 0) :
        ground + Math.abs(walk) * hop * (sticky ? 0.35 : 1);
      // v2.1 enrage (붉은): a hurt red animal runs faster, wears the rush red and throbs.
      const angry = e.angry === true;
      const flash = Math.max(Math.max(0, 1 - hitAge / FEEL.flash), angry ? 0.08 + 0.06 * Math.sin(t * 15 + e.id) : 0) *
        this.feel.flash;
      const type = variant(e),
        layer = this.model(type);
      // Respect the gameplay radius, including elite size; artist radii include tails and wings.
      const scale = size * e.size / (ENEMIES[e.type]?.size || e.size);
      const sx = scale * (1 + (FEEL.squashXZ - 1) * k) * (fly ? 1 + 0.13 * Math.sin(t * 15 + phase) * (sticky ? 0.4 : 1) : 1);
      const sy = scale * (1 - (1 - FEEL.squashY) * k) * (sticky ? 0.93 : 1);
      const tint = e.frozen ? 1 : e.stunned ? 4 : sticky ? 6 : rushing || angry ? 7 : e.poison ? 2 : e.wet ? 3 : 0;
      let y = base,
        rx = e.rolling ? phase * 1.4 : 0;
      // v2.1 leaf trap: popped animals hop and somersault; a flipped one lands on its back and stays belly-up
      // while it is stopped and bare.
      const toss = fly ? null : this.hopPhase(e.id), belly = toss === null && e.bare > 0 && e.stunned > 0;
      if (toss !== null) {
        y += 0.9 * 4 * toss * (1 - toss);
        rx += Math.PI * toss * (e.bare > 0 ? 1 : 2);
      } else if (belly) rx = Math.PI;
      // The model stands on its feet: lift it while it turns so it never dips into the ground.
      if (e.rolling || toss !== null || belly) y += layer.height * scale * 0.5 * (1 - Math.cos(rx));
      if (!fly) this.bareMark(e, x, z, ground);
      const matrix = place(x,y,z,sx,sy,scale*(1+(FEEL.squashXZ-1)*k),e.yaw,rx,walk*.06);
      if (small) {
        const c=cached || {matrix:new THREE.Matrix4()};
        if (!cached) this.poses.set(e,c);
        c.frame=this.indexFrame; c.layer=layer; c.matrix.copy(matrix); c.tint=tint;
        c.dx=x-e.x; c.dz=z-e.z; c.y=y; c.ground=ground; c.height=layer.height*scale; c.top=base+c.height;
        c.width=Math.max(.86,e.size*size*1.35); c.radius=e.size*size*1.2;
      }
      this.body(layer, matrix, flash, tint,
        e.hidden ? 0 : e.tier ?? 0);
      if (e.hidden && e.revealed)
        this.body(this.model('mole', true), place(x, y + 0.08, z, scale, scale, scale, e.yaw), flash, tint, e.tier ?? 0);
      const top = base + (e.hidden && e.revealed ? this.model('mole', true).height : layer.height) * scale;
      if (e.elite) this.crowns.add(place(x, top + 0.02, z, scale * 1.15, scale * 1.15, scale * 1.15, e.yaw));
      // Champions always show their (thicker) bar so the threat reads before the first hit.
      const barY = top + (e.elite ? 0.42 * scale + 0.06 : 0.24);
      if (hp < 1 || e.elite) this.bar(x, barY, z, Math.max(0.86, e.size * size * 1.35) * (e.elite ? 1.18 : 1), hp, e.elite);
      const visibleBody = !e.hidden || e.revealed;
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
        this.bubble(x, base + layer.height * scale * 0.5, z, 0.62 * layer.height * scale + 0.22, e.id, t, lean);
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
      }
    for (const id of this.staggered.keys()) if (this.staggered.get(id) <= this.clock) this.staggered.delete(id);
    for (const id of this.sticky.keys()) if (this.sticky.get(id) <= this.clock) this.sticky.delete(id);
    for (const id of this.hops.keys()) if (this.clock - this.hops.get(id) >= HOP_TIME) this.hops.delete(id);
    this.updateDead(dt, s.phase === 'victory' ? this.fx.festivalAge : t, s);
    this.runners.update(dt > 0 || s.phase === 'lost' ? realDt : 0);
    this.hitClock += realDt;
    const hitDuration = Math.max(FEEL.squashTime, FEEL.flash, FEEL.bossFlinchTime);
    for (const id of this.hits.keys()) if (this.hitClock - this.hits.get(id) >= hitDuration) this.hits.delete(id);
    this.layers.flush();
  }
  takeBoss(id, type) {
    const rig = this.bosses.get(id) ?? this.batches.attach(this.assets.rig('makeBoss', type), 'boss/' + type);
    this.bosses.delete(id);
    this.shells.delete(id);
    return rig;
  }
  leak(e, s, spawn) {
    const old = this.find(e.id) ?? spawn;
    const boss = e.type === 'bossLeak';
    const scale = artScale(e.enemy, boss) * (old?.elite ? 1.35 : 1);
    const flying = old?.flying ?? ENEMIES[e.enemy]?.traits.includes('flying');
    const y = old?.y ?? FLIGHT.height;
    const altitude = flying ? (boss ? y : flyingHeight(y, e.id, s.t)) : 0;
    this.runners.start(e, old, s, scale, altitude);
  }
  kill(e, story = true) {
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
    const lane = e.enemy === 'ant' ? antLane(e.id) : mergeLane(old, this.ownEnds);
    d.x += lane*Math.cos(d.yaw);
    d.z -= lane*Math.sin(d.yaw);
    d.scale = artScale(e.enemy, e.boss) * (e.elite ? 1.35 : 1);
    d.age = 0;
    d.big = !!(e.elite || e.boss || (ENEMIES[e.enemy]?.size ?? 0) >= 0.75);
    d.boss = e.boss;
    d.sit = e.boss && story && e.enemy === 'bear';
    d.rig = e.boss ? this.takeBoss(e.id, e.enemy) : null;
    d.popped = false;
    if (d.rig) d.rig.rig.root.visible = true;
    const length = Math.hypot(e.x, e.z) || 1;
    d.dx = length === 1 && e.x === 0 ? 0.6 : e.x / length;
    d.dz = e.z / length;
    this.dead.push(d);
    if (e.boss) {
      this.feel.bossDeath();
      this.fx.burst('coin', e.x, e.y + 0.7, e.z, 28, 0xffffff, 4.4);
      this.fx.ring(e.x, e.z, 3.8, 0xffcf70, 0.6);
      this.fx.burst('confetti', e.x, e.y + 1, e.z, 22, 0xffc368, 3.4);
    } else if (e.elite) this.feel.hitStop();
  }
  updateDead(dt, t, s) {
    // A view attached after the victory tick has no bear kill event to replay.
    if (s.phase === 'victory' && !this.dead.some(d => d.sit)) {
      const rig = this.batches.attach(this.assets.rig('makeBoss', 'bear'), 'boss/bear');
      this.dead.push({ sit: true, age: 0, scale: artScale('bear', true), rig });
    }
    let n = 0;
    for (const d of this.dead) {
      d.age += dt;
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
      const tumble = d.big ? FEEL.tumbleTime : 0,
        popEnd = tumble + FEEL.popTime;
      const arc = tumble ? Math.min(1, d.age / tumble) : 0;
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
          this.fx.poof(x, y, z, d.big);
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
