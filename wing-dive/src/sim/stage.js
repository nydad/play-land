import { Viewport } from './renderer.js';
import { RasterView, startCpu } from './raster-view.js';
import { FlightCamera } from './camera.js';
import { canvasFiles } from './aviator-canvas.js';
import { solve, eyeAt } from './aviator-pose.js';
import { BIOMES, MATERIALS } from './biomes.js';
import { picture, unpack, selectImages } from './assets.js';
import { surveySite } from './prepare.js';
import { installContacts } from './settlement.js';
import { unpackFeatures } from './features.js';
import { Cadence } from './session.js';
import { $ } from './instruments.js';
const step = () => new Promise(requestAnimationFrame);
const selected = __TEST__ ? new URLSearchParams(location.search).get('engine') : '';
const create = () => {
  const el = document.createElement('canvas');
  el.id = 'scene';
  el.setAttribute('aria-label', '3D 윙슈트 비행');
  $('world').replaceChildren(el);
  return el;
};
async function transferImages(images) {
  const target = {};
  for (const [key, img] of Object.entries(images)) target[key] = await createImageBitmap(img);
  return target;
}
// Avoid spin-waiting on the GPU. A single outstanding CPU bitmap prevents
// a slow fallback browser from queuing stale frames or growing memory.
export class Stage {
  constructor(fail) {
    this.engine = null;
    this.error = fail;
    this.gen = 0;
    this.scenery = -1;
    this.clock = new Cadence();
    this.follow = new FlightCamera();
    this.eye = {};
    this.pose = {};
    this.stats = {};
    this.received = 0;
    this.pending = null;
    this.delay = 0;
    this.revision = 0;
  }
  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.aspect = this.w / this.h;
    this.viewport?.resize(this.w, this.h);
    // A software adapter has no accelerated texture or triangle pipeline.
    // Keep a fixed backing store and never rescale a frame in response to load.
    this.scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1048576 / (this.w * this.h)));
    this.pw = Math.round(this.w * this.scale);
    this.ph = Math.round(this.h * this.scale);
  }
  init() {
    if (this.engine) return;
    if (selected !== 'cpu' && selected !== 'local') {
      const canvas = create();
      const opts = {
        powerPreference: 'high-performance',
        alpha: false,
        antialias: true,
        depth: true,
        stencil: false,
      };
      const context = canvas.getContext('webgl2', opts);
      if (context) {
        const debug = context.getExtension('WEBGL_debug_renderer_info');
        const name = debug ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL) : '';
        const software = /swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|microsoft basic render/i.test(
          name,
        );
        if (!software || selected === 'gpu') {
          this.viewport = new Viewport(canvas, (restored) => {
            if (canvas === this.canvas && this.viewport) this.onLost(restored);
          });
          this.canvas = canvas;
          this.engine = 'webgl';
        } else context.getExtension('WEBGL_lose_context')?.loseContext();
      }
    }
    if (!this.viewport) {
      this.canvas = create();
      this.engine =
        selected !== 'local' &&
        typeof Worker !== 'undefined' &&
        typeof OffscreenCanvas !== 'undefined' &&
        typeof createImageBitmap === 'function'
          ? 'worker'
          : 'local';
      if (this.engine === 'worker') {
        this.mail = this.canvas.getContext('bitmaprenderer', { alpha: false });
        if (!this.mail) this.blit = this.canvas.getContext('2d', { alpha: false });
      }
    }
    if (typeof Worker !== 'undefined' && this.engine !== 'local') {
      try {
        this.workerUrl = URL.createObjectURL(new Blob([__WING_WORKER__], { type: 'application/javascript' }));
        const worker = (this.worker = new Worker(this.workerUrl));
        worker.onmessage = (e) => {
          if (this.worker !== worker) {
            e.data?.image?.close?.();
            return;
          }
          this.revoke();
          if (e.data.kind !== 'ready') this.message(e.data);
        };
        worker.onerror = worker.onmessageerror = (e) => {
          if (this.worker !== worker) return;
          e.preventDefault?.();
          if (this.reject || this.scenery >= 0) this.fail(e.message || 'Worker unavailable');
          else this.stopWorker();
        };
      } catch {
        this.stopWorker();
      }
    }
    this.resize();
  }
  revoke() {
    if (this.workerUrl) URL.revokeObjectURL(this.workerUrl);
    this.workerUrl = null;
  }
  stopWorker() {
    this.worker?.terminate();
    this.worker = null;
    this.revoke();
    this.busy = false;
    this.pending = null;
    this.mail = this.blit = null;
    if (this.engine === 'worker') {
      this.engine = 'local';
      this.canvas = create();
    }
  }
  async setup(input, maps, assets, sky) {
    const worker = this.worker;
    let transfer = [];
    if (input.raster) {
      const [sprites, materials, backdrop] = await Promise.all([
        transferImages(assets),
        Promise.all(maps.map((img) => createImageBitmap(img))),
        createImageBitmap(sky),
      ]);
      transfer = [...Object.values(sprites), ...materials, backdrop];
      input.sprites = sprites;
      input.maps = materials;
      input.sky = backdrop;
    }
    if (input.gen !== this.gen || worker !== this.worker) {
      for (const img of transfer) img.close?.();
      return null;
    }
    return new Promise((resolve, reject) => {
      this.accept = resolve;
      this.reject = reject;
      worker.postMessage(input, transfer);
    });
  }
  onLost(restored) {
    if (restored) return;
    this.scenery = -1;
    this.lost = true;
    this.error(new Error('WebGL context lost'));
  }
  async survey(gen, o, raster, images, progress) {
    const { world, shade } = await unpack(o.site);
    if (this.gen !== gen) return null;
    world.slot = o.site === 1 && !!o.slot;
    progress(34, '빛과 지형을 맞추는 중');
    const [sky, maps, assets] = raster ? await images : [];
    if (this.gen !== gen) return null;
    let payload;
    const dem = world.relief.dem;
    if (this.worker) {
      const input = {
        kind: 'setup',
        gen,
        id: o.site,
        slot: world.slot,
        dem,
        shade,
        guide: raster ? world.guide : null,
        kit: o.kit,
        raster,
      };
      let timeout;
      try {
        // WebKit can drop bitmap transfers to a worker without an error event.
        // Limit both the image conversion and the wait for the first survey.
        const budget = new Promise((_, reject) => {
          timeout = setTimeout(() => reject(Error('Terrain worker timeout')), 9000);
        });
        payload = await Promise.race([this.setup(input, maps, assets, sky), budget]);
      } catch (error) {
        if (this.gen !== gen) return null;
        this.stopWorker();
        this.accept?.(null);
        this.accept = this.reject = null;
        if (__TEST__) console.warn('Running terrain preparation locally', error);
      } finally {
        clearTimeout(timeout);
      }
    }
    if (this.gen !== gen) return null;
    if (!payload) payload = surveySite(o.site, dem, shade);
    return { world, shade, payload };
  }
  async load(o, progress) {
    if (this.lost) {
      this.dispose();
      this.lost = false;
    }
    this.init();
    this.resize();
    const slot = o.site === 1 && !!o.slot;
    if (this.scenery === o.site && this.world && this.world.slot === slot && (this.kit === o.kit || this.viewport)) {
      if (this.kit !== o.kit) {
        this.viewport.pilotAt(o.kit);
        this.kit = o.kit;
      }
      this.reset();
      return this.world;
    }
    const gen = ++this.gen;
    this.scenery = -1;
    const info = BIOMES[o.site],
      raster = !this.viewport;
    const sprites = raster ? [...new Set([...canvasFiles(o.kit), canvasFiles(1)[0]])] : [];
    selectImages(info.sky, sprites);
    progress(8, '산악 지형을 불러오는 중');
    // For WebGL the worker needs only elevation data. It can build the
    // mesh, contacts and ground map as the sky and materials decode.
    const images = Promise.all([
      picture(info.sky),
      Promise.all(MATERIALS.map(picture)),
      Promise.all(sprites.map(async (name) => [name, await picture(name)])).then(Object.fromEntries),
    ]);
    const [site, [sky, maps, assets]] = await Promise.all([this.survey(gen, o, raster, images, progress), images]);
    if (this.gen !== gen || !site) return null;
    const { world, shade, payload } = site;
    this.world = world;
    progress(71, '비행 장비를 확인하는 중');
    await step();
    if (this.gen !== gen) return null;
    installContacts(world, payload.features);
    if (this.engine !== 'worker') {
      const data = { ...payload, maps, world, sky, info, shade };
      if (this.viewport) {
        this.viewport.load(data, o.kit);
        const view = this.viewport;
        const { renderer, lens, scene } = view;
        // Three r180 polls the material program until compilation finishes.
        // Do not remove those programs from a cancelled scene mid-poll.
        if (renderer.compileAsync) {
          view.preparing = true;
          try {
            await renderer.compileAsync(scene, lens);
          } finally {
            view.preparing = false;
            if (view !== this.viewport) view.dispose();
          }
        }
      } else {
        this.local?.dispose();
        const cpu = await startCpu();
        if (this.gen !== gen) return null;
        this.local = new RasterView(this.canvas, cpu);
        this.local.init(data, o.kit, assets);
      }
    }
    if (this.gen !== gen) return null;
    this.scenery = o.site;
    this.kit = o.kit;
    this.reset();
    progress(93, '이륙 지점을 확인하는 중');
    return world;
  }
  reset() {
    this.follow.reset();
    this.viewport?.follow.reset();
    this.resetMetrics();
    this.revision++;
    this.pending = null;
    this.dirty = true;
  }
  // Swap recordings between runs. Never copy a trajectory in the frame loop.
  setTrack(track) {
    if (this.viewport?.leader) this.viewport.leader.track = track;
    else if (this.local) this.local.track = track;
    else if (this.engine === 'worker' && this.worker)
      this.worker.postMessage({ kind: 'track', gen: this.gen, track });
  }
  resetMetrics() {
    this.clock.reset();
  }
  snapshot(f) {
    const p = this.stats;
    for (const key of [
      'x',
      'y',
      'z',
      'v',
      'vx',
      'vy',
      'vz',
      'terrainDistance',
      'yaw',
      'pitch',
      'bank',
      'flare',
      'tuck',
      'phase',
      'phaseTime',
      'time',
      'opening',
      'clearance',
      'rollRate',
      'brake',
      'g',
    ])
      p[key] = f[key];
    p.impact = f.impact;
    return p;
  }
  draw(f, dt, opt, t) {
    if (this.scenery < 0) return null;
    const start = performance.now();
    this.dirty = false;
    if (this.engine === 'webgl') {
      const c = this.viewport.draw(f, dt, opt, t);
      this.clock.sample(start, performance.now() - start);
      this.received++;
      return c;
    }
    const eye = eyeAt(f, solve(f, t, this.pose), this.eye);
    const c = this.follow.follow(this.world, f, eye, dt, this.aspect, opt.first, opt.look, t, opt.motion);
    if (this.engine === 'local') {
      this.local.draw(f, c, this.pw, this.ph, t, opt.first, opt.guide);
      this.clock.sample(start, performance.now() - start);
      this.received++;
    } else {
      // Capacity-one mailbox. While a frame is being drawn the next RAF
      // overwrites the waiting sample. Never queue a history of stale inputs.
      this.pending = {
        kind: 'frame',
        gen: this.gen,
        number: this.revision,
        p: this.snapshot(f),
        c,
        w: this.pw,
        h: this.ph,
        t,
        first: opt.first,
        guide: opt.guide,
      };
      this.send();
    }
    return c;
  }
  send() {
    if (this.busy || !this.pending || !this.worker) return;
    const m = this.pending;
    this.pending = null;
    this.busy = true;
    this.started = performance.now();
    this.worker.postMessage(m);
  }
  message(data) {
    if (data.kind === 'frame') {
      this.busy = false;
      if (this.gen !== data.gen || data.number !== this.revision) {
        data.image.close();
        this.send();
        return;
      }
      const image = data.image,
        canvas = this.canvas;
      if (canvas.width !== image.width || canvas.height !== image.height) {
        canvas.width = image.width;
        canvas.height = image.height;
      }
      if (this.mail) this.mail.transferFromImageBitmap(image);
      else {
        this.blit.drawImage(image, 0, 0);
        image.close();
      }
      const now = performance.now();
      this.clock.sample(now, data.ms);
      this.received++;
      this.delay = now - this.started;
      this.send();
      this.present?.();
      this.present = null;
      return;
    }
    if (this.gen !== data.gen) return;
    if (data.kind === 'error') {
      this.fail(data.message);
      return;
    }
    if (data.rows) {
      data.features = unpackFeatures(data.rows);
      data.rows = null;
    }
    this.accept?.(data);
    this.accept = this.reject = null;
  }
  fail(msg) {
    const e = new Error(msg);
    if (this.reject) {
      this.reject(e);
      this.reject = this.accept = null;
    } else this.error(e);
  }
  async prime(f, opt) {
    const gen = this.gen;
    if (this.engine === 'worker') {
      const wait = new Promise((resolve, reject) => {
        const id = setTimeout(() => reject(Error('Raster startup timed out')), 18000);
        this.present = () => {
          clearTimeout(id);
          resolve();
        };
      });
      this.draw(f, 0, opt, 0);
      await wait;
    } else this.draw(f, 0, opt, 0);
    if (this.gen === gen) {
      await step();
      await step();
    }
  }
  dispose() {
    this.gen++;
    this.scenery = -1;
    this.revision++;
    this.worker?.terminate();
    this.worker = null;
    this.revoke();
    if (!this.viewport?.preparing) this.viewport?.dispose();
    this.viewport = null;
    this.local?.dispose();
    this.local = null;
    this.engine = null;
    this.world = null;
    this.accept?.(null);
    this.accept = this.reject = null;
    this.present?.();
    this.present = null;
    this.busy = false;
    this.pending = null;
    this.mail = this.blit = null;
  }
}
