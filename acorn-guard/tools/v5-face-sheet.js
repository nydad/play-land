// 5.0.0 the raiders' portraits for the v5 screens, taken from the very models that walk the field (art/v5-faces.js, art/v5-bosses.js), so a face in the
// forecast is the animal that comes. Runs in the dev server's page:
//   const { draw } = await import('/tools/v5-face-sheet.js'); await draw()  ->  { order, url }  (a webp sheet, 6 across, PX a face)
// The sheet lives at src/ui/v5/faces.webp; src/ui/v5/faces.js holds the same order.
import * as THREE from 'three';
import { makeRaiderGeometry } from '../src/art/v5-faces.js';
import { makeBossV5 } from '../src/art/v5-bosses.js';
import { FACE_ORDER } from '../src/ui/v5/faces.js';

export const PX = 112, ACROSS = 6;
// How each is framed: yaw, camera height angle, then the box that is kept as shares of the model's own (x, y from its middle; size against its height).
const LOOK = {
  mouse: [.55, .3, -.2, .1, 1.05], ant: [.6, .4, -.2, .12, 1.05], weasel: [.45, .22, -.2, .12, 1], raccoon: [.4, .2, -.08, .12, .95], hedgehog: [.5, .2, -.14, 0, 1.0], crow: [.5, .2, -.07, .1, .72],
  snail: [.8, .25, -.14, 0, 1.1], soldierAnt: [.6, .35, -.18, .14, 1.05], bat: [.25, .1, 0, -.06, .66], beetle: [.6, .4, -.12, .05, 1.15], mole: [.4, .18, -.1, .08, 1.05], ladybug: [.6, .35, -.16, 0, 1.3],
  boar: [.5, .18, -.12, .06, .85], crowking: [.55, .12, -.08, .2, .68], moleking: [.35, .15, 0, .16, .78], hedgeking: [.5, .15, -.12, .06, .85], antking: [.45, .25, -.12, .16, .8], bear: [.4, .12, -.02, .12, .74],
};
export async function draw(look = LOOK) {
  const rows = Math.ceil(FACE_ORDER.length / ACROSS), K = 4, size = PX * K, canvas = document.createElement('canvas');
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setSize(size, size, false); gl.setClearColor(0, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.3;
  const sheet = document.createElement('canvas'); sheet.width = ACROSS * PX; sheet.height = rows * PX; const out = sheet.getContext('2d'); out.imageSmoothingQuality = 'high';
  const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true });
  FACE_ORDER.forEach((type, i) => {
    const scene = new THREE.Scene(), boss = !['mouse', 'ant', 'weasel', 'raccoon', 'hedgehog', 'crow', 'snail', 'soldierAnt', 'bat', 'beetle', 'mole', 'ladybug'].includes(type);
    // Low sun from the upper left, a warm edge from behind, dusk from below: the field's own light (view/lighting.js), a little fuller.
    scene.add(new THREE.HemisphereLight(0xffe6c4, 0x4a3a58, 1.5));
    for (const [c, k, x, y, z] of [[0xffd9a0, 3.4, -3, 4, 4], [0xff9a5a, 2.6, 3, 2.5, -4], [0x9db4ff, .8, 4, 1, 3]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }
    let body; if (boss) { body = makeBossV5(type).root; body.traverse(m => { if (m.isMesh) m.material = fur; }); } else body = new THREE.Mesh(makeRaiderGeometry(type).geometry, fur);
    const [yaw, up, dx, dy, k] = look[type]; body.rotation.y = -yaw; const hold = new THREE.Group(); hold.add(body); scene.add(hold); hold.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(hold, true), mid = box.getCenter(new THREE.Vector3()), dim = box.getSize(new THREE.Vector3()), half = Math.max(dim.y, .6 * dim.x) * k / 2;
    mid.x += dx * dim.x; mid.y += dy * dim.y; mid.z = box.max.z - .4 * dim.z;
    const cam = new THREE.PerspectiveCamera(18, 1, .1, 200), far = half / Math.tan(9 * Math.PI / 180); cam.position.set(mid.x, mid.y + far * Math.sin(up), mid.z + far * Math.cos(up)); cam.lookAt(mid);
    gl.render(scene, cam); out.drawImage(canvas, (i % ACROSS) * PX, Math.floor(i / ACROSS) * PX, PX, PX);
  });
  gl.dispose(); return { order: FACE_ORDER, url: sheet.toDataURL('image/webp', .86) };
}
