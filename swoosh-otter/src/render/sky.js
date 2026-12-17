// 하늘: 그라데이션 하늘 공 + 해 빛무리, 몽실 구름, 먼 산 두 겹(눈 덮인 봉우리), 별, 오로라.
// 카메라를 따라다닌다. 반사용 하늘빛(환경 맵)도 여기서 만든다.
import * as THREE from 'three';
import { cloudTexture, rand } from './tex.js';

const R = 1100;

const DOME_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;
const DOME_FRAG = `
uniform vec3 top, mid, horizon, below, sunColor, sunDir;
uniform float sunSize;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 c = y > 0.0 ? mix(horizon, mid, smoothstep(0.0, 0.22, y)) : mix(horizon, below, smoothstep(0.0, 0.12, -y));
  c = mix(c, top, smoothstep(0.22, 0.85, y));
  float s = max(0.0, dot(d, normalize(sunDir)));
  c += sunColor * (pow(s, 7.0) * 0.32 + pow(s, 90.0) * 0.6 + smoothstep(1.0 - sunSize, 1.0 - sunSize * 0.6, s) * 2.2);
  gl_FragColor = vec4(c, 1.0);
}`;

export class Sky {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.uni = {
      top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, below: { value: new THREE.Color() },
      sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunSize: { value: 0.0009 },
    };
    this.domeMat = new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE.BackSide, depthWrite: false, fog: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), this.domeMat);
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.group.add(this.dome);
    this.far = this.makeMountains(R * 0.86, 7, 0.9, 120, 230);
    this.near = this.makeMountains(R * 0.7, 21, 0.6, 60, 150);
    this.group.add(this.far.mesh, this.near.mesh);
    this.clouds = this.makeClouds();
    this.group.add(this.clouds);
    this.stars = this.makeStars();
    this.group.add(this.stars);
    this.aurora = this.makeAurora();
    this.group.add(this.aurora);
    this.t = 0;
  }

  // 산 고리: 봉우리마다 뾰족, 위쪽은 눈(꼭짓점 색). 아래는 지평선 아래로
  makeMountains(r, seed, rough, h0, h1) {
    const rnd = rand(seed);
    const n = 160;
    const peaks = [];
    let a = 0;
    while (a < Math.PI * 2) {
      const w = 0.09 + rnd() * 0.22;
      peaks.push({ a: a + w / 2, w, h: h0 + rnd() * (h1 - h0) });
      a += w * (0.55 + rnd() * 0.4);
    }
    const height = (t) => {
      let h = 0;
      for (const p of peaks) {
        let d = Math.abs(t - p.a);
        d = Math.min(d, Math.PI * 2 - d);
        const k = Math.max(0, 1 - d / p.w);
        h = Math.max(h, p.h * (k * k * (3 - 2 * k)) * (0.9 + 0.1 * Math.sin(t * 60 * rough)));
      }
      return h + 6 * Math.sin(t * 37) * rough;
    };
    const rows = 6;
    const pos = [], hs = [], idx = [];
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2;
      const h = height(t);
      for (let q = 0; q <= rows; q++) {
        const f = q / rows;
        const y = -60 + (h + 60) * f;
        // 봉우리 위로 갈수록 살짝 안쪽(입체감)
        const rr = r - f * f * 40;
        pos.push(Math.sin(t) * rr, y, -Math.cos(t) * rr);
        hs.push(f, h);
      }
    }
    for (let k = 0; k < n; k++) for (let q = 0; q < rows; q++) {
      const a0 = k * (rows + 1) + q, b0 = a0 + rows + 1;
      idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false }));
    mesh.renderOrder = -7;
    mesh.frustumCulled = false;
    return { mesh, hs, rows };
  }

  makeClouds() {
    const group = new THREE.Group();
    const rnd = rand(31);
    const tex = cloudTexture();
    this.cloudMats = [];
    for (let k = 0; k < 22; k++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 });
      this.cloudMats.push(mat);
      const s = new THREE.Sprite(mat);
      const a = rnd() * Math.PI * 2, r = R * (0.55 + rnd() * 0.25);
      const w = 180 + rnd() * 260;
      s.position.set(Math.sin(a) * r, 120 + rnd() * 220, -Math.cos(a) * r);
      s.scale.set(w, w * 0.42, 1);
      s.renderOrder = -6;
      group.add(s);
    }
    return group;
  }

  makeStars() {
    const rnd = rand(77);
    const n = 900;
    const pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2, y = 0.05 + rnd() * 0.95;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * R * 0.95, y * R * 0.95, Math.sin(a) * r * R * 0.95], k * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2.0, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false }));
    m.renderOrder = -8;
    m.frustumCulled = false;
    return m;
  }

  makeAurora() {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    this.bands = [];
    const cols = [['#3dffb0', '#2a7bff'], ['#7dff9a', '#b05cff'], ['#3dfff0', '#ff5cc8']];
    for (let b = 0; b < 3; b++) {
      const n = 60;
      const pos = new Float32Array((n + 1) * 2 * 3), col = new Float32Array((n + 1) * 2 * 3), idx = [];
      const c0 = new THREE.Color(cols[b][0]), c1 = new THREE.Color(cols[b][1]);
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const fade = Math.sin(t * Math.PI);
        const c = c0.clone().lerp(c1, t);
        col.set([c.r * fade * 0.85, c.g * fade * 0.85, c.b * fade * 0.85], k * 6);
        col.set([0, 0, 0], k * 6 + 3);
        if (k < n) idx.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat);
      m.renderOrder = -6;
      m.frustumCulled = false;
      group.add(m);
      this.bands.push({ g, n, a0: -1.0 + b * 0.6, span: 1.7 - b * 0.2, y: 300 + b * 70, h: 190 - b * 30, ph: b * 2.1 });
    }
    return group;
  }

  // look: 섞인 빛 { skyTop, skyMid, horizon, below, mountain, mountainFar, cap, cloud, clouds, stars, aurora, sunDir, sunDisc }
  apply(L) {
    this.uni.top.value.copy(L.skyTop);
    this.uni.mid.value.copy(L.skyMid);
    this.uni.horizon.value.copy(L.horizon);
    this.uni.below.value.copy(L.below);
    this.uni.sunColor.value.copy(L.sunDisc);
    this.uni.sunDir.value.set(L.sunDir[0], Math.max(0.06, L.sunDir[1] * 0.5), L.sunDir[2]).normalize();
    const c = new THREE.Color();
    for (const [m, base, haze] of [[this.far, L.mountainFar, 0.55], [this.near, L.mountain, 0.25]]) {
      const col = m.mesh.geometry.attributes.color;
      for (let k = 0; k < col.count; k++) {
        const f = m.hs[k * 2], h = m.hs[k * 2 + 1];
        const y = -60 + (h + 60) * f;
        // 봉우리 위쪽은 눈, 아래는 지평선 빛깔로 흐려진다
        const capLine = 0.55 * h;
        c.copy(base);
        if (y > capLine && h > 70) c.lerp(L.cap, Math.min(1, (y - capLine) / 18));
        c.lerp(L.horizon, haze + (1 - f) * 0.4);
        // 해 쪽 면은 조금 밝게(사인 무늬)
        c.multiplyScalar(0.94 + 0.1 * Math.sin(k * 0.7));
        col.setXYZ(k, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    for (const m of this.cloudMats) {
      m.color.copy(L.cloud);
      m.opacity = L.clouds;
    }
    this.clouds.visible = L.clouds > 0.02;
    this.stars.material.opacity = L.stars;
    this.stars.visible = L.stars > 0.02;
    this.auroraLevel = L.aurora;
    this.aurora.visible = L.aurora > 0.02;
  }

  update(dt, camera) {
    this.t += dt;
    this.group.position.set(camera.position.x, camera.position.y * 0.9 - 20, camera.position.z);
    this.clouds.rotation.y = this.t * 0.004;
    if (this.aurora.visible) {
      for (const b of this.bands) {
        const pos = b.g.attributes.position;
        for (let k = 0; k <= b.n; k++) {
          const t = k / b.n;
          const a = b.a0 + t * b.span;
          const wob = Math.sin(t * 9 + this.t * 0.5 + b.ph) * 36 + Math.sin(t * 23 - this.t * 0.9) * 12;
          const r = R * 0.6 + wob;
          const x = Math.sin(a) * r, z = -Math.cos(a) * r;
          const y = b.y + Math.sin(t * 5 + this.t * 0.35 + b.ph) * 30;
          const h = b.h * this.auroraLevel * (0.75 + 0.25 * Math.sin(t * 11 + this.t));
          pos.setXYZ(k * 2, x, y, z);
          pos.setXYZ(k * 2 + 1, x * 1.04, y + h, z * 1.04);
        }
        pos.needsUpdate = true;
      }
    }
  }

  // 반사용 하늘빛: 하늘 공만 따로 그려 PMREM으로
  envMap(renderer) {
    const scene = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: DOME_VERT.replace('p.xyww', 'p'), fragmentShader: DOME_FRAG, side: THREE.BackSide, depthWrite: false }));
    scene.add(dome);
    // 땅 반쪽은 눈빛(아래에서 오는 밝은 반사)
    const ground = new THREE.Mesh(new THREE.CircleGeometry(100, 24), new THREE.MeshBasicMaterial({ color: this.uni.below.value.clone().lerp(new THREE.Color('#ffffff'), 0.5) }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -8;
    scene.add(ground);
    if (!this.pmrem) this.pmrem = new THREE.PMREMGenerator(renderer);
    const rt = this.pmrem.fromScene(scene, 0.02);
    dome.geometry.dispose();
    dome.material.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
    return rt;
  }
}
