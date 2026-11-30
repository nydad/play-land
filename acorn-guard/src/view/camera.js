import * as THREE from 'three';
import { FEEL } from './feel.js';
import { sharedRun } from '../sim/world.js';

export function routesOf(map) {
  const routes = new Map();
  for (const path of map.paths) {
    const lengths = [0],
      points = path.points;
    for (let i = 1; i < points.length; i++)
      lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    routes.set(path.id, { ...path, lengths, length: lengths[lengths.length - 1], shared: new Map() });
  }
  // v2.2: the last stretch two roads share after they meet (sim/world.js), so a merged stretch is drawn once.
  for (const a of routes.values())
    for (const b of routes.values()) {
      const run = a === b || a.air || b.air ? 0 : sharedRun(a.points, b.points);
      if (run > 0) a.shared.set(b.id, run);
    }
  return routes;
}
// Out contains x,z and the tangent yaw. Distances follow the sim's polyline exactly.
export function sampleRoute(path, d, out) {
  let i = 1;
  while (i < path.lengths.length - 1 && d > path.lengths[i]) i++;
  const a = path.points[i - 1],
    b = path.points[i],
    dx = b[0] - a[0],
    dz = b[1] - a[1];
  const u = THREE.MathUtils.clamp((d - path.lengths[i - 1]) / (path.lengths[i] - path.lengths[i - 1] || 1), 0, 1);
  out.x = a[0] + dx * u;
  out.z = a[1] + dz * u;
  out.yaw = Math.atan2(dx, dz);
  return out;
}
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
    this.tourSeconds = null;
    this.tourLeg = 0;
    this.overview = false;
  }
  // The intro sweep (§20.19): CHAPTERS[].tour { paths, seconds } lists the lanes to follow from
  // their burrows to the barn, one after another within `seconds`. Without it, the first new
  // ground lane is swept in FEEL.tourTime.
  open(ids, tour = null) {
    const listed = Array.isArray(tour?.paths) && tour.paths.length ? tour.paths : null;
    const legs = (listed ?? [ids.find((id) => !this.routes.get(id)?.air) ?? ids[0]])
      .map((id) => this.routes.get(id)).filter((route) => route && route.length > 0);
    this.tour = legs.length ? legs : null;
    this.tourSeconds = Number.isFinite(tour?.seconds) && tour.seconds > 0 ? tour.seconds : null;
    this.tourLeg = 0;
    this.tourT = 0;
    this.snap = !!this.tour;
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
      let left = Infinity,
        right = -Infinity,
        top = Infinity,
        bottom = -Infinity;
      for (const r of this.map.regions) {
        if (r.chapter > s.chapter && s.mode !== 'endless') continue;
        left = Math.min(left, r.rect[0]);
        right = Math.max(right, r.rect[2]);
        top = Math.min(top, r.rect[1]);
        bottom = Math.max(bottom, r.rect[3]);
      }
      x = (left + right) / 2;
      z = (top + bottom) / 2;
      distance = this.fitGround(left - 2, top - 4, right + 2, bottom + 2, x, z);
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
      const opening = s.chapter === 1 && s.mode !== 'endless';
      const total = this.tourSeconds ?? (opening ? FEEL.openingTourTime : FEEL.tourTime);
      const per = total / this.tour.length;
      const leg = Math.min(this.tour.length - 1, Math.floor(this.tourT / per));
      // Cut, not glide, from one lane's barn end to the next lane's burrow.
      if (leg !== this.tourLeg) { this.tourLeg = leg; this.snap = true; }
      const route = this.tour[leg];
      const k = Math.min(1, (this.tourT - leg * per) / per);
      const u = k * k * (3 - 2 * k);
      sampleRoute(route, u * route.length, this.sample);
      x = this.sample.x;
      z = this.sample.z;
      if (opening && leg === this.tour.length - 1) {
        // Chapter 1 opening (§20.19): start at the north burrow, glide down the lane and settle on
        // the barn. The camera waits there until control starts, then returns to the hero.
        const b = this.map.barn;
        x = THREE.MathUtils.lerp(x, b.x, u * u);
        z = THREE.MathUtils.lerp(z, b.z, u * u);
        distance *= 1.12;
      }
      this.tourT += dt;
      if (this.tourT >= total && !opening) this.tour = null;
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
    // Behind the camera (far down the map in a wide, close view) the projection comes out mirrored: an edge
    // arrow must flip its direction (v2.1).
    out.behind = v.z > 1;
    return out;
  }
}
