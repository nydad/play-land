import * as THREE from 'three';
import { FEEL } from './feel.js';
import { routesOf, sampleRoute, smooth } from './roads.js';

export { routesOf, sampleRoute };

export class CameraFollow {
  constructor(map, routes) {
    this.map = map;
    this.routes = routes;
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.25, 600);
    this.point = new THREE.Vector3();
    this.projected = new THREE.Vector3();
    this.screenPoint = {};
    this.sample = {};
    this.overview = false;
    this.pitch = THREE.MathUtils.degToRad(55);
    this.zoom = 1;
    this.resize(1, 1);
    this.reset();
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.halfFov = Math.tan((this.camera.fov * Math.PI) / 360);
  }
  reset() {
    this.snap = true;
    this.lastX = this.lastZ = null;
    this.leadX = this.leadZ = 0;
    this.bossTime = 0;
    this.ultTime = 0;
    this.ultRadius = 0;
    this.bossId = null;
    this.tour = null;
    this.overview = false;
  }
  // The tour of a stage's new road: `stretches` as Terrain.start() returns them. A road that runs into an
  // older one is flown from the junction straight to its new burrow and back; a first road is followed
  // from its burrow to the barn. Several openings share the time, with a cut between them.
  open(stretches, seconds = FEEL.tourTime) {
    this.tour = null;
    if (!stretches?.length) return;
    const legs = [];
    for (const { road, from, to, out } of stretches) {
      const leg = { route: out ? null : road.route, from, to, ax: 0, az: 0, bx: 0, bz: 0 };
      if (out) {
        sampleRoute(road.route, to, this.sample);
        leg.ax = this.sample.x;
        leg.az = this.sample.z;
        sampleRoute(road.route, from, this.sample);
        leg.bx = this.sample.x;
        leg.bz = this.sample.z;
      }
      legs.push(leg);
    }
    this.tour = { legs, seconds };
    this.tourT = 0;
    this.tourLeg = 0;
    this.snap = true;
  }
  boss(id, x, z) {
    this.bossId = id;
    this.bossX = x;
    this.bossZ = z;
    this.bossTime = FEEL.introTime;
  }
  ultimate(x, z, radius) {
    this.ultX = x;
    this.ultZ = z;
    this.ultRadius = radius;
    this.ultTime = FEEL.ultFrameTime;
  }
  // Fit the ground rectangle in perspective, leaving room for the HUD above the far edge.
  fitGround(left, top, right, bottom, x, z) {
    const near = bottom - z, far = z - top;
    const sin = Math.sin(this.pitch), cos = Math.cos(this.pitch);
    return Math.max(
      Math.max(right - x, x - left) / (this.halfFov * this.camera.aspect * 0.94) + near * cos,
      near * (sin / (this.halfFov * 0.88) + cos),
      far * (sin / (this.halfFov * 0.74) - cos),
    );
  }
  update(s, dt, feel) {
    const h = s.hero,
      a = this.camera.aspect;
    const width = a < 1 ? 15 : Math.max(22, a * 16);
    let distance = width / (2 * this.halfFov * a * this.zoom);
    const dx = h.x - (this.lastX ?? h.x), dz = h.z - (this.lastZ ?? h.z);
    const step = Math.hypot(dx, dz);
    this.lastX = h.x;
    this.lastZ = h.z;
    const stride = h.moving && step > 0.001 ? Math.min(1.4, h.speed * 0.23) / step : 0;
    let aheadX = dx * stride, aheadZ = dz * stride;
    let nearest, radiusSq = 49;
    for (const e of s.enemies) {
      if (e.hidden && !e.revealed) continue;
      const d = (e.x - h.x) ** 2 + (e.z - h.z) ** 2;
      if (d < radiusSq) { nearest = e; radiusSq = d; }
    }
    if (nearest) {
      const weight = 0.25 * (1 - radiusSq / 49);
      aheadX += (nearest.x - h.x) * weight;
      aheadZ += (nearest.z - h.z) * weight;
    }
    const damping = 1 - Math.exp(-dt * 2.8);
    this.leadX += (aheadX - this.leadX) * damping;
    this.leadZ += (aheadZ - this.leadZ) * damping;
    // Leave the brief event banners above the combat area on tall phones.
    let x = h.x + this.leadX, z = h.z + this.leadZ - (a < 1 ? 1 / this.zoom : 0);
    if (a >= 1 && s.chapter === 1) {
      const [hx, hz] = this.map.heroStart;
      const home = Math.max(0, 1 - Math.hypot(h.x - hx, h.z - hz) / 6);
      z += (this.map.barn.z - hz) * 0.5 * home;
    }
    if (this.tour && s.phase !== 'chapterIntro') this.tour = null;
    if (s.phase === 'victory') {
      x = s.barn.x;
      z = s.barn.z + 2.4;
      // Keep both the seated pair and the fireworks in frame even after a close zoom.
      distance = Math.max(20, width * 0.86 / (2 * this.halfFov * a));
    } else if (this.overview) {
      // The whole map, the groves that are still closed included: it never grows.
      const b = this.map.bounds;
      x = (b.minX + b.maxX) / 2;
      z = (b.minZ + b.maxZ) / 2;
      distance = this.fitGround(b.minX, b.minZ - 2, b.maxX, b.maxZ, x, z);
    } else if (feel.level > 0) {
      x = h.x;
      z = h.z;
    } else if (this.ultTime > 0 || (s.hero.casting && this.ultRadius)) {
      // Reserve the central playfield for the entire landing circle, including
      // the near edge on wide monitors and the side edges on narrow phones.
      const radius = this.ultRadius + 1.6;
      distance = Math.max(distance, radius / (this.halfFov * Math.min(a, 1) * 0.70));
      const safeX = Math.max(0, distance * this.halfFov * a * 0.68 - radius);
      const safeZ = Math.max(0, distance * this.halfFov * 0.64 - radius);
      x = THREE.MathUtils.clamp(x, this.ultX - safeX, this.ultX + safeX);
      z = THREE.MathUtils.clamp(z, this.ultZ - safeZ, this.ultZ + safeZ);
    } else if (this.bossTime > 0) {
      let b;
      for (const e of s.enemies)
        if (e.id === this.bossId) {
          b = e;
          break;
        }
      x = b?.x ?? this.bossX;
      z = b?.z ?? this.bossZ;
      distance *= 0.71;
    } else if (this.tour) {
      const { legs, seconds } = this.tour, per = seconds / legs.length;
      const i = Math.min(legs.length - 1, Math.floor(this.tourT / per));
      if (i !== this.tourLeg) {
        this.tourLeg = i;
        this.snap = true;
      }
      const leg = legs[i], k = Math.min(1, (this.tourT - i * per) / per);
      if (leg.route) {
        sampleRoute(leg.route, leg.from + (leg.to - leg.from) * smooth(k), this.sample);
        x = this.sample.x;
        z = this.sample.z;
      } else {
        // Out to the burrow while its road draws itself (Terrain keeps the same clock), a look, and home.
        const u = k < FEEL.tourBack ? smooth(k / FEEL.tourOut) : 1 - smooth((k - FEEL.tourBack) / (1 - FEEL.tourBack));
        x = leg.ax + (leg.bx - leg.ax) * u;
        z = leg.az + (leg.bz - leg.az) * u;
      }
      distance *= 1.12;
      this.tourT += dt;
      if (this.tourT >= seconds) this.tour = null;
    }
    this.bossTime = Math.max(0, this.bossTime - dt);
    const bounds = this.map.bounds;
    const framing = this.ultTime > 0;
    this.ultTime = Math.max(0, this.ultTime - dt);
    const k = this.snap ? 1 : 1 - Math.exp(-dt * (framing ? 24 : this.bossTime > 0 ? 8 : 5.8));
    x = THREE.MathUtils.clamp(x, bounds.minX, bounds.maxX);
    z = THREE.MathUtils.clamp(z, bounds.minZ, bounds.maxZ);
    this.point.x += (x - this.point.x) * k;
    this.point.z += (z - this.point.z) * k;
    this.distance = this.snap ? distance : this.distance + (distance - this.distance) * k;
    this.snap = false;
    const c = this.camera;
    c.position.set(
      this.point.x + feel.x,
      this.distance * Math.sin(this.pitch),
      this.point.z + this.distance * Math.cos(this.pitch) + feel.z,
    );
    c.rotation.order = 'YXZ';
    c.rotation.set(-this.pitch, 0, feel.roll);
    c.updateMatrixWorld();
  }
  project(x, y, z, out = this.screenPoint) {
    const v = this.projected.set(x, y, z).project(this.camera);
    out.x = (v.x + 1) * 0.5 * this.w;
    out.y = (1 - v.y) * 0.5 * this.h;
    out.onScreen = v.z >= -1 && v.z <= 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1;
    return out;
  }
}
