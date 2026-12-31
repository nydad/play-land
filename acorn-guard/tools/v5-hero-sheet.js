// 5.1.0 the leader's portraits for the v5 screens, one for each look he wears inside a run (hero stage 0-4), from the model that walks the field
// (art/hero.js). Runs in the dev server's page:
//   const { draw } = await import('/tools/v5-hero-sheet.js'); await draw()  ->  a webp data url (LOOKS across, PX a face)
// The sheet lives at src/ui/v5/hero.webp; src/ui/v5/faces.js heroArt reads it.
import * as THREE from 'three';
import { makeHero } from '../src/art/hero.js';

export const PX = 144, LOOKS = 5;
export async function draw({ yaw = .42, up = .1, size = .345, dx = -.04, dy = .3 } = {}) {
  const K = 4, big = PX * K, canvas = document.createElement('canvas'), sheet = document.createElement('canvas'); sheet.width = LOOKS * PX; sheet.height = PX;
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }), out = sheet.getContext('2d'); out.imageSmoothingQuality = 'high';
  gl.setSize(big, big, false); gl.setClearColor(0, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.3;
  let frame = null;
  for (let i = 0; i < LOOKS; i++) {
    const rig = makeHero(), scene = new THREE.Scene(); rig.update(1 / 60, { t: .4, heroStage: i }); rig.update(2, { t: .4, heroStage: i });
    scene.add(new THREE.HemisphereLight(0xffe6c4, 0x4a3a58, 1.5));
    for (const [c, k, x, y, z] of [[0xffd9a0, 3.4, -3, 4, 4], [0xff9a5a, 2.6, 3, 2.5, -4], [0x9db4ff, .8, 4, 1, 3]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }
    const hold = new THREE.Group(); rig.root.rotation.y = -yaw; hold.add(rig.root); scene.add(hold); hold.updateMatrixWorld(true);
    // One frame for all five, so a crown makes him taller and not smaller.
    frame ??= (() => { const box = new THREE.Box3().setFromObject(rig.root, true), dim = box.getSize(new THREE.Vector3()), mid = rig.parts.head.getWorldPosition(new THREE.Vector3()); return { mid, half: dim.y * size }; })();
    const cam = new THREE.PerspectiveCamera(18, 1, .1, 200), { mid, half } = frame, far = half / Math.tan(9 * Math.PI / 180), y = mid.y + dy * half;
    cam.position.set(mid.x + dx * half, y + far * Math.sin(up), mid.z + far * Math.cos(up)); cam.lookAt(mid.x + dx * half, y, mid.z);
    gl.render(scene, cam); out.drawImage(canvas, i * PX, 0, PX, PX);
  }
  gl.dispose(); return sheet.toDataURL('image/webp', .86);
}
