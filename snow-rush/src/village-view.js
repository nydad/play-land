import { panorama } from './village-panorama.js';
import * as T from 'three';
import { RaceView } from './renderer.js';
import { RiderModel } from './rider.js';
import { picture, texture, sceneTextures, group } from './gfx.js';
import { makeSky, snowfield, skyline } from './village-land.js';
import { buildHouses, createHouseMaterials } from './village-houses.js';
import { pictures } from './village-party.js';
import { Flock } from './village-friends.js';
import { Powder } from './village-powder.js';
import { Wishes } from './village-wishes.js';

export class VillageView extends RaceView {
  clear() {
    super.clear();
    this.paint = this.flock = this.powder = this.wishes = null;
  }
  async init(j, progress = () => {}) {
    this.clear();
    this.race = j;
    const v = j.village,
      theme = (this.theme = v.theme);
    const photo = texture(panorama(await picture(pictures[theme])), false);
    let stamp = performance.now();
    const yieldFrame = async (n) => {
      progress(n);
      await new Promise((r) => requestAnimationFrame(r));
      if (this.gl.getContext().isContextLost()) throw Error('Lost WebGL context');
      stamp = performance.now();
    };
    this.high = this.settings.quality === 'high';
    const lean = this.touch && !this.high;
    const scene = (this.scene = new T.Scene());
    const fog = [0x848fcc, 0xecacb2, 0x8ec4ed, 0xbe81be, 0xadd2f8, 0xb482a3, 0x85cce8, 0xc1d5fa][theme];
    scene.background = new T.Color(fog);
    scene.fog = new T.Fog(fog, 22, 161);
    const key = new T.DirectionalLight(
      [0xffe3bd, 0xffd4ac, 0xffeed1, 0xffdcac, 0xfff2d3, 0xffcf9a, 0xfff8ea, 0xffedcb][theme],
      2.3,
    );
    key.position.set(-12, 16, 8);
    const rim = new T.DirectionalLight(
      [0xbecfff, 0xffd6eb, 0xabeaff, 0xddadff, 0xadeaff, 0xffadf0, 0x9fd5ff, 0x93c8ff][theme],
      1.25,
    );
    rim.position.set(13, 7, -12);
    scene.add(key, rim, new T.HemisphereLight(0xf6faff, 0xb8d7ff, 2.05));
    this.sky = makeSky(scene, photo, theme);
    await yieldFrame(0.19);
    snowfield(scene, v, lean);
    await yieldFrame(0.32);
    skyline(scene, v, lean, this.sky);
    this.paint = createHouseMaterials(theme, lean, v);
    await yieldFrame(0.45);
    // Keep the entire village resident, culling blocks by frustum. During a
    // sudden turn the alley behind the camera is already ready to render.
    const patches = Array.from({ length: 9 }, () => []);
    for (const h of v.houses) patches[(h.x < -25 ? 0 : h.x < 25 ? 1 : 2) + (h.z < -28 ? 0 : h.z < 28 ? 3 : 6)].push(h);
    for (const [i, houses] of patches.entries()) {
      if (houses.length) buildHouses(group(scene), houses, theme, lean, this.paint);
      if (performance.now() - stamp > 12) await yieldFrame(0.48 + i * 0.025);
    }
    this.riders = [new RiderModel(scene, 0, photo, lean)];
    this.riders[0].equip(j.kit || 0);
    await yieldFrame(0.75);
    this.flock = new Flock(scene, j, lean);
    this.wishes = new Wishes(scene, j, lean);
    this.powder = new Powder(scene, j, lean);
    this.budget.reset();
    this.resize();
    this.sliceDetail();
    this.update(0, []);
    await yieldFrame(0.84);
    this.gl.compile(this.scene, this.camera);
    await yieldFrame(0.89);
    let uploaded = 0;
    const maps = sceneTextures(scene);
    for (const map of maps) {
      this.gl.initTexture(map);
      if (performance.now() - stamp > 12) await yieldFrame(0.9 + (0.07 * uploaded) / maps.size);
      uploaded++;
    }
    this.draw();
    this.ready = true;
    progress(0.99);
  }
  sliceDetail() {
    const level = this.budget.level;
    this.riders[0].setDetail(this.high ? 1 : [1, 0.82, 0.6, 0.36, 0.18][level]);
    this.scene.fog.far = [161, 157, 152, 146, 141][level];
  }
  reset(j) {
    this.race = j;
    this.powder.reset(j);
    this.configure();
    this.update(0, []);
    this.draw();
  }
  slingProjection() {
    return this.race.lens.slingProjection(this.race);
  }
  update(dt, events) {
    const j = this.race,
      l = j.lens,
      cam = this.camera;
    cam.position.copy(l.eye);
    cam.rotation.set(-l.pitch, -l.yaw, 0, 'YXZ');
    cam.fov = l.fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    this.paint.seconds.value = j.seconds;
    this.riders[0].update(null, j.me, j.seconds, j.me);
    this.flock.update(j, cam);
    this.wishes.update(j, this.settings.motion);
    this.powder.update(j, dt, events, this.settings.motion, this.canvas.height);
  }
}
