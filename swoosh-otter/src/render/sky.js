// 하늘: 둥근 하늘(꼭짓점 색 그라데이션), 해/달, 먼 산 고리, 별, 오로라 띠. 카메라를 따라다닌다.
import * as THREE from 'three';
import { mulberry } from './util.js';

const R = 900;

export class Sky {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    // 하늘 공
    const dome = new THREE.SphereGeometry(R, 32, 16);
    this.domeY = dome.attributes.position.array.filter((_, k) => k % 3 === 1).map((y) => y / R);
    dome.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dome.attributes.position.count * 3), 3));
    this.dome = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    this.dome.renderOrder = -10;
    this.group.add(this.dome);
    // 해(달)
    const discTex = (() => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 128;
      const ctx = cv.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,1)');
      g.addColorStop(0.32, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(cv);
    })();
    this.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex, fog: false, depthWrite: false, transparent: true }));
    this.sun.scale.set(190, 190, 1);
    this.sun.renderOrder = -9;
    this.group.add(this.sun);
    // 먼 산 고리
    this.mountains = this.makeMountains();
    this.group.add(this.mountains);
    // 별
    const rnd = mulberry(77);
    const n = 700;
    const pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2, y = 0.08 + rnd() * 0.92;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * R * 0.95, y * R * 0.95, Math.sin(a) * r * R * 0.95], k * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false }));
    this.stars.renderOrder = -8;
    this.group.add(this.stars);
    // 오로라: 하늘 높이 걸린 띠 몇 줄(꼭짓점을 물결치게)
    this.aurora = this.makeAurora();
    this.group.add(this.aurora);
    this.t = 0;
  }

  makeMountains() {
    const rnd = mulberry(5);
    const n = 96;
    const pos = [], idx = [], ys = [];
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2;
      const h = 40 + rnd() * 70 + (k % 7 === 0 ? 60 : 0);
      const r = R * 0.72;
      pos.push(Math.cos(a) * r, -40, Math.sin(a) * r, Math.cos(a) * r, h, Math.sin(a) * r);
      ys.push(0, h);
    }
    for (let k = 0; k < n; k++) {
      const a = k * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    g.setIndex(idx);
    this.mountainH = ys;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false }));
    m.renderOrder = -7;
    return m;
  }

  makeAurora() {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    this.bands = [];
    const cols = [['#3dffb0', '#2a7bff'], ['#7dff9a', '#b05cff'], ['#3dfff0', '#ff5cc8']];
    for (let b = 0; b < 3; b++) {
      const n = 48;
      const pos = new Float32Array((n + 1) * 2 * 3), col = new Float32Array((n + 1) * 2 * 3), idx = [];
      const c0 = new THREE.Color(cols[b][0]), c1 = new THREE.Color(cols[b][1]);
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const fade = Math.sin(t * Math.PI);
        const c = c0.clone().lerp(c1, t);
        col.set([c.r * fade * 0.9, c.g * fade * 0.9, c.b * fade * 0.9], k * 6);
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
      this.bands.push({ g, n, a0: -0.9 + b * 0.55, span: 1.5 - b * 0.2, y: 260 + b * 60, h: 150 - b * 25, ph: b * 2.1 });
    }
    return group;
  }

  // look: 섞인 빛깔 { skyTop, skyMid, horizon, below, mountain, cap, stars, aurora, sunDir, sunDisc } (THREE.Color와 숫자)
  apply(look) {
    const col = this.dome.geometry.attributes.color;
    const c = new THREE.Color();
    for (let k = 0; k < col.count; k++) {
      const y = this.domeY[k];
      if (y > 0.25) c.copy(look.skyMid).lerp(look.skyTop, Math.min(1, (y - 0.25) / 0.6));
      else if (y > 0) c.copy(look.horizon).lerp(look.skyMid, y / 0.25);
      else c.copy(look.horizon).lerp(look.below, Math.min(1, -y / 0.15));
      col.setXYZ(k, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    const mc = this.mountains.geometry.attributes.color;
    for (let k = 0; k < mc.count; k++) {
      const top = k % 2 === 1;
      const h = this.mountainH[k];
      if (top && h > 95) c.copy(look.cap);
      else if (top) c.copy(look.mountain).lerp(look.cap, 0.25);
      else c.copy(look.mountain).lerp(look.horizon, 0.55);
      mc.setXYZ(k, c.r, c.g, c.b);
    }
    mc.needsUpdate = true;
    this.sun.material.color.copy(look.sunDisc);
    this.sun.position.set(look.sunDir[0], Math.max(0.12, look.sunDir[1] * 0.55), look.sunDir[2]).normalize().multiplyScalar(R * 0.8);
    this.stars.material.opacity = look.stars;
    this.stars.visible = look.stars > 0.02;
    this.auroraLevel = look.aurora;
    this.aurora.visible = look.aurora > 0.02;
  }

  update(dt, camera) {
    this.t += dt;
    this.group.position.set(camera.position.x, 0, camera.position.z);
    this.group.position.y = camera.position.y * 0.85;
    if (this.aurora.visible) {
      for (const b of this.bands) {
        const pos = b.g.attributes.position;
        for (let k = 0; k <= b.n; k++) {
          const t = k / b.n;
          const a = b.a0 + t * b.span;
          const wob = Math.sin(t * 9 + this.t * 0.6 + b.ph) * 30 + Math.sin(t * 23 - this.t * 1.1) * 10;
          const r = R * 0.55 + wob;
          const x = Math.sin(a) * r, z = -Math.cos(a) * r;
          const y = b.y + Math.sin(t * 5 + this.t * 0.4 + b.ph) * 25;
          const h = b.h * this.auroraLevel * (0.75 + 0.25 * Math.sin(t * 11 + this.t));
          pos.setXYZ(k * 2, x, y, z);
          pos.setXYZ(k * 2 + 1, x * 1.04, y + h, z * 1.04);
        }
        pos.needsUpdate = true;
      }
    }
  }
}
