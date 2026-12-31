// 5.2.0 곳간 마당 (docs/V5-GROWTH.md §2.2): 판 밖에서 보는 곳간과 대장. 공방은 산 옷을 바로 입혀 보고, 제목은 여태 지은 곳간을 세운다. three를 쓰므로
// 부르는 쪽이 늦게 불러온다: const { makeYard } = await import('../../view/yard.js').
//   makeYard(canvas, { reducedMotion, dpr, frame })  살아 있는 그림. set({ step, worn, best, level }), resize(w, h), start(), stop(), dispose()
//       step 곳간의 단계 0~5 (growth.barn), worn 입은 것의 id들 (growth.worn), best 더 버티기의 기록 (팻말), level 대장의 레벨 (기본 1).
//       처음 set은 그대로 서고, 다음부터는 바뀐 것이 눈앞에서 바뀐다: 곳간은 먼지를 내며 새 모습이 되고 대장은 새 옷을 입고 두 팔을 든다.
//       frame: 'yard' 곳간과 대장 (기본), 'hero' 대장만 크게.
//   yardPicture(state, w, h, opts)  한 번 그려 2D canvas로 돌려준다. 그림을 다 쓰고 나면 GL을 바로 놓는다. 제목 화면처럼 안 움직여도 되는 자리에.
import * as THREE from 'three';
import { makeBarnV5, makeClimbSign, makeHero } from '../art/index.js';
import { setupLighting } from './lighting.js';
import { signOf } from './v5-yard.js';
import { statureOf } from './v5-grow.js';

const FRAMES = Object.freeze({
  // 자리, 볼 곳, 세로로 담을 키 (m).
  yard: { from: [1.9, 8.8, 17.5], at: [-0.15, 3.25, 0.6], tall: 12.4, wide: 10.6 },
  hero: { from: [3.6, 3.1, 11.5], at: [2.35, 0.95, 4.9], tall: 3.1, wide: 2.9 },
});
const HERO_AT = [2.35, 5.0, -0.12], SIGN_AT = [-3.3, 4.6, 0.3], POP = 0.5;
const ease = v => 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2;

export function makeYard(canvas, { reducedMotion = false, dpr = Math.min(1.5, globalThis.devicePixelRatio || 1), frame = 'yard', keep = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: keep });
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), { sun, hemi, env } = setupLighting(scene, renderer, { shadowSize: 1024, extent: 9 }), view = FRAMES[frame] ?? FRAMES.yard;
  hemi.color.set('#cdbfd6'); hemi.groundColor.set('#5d4a3c'); hemi.intensity = 1.3; sun.color.set('#ffc585'); sun.intensity = 3.7;
  sun.position.set(-13, 13, 9);
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 80), ground = turf();
  scene.add(ground);
  const holder = new THREE.Group(), hero = makeHero(), params = { dress: true, heroStage: 0, t: 0 };
  scene.add(holder, hero.root);
  hero.root.position.set(HERO_AT[0], 0, HERO_AT[1]); hero.root.rotation.y = HERO_AT[2];
  shadows(hero.root);
  // 바람개비는 등에 꽂는 것이라 앞에서는 안 보인다. 여기서는 어깨 옆으로 내어 보인다.
  hero.parts.pinwheel.position.set(-0.5, 0.5, 0.02); hero.parts.pinwheel.rotation.x = 0.95;
  let barn = null, sign = null, state = null, clock = 0, age = 9, signAge = 9, raf = 0, last = 0, gone = false;
  const puffs = puffLayer(scene);

  function stand(step) {
    if (barn) holder.remove(barn.root);
    barn = makeBarnV5(step); shadows(barn.root); holder.add(barn.root); barn.root.scale.setScalar(0.82);
    // 판에서처럼 도토리가 차 있고 등이 켜져 있다.
    barn.update(0, { hpFrac: 1, t: clock });
  }
  function post(n) {
    if (sign) { scene.remove(sign.root); sign = null; }
    if (!n) return;
    sign = makeClimbSign(n); shadows(sign.root); scene.add(sign.root);
    sign.root.position.set(SIGN_AT[0], 0, SIGN_AT[1]); sign.root.rotation.y = SIGN_AT[2]; sign.root.scale.setScalar(1.05);
  }
  function set(next = {}) {
    const old = state, now = state = { step: 0, worn: [], best: 0, level: 1, ...old, ...next };
    if (!old || old.step !== now.step) { stand(now.step); if (old && now.step > old.step && !reducedMotion) { age = 0; puffs.burst(); } }
    const a = signOf(old?.best), b = signOf(now.best);
    if (!old || a !== b) { post(b); if (old && b > a && !reducedMotion) signAge = 0; }
    for (const id of ['pin', 'boots', 'feather', 'basket', 'pinwheel']) params[id] = now.worn.includes(id);
    const k = statureOf(now.level) * 1.12;
    hero.root.scale.set(1.0 * k, 1.12 * k, 1.0 * k);
    if (!raf) render(0);
  }
  function resize(w, h) {
    renderer.setSize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), false);
    camera.aspect = w / h;
    const tall = Math.max(view.tall, view.wide / camera.aspect), at = new THREE.Vector3(...view.at), ray = new THREE.Vector3(...view.from).sub(at);
    camera.position.copy(at).addScaledVector(ray.normalize(), tall / 2 / Math.tan(camera.fov * Math.PI / 360));
    camera.lookAt(at); camera.updateProjectionMatrix();
    if (state && !raf) render(0);
  }
  function render(dt) {
    if (gone || !state) return;
    clock += dt; age += dt; signAge += dt;
    // 새 단계는 살짝 눌렸다가 솟는다.
    const u = Math.min(1, age / POP), k = u < 1 ? ease(u) : 1;
    holder.scale.set(1 + 0.05 * (1 - k), 0.9 + 0.1 * k, 1 + 0.05 * (1 - k));
    barn.update(dt, { hpFrac: 1, t: clock });
    sign?.update({ t: clock, pop: signAge });
    params.t = clock; params.speed = 0;
    hero.update(dt, params);
    puffs.step(dt);
    renderer.render(scene, camera);
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now - last < 30) return;   // 한 초에 서른 장이면 넉넉하다
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    render(dt);
  }
  const start = () => { if (!raf && !gone) { last = performance.now(); raf = requestAnimationFrame(tick); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  return { set, resize, render, start, stop, renderer,
    dispose() {
      if (gone) return;
      stop(); gone = true;
      ground.geometry.dispose(); ground.material.map?.dispose(); ground.material.dispose(); puffs.dispose(); env?.dispose(); sun.shadow.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    } };
}
export function yardPicture(state, w, h, { dpr = 1.5, frame = 'yard' } = {}) {
  const gl = document.createElement('canvas'), yard = makeYard(gl, { reducedMotion: true, dpr, frame, keep: true });
  yard.resize(w, h); yard.set(state); yard.render(1.4);
  const out = document.createElement('canvas');
  out.width = gl.width; out.height = gl.height;
  out.getContext('2d').drawImage(gl, 0, 0);
  yard.dispose();
  return out;
}
function shadows(root) { root.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; o.frustumCulled = false; } }); }
// 마당의 땅: 가운데는 밟은 흙, 둘레는 풀이고 끝은 사라진다 (바탕은 화면의 것이다).
function turf() {
  const c = document.createElement('canvas'), n = 512; c.width = c.height = n;
  const g = c.getContext('2d'), rim = g.createRadialGradient(n / 2, n / 2, n * 0.1, n / 2, n / 2, n / 2);
  for (const [at, color] of [[0, '#6b533dff'], [0.36, '#6b533dff'], [0.52, '#5d5a36ff'], [0.72, '#4f5232f0'], [1, '#4a4c3000']]) rim.addColorStop(at, color);
  g.fillStyle = rim; g.fillRect(0, 0, n, n);
  let seed = 7; const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 2600; i++) {
    const a = rand() * 6.283, d = Math.sqrt(rand()) * n * 0.47, x = n / 2 + d * Math.cos(a), y = n / 2 + d * Math.sin(a), grass = d > n * (0.2 + 0.06 * Math.sin(a * 5));
    g.strokeStyle = grass ? ['#7a7a42aa', '#3d4427bb', '#8f7f3f88'][i % 3] : ['#8a6c4f88', '#4d3a2b88'][i % 2]; g.lineWidth = grass ? 1.4 : 2.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 4, y - (grass ? 3 + 5 * rand() : 1)); g.stroke();
    if (i % 40 === 0) { g.fillStyle = ['#c4602e', '#d8a13a', '#94402a'][i % 3]; g.beginPath(); g.ellipse(x, y, 3.4, 2, a, 0, 7); g.fill(); }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.CircleGeometry(10.5, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 1 }));
  m.receiveShadow = true;
  return m;
}
function puffLayer(scene) {
  const N = 26, geo = new THREE.IcosahedronGeometry(1, 1), mat = new THREE.MeshLambertMaterial({ color: '#c2a27c', transparent: true, opacity: 0.8 }), mesh = new THREE.InstancedMesh(geo, mat, N), m = new THREE.Matrix4();
  mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  let age = 9;
  return {
    burst() { age = 0; },
    step(dt) {
      age += dt; mesh.visible = age < 0.8;
      if (!mesh.visible) return;
      const u = age / 0.8;
      for (let i = 0; i < N; i++) { const a = i * 2.39996, r = 3 + 1.8 * u ** 0.6, k = (0.22 + 0.3 * ((i * 7) % 5) / 5) * Math.sin(Math.PI * Math.min(1, u + 0.12)); m.makeScale(k, k, k).setPosition(r * Math.cos(a), 0.2 + (0.6 + (i % 4) * 0.5) * u, r * Math.sin(a)); mesh.setMatrixAt(i, m); }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
