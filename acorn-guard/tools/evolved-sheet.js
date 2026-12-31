// The page behind tools/shot-evolved.mjs: evolved towers in the game's own light, ink and tone (5.0.0 dusk values), on one canvas.
import * as THREE from 'three';
import { makeEvolved, makeTower } from '../src/art/index.js';
import { EVOLVED_FAMILIES, EVOLVED_FORMS } from '../src/art/evolved.js';
import { setupLighting } from '../src/view/lighting.js';
import { playEvolve, tickEvolves } from '../src/view/evolve-fx.js';
import { PostFX } from '../src/view/postfx.js';

const ORDER = [];
for (const family of EVOLVED_FAMILIES) {
  const [a, b, c, d] = Object.keys(EVOLVED_FORMS).filter(id => EVOLVED_FORMS[id].family === family);
  ORDER.push([family, null, 1], [family, a, 2], [family, b, 3], [family, c, 2], [family, d, 3]);
}
window.sheet = ({ only = null, stage = null, cols = 5, width = 1500, cell = 300, rowH = cell, pitch = 55, mode = 'lit', yaw = -.35, zoom = 1, states = null, old = false, times = null }) => {
  document.body.replaceChildren();
  let rows = ORDER.filter(r => (!only || only.includes(r[0]) || only.includes(r[1])) && (!stage || r[2] === stage));
  if (states) rows = states.map(s => [...rows[0], s]);
  if (old) rows = rows.flatMap(r => r[2] === 1 ? [[...r, null, 'old1'], r] : [r]);
  // times: one evolution, frame by frame: the stage below until the swap, then the form itself with its effects.
  const [last] = rows, before = last[2] === 3 ? EVOLVED_FORMS[last[1]].other : null;
  if (times) rows = times.map(at => at < .12 ? [last[0], before, last[2] - 1, { evolveT: at }] : [last[0], last[1], last[2], { evolveT: at }]);
  const n = Math.ceil(rows.length / cols), w = cols * cell, h = n * rowH;
  const renderer = new THREE.WebGLRenderer({ antialias: mode === 'black', preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h); document.body.style.margin = 0; document.body.append(renderer.domElement);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), p = pitch * Math.PI / 180, unit = (2.9 / zoom);
  const camera = new THREE.OrthographicCamera(-cols * unit / 2, cols * unit / 2, n * unit * rowH / cell / 2, -n * unit * rowH / cell / 2, .1, 200);
  camera.position.set(0, 60 * Math.sin(p), 60 * Math.cos(p)); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const { hemi, sun, sunOffset } = setupLighting(scene, renderer, { shadowSize: 4096, extent: 16 });
  // artdir.md [1]: the 5.0.0 dusk.
  hemi.color.set('#a9c0ff'); hemi.groundColor.set('#4a3f6b'); hemi.intensity = 1.05; sun.color.set('#ffd092'); sun.intensity = 3.15; sunOffset.set(-26, 27, 3);
  sun.position.copy(sunOffset); sun.target.position.set(0, 0, 0);
  const flat = mode === 'black';
  scene.background = new THREE.Color(flat ? '#d8d2c0' : '#66702e'); scene.fog = new THREE.FogExp2('#66702e', 0);
  if (!flat) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#65702b', roughness: 1 }));
    ground.receiveShadow = true; scene.add(ground);
  }
  const black = new THREE.MeshBasicMaterial({ color: '#14110f' }), dy = unit * rowH / cell;
  rows.forEach(([family, form, level, state, was], i) => {
    const rig = was ? makeTower(family, 1, null) : makeEvolved(family, form, level), x = (i % cols - (cols - 1) / 2) * unit, y = ((n - 1) / 2 - Math.floor(i / cols)) * dy - dy * .27;
    rig.update(0, { t: 1.7, yaw, ...state });
    const g = new THREE.Group(); g.add(rig.root); g.scale.setScalar(1);
    // Put the foot of each tower on its cell's lower third, along the ground.
    g.position.set(x, 0, -y / Math.sin(p)); scene.add(g);
    if (times) {
      const own = new THREE.Scene(); own.scale.setScalar(1); scene.add(own);
      const ctx = { scene: own };
      playEvolve(ctx, { x, y: 0, z: g.position.z, family, level: last[2] });
      for (let q = 0; q < Math.round(times[i] * 120); q++) tickEvolves(ctx, 1 / 120);
    }
    if (flat) g.traverse(o => { if (o.isMesh) o.material = o.isSkinnedMesh ? black.clone() : black; });
  });
  if (flat) { renderer.render(scene, camera); return ORDER.length; }
  const v4 = () => new THREE.Uniform(new THREE.Vector4());
  const post = new PostFX(renderer, scene, camera, { floatTargets: false, sceneryUniforms: { heroFocus: v4(), bossFocus: v4(), inverseRadii: new THREE.Uniform(new THREE.Vector2(1, 1)) } });
  post.ink.uniforms.get('strength').value = .5; post.ink.uniforms.get('lineColor').value.set('#1b1730');
  post.ink.uniforms.get('thickness').value = 1;
  post.render(.016);
  return rows.length;
};
// How far apart the outlines are: every pair's overlap (intersection over union, best of small shifts) on the last black sheet, closest first.
window.overlaps = (cell, cols, count = 12) => {
  const src = document.querySelector('canvas'), flat = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height }), g = flat.getContext('2d');
  g.drawImage(src, 0, 0);
  const masks = ORDER.map((_, i) => { const d = g.getImageData(i % cols * cell, Math.floor(i / cols) * cell, cell, cell).data; return Uint8Array.from({ length: cell * cell }, (_, k) => d[k * 4] < 120 ? 1 : 0); });
  const pairs = [];
  for (let a = 0; a < masks.length; a++) for (let b = a + 1; b < masks.length; b++) {
    let best = 0;
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
      let both = 0, any = 0;
      for (let y = 3; y < cell - 3; y++) for (let x = 3; x < cell - 3; x++) { const p = masks[a][y * cell + x], q = masks[b][(y + dy) * cell + x + dx]; both += p & q; any += p | q; }
      best = Math.max(best, both / any);
    }
    pairs.push([best.toFixed(2), ORDER[a][1] ?? ORDER[a][0], ORDER[b][1] ?? ORDER[b][0]]);
  }
  return pairs.sort((p, q) => q[0] - p[0]).slice(0, count).map(p => p.join(' '));
};
document.title = 'ready';
