import * as THREE from 'three';
import { FEEL } from './feel.js';
import { place } from './instances.js';

// Revolve the clay pot, straw binding and the acorn peeking over its rim together.
function jarGeometry() {
  const rings = [
    [0, 0, 0x875335], [0.28, 0, 0xa16c49], [0.38, 0.18, 0x79a99a],
    [0.36, 0.47, 0x96bbae], [0.29, 0.59, 0x709e91], [0.33, 0.62, 0xe7bb74],
    [0.33, 0.66, 0xffdb93], [0.29, 0.67, 0x709e91], [0.35, 0.70, 0x96bbae],
    [0.35, 0.76, 0xc5d6ad], [0.23, 0.75, 0x62442d], [0.18, 0.74, 0xffc15c],
    [0.19, 0.85, 0xffbd55], [0.21, 0.86, 0xab673a], [0.17, 0.94, 0xaf7543],
    [0.04, 0.97, 0x7c5034], [0.03, 1.04, 0x81543a], [0, 1.05, 0x81543a],
  ];
  const geometry = new THREE.LatheGeometry(rings.map(([r, y]) => new THREE.Vector2(r, y)), 14);
  const colors = new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
  const palette = rings.map(([, , tint]) => new THREE.Color(tint));
  for (let i = 0; i < colors.count; i++) {
    const c = palette[i % rings.length];
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  geometry.setAttribute('color', colors);
  return geometry;
}

export class LeakRunners {
  constructor(enemies, material) {
    this.enemies = enemies;
    const layers = enemies.layers;
    this.jars = layers.layer('stolenJars', layers.own(jarGeometry()), material, 8);
    this.active = [];
    this.free = [];
    this.trees = enemies.terrain.map.decor.filter(d => d.kind === 'pine' || d.kind.startsWith('maple'));
  }
  clear() {
    for (const r of this.active) this.release(r);
    this.active.length = 0;
  }
  release(r) {
    this.enemies.batches.remove(r.rig);
    r.rig = null;
    this.free.push(r);
  }
  start(e, old, state, scale, altitude) {
    // 3.5.0 오소리 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): a badger that tunnelled in broke out at the door itself (view/index.js
    // 'breach'): no runner crosses the yard.
    if (e.breach) return;
    const { terrain } = this.enemies;
    const { barn } = terrain.map;
    let door = terrain.routes.get(old?.pathId)?.points.at(-1);
    if (!door) {
      const x = old?.x ?? barn.x, z = old?.z ?? barn.z;
      for (const p of Object.values(barn.doors))
        if (!door || Math.hypot(p[0] - x, p[1] - z) < Math.hypot(door[0] - x, door[1] - z)) door = p;
    }
    const r = this.free.pop() ?? {};
    r.boss = e.type === 'bossLeak';
    r.rig = r.boss ? this.enemies.takeBoss(e.id, e.enemy) : null;
    r.layer = r.boss ? null : this.enemies.model(e.enemy === 'snail' && old?.armor === 0 ? 'snail_cracked' : e.enemy);
    r.scale = scale;
    r.elite = !!old?.elite;
    r.tier = old?.tier ?? 0;
    r.radius = r.rig ? (old?.size ?? 1.4) * scale : r.layer.radius * scale;
    r.altitude = altitude;
    r.jar = true;
    r.bounce = 0.24;
    this.away(r, door[0], door[1], barn, state);
  }
  // 3.6.0 겨울 황금 두꺼비: a slick toad the leader caught (or one that reached the door) hops home from where it is, away from the barn, with
  // nothing in its arms: no jar, a higher hop, a king's crown.
  home(e, old, state, scale) {
    const { barn } = this.enemies.terrain.map;
    const r = this.free.pop() ?? {};
    r.boss = false;
    r.rig = null;
    r.layer = this.enemies.model('toad');
    r.scale = scale;
    r.elite = old?.king === true;
    r.tier = 0;
    r.radius = r.layer.radius * scale;
    r.altitude = 0;
    r.jar = false;
    r.bounce = 0.9;
    this.away(r, e.x, e.z, barn, state);
  }
  // The run: from (x, z) to the nearest tree on the far side from the barn, or straight out, FEEL.leakRunDistance at most.
  away(r, x, z, barn, state) {
    const outX = x - barn.x, outZ = z - barn.z;
    let dx = outX, dz = outZ, nearest = Infinity;
    for (const tree of this.trees) {
      if (tree.chapter > state.chapter || tree.until <= state.chapter) continue;
      const tx = tree.x - x, tz = tree.z - z, distance = Math.hypot(tx, tz);
      if (distance < nearest && tx * outX + tz * outZ > 0) {
        nearest = distance;
        dx = tx;
        dz = tz;
      }
    }
    r.x = x;
    r.z = z;
    r.yaw = Math.atan2(dx, dz);
    r.startYaw = Math.atan2(-outX, -outZ);
    r.distance = Math.min(nearest, FEEL.leakRunDistance * (r.boss ? 1.25 : 1));
    r.age = r.dust = 0;
    this.active.push(r);
  }
  update(dt) {
    const { terrain, fx, batches } = this.enemies;
    let count = 0;
    for (const r of this.active) {
      r.age += dt;
      const pickupTime = r.altitude > 0 ? FEEL.leakLandingTime : FEEL.jarLiftTime;
      const lift = Math.min(1, r.age / pickupTime);
      const run = THREE.MathUtils.clamp((r.age - pickupTime) / (FEEL.leakTime - pickupTime), 0, 1);
      const travel = r.distance * run * (0.55 + 0.45 * run);
      const x = r.x + Math.sin(r.yaw) * travel, z = r.z + Math.cos(r.yaw) * travel;
      const ground = terrain.height(x, z);
      const step = run * Math.PI * 6, hop = Math.abs(Math.sin(step));
      // Flyers descend to the jar, then carry it back up along the escape route.
      const descent = r.altitude * (1 - THREE.MathUtils.smoothstep(lift, 0, 1));
      const carryY = ground + r.altitude * THREE.MathUtils.smoothstep(run, 0, 1) + hop * r.radius * r.bounce;
      const y = carryY + descent;
      if (run >= 1) {
        fx.poof(x, y, z, r.boss);
        this.release(r);
        continue;
      }
      const turn = r.yaw - r.startYaw;
      const yaw = r.startYaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * lift;
      const crouch = 1 - 0.19 * Math.sin(lift * Math.PI);
      const size = r.scale, tilt = 0.08 * Math.sin(step);
      if (r.rig) {
        const { root } = r.rig.rig;
        root.visible = true;
        root.position.set(x, y, z);
        root.scale.set(size, size * crouch, size);
        root.rotation.set(0, yaw, tilt, 'YXZ');
        const p = this.enemies.params;
        p.speed = run > 0 ? 2 : 0;
        p.flying = r.altitude > 0;
        p.hpFrac = 1;
        p.hitT = 99;
        p.ability = null;
        p.abilityT = 0;
        p.t = r.age;
        r.rig.rig.update(dt, p);
        batches.sync(r.rig);
      } else {
        this.enemies.body(r.layer, place(x, y, z, size, size * crouch, size, yaw, 0, tilt), 0, 0, r.tier);
        if (r.elite) this.enemies.crowns.add(place(x, y + r.layer.height * size * crouch, z, size * 1.15));
      }
      const jar = Math.max(0.60, r.radius * 0.86);
      if (r.jar) this.jars.add(place(
        x + r.radius * (0.8 * Math.cos(yaw) + 0.65 * Math.sin(yaw)),
        carryY + lift * r.radius * 0.38,
        z + r.radius * (0.65 * Math.cos(yaw) - 0.8 * Math.sin(yaw)), jar, jar, jar, yaw, 0, tilt,
      ));
      fx.mark(x, ground + 0.037, z, r.radius * 1.15, 0x33213c, 0.4, 0);
      r.dust -= dt;
      if (r.dust <= 0) {
        fx.burst('dust', x, ground + 0.08, z, r.boss ? 3 : 1, 0xd6b68b, r.boss ? 1.4 : 0.8);
        r.dust = FEEL.dustInterval;
      }
      this.active[count++] = r;
    }
    this.active.length = count;
  }
}
