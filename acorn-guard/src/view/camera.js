import * as THREE from 'three';
import { FEEL } from './feel.js';
import { framingMode, clearingFrame, regionBounds, FOV, PITCH } from './framing.js';
import { sampleRoute } from '../sim/world.js';
export { routes as routesOf, sampleRoute } from '../sim/world.js';

// 3.3.0 the leader-entrance nudge: its length (s), how far it steps toward the entrance (m) and how much it moves in (a share of the distance).
const KICK = 0.7, KICK_STEP = 0.8, KICK_ZOOM = 0.04;
export class CameraFollow {
  constructor(map, routes) {
    this.map = map;
    this.routes = routes;
    // 3.4.0: the regions open now on the endless forest's board (sim.openRegions; null elsewhere: the map's own regions and bounds).
    this.regions = null;
    this.openBox = null;
    this.boxOf = null;
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.25, 600);
    this.point = new THREE.Vector3();
    this.projected = new THREE.Vector3();
    this.screenPoint = {};
    this.sample = {};
    this.pitch = PITCH;
    this.zoom = 1;
    // 3.2.0 flow: the pixels the hero is carried to the right while a side panel stands at the left (setSideShift); 0 with none.
    this.sideShift = 0;
    this.resize(1, 1);
    this.reset();
  }
  // 3.4.0: a board swap (view/index.js useBoard).
  useMap(map, routes) {
    this.map = map;
    this.routes = routes;
    this.frame = null;
  }
  // The ground the camera keeps to: the map's bounds, or on the endless forest the box around the open regions (the story map's bounds through
  // wave 24, 12 m further north from the 솔숲 opening at 25, the whole board from 97).
  bounds() {
    const regions = this.regions;
    if (!regions) return this.map.bounds;
    if (this.boxOf !== regions) {
      this.openBox = regionBounds(regions);
      this.boxOf = regions;
    }
    return this.openBox;
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.camera.aspect = w / h;
    this.frame = null;
    this.camera.updateProjectionMatrix();
    this.halfFov = Math.tan((this.camera.fov * Math.PI) / 360);
  }
  reset() {
    this.snap = true;
    this.lastX = this.lastZ = null;
    this.leadX = this.leadZ = 0;
    this.bossTime = 0;
    this.kickT = 0;
    this.ultTime = 0;
    this.ultRadius = 0;
    this.bossId = null;
    this.tour = null;
    this.tourSeconds = null;
    this.hold = null;
    this.overview = false;
    // 5.0.0: the frame of a v5 stage's overview (roadFrame), null elsewhere.
    this.wide = null;
    // 5.0.0: the shot view/director.js asks for this frame ({ x, z, zoom, raise, w } or null), laid over the camera's own place by its weight.
    this.cine = null;
    // 5.1.0: how a v5 board stands back from a horde (view/crowd.js CrowdEye) and that board's stage; null elsewhere.
    this.crowd = null;
    this.stage5 = 0;
  }
  // The intro sweep (§20.19): CHAPTERS[].tour { paths, seconds } lists the lanes to follow from
  // their burrows to the barn, one after another within `seconds`. Without it, the first new
  // ground lane is swept in FEEL.tourTime.
  // hold (3.1.4): { x, z, seconds } — the tour first rests that long on one burrow (a level-up), then sweeps the lanes in what is left.
  open(ids, tour = null, hold = null) {
    const listed = Array.isArray(tour?.paths) && tour.paths.length ? tour.paths : null;
    const legs = (listed ?? [ids.find((id) => !this.routes.get(id)?.air) ?? ids[0]])
      .map((id) => this.routes.get(id)).filter((route) => route && route.length > 0);
    this.tour = legs.length ? legs : null;
    this.tourSeconds = Number.isFinite(tour?.seconds) && tour.seconds > 0 ? tour.seconds : null;
    this.tourT = 0;
    this.hold = this.tour && hold && hold.seconds > 0 ? hold : null;
    this.snap = !!this.tour;
  }
  boss(id, x, z) {
    this.bossId = id;
    this.bossX = x;
    this.bossZ = z;
    this.bossTime = FEEL.introTime;
  }
  // 3.3.0 a leader walks in: the picture is pushed a step toward where it entered and in a little, then settles (KICK seconds). `power` is
  // 0-1 (the shake setting: 0 leaves the camera alone, which reduced motion does).
  kick(x, z, power = 1) {
    if (!(power > 0)) return;
    const dx = x - this.point.x, dz = z - this.point.z, n = Math.hypot(dx, dz) || 1;
    this.kickX = dx / n;
    this.kickZ = dz / n;
    this.kickP = Math.min(1, power);
    this.kickT = KICK;
  }
  // 3.1.4: a short close look at a place no animal stands at (a burrow that has just levelled up), in the boss framing.
  shot(x, z, seconds) {
    this.bossId = null;
    this.bossX = x;
    this.bossZ = z;
    this.bossTime = seconds;
  }
  ultimate(x, z, radius) {
    this.ultX = x;
    this.ultZ = z;
    this.ultRadius = radius;
    this.ultTime = FEEL.ultFrameTime;
  }
  update(s, dt, feel) {
    const h = s.hero,
      a = this.camera.aspect;
    const width = (a < 1 ? 15 : Math.max(22, a * 16)) * (this.crowd ? this.crowd.width(this.stage5) / 15 : 1);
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
    if (this.crowd) { x += this.crowd.x; z += this.crowd.z; }
    if (this.tour && s.phase !== 'chapterIntro') {
      this.tour=null;
      this.snap=true;
    }
    const chapter=s.mode==='endless' ? Infinity : s.chapter;
    // 3.4.0: the overview frames the open regions (the endless forest's grow with its clearings).
    const regions=this.regions ?? this.map.regions;
    if (!this.frame || this.frameChapter!==chapter || this.frameRegions!==regions) {
      this.frame=clearingFrame(regions,chapter,a);
      this.frameChapter=chapter;
      this.frameRegions=regions;
    }
    const mode=framingMode(s,this,feel);
    if (mode==='victory') {
      x = s.barn.x;
      z = s.barn.z + 2.4;
      // Keep both the seated pair and the fireworks in frame even after a close zoom.
      distance = Math.max(20, width * 0.86 / (2 * this.halfFov * a));
    } else if (mode==='overview') {
      const frame=this.wide ?? this.frame;
      x=frame.x; z=frame.z;
      if (this.tour) {
        const total=this.tourSeconds ?? FEEL.tourTime, hold=this.hold?.seconds ?? 0;
        if (this.tourT<hold) {
          // A level-up: rest on the burrow, easing in and out of the clearing's frame.
          const focus=Math.sin(Math.PI*this.tourT/hold)**0.5*0.92;
          x=THREE.MathUtils.lerp(x,this.hold.x,focus);
          z=THREE.MathUtils.lerp(z,this.hold.z,focus);
          distance=THREE.MathUtils.lerp(frame.distance,distance,focus);
        } else {
          const progress=Math.min(1,(this.tourT-hold)/Math.max(0.5,total-hold)), leg=Math.min(this.tour.length-1,Math.floor(progress*this.tour.length));
          const u=progress*this.tour.length-leg, route=this.tour[leg];
          sampleRoute(route,u*u*(3-2*u)*route.length,this.sample);
          // Each sweep starts and ends on the clearing.
          const focus=Math.sin(Math.PI*u)**2*(chapter===1 ? 0.18 : 0.65);
          x=THREE.MathUtils.lerp(x,this.sample.x,focus);
          z=THREE.MathUtils.lerp(z,this.sample.z,focus);
          distance=THREE.MathUtils.lerp(frame.distance,distance,chapter===1 ? 0 : focus);
        }
        this.tourT+=dt;
        if (this.tourT>=total) { this.tour=null; this.hold=null; }
      } else distance=frame.distance;
    } else if (mode==='hero') {
      x = h.x;
      z = h.z;
    } else if (mode==='barrage') {
      // Reserve the central playfield for the entire landing circle, including
      // the near edge on wide monitors and the side edges on narrow phones.
      const radius = this.ultRadius + 1.6;
      distance = Math.max(distance, radius / (this.halfFov * Math.min(a, 1) * 0.70));
      const safeX = Math.max(0, distance * this.halfFov * a * 0.68 - radius);
      const safeZ = Math.max(0, distance * this.halfFov * 0.64 - radius);
      x = THREE.MathUtils.clamp(x, this.ultX - safeX, this.ultX + safeX);
      z = THREE.MathUtils.clamp(z, this.ultZ - safeZ, this.ultZ + safeZ);
    } else if (mode==='boss') {
      let b;
      for (const e of s.enemies)
        if (e.id === this.bossId) {
          b = e;
          break;
        }
      x = b?.x ?? this.bossX;
      z = b?.z ?? this.bossZ;
      distance *= 0.71;
    }
    // 3.2.0 flow: a short landscape screen's tray is a side panel at the left (ui/index.js syncSide). The hero is carried to the middle of
    // what it leaves: the camera aims that many pixels (of the ground at its target's depth) to his left. Not in the overview, the victory
    // frame or the barrage's framing, which place the picture themselves; it eases in and out with the camera's own follow.
    if (this.sideShift > 0 && mode !== 'overview' && mode !== 'victory' && mode !== 'barrage')
      x -= this.sideShift / this.w * distance * 2 * this.halfFov * a;
    this.bossTime = Math.max(0, this.bossTime - dt);
    let nudge = 0;
    if (this.kickT > 0) {
      const u = 1 - this.kickT / KICK;
      nudge = Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u) * this.kickP;
      this.kickT = Math.max(0, this.kickT - dt);
    }
    const bounds = this.bounds();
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
    let push = 1 - KICK_ZOOM * nudge, shiftX = 0, shiftZ = 0;
    if (this.cine && this.cine.w > 0) {
      const { w } = this.cine;
      push *= 1 + (this.cine.zoom - 1) * w;
      // (raise: how far above the middle of the picture the place stands, as a share of its height.)
      const south = this.cine.raise * 2 * this.halfFov * this.distance * push / Math.sin(this.pitch);
      shiftX = (THREE.MathUtils.clamp(this.cine.x, bounds.minX, bounds.maxX) - this.point.x) * w;
      shiftZ = (THREE.MathUtils.clamp(this.cine.z, bounds.minZ, bounds.maxZ) + south - this.point.z) * w;
    }
    c.position.set(
      this.point.x + shiftX + feel.x + (nudge ? this.kickX * KICK_STEP * nudge : 0),
      this.distance * push * Math.sin(this.pitch),
      this.point.z + shiftZ + this.distance * push * Math.cos(this.pitch) + feel.z + (nudge ? this.kickZ * KICK_STEP * nudge : 0),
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
