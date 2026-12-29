import * as T from 'three';
import { RiderModel } from '../src/rider.js';
import { Race } from '../src/race.js';
import { picture, texture } from '../src/gfx.js';
window.go = async () => {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setSize(960, 720);
  document.body.appendChild(renderer.domElement);
  const sky = texture(await picture('peak.webp'), false);
  const race = new Race(0),
    c = race.course,
    p = race.me;
  const scene = new T.Scene();
  scene.background = new T.Color(0x76b6ff);
  scene.add(new T.HemisphereLight(0xe7f6ff, 0xd8eaff, 2.02));
  const sun = new T.DirectionalLight(0xfff1dc, 2.38);
  sun.position.set(14, 18, -12);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xbad9ff, 1.25);
  rim.position.set(-14, 5, 2);
  scene.add(rim);
  const camera = new T.PerspectiveCamera(44, 4 / 3, 0.12, 200);
  const r = new RiderModel(scene, 0, sky, false);
  p.v = 32;
  r.update(c, p, 2, p);
  r.root.position.set(0, 0, 0);
  r.root.rotation.set(0, 0, 0);
  const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshStandardMaterial({ color: 0xd7edfe }));
  floor.rotation.x = -Math.PI * 0.5;
  scene.add(floor);
  window.shot = (a = 0, y = 2) => {
    camera.position.set(3.85 * Math.sin(a), y, 3.85 * Math.cos(a));
    camera.lookAt(0, 1, 0);
    renderer.render(scene, camera);
    console.log(JSON.stringify(renderer.info.render));
    return renderer.domElement.toDataURL();
  };
};
