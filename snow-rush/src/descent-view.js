import * as T from 'three';
import { RaceView } from './renderer.js';
import { RiderModel } from './rider.js';
import { picture, texture, sceneTextures, group } from './gfx.js';
import { panorama } from './village-panorama.js';
import { pictures } from './village-party.js';
import { makeSky } from './village-land.js';
import { paintTown, lightCity } from './descent-gl-materials.js';
import { CityBlock, street } from './descent-gl-mesh.js';
import { blocks } from './descent-gl-blocks.js';
import { deck } from './descent-gl-decks.js';
import { building, streetProps, finishGate } from './descent-gl-street.js';
import { Rewards } from './descent-gl-rewards.js';

const BLOCK = 84;
export class DescentView extends RaceView {
  clear() {
    super.clear();
    this.paint = this.rewards = null;
  }
  async init(j, progress = () => {}) {
    this.clear();
    this.race = j;
    const v = j.village,
      theme = (this.theme = v.theme);
    const photo = texture(panorama(await picture(pictures[theme])), false);
    let stamp = performance.now();
    const step = async (n) => {
      progress(n);
      await new Promise(requestAnimationFrame);
      if (this.gl.getContext().isContextLost()) throw Error('Lost WebGL context');
      stamp = performance.now();
    };
    this.high = this.settings.quality === 'high';
    const lean = this.touch && !this.high;
    const scene = (this.scene = new T.Scene());
    lightCity(scene, theme);
    this.sky = makeSky(scene, photo, theme);
    // Looking downhill, the skyline should sit below a horizontal ray.
    this.sky.material.uniforms.horizon.value += v.grade * 0.89;
    const houses = blocks(v);
    await step(0.19);
    const paint = (this.paint = paintTown(v, houses, this.sky, lean));
    await step(0.29);
    for (let start = -BLOCK; start < v.length + 236; start += BLOCK) {
      const end = start + BLOCK,
        root = group(scene);
      const data = new CityBlock(v, lean);
      street(data, start, end);
      let last = end;
      for (const h of v.houses)
        if (h.a >= start && h.a < end) {
          deck(data, h);
          last = Math.max(last, h.b);
        }
      for (const h of houses)
        if (h.a >= start && h.a < end) {
          building(data, h);
          last = Math.max(last, h.b);
        }
      if (end > 0 && start < v.length + 75) streetProps(data, start, end);
      if (start <= v.length && end > v.length) finishGate(data);
      data.bake(root, paint);
      this.chunks.push({ start, end: last, root });
      if (performance.now() - stamp > 12) await step(0.3 + (0.36 * Math.max(0, start)) / (v.length + 236));
    }
    this.riders = [new RiderModel(scene, 0, photo, lean)];
    this.rewards = new Rewards(scene, j, lean);
    this.configure();
    this.resize();
    this.update(0, []);
    await step(0.77);
    this.gl.compile(scene, this.camera);
    await step(0.89);
    const maps = sceneTextures(scene);
    let i = 0;
    for (const map of maps) {
      this.gl.initTexture(map);
      if (performance.now() - stamp > 12) await step(0.9 + (0.072 * i) / maps.size);
      i++;
    }
    this.draw();
    this.ready = true;
    progress(0.99);
  }
  reset(j) {
    this.race = j;
    this.rewards.reset(j);
    this.configure();
    this.update(0, []);
    this.draw();
  }
  sliceDetail() {
    const level = this.budget.level;
    this.riders[0].setDetail(this.high ? 1 : [1, 0.82, 0.61, 0.38, 0.2][level]);
    this.range = this.scene.fog.far = [223, 206, 185, 165, 149][level];
    this.scene.fog.near = this.range * 0.218;
  }
  slingProjection() {
    return this.race.lens.slingProjection(this.race);
  }
  project(x, y, z) {
    return this.race.lens.project(x, y, z);
  }
  update(dt, events = []) {
    const j = this.race,
      l = j.lens,
      cam = this.camera,
      p = j.me,
      s = p.s ?? -p.z;
    cam.position.copy(l.eye);
    cam.rotation.set(-l.pitch, -l.yaw, l.roll || 0, 'YXZ');
    cam.fov = l.fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    for (const chunk of this.chunks) chunk.root.visible = chunk.end > s - 26 && chunk.start < s + this.range + 3;
    this.sky.position.copy(cam.position);
    const ray = this.paint.sight.value;
    ray.set(p.x - l.eye.x, p.y + 0.89 - l.eye.y, p.z - l.eye.z, 0);
    const distance = ray.length();
    ray.multiplyScalar(1 / distance);
    ray.w = distance;
    this.paint.seconds.value = this.settings.motion ? j.seconds : 0;
    this.riders[0].update(null, p, j.seconds, p);
    this.rewards.update(j, dt, events, cam, this.settings.motion, this.canvas.height);
  }
}
