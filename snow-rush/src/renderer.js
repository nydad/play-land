import * as T from 'three';
import { FrameBudget, handheld } from './quality.js';
import { group, batch, disposeTree, sceneTextures, picture, texture } from './gfx.js';
import { damp, lerp, smooth, clamp } from './course.js';
import { START_TIME } from './race.js';
import { Landscape, CHUNK, skyBox, snowNoise } from './terrain.js';
import { Backcountry } from './backcountry.js';
import { RiderModel } from './rider.js';
import { GhostView } from './ghost-view.js';
import { Furniture } from './furniture.js';
import { Wake } from './spray.js';
import { Landing } from './landing.js';
import { CityBuildings } from './city-buildings.js';
import { CityTrack } from './city-track.js';
import { Scenery } from './scenery.js';

export async function preload(c) {
  return Promise.all([
    picture(c.data.sky + '.webp'),
    c.city ? null : picture('firs.webp'),
    document.fonts.load('italic 800 24px Race'),
  ]);
}

const glOptions = {
  alpha: false,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
};
const software = (gl) => {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return !!ext && /SwiftShader|llvmpipe|software rasterizer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
};

// Probe on the actual race canvas. Creating a separate WebGL context just
// to query its name doubles startup work on some mobile browsers.
export function automaticContext(canvas) {
  try {
    const gl = canvas.getContext('webgl2', { ...glOptions, failIfMajorPerformanceCaveat: true });
    if (!gl) return null;
    if (!software(gl)) return gl;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    /* The light renderer can still use a 2D context. */
  }
  return null;
}

export class RaceView {
  constructor(canvas, options, context = null) {
    this.canvas = canvas;
    this.settings = options;
    this.gl = new T.WebGLRenderer({ canvas, context, ...glOptions });
    this.gl.autoClear = true;
    this.camera = new T.PerspectiveCamera(62, 1, 0.09, 680);
    this.camera.rotation.order = 'YXZ';
    this.high = options.quality === 'high';
    this.touch = handheld();
    this.budget = new FrameBudget(this.high ? 2 : 4);
    this.scale = 1;
    this.range = 238;
    this.software = software(this.gl.getContext());
    this.resize();
  }
  resize() {
    const w = Math.max(1, this.canvas.clientWidth),
      h = Math.max(1, this.canvas.clientHeight);
    this.w = w;
    this.h = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const ratio = devicePixelRatio || 1;
    const pixels = this.high ? (this.touch ? 1850000 : 3840000) : this.touch ? 1320000 : 2360000;
    const value = Math.min(Math.sqrt(pixels / (w * h)), ratio, this.touch && !this.high ? 1.85 : 2) * this.scale;
    const dw = Math.round(w * value),
      dh = Math.round(h * value);
    if (this.canvas.width !== dw || this.canvas.height !== dh) this.gl.setSize(dw, dh, false);
  }
  clear() {
    if (this.scene) disposeTree(this.scene);
    this.ready = false;
    this.ghost =
      this.scene =
      this.race =
      this.course =
      this.places =
      this.wake =
      this.landing =
      this.furniture =
      this.land =
      this.back =
      this.sky =
        null;
    this.chunks = [];
    this.riders = [];
    this.gl.renderLists.dispose();
  }
  async init(race, progress = () => {}) {
    this.clear();
    this.race = race;
    this.course = race.course;
    const c = this.course,
      stage = c.data;
    const [pano, firs] = await preload(c);
    progress(0.19);
    let since = performance.now();
    const yieldFrame = async (n) => {
      progress(n);
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (this.gl.getContext().isContextLost()) throw Error('Lost WebGL context during course load');
      since = performance.now();
    };
    this.scene = new T.Scene();
    this.scene.background = new T.Color(stage.fog);
    this.scene.fog = new T.Fog(stage.fog, 28, 238);
    this.scene.add(
      new T.HemisphereLight(stage.light, c.zone === 2 ? 0xc0c9ff : 0xceebff, c.zone === 2 ? 1.93 : 2.04),
    );
    const sun = new T.DirectionalLight(stage.sun, c.zone === 1 ? 2.6 : 2.49);
    sun.position.set(15 * stage.shadeSide, 19, -11);
    this.scene.add(sun);
    const rim = new T.DirectionalLight(c.zone === 1 ? 0xffc6cf : 0xabcfff, c.zone === 2 ? 0.88 : 1.04);
    rim.position.set(-13 * stage.shadeSide, 6, 4);
    this.scene.add(rim);
    const photo = texture(pano, false);
    const noise = snowNoise();
    this.sky = skyBox(this.scene, photo, c);
    this.reduced = this.settings.quality === 'low' || (this.settings.quality === 'auto' && this.software);
    const lean = this.reduced || (this.touch && this.settings.quality !== 'high');
    this.land = c.city ? new CityTrack(c, noise, photo, lean) : new Landscape(c, firs, noise, lean, photo);
    this.back = c.city ? new CityBuildings(c, lean, photo) : new Backcountry(c, this.land, firs);
    this.furniture = new Furniture(c, this.land, this.scene);
    this.places = c.city ? null : new Scenery(c, this.land, this.furniture, this.scene);
    this.chunks = [];
    // Share long builds with the browser. In particular, let mobile Safari
    // paint the load screen and process orientation or background changes.
    if (performance.now() - since > 24) await yieldFrame(0.26);
    for (let start = -CHUNK * 3; start < c.length + 260; start += CHUNK) {
      const root = group(this.scene);
      root.visible = start < 265;
      this.chunks.push({ start, root });
      this.land.ground(root, start);
      this.back.build(root, start);
      const props = this.furniture.build(root, start);
      this.places?.build(props, start);
      batch(props, this.furniture.coat, this.furniture.lamps);
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        // Avoid first-use sphere calculation during high speed travel.
        if (o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        o.matrixAutoUpdate = false;
        o.matrixWorldAutoUpdate = false;
      });
      if (performance.now() - since > 22)
        await yieldFrame(0.26 + (0.5 * (start + CHUNK * 3)) / (c.length + 260 + CHUNK * 3));
    }
    this.land.finish();
    this.wake = new Wake(this.scene, c, this.reduced);
    if (c.city) this.landing = new Landing(this.scene);
    this.riders = [];
    for (const p of race.riders) {
      this.riders.push(new RiderModel(this.scene, p.id, photo, this.reduced));
      if (performance.now() - since > 22) await yieldFrame(0.76 + (0.12 * this.riders.length) / race.riders.length);
    }
    this.aim = { yaw: undefined, grade: undefined };
    this.configure();
    this.resize();
    this.update(0, []);
    await yieldFrame(0.9);
    // Compile even when parallel shader compilation isn't available. Include
    // hidden chunks, so crossing e.g. the ice tunnel never uploads the atlas
    // and builds a GPU program on the same racing frame.
    // Submit shader work before uploading textures. Avoid compileAsync's
    // open-ended polling when a backgrounded tab loses its GL context.
    this.gl.compile(this.scene, this.camera);
    await yieldFrame(0.905);
    const maps = sceneTextures(this.scene);
    let uploaded = 0;
    for (const map of maps) {
      this.gl.initTexture(map);
      uploaded++;
      if (performance.now() - since > 12) await yieldFrame(0.905 + (0.075 * uploaded) / maps.size);
    }
    progress(0.98);
    if (this.gl.getContext().isContextLost()) throw Error('Lost WebGL context during course load');
    this.resize();
    this.draw();
    this.ready = true;
  }
  // Keep all meshes and compiled shaders for an instant same-course restart.
  reset(race, seeking = false) {
    const c = race.course;
    this.race = race;
    this.course = c;
    this.furniture.c = c;
    if (this.places) this.places.c = c;
    this.wake.reset(c);
    this.aim = { yaw: undefined, grade: undefined };
    if (!seeking) this.configure();
    this.update(0, []);
    this.draw();
  }
  configure() {
    this.riders[0].equip(this.race.kit || 0);
    if (this.race.ghost && !this.ghost) this.ghost = new GhostView(this.scene);
    if (this.high !== (this.settings.quality === 'high')) {
      this.high = !this.high;
      this.budget = new FrameBudget(this.high ? 2 : 4);
      this.scale = 1;
      this.resize();
    }
    this.budget.reset();
    this.distances = new Set();
    this.scene.traverse((o) => {
      if (o.material?.uniforms?.farZ) this.distances.add(o.material.uniforms.farZ);
    });
    this.sliceDetail();
  }
  sliceDetail() {
    const level = this.budget.level;
    this.range = [238, 219, 205, 185, 165][level];
    this.fine = this.high ? 1 : (this.touch ? [0.78, 0.64, 0.49, 0.33, 0.21] : [1, 1, 0.79, 0.56, 0.4])[level];
    this.scene.fog.far = this.range;
    for (const f of this.distances) f.value = this.range - 7;
  }
  pose(dt) {
    const r = this.race,
      c = r.course,
      p = r.me,
      t = r.time,
      s = p.s;
    const cam = this.camera,
      portrait = clamp((1.18 - cam.aspect) / 0.7);
    const st = smooth((t + START_TIME) / (START_TIME - 1.46)),
      end = smooth(r.finishTime / 1.55);
    let sense = this.settings.motion === false ? 0.28 : 1;
    const stride = smooth(p.v / 51);
    const fov =
      lerp(50 + portrait * 16, 57 + 10 * stride + (5 * p.boostEase + 5.9 * p.rushEase) * sense + portrait * 11, st) -
      end * 11;
    const speed = clamp(p.v / 52, 0, 1);
    let fx = lerp(4.13 + portrait * 0.73, 5.52 + portrait * 1.24 + stride * 0.48, st);
    let base = c.base(s) + p.x * c.bank(s);
    const h = p.deck + p.y;
    // Ease the vertical framing across gaps. The reference floor can
    // change by a storey under the rider within a single physics step.
    const targetClearance = p.air ? clamp(h - c.deck(s, p.x), 0, 6) : 0;
    const aim = this.aim;
    const fresh = aim.yaw == null || dt === 0;
    const jumpHeight = (aim.clearance = fresh ? targetClearance : damp(aim.clearance, targetClearance, 15, dt));
    // Follow the launch arc with the camera above the rider's eyeline.
    // The player stays low in frame to reveal the landing and the side
    // street. Avoid a pitch snap when crossing a wall under the sled.
    const flight = c.city && p.air ? Math.sin(Math.PI * clamp(p.air / p.hang)) * smooth(p.hang / 0.92) : 0;
    const glide = (aim.glide = fresh ? flight : damp(aim.glide, flight, 13, dt));
    const heightBias = c.city
      ? -glide * (2.3 + 0.45 * portrait)
      : jumpHeight * (0.225 - 0.065 * portrait) + p.onRamp * 0.29;
    fx += glide * (1.27 - 0.17 * portrait);
    const rise = h + p.onRamp - heightBias;
    const behind = fx;
    const slope = clamp((c.base(s + 15) - c.base(s - 6)) / 21, -0.34, 0.06);
    let grade = (c.base(s + 14) - c.base(s - 8)) / 22;
    const preview = c.city ? 23 + glide * 11 : 20;
    const yaw = Math.atan((c.center(s + preview) - c.center(s - 6)) / (preview + 6));
    if (fresh) {
      aim.yaw = yaw;
      aim.grade = grade;
    }
    aim.yaw = damp(aim.yaw, yaw, 10, dt);
    aim.grade = damp(aim.grade, grade, 9, dt);
    const groundAngle = Math.atan(c.dx(s));
    const over = 1 - st,
      offset = -over * 2.51 - end * 2.66;
    const a = groundAngle + offset;
    const height =
      lerp(1.66, (c.city ? 3.59 : 3.04) - 0.33 * stride + portrait * 0.34 - p.boostEase * 0.22, st) - 0.92 * end;
    const lift = height - slope * fx * Math.cos(offset);
    const wobble = r.shake * sense * 0.089;
    const lag = clamp(p.vx * 0.047, -0.82, 0.82);
    let eyeX = c.center(s) + p.x * 0.974 - Math.sin(a) * behind - lag;
    let eyeZ = -s + Math.cos(a) * behind;
    // Keep the chase rig on the alley side of a vertical wall when a
    // rider just missed the next terrace. In a drop, rise over its eaves.
    let terrace = c.roof(-eyeZ);
    if (terrace && s > terrace.b && h + 1.5 < c.floor(-eyeZ, eyeX - c.center(-eyeZ)) - c.base(-eyeZ)) {
      const targetDistance = Math.max(0.45, s - terrace.b - 0.13);
      const remaining = Math.min(1, targetDistance / (eyeZ + s));
      eyeX = lerp(c.center(s) + p.x, eyeX, remaining);
      eyeZ = lerp(-s, eyeZ, remaining);
      terrace = c.roof(-eyeZ);
    }
    let minEyeY = -Infinity;
    if (terrace) {
      const at = c.center(-eyeZ);
      // When the rider is in the alley, keep the view on that side even
      // while hopping. Blend out the constraint once the tub clears the lip.
      const margin = clamp((c.deck(-eyeZ, terrace.lo) + 0.12 - h) * 1.55);
      if (p.x < terrace.lo) eyeX = lerp(eyeX, Math.min(eyeX, at + terrace.lo - 0.55), margin);
      if (p.x > terrace.hi) eyeX = lerp(eyeX, Math.max(eyeX, at + terrace.hi + 0.55), margin);
      minEyeY = c.floor(-eyeZ, eyeX - at) + c.ramp(-eyeZ, eyeX - at) + 1.27;
    }
    // Arc around the side of a kicker when the sled skims its very
    // edge. The same line of sight applies one frame after the lip.
    if (c.city && !p.onRamp && p.y < 1.92) {
      for (const lip of c.ramps) {
        if (lip.s < s - 9) continue;
        if (lip.s > s + 11) break;
        const side = Math.sign(p.x - lip.x);
        const d = Math.abs(p.x - lip.x) - lip.width * 0.5;
        // Just past the lip a steered tub can already be behind the
        // face while its centre sits slightly inboard of the side rail.
        if (d < -0.85 || d >= 1.1 || (d < 0 && lip.s > s)) continue;
        const padEdge = c.center(-eyeZ) + lip.x + side * (lip.width * 0.5 + 0.59);
        const amount =
          smooth((1.1 - d) / 0.7) *
          smooth((d + 0.85) / 0.56) *
          smooth((1.92 - p.y) / 0.7) *
          smooth((s + 11 - lip.s) / 5) *
          smooth((lip.s + 9 - s) / 5);
        eyeX += side * Math.max(0, (padEdge - eyeX) * side) * amount;
      }
    }
    // When the tub is descending just beyond a wall, the line of
    // sight can graze the lip even with the camera above the roof.
    if (terrace && !terrace.down && terrace.b < s && s - terrace.b < 3.5) {
      const f = (s - terrace.b) / (s + eyeZ);
      const x = lerp(c.center(s) + p.x, eyeX, f) - c.center(terrace.b);
      const lip = c.floor(terrace.b, x) + c.ramp(terrace.b, x);
      const center = base + h + p.onRamp + 0.72;
      if (lip > center) minEyeY = Math.max(minEyeY, center + Math.min(9, (lip - center + 0.12) / f));
    }
    // Rise over the parapet immediately but descend smoothly once clear.
    const liftEye = Math.max(0, minEyeY - (base + lift + rise));
    const up = (aim.clear = fresh ? liftEye : Math.max(liftEye, damp(aim.clear, liftEye, 11, dt)));
    cam.position.set(
      eyeX + wobble * Math.sin(t * 93),
      base + lift + rise + up + wobble * Math.cos(t * 81) - p.land * 0.092,
      eyeZ,
    );
    if (over > 0.00001 || end > 0.001) {
      cam.lookAt(c.center(s) + p.x, base + 1.022 + h, -s);
    }
    const look = c.city ? clamp(p.vx * 0.0054 - p.x * 0.006, -0.113, 0.113) : 0;
    const pan = (aim.pan = fresh ? look : damp(aim.pan, look, 7, dt));
    const idealYaw = -aim.yaw - 0.016 * p.steer - pan;
    const pitch =
      Math.atan(aim.grade * Math.cos(aim.yaw)) -
      (c.city ? 0.208 : 0.155) -
      up * 0.094 -
      (c.city ? 0.097 * glide : 0.015 * jumpHeight) +
      0.007 * speed +
      0.015 * p.boostEase -
      0.03 * portrait;
    const ready = smooth(st * 1.39 - 0.39) * (1 - smooth(end * 5));
    cam.rotation.set(
      lerp(cam.rotation.x, pitch, ready) - p.land * 0.015,
      lerp(cam.rotation.y, idealYaw, ready),
      sense * (0.031 * p.carve + 0.021 * Math.sin(t * 41) * r.shake + 0.37 * c.bank(s)) * ready,
      'YXZ',
    );
    if (eyeZ + s < behind * 0.72 && c.city && end === 0 && st === 1) {
      cam.lookAt(c.center(s) + p.x, base + h + p.onRamp + 0.88, -s);
      cam.rotation.x += 0.12;
    }
    cam.fov = fov;
    if (this.replayAngle === 1) {
      // Side-biased front mount. Ease towards the trail centre near a wall.
      const f = 4.92 + portrait * 1.26,
        forward = f * Math.cos(groundAngle);
      const x = clamp(p.x + 0.92 * Math.cos(t * 0.77), 1.27 - c.width(s + forward), c.width(s + forward) - 1.27);
      cam.position.set(
        c.center(s + forward) + x,
        Math.max(
          c.floor(s + forward, x) + 0.62,
          base + 2.32 + slope * forward + h - jumpHeight * 0.15 + p.onRamp * 0.77,
        ),
        -s - forward,
      );
      const near = c.ramp(s + forward, x);
      cam.position.y = Math.max(cam.position.y, c.floor(s + forward, x) + near + 0.95);
      cam.lookAt(c.center(s) + p.x, base + 0.82 + h + p.onRamp, -s);
      cam.rotation.z = 0.025 * p.carve * sense;
      cam.fov = 46 + portrait * 14 + stride * 5;
    } else if (this.replayAngle === 2) {
      let tight = 0;
      for (const [i, part] of c.data.sectors.entries()) {
        if (part[2] === 'ice')
          tight = Math.max(tight, smooth((s - part[0] + 28) / 27) * smooth((c.data.sectors[i + 1][0] + 36 - s) / 25));
      }
      for (const gate of c.gates) tight = Math.max(tight, 1 - smooth((Math.abs(s - 5 - gate.s) - 5) / 38));
      const distance = lerp(9.2, 6.36, tight);
      const z = s - distance;
      const x = clamp(p.x * 0.56 + Math.sin(0.42 * t) * 3.44, -c.width(z) + 2, c.width(z) - 2);
      const alt = Math.min(lerp(12.88, 6.15, tight), lerp(9.24, 4.76, tight) + p.y * 0.73);
      cam.position.set(c.center(z) + x, c.base(z) + alt + p.deck, -z);
      const ahead = 2.6;
      cam.lookAt(c.center(s + ahead) + p.x * 0.82, base + 0.42 + p.deck + p.y * 0.8 + p.onRamp * 0.85, -s - ahead);
      cam.fov = 60 + portrait * 11;
    }
    if (r.aiming || (!this.replayAngle && r.sling && t < 0.42)) {
      const w = r.aiming ? 1 : 1 - smooth(Math.max(0, t) / 0.42);
      const power = r.sling.power;
      // Keep the entire elastic fork visible, even on very narrow phones.
      const depth =
        Math.max(6.58 + portrait * 0.49, 3.58 / (cam.aspect * Math.tan(((57 + portrait * 11) * Math.PI) / 360))) +
        power * 0.44;
      const dist = depth / Math.hypot(1, c.dx(s));
      cam.position.lerp(
        new T.Vector3(
          c.center(s) + p.x * 0.61 - c.dx(s) * dist,
          base + p.deck + 3.93 + portrait * 0.03 - slope * depth + 0.48 * power,
          -s + dist,
        ),
        w,
      );
      cam.fov = lerp(cam.fov, 57 + portrait * 11, w);
      cam.rotation.set(
        lerp(
          cam.rotation.x,
          Math.atan(slope) - Math.atan((3.93 + portrait * 0.03 + 0.48 * power) / depth) + 0.313,
          w,
        ),
        lerp(cam.rotation.y, -groundAngle, w),
        cam.rotation.z * (1 - w),
        'YXZ',
      );
    }
    if (this.replayAngle) {
      // Put the sled above the scrub bar in shallow landscape windows.
      cam.setViewOffset(this.w, this.h, 0, this.h * (portrait ? 0.018 : 0.059), this.w, this.h);
    } else if (cam.view?.enabled) cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    this.sky.material.uniforms.seconds.value = this.settings.motion ? t : 0;
  }
  slingProjection() {
    const c = this.course,
      p = this.race.me,
      cam = this.camera;
    const point = (s, x) => {
      const a = new T.Vector3(c.center(s) + x, c.floor(s, x), -s);
      const depth = -a.clone().applyMatrix4(cam.matrixWorldInverse).z;
      a.project(cam);
      return {
        x: (a.x * 0.5 + 0.5) * this.w,
        y: (0.5 - a.y * 0.5) * this.h,
        k: this.h / (2 * Math.tan((cam.fov * Math.PI) / 360) * Math.max(1, depth)),
      };
    };
    return { left: point(0, -2.8), right: point(0, 2.8), rider: point(p.s, p.x) };
  }
  update(dt, events) {
    let p = this.race.me,
      s = p.s;
    const close = this.race.time < -1.47 || this.race.done || this.replayAngle > 0;
    this.riders[0].setDetail(close ? 1 : this.fine);
    for (const { start, root } of this.chunks) {
      root.visible = start + CHUNK > s - (close ? this.range : 21) && start < s + this.range;
    }
    this.pose(dt);
    this.furniture.update(this.race, dt);
    this.landing?.update(this.race);
    this.places?.update(this.race);
    for (let i = 0; i < this.riders.length; i++)
      this.riders[i].update(this.course, this.race.riders[i], this.race.time, p, this.replayAngle);
    this.ghost?.update(this.course, this.race.shadow, this.race.time, p);
    this.wake.update(this.race, dt, events, this.gl.domElement.height, this.riders[0].board, this.camera);
  }
  draw() {
    this.gl.render(this.scene, this.camera);
  }
  adaptive(ms) {
    if (!this.budget.sample(ms)) return;
    this.scale = [1, 0.89, 0.79, 0.69, 0.59][this.budget.level];
    this.resize();
    this.sliceDetail();
  }
}
