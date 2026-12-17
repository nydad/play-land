// 썰매 자국: 눈 위에 파인 골(가운데는 살짝 들어가고 양옆은 밀려난 눈이 몽글 둑을 쌓는다).
// 썰매 탄 친구마다 고리 버퍼 하나. 0.45m마다 점을 찍고, 공중·얼음·나무 위에서는 끊는다.
import * as THREE from 'three';
import { SURF } from '../sim/constants.js';

const N = 300;
const STEP = 0.45;
// 가로 모양(반폭 기준 비율, 높이)
const PROF = [[-1.0, 0.0], [-0.74, 0.3], [-0.5, 0.08], [0, 0.0], [0.5, 0.08], [0.74, 0.3], [1.0, 0.0]];
const M = PROF.length;
const P = [0, 0, 0];
const SNOWY = new Set([SURF.SNOW, SURF.POWDER, SURF.PACKED]);

class Track {
  constructor(mat, half) {
    this.half = half;
    this.pos = new Float32Array(N * M * 3);
    this.nrm = new Float32Array(N * M * 3);
    this.uv = new Float32Array(N * M * 2);
    this.clr = new Float32Array(N * M * 3);
    this.brk = new Uint8Array(N);
    this.count = 0;
    this.head = 0;
    this.last = null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.clr, 3).setUsage(THREE.DynamicDrawUsage));
    this.idx = new Uint16Array(N * (M - 1) * 6);
    g.setIndex(new THREE.BufferAttribute(this.idx, 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    this.geo = g;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.dirty = false;
  }
  reset() {
    this.count = 0;
    this.head = 0;
    this.last = null;
    this.geo.setDrawRange(0, 0);
  }
  // 점 하나(on: 이어 그리나)
  add(c, s, u, on) {
    const k = this.head;
    this.head = (this.head + 1) % N;
    this.count = Math.min(N, this.count + 1);
    this.brk[k] = on ? 0 : 1;
    const h = c.headingAt(s);
    const rx = Math.cos(h), rz = Math.sin(h);
    const lump = 0.75 + 0.5 * Math.abs(Math.sin(s * 2.3 + u)) * Math.abs(Math.sin(s * 0.9));
    for (let j = 0; j < M; j++) {
      const [f, dy] = PROF[j];
      const uu = u + f * this.half;
      const y = c.groundAt(s, uu) + (dy > 0.05 ? dy * lump : dy) + 0.015;
      c.toWorld(s, uu, y, P);
      const o = (k * M + j) * 3;
      this.pos[o] = P[0]; this.pos[o + 1] = P[1]; this.pos[o + 2] = P[2];
      // 둑의 바깥은 바깥으로, 안쪽은 안으로 기운다
      const tilt = j === 0 ? -0.6 : j === 6 ? 0.6 : j === 1 ? -0.2 : j === 5 ? 0.2 : j === 2 ? 0.7 : j === 4 ? -0.7 : 0;
      const nx = rx * tilt, nz = rz * tilt, ny = 1;
      const l = Math.hypot(nx, ny, nz);
      this.nrm[o] = nx / l; this.nrm[o + 1] = ny / l; this.nrm[o + 2] = nz / l;
      const t = j === 3 ? 0.8 : j === 2 || j === 4 ? 0.86 : 1;
      this.clr[o] = t * 0.95; this.clr[o + 1] = t * 0.975; this.clr[o + 2] = t;
      this.uv[(k * M + j) * 2] = uu * 0.5;
      this.uv[(k * M + j) * 2 + 1] = s * 0.5;
    }
    this.dirty = true;
  }
  flush() {
    if (!this.dirty) return;
    this.dirty = false;
    // 오래된 것 → 새것 순서로 이어지는 칸만
    let n = 0;
    const start = (this.head - this.count + N) % N;
    for (let q = 0; q < this.count - 1; q++) {
      const a = (start + q) % N, b = (a + 1) % N;
      if (this.brk[b]) continue;
      for (let j = 0; j < M - 1; j++) {
        const a0 = a * M + j, b0 = b * M + j;
        this.idx[n++] = a0; this.idx[n++] = a0 + 1; this.idx[n++] = b0;
        this.idx[n++] = a0 + 1; this.idx[n++] = b0 + 1; this.idx[n++] = b0;
      }
    }
    const g = this.geo;
    g.setDrawRange(0, n);
    for (const k of ['position', 'normal', 'uv', 'color']) g.attributes[k].needsUpdate = true;
    g.index.needsUpdate = true;
  }
}

export class Trails {
  constructor(scene, mat) {
    this.scene = scene;
    this.mat = mat;
    this.tracks = new Map();
  }
  reset() {
    for (const t of this.tracks.values()) { this.scene.remove(t.mesh); t.geo.dispose(); }
    this.tracks.clear();
  }
  update(c, riders) {
    for (const rd of riders) {
      let t = this.tracks.get(rd);
      if (!t) {
        t = new Track(this.mat, 0.8);
        this.tracks.set(rd, t);
        this.scene.add(t.mesh);
      }
      const on = rd.state === 'ride' && !rd.air && SNOWY.has(rd.surf) && !rd.dry;
      if (!t.last) {
        if (on) { t.add(c, rd.s, rd.u, false); t.last = { s: rd.s, u: rd.u, on }; }
        continue;
      }
      const ds = rd.s - t.last.s;
      if (ds < 0 || ds > 30) { t.last = null; continue; }
      if (ds >= STEP || (on !== t.last.on)) {
        if (on || t.last.on) {
          // 사이를 고르게 채운다
          const n = Math.max(1, Math.min(6, Math.floor(ds / STEP)));
          for (let k = 1; k <= n; k++) {
            const f = k / n;
            t.add(c, t.last.s + ds * f, t.last.u + (rd.u - t.last.u) * f, on && t.last.on);
          }
        }
        t.last = { s: rd.s, u: rd.u, on };
      }
      t.flush();
    }
  }
}
