import * as T from 'three';
import { picture, texture } from '../src/gfx.js';
import { RiderModel } from '../src/rider.js';
import { Race } from '../src/race.js';
import { TAU } from '../src/course.js';
import { addRock, rockData, rockMesh, rockShader } from '../src/backcountry.js';
import { snowNoise } from '../src/terrain.js';
import { rng } from '../src/course.js';
// Bake the live geometry from several angles for systems without a hardware GPU.
window.bake = async () => {
  const sky = texture(await picture('peak.webp'), false),
    race = new Race(0),
    c = race.course;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const scene = new T.Scene(),
    SIZE = 272;
  scene.add(new T.HemisphereLight(0xe2f1ff, 0xd0e4ff, 2.25));
  const sun = new T.DirectionalLight(0xfff1d9, 2.57);
  sun.position.set(15, 19, -11);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xb6e1ff, 1.27);
  rim.position.set(-14, 5, 4);
  scene.add(rim);
  const models = race.riders.map((p) => new RiderModel(scene, p.id, sky, false));
  const camera = new T.PerspectiveCamera(30, 1, 0.06, 200);
  let cw = SIZE * 8,
    ch = SIZE * 10;
  let canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  let ctx = canvas.getContext('2d');
  window.suit = (kit) => {
    models[0].equip(kit);
    ctx.clearRect(0, 0, cw, ch);
  };
  window.row = async (row) => {
    renderer.setSize(SIZE, SIZE);
    const lite = row >= 9;
    for (let k = 0; k < 8; k++) {
      if (lite && k >= 5) continue;
      const id = lite ? k + 1 : 0;
      const m = models[id],
        p = race.riders[id];
      for (let r of models) r.root.visible = r === m;
      let steer = row < 5 ? row * 0.5 - 1 : 0;
      let a = 0,
        slant = 0.34,
        v = 39;
      if (row === 5) {
        v = 0;
        a = (k * TAU) / 8;
        slant = 0.187;
      }
      if (row === 6 || row === 7) {
        a = ((k + (row - 6) * 8) * TAU) / 16;
        slant = 0.165;
      }
      p.steer = p.carve = steer;
      p.v = v;
      p.x = 0;
      p.y = 0;
      p.s = 0;
      p.air = row === 6 || row === 7 ? 0.5 : 0;
      p.hang = 1;
      p.boostEase = row === 8 ? 1 : 0;
      m.update(c, p, 1.05 + k * 0.04, p);
      m.root.position.set(0, 0, 0);
      m.root.rotation.set(0, 0, -steer * 0.19);
      const length = 6.07;
      camera.position.set(
        Math.sin(a) * length * Math.cos(slant),
        0.93 + length * Math.sin(slant),
        Math.cos(a) * length * Math.cos(slant),
      );
      camera.lookAt(0, 0.93, 0);
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, k * SIZE, row * SIZE);
    }
  };
  window.atlas = () => canvas.toDataURL('image/webp', 0.955);
  window.cards = () => {
    const img = document.createElement('canvas');
    img.width = 2048;
    img.height = 512;
    const g = img.getContext('2d');
    renderer.setSize(512, 512);
    for (const o of models) o.root.visible = false;
    const m = models[0],
      p = race.me;
    for (let kit = 0; kit < 4; kit++) {
      m.equip(kit);
      Object.assign(p, { steer: -0.1, carve: -0.1, v: 28, x: 0, y: 0, air: 0.43, hang: 1.2, boostEase: 0, s: 0 });
      m.update(c, p, 1.45, p);
      m.root.position.set(0, 0, 0);
      m.root.rotation.set(-0.2, 0.28, 0.12);
      camera.position.set(1.28, 1.86, -5.44);
      camera.lookAt(0, 0.91, 0);
      renderer.render(scene, camera);
      g.drawImage(renderer.domElement, 512 * kit, 0);
    }
    return img.toDataURL('image/webp', 0.96);
  };
  window.rocks = () => {
    for (const m of models) m.root.visible = false;
    const rand = rng(491),
      mat = rockShader(c, snowNoise());
    renderer.setSize(384, 384);
    canvas.width = 384 * 4;
    canvas.height = 384 * 2;
    for (let j = 0; j < 8; j++) {
      const a = rockData();
      addRock(a, 0, 0, 0, j < 4 ? 2.3 : 1.07, j < 4 ? 3.5 : 5.3, 1.53, rand);
      if (j < 4) addRock(a, -0.8, 0.03, 1.1, 1, 1.52, 1, rand, 0);
      const o = rockMesh(scene, a, mat);
      camera.position.set(2, 4.3, 11.25);
      camera.lookAt(0, 2, 0);
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, (j % 4) * 384, Math.floor(j / 4) * 384);
      o.removeFromParent();
    }
    return canvas.toDataURL('image/webp', 0.93);
  };
};
