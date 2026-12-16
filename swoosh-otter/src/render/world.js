// 코스를 눈에 보이게: 길을 160미터 쪽(page)으로 나눠 탄 사람 둘레만 만들고 지난 쪽은 버린다(끝없는 비탈도 같은 길).
// 쪽 하나: 바닥(길 + 벽·언덕·처마·낭떠러지), 아래 바닥(물·골목·골짜기), 점프대, 가속 패드, 장애물, 줍는 것, 풍경.
import * as THREE from 'three';
import { EDGE, OBST, SURF, THEME, WALL_H, ZONE } from '../sim/constants.js';
import { rampHeight } from '../sim/course.js';
import { LOOK } from './look.js';
import {
  archModel, decorModel, fishModel, obstacleModel, pearlModel, shellModel,
} from './models.js';
import {
  chevronTexture, labelTexture, mulberry, multTexture, rampTexture, snowTexture, waterTexture,
} from './util.js';

const PAGE = 160;
const AHEAD = 2; // 앞으로 몇 쪽
const FAR = 140; // 아래 바닥이 옆으로 뻗는 거리
const ZONE_COLORS = { 1: '#8fa3bf', 2: '#3aa6ff', 3: '#7c5cff', 4: '#ff5ac8', 5: '#ffb300' };
const col = new THREE.Color();
const col2 = new THREE.Color();
const look = LOOK.map((l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v])));

// 세 점씩 감는 방향을 뒤집는다(위에서 볼 때 앞면이 되게: 앞이 -z, 오른쪽이 +x인 좌표에서 줄을 쌓는 순서가 반대라서)
function flip(idx) {
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  return idx;
}

// 공유 재료(모든 쪽이 함께 쓴다)
function makeMaterials() {
  const snow = snowTexture();
  const water = waterTexture();
  const chevron = chevronTexture(false);
  const gold = chevronTexture(true);
  const ramp = rampTexture();
  return {
    ground: new THREE.MeshLambertMaterial({ vertexColors: true, map: snow }),
    floor: new THREE.MeshLambertMaterial({ vertexColors: true, map: water }),
    ramp: new THREE.MeshLambertMaterial({ vertexColors: true, map: ramp, side: THREE.DoubleSide }),
    pad: new THREE.MeshBasicMaterial({ map: chevron, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    gold: new THREE.MeshBasicMaterial({ map: gold, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    obj: new THREE.MeshLambertMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    ice: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.8, emissive: new THREE.Color('#163a5a') }),
    zones: Object.fromEntries([1, 2, 3, 4, 5].map((m) => {
      const t = multTexture(m, ZONE_COLORS[m]);
      t.wrapS = THREE.RepeatWrapping;
      return [m, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })];
    })),
    banners: {},
    tex: { snow, water, chevron, gold },
  };
}

// 모델(기하 묶음)을 InstancedMesh 몇 개로: 모델 부분마다 하나
function instanced(model, mats, count, list) {
  const out = [];
  for (const key of ['base', 'glow', 'ice']) {
    if (!model[key]) continue;
    const mat = key === 'base' ? mats.obj : key === 'glow' ? mats.glow : mats.ice;
    const m = new THREE.InstancedMesh(model[key], mat, count);
    m.count = count;
    list.push(m);
    out.push(m);
  }
  return out;
}

export class World {
  constructor(scene, course, { theme = null } = {}) {
    this.scene = scene;
    this.c = course;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.mats = World.mats ||= makeMaterials();
    this.models = World.models ||= {};
    this.pages = new Map();
    this.movers = []; // { o, meshes, index }
    this.fixedTheme = theme;
    this.t = 0;
    this.pickupSlots = new Map(); // id → { meshes, index, kind, p }
  }

  model(kind, make) {
    return (this.models[kind] ||= make());
  }

  dispose() {
    for (const k of [...this.pages.keys()]) this.dropPage(k);
    this.scene.remove(this.root);
  }

  // 탄 사람 자리(s) 둘레 쪽을 만들고 버린다
  update(dt, s, rider) {
    this.t += dt;
    const k0 = Math.max(0, Math.floor((s - 40) / PAGE)), k1 = Math.floor((s + PAGE * AHEAD) / PAGE);
    const maxK = Math.floor(this.c.length / PAGE);
    for (let k = k0; k <= Math.min(k1, maxK); k++) if (!this.pages.has(k)) this.buildPage(k);
    for (const k of [...this.pages.keys()]) if (k < k0 - 0 || k > k1 + 1) this.dropPage(k);
    // 움직이는 것들
    const scroll = (this.t * 1.6) % 1;
    this.mats.tex.chevron.offset.y = -scroll;
    this.mats.tex.gold.offset.y = -(this.t * 2.2) % 1;
    this.mats.tex.water.offset.set((this.t * 0.01) % 1, (this.t * 0.03) % 1);
    this.animate(rider);
  }

  // ── 바닥 단면
  rowsFor(s0, s1) {
    const c = this.c;
    const rows = [];
    for (let i = Math.floor(s0); i <= Math.ceil(s1); i++) {
      if (i > c.length) break;
      rows.push(i);
      if (c.cliff[i] && i + 0.5 < s1) rows.push(i + 0.499, i + 0.501);
    }
    return rows;
  }

  // 한쪽 가장자리 바깥 모양: [du, dy] 6점(가장자리 (hw, g)에서 잰 값)과 그 색
  profile(i, side, g, hw) {
    const c = this.c;
    const th = this.fixedTheme ?? c.theme[i];
    const L = look[th];
    const edge = side < 0 ? c.edgeL[i] : c.edgeR[i];
    const drop = Math.min(-0.6, c.below[i] - g);
    const ext = this.extent(i, side);
    if (edge === EDGE.WALL) {
      // 벽 밑동에 점 하나 더(길과 벽 사이 선이 또렷하고 벽면 빛이 따로 든다)
      const top = [[0, 0.04, L.wall], [0, WALL_H, L.wall], [0.9, WALL_H + 0.12, L.snow]];
      if (th === THEME.HILL || c.zone[i] === ZONE.BARN) {
        return [...top, [4, 2.8, L.outer], [Math.min(16, ext * 0.4), 7, L.outer], [ext, 18, L.outer]];
      }
      return [...top, [1.3, 0.2, L.wall], [2.2, drop * 0.6, L.rock], [5, drop, L.rock]];
    }
    switch (th) {
      case THEME.LAKE: return [[0.3, 0, L.ice], [0.38, -0.25, L.ice], [0.42, drop, L.ice], [0.42, drop, L.ice], [0.42, drop, L.ice], [0.42, drop, L.ice]];
      case THEME.ROOF: return [[0.3, 0, L.tile2], [0.75, -0.4, L.tile2], [0.75, -0.65, L.tile2], [0.42, -0.65, L.facade], [0.42, drop * 0.5, L.facade], [0.42, drop, L.facade]];
      case THEME.AURORA: return [[0.3, 0, L.snow], [0.75, -0.6, L.wall], [1.7, -2.6, L.rock], [4, drop * 0.3, L.rock], [Math.min(10, ext), drop * 0.7, L.rock], [Math.min(20, ext), drop, L.floor]];
      default: return [[0.3, 0, L.snow], [0.65, -0.5, L.wall], [2, -2.5, L.outer], [6, drop * 0.45, L.outer], [Math.min(14, ext), drop * 0.85, L.outer], [Math.min(24, ext), drop, L.floor]];
    }
  }
  // 굽은 길 안쪽에서는 바깥 땅이 겹치지 않게 짧게
  extent(i, side) {
    const c = this.c;
    let k = 0;
    for (let j = Math.max(0, i - 25); j <= Math.min(c.n - 1, i + 25); j += 5) k = Math.max(k, side * c.k[j]);
    return k > 1e-4 ? Math.max(14, Math.min(70, 0.75 / k)) : 70;
  }

  surfColor(i, u, hw, out) {
    const c = this.c;
    const th = this.fixedTheme ?? c.theme[i];
    const L = look[th];
    const sf = c.surf[i];
    const q = Math.abs(u) / hw;
    switch (sf) {
      case SURF.ICE: out.copy(L.ice || look[1].ice); if ((i >> 2) % 2) out.multiplyScalar(0.96); break;
      case SURF.WOOD: out.set(i % 2 ? '#c8945e' : '#b9854f'); break;
      case SURF.ROOF:
        if (q > 0.72) out.copy(i % 2 ? L.tile || look[2].tile : L.tile2 || look[2].tile2);
        else out.copy(L.snow);
        break;
      case SURF.CRYSTAL: out.copy(L.crystal || look[3].crystal); if (i % 3 === 0) out.lerp(col2.set('#d6c4ff'), 0.5); break;
      case SURF.DEEP: out.copy(L.snow).multiplyScalar(1.03); break;
      default: out.copy(L.snow);
    }
    // 길가로 갈수록 조금 어둡게(가운데가 도드라진다), 8미터마다 옅은 띠(속도감)
    out.multiplyScalar(1 - Math.max(0, q - 0.7) * 0.3);
    if (Math.floor(i / 8) % 2 && sf !== SURF.WOOD) out.multiplyScalar(0.975);
    const z = c.zone[i];
    if (z === ZONE.START && i > 10 && i < 13) out.set(((Math.floor((u + 20) / 0.8) + i) % 2) ? '#222222' : '#ffffff');
    if (z === ZONE.RUNUP) out.lerp(col2.set('#ffe9a8'), 0.08);
    return out;
  }

  buildPage(k) {
    const c = this.c;
    const s0 = k * PAGE, s1 = Math.min(c.length, s0 + PAGE);
    const page = { k, meshes: [], insts: [], pickups: [], obstacles: [] };
    const rows = this.rowsFor(s0, s1);
    const N = 12; // 길 위 칸
    const P = 6; // 가장자리 바깥 점
    const W = N + 1 + P * 2; // 한 줄의 점 수
    const pos = [], colr = [], uv = [], idx = [];
    const fpos = [], fcol = [], fuv = [], fidx = [];
    let needFloor = false;
    const th0 = this.fixedTheme ?? c.theme[Math.min(c.n - 1, Math.floor(s0))];
    for (let r = 0; r < rows.length; r++) {
      const s = rows[r];
      const i = Math.min(c.n - 2, Math.floor(s));
      const hw = c.widthAt(s) / 2;
      const h = c.headingAt(s);
      const [cx0] = c.toWorld(s, 0, 0);
      const cz0 = c.toWorld(s, 0, 0)[2];
      const rx = Math.cos(h), rz = Math.sin(h);
      const put = (u, y, color) => {
        pos.push(cx0 + u * rx, y, cz0 + u * rz);
        colr.push(color.r, color.g, color.b);
        uv.push(u / 5, s / 5);
      };
      // 왼쪽 바깥 → 길 → 오른쪽 바깥
      const gL = c.groundAt(s, -hw, false) ?? c.elevAt(s);
      const gR = c.groundAt(s, hw, false) ?? c.elevAt(s);
      const left = this.profile(i, -1, gL, hw);
      const right = this.profile(i, 1, gR, hw);
      for (let p = P - 1; p >= 0; p--) put(-hw - left[p][0], gL + left[p][1], left[p][2]);
      for (let j = 0; j <= N; j++) {
        const u = -hw + (2 * hw * j) / N;
        const y = c.groundAt(s, u * 0.999, false) ?? c.elevAt(s);
        put(u, y, this.surfColor(i, u, hw, col));
      }
      for (let p = 0; p < P; p++) put(hw + right[p][0], gR + right[p][1], right[p][2]);
      // 아래 바닥
      const th = this.fixedTheme ?? c.theme[i];
      const L = look[th];
      const open = c.edgeL[i] === EDGE.OPEN || c.edgeR[i] === EDGE.OPEN || c.hole[i];
      if (open || th !== THEME.HILL) needFloor = true;
      const fy = c.below[i] - (th === THEME.LAKE ? 0 : 0.05);
      for (const u of [-FAR, -hw, 0, hw, FAR]) {
        fpos.push(cx0 + u * rx, fy, cz0 + u * rz);
        col.copy(L.floor);
        if (th === THEME.LAKE && Math.abs(u) < 1) col.multiplyScalar(0.92);
        fcol.push(col.r, col.g, col.b);
        fuv.push(u / 9, s / 9);
      }
      if (r > 0) {
        const a = (r - 1) * W, b = r * W;
        const sm = (rows[r - 1] + s) / 2;
        const hole = c.hole[Math.min(c.n - 2, Math.floor(sm))];
        for (let j = 0; j < W - 1; j++) {
          const onTrack = j >= P && j < P + N;
          if (hole && (onTrack || j === P - 1 || j === P + N)) continue;
          if (hole) continue; // 구멍 구간은 가장자리 바깥도 비운다(물·골목이 보인다)
          idx.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1);
        }
        const fa = (r - 1) * 5, fb = r * 5;
        for (let j = 0; j < 4; j++) fidx.push(fa + j, fb + j, fa + j + 1, fa + j + 1, fb + j, fb + j + 1);
        // 구멍의 앞뒤 벽(얼음 두께, 지붕 끝)
        const prevHole = r > 1 ? c.hole[Math.min(c.n - 2, Math.floor((rows[r - 2] + rows[r - 1]) / 2))] : 0;
        if (hole && !prevHole) this.gapFace(rows[r - 1], hw, pos, colr, uv, idx, th, -1);
        if (!hole && prevHole) this.gapFace(rows[r - 1], hw, pos, colr, uv, idx, th, 1);
      }
    }
    void th0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(flip(idx));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, this.mats.ground);
    page.meshes.push(ground);
    if (needFloor) {
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3));
      fg.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 3));
      fg.setAttribute('uv', new THREE.Float32BufferAttribute(fuv, 2));
      fg.setIndex(flip(fidx));
      fg.computeVertexNormals();
      page.meshes.push(new THREE.Mesh(fg, this.mats.floor));
    }
    this.buildRamps(page, s0, s1);
    this.buildPads(page, s0, s1);
    this.buildFinish(page, s0, s1);
    this.buildObstacles(page, s0, s1);
    this.buildPickups(page, s0, s1);
    this.buildDecor(page, s0, s1);
    for (const m of page.meshes) this.root.add(m);
    this.pages.set(k, page);
  }

  // 구멍 앞(dir -1: 떨어지는 끝)·뒤(dir 1: 다시 시작하는 끝)의 세로 면
  gapFace(s, hw, pos, colr, uv, idx, th, dir) {
    const c = this.c;
    const i = Math.min(c.n - 2, Math.floor(s));
    const L = look[th];
    const base = pos.length / 3;
    const n = 6;
    const yb = c.below[i];
    const color = th === THEME.LAKE ? L.ice : th === THEME.ROOF ? L.facade : L.rock;
    for (let j = 0; j <= n; j++) {
      const u = -hw - 0.3 + ((2 * hw + 0.6) * j) / n;
      const top = c.groundAt(s, Math.max(-hw, Math.min(hw, u)) * 0.999, false) ?? c.elevAt(s);
      const [x, , z] = c.toWorld(s, u, 0);
      pos.push(x, top, z, x, Math.min(top - 0.4, yb), z);
      colr.push(color.r, color.g, color.b, color.r * 0.8, color.g * 0.8, color.b * 0.8);
      uv.push(u / 5, 0, u / 5, 1);
    }
    for (let j = 0; j < n; j++) {
      const a = base + j * 2;
      if (dir < 0) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  buildRamps(page, s0, s1) {
    const c = this.c;
    const pos = [], colr = [], uv = [], idx = [];
    for (const r of c.ramps) {
      if (r.s0 < s0 || r.s0 >= s1) continue;
      const n = Math.ceil(r.len / 0.5);
      const cols = 6;
      const base = pos.length / 3;
      const topCol = r.finale ? new THREE.Color('#ffffff') : new THREE.Color('#ffffff');
      const sideCol = new THREE.Color(r.finale ? '#ffb300' : '#d8483d');
      // 윗면
      for (let a = 0; a <= n; a++) {
        const s = r.s0 + (r.len * a) / n;
        const hgt = rampHeight(r, Math.min(s, r.s0 + r.len - 1e-3));
        for (let b = 0; b <= cols; b++) {
          const u = r.u - r.hw + (2 * r.hw * b) / cols;
          const g = c.groundAt(s, u * 0.999, false) ?? c.elevAt(s);
          const [x, , z] = c.toWorld(s, u, 0);
          pos.push(x, g + hgt + 0.02, z);
          colr.push(topCol.r, topCol.g, topCol.b);
          uv.push(((u - r.u) / (2 * r.hw)) * (r.hw / 1.5), (s - r.s0) / 2);
        }
      }
      for (let a = 0; a < n; a++) for (let b = 0; b < cols; b++) {
        const p = base + a * (cols + 1) + b, q = p + cols + 1;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
      // 옆면과 앞(끝) 면
      const side = (u, flip) => {
        const sb = pos.length / 3;
        for (let a = 0; a <= n; a++) {
          const s = r.s0 + (r.len * a) / n;
          const hgt = rampHeight(r, Math.min(s, r.s0 + r.len - 1e-3));
          const g = c.groundAt(s, u * 0.999, false) ?? c.elevAt(s);
          const [x, , z] = c.toWorld(s, u, 0);
          pos.push(x, g + hgt + 0.02, z, x, g - 0.05, z);
          colr.push(sideCol.r, sideCol.g, sideCol.b, sideCol.r * 0.7, sideCol.g * 0.7, sideCol.b * 0.7);
          uv.push(0.02, 0.02, 0.02, 0.02);
        }
        for (let a = 0; a < n; a++) {
          const p = sb + a * 2;
          if (flip) idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3);
          else idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3);
        }
      };
      side(r.u - r.hw, false);
      side(r.u + r.hw, true);
      const fb = pos.length / 3;
      const sE = r.s0 + r.len - 1e-3;
      for (let b = 0; b <= cols; b++) {
        const u = r.u - r.hw + (2 * r.hw * b) / cols;
        const g = c.groundAt(sE, u * 0.999, false) ?? c.elevAt(sE);
        const [x, , z] = c.toWorld(sE, u, 0);
        pos.push(x, g + r.h + 0.02, z, x, g - 0.3, z);
        colr.push(sideCol.r, sideCol.g, sideCol.b, sideCol.r * 0.6, sideCol.g * 0.6, sideCol.b * 0.6);
        uv.push(0.02, 0.02, 0.02, 0.02);
      }
      for (let b = 0; b < cols; b++) {
        const p = fb + b * 2;
        idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3);
      }
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(flip(idx));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.mats.ramp);
    page.meshes.push(m);
  }

  buildPads(page, s0, s1) {
    const c = this.c;
    for (const gold of [false, true]) {
      const pos = [], uv = [], idx = [];
      for (const p of c.pads) {
        if (p.s < s0 || p.s >= s1 || !!p.gold !== gold) continue;
        const na = 4, nb = 3;
        const base = pos.length / 3;
        for (let a = 0; a <= na; a++) {
          const s = p.s - p.len / 2 + (p.len * a) / na;
          for (let b = 0; b <= nb; b++) {
            const u = p.u - p.hw + (2 * p.hw * b) / nb;
            const y = (c.groundAt(s, u, true) ?? c.elevAt(s)) + 0.04;
            const [x, , z] = c.toWorld(s, u, 0);
            pos.push(x, y, z);
            uv.push(b / nb, (a / na) * (p.len / (p.hw * 1.6)));
          }
        }
        for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) {
          const q = base + a * (nb + 1) + b, w = q + nb + 1;
          idx.push(q, w, q + 1, q + 1, w, w + 1);
        }
      }
      if (!idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(flip(idx));
      page.meshes.push(new THREE.Mesh(g, gold ? this.mats.gold : this.mats.pad));
    }
  }

  buildFinish(page, s0, s1) {
    const c = this.c, f = c.finish;
    // 출발 문
    if (s0 === 0) this.gate(page, 15, '출발!', '#3aa6ff');
    // 체크포인트 깃발
    for (let k = 1; k < c.checkpoints.length; k++) {
      const cp = c.checkpoints[k];
      if (cp.s < s0 || cp.s >= s1) continue;
      this.flagPair(page, cp.s);
    }
    if (!f) return;
    for (const z of f.zones) {
      if (z.s0 >= s1 || z.s1 <= s0 || z.mult < 2) continue;
      const pos = [], uv = [], idx = [];
      const a0 = Math.max(z.s0, s0), a1 = Math.min(z.s1, s1);
      const n = Math.max(1, Math.ceil((a1 - a0) / 2));
      for (let a = 0; a <= n; a++) {
        const s = a0 + ((a1 - a0) * a) / n;
        const hw = c.widthAt(s) / 2;
        for (let b = 0; b <= 4; b++) {
          const u = -hw + (2 * hw * b) / 4;
          const y = (c.groundAt(s, u * 0.999, false) ?? c.elevAt(s)) + 0.03;
          const [x, , zz] = c.toWorld(s, u, 0);
          pos.push(x, y, zz);
          uv.push((u + hw) / 4, (s - z.s0) / (z.s1 - z.s0));
        }
      }
      for (let a = 0; a < n; a++) for (let b = 0; b < 4; b++) {
        const q = a * 5 + b, w = q + 5;
        idx.push(q, w, q + 1, q + 1, w, w + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(flip(idx));
      g.computeVertexNormals();
      page.meshes.push(new THREE.Mesh(g, this.mats.zones[z.mult]));
    }
    // 골인 문은 마지막 점프대 바로 앞(지나서 배수 칸으로 날아간다)
    const gs = f.lip - 15;
    if (gs >= s0 && gs < s1) this.gate(page, gs, '골인!', '#ff5a4f');
  }

  gate(page, s, text, color) {
    const c = this.c;
    const w = c.widthAt(s);
    const key = `arch${Math.round(w * 2)}`;
    const m = this.model(key, () => archModel(w));
    const g = c.groundAt(s, 0, false) ?? c.elevAt(s);
    const [x, , z] = c.toWorld(s, 0, 0);
    const h = c.headingAt(s);
    for (const mesh of instanced(m, this.mats, 1, page.meshes)) {
      mesh.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(x, g, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -h), new THREE.Vector3(1, 1, 1)));
    }
    const bkey = `${text}${color}`;
    const tex = (this.mats.banners[bkey] ||= labelTexture(text, { bg: color }));
    // 문마다 따로 재료: 카메라가 가까우면 옅어진다(지나갈 때 화면을 덮지 않게)
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.2, (w + 1.2) / 4), mat);
    banner.position.set(x, g + 5.6, z);
    banner.rotation.set(0, -h, 0, 'YXZ');
    page.meshes.push(banner);
    (page.banners ||= []).push(banner);
  }

  flagPair(page, s) {
    const c = this.c;
    const m = this.model('flag', () => decorModel('flag'));
    const hw = c.widthAt(s) / 2;
    const meshes = instanced(m, this.mats, 4, page.meshes);
    let k = 0;
    for (const u of [-hw - 0.6, hw + 0.6]) for (const ds of [0, 3]) {
      const sa = s + ds;
      const g = (c.groundAt(sa, Math.sign(u) * hw * 0.999, false) ?? c.elevAt(sa)) + (c.edgeL[Math.floor(sa)] === EDGE.WALL ? WALL_H : 0);
      const [x, , z] = c.toWorld(sa, u, 0);
      const mat = new THREE.Matrix4().compose(new THREE.Vector3(x, g, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -c.headingAt(sa) + (u > 0 ? Math.PI : 0)), new THREE.Vector3(1, 1, 1));
      for (const mesh of meshes) mesh.setMatrixAt(k, mat);
      k++;
    }
  }

  buildObstacles(page, s0, s1) {
    const c = this.c;
    const byKind = new Map();
    for (const o of c.obstacles) {
      if (o.s < s0 || o.s >= s1) continue;
      if (!byKind.has(o.kind)) byKind.set(o.kind, []);
      byKind.get(o.kind).push(o);
    }
    const m4 = new THREE.Matrix4();
    for (const [kind, list] of byKind) {
      const model = this.model(`o:${kind}`, () => obstacleModel(kind));
      const meshes = instanced(model, this.mats, list.length, page.meshes);
      list.forEach((o, index) => {
        this.obstacleMatrix(o, o.u, m4);
        for (const mesh of meshes) mesh.setMatrixAt(index, m4);
        const rec = { o, meshes, index };
        page.obstacles.push(rec);
        if (o.mover) this.movers.push(rec);
      });
    }
  }
  obstacleMatrix(o, u, m4, roll = 0, squash = 1) {
    const c = this.c;
    const def = OBST[o.kind];
    const g = c.groundAt(o.s, u, true) ?? c.elevAt(o.s);
    const [x, , z] = c.toWorld(o.s, u, 0);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -c.headingAt(o.s), roll, 'YXZ'));
    const sx = o.kind === 'divider' ? 1 : o.r / def.r;
    const sz = o.kind === 'divider' ? o.l * 2 : 1;
    return m4.compose(new THREE.Vector3(x, g, z), q, new THREE.Vector3(sx * squash, squash, sz * squash));
  }

  buildPickups(page, s0, s1) {
    const c = this.c;
    const nS = c.shells.length, nF = c.fish.length;
    const kinds = [
      ['shell', c.shells, 0, () => shellModel()],
      ['fish', c.fish, nS, () => fishModel()],
      ['pearl', c.pearls, nS + nF, () => pearlModel()],
    ];
    for (const [kind, list, off, make] of kinds) {
      const mine = [];
      list.forEach((p, k) => { if (p.s >= s0 && p.s < s1) mine.push({ p, id: off + k }); });
      if (!mine.length) continue;
      const meshes = instanced(this.model(`p:${kind}`, make), this.mats, mine.length, page.meshes);
      mine.forEach(({ p, id }, index) => {
        const rec = { p, id, kind, meshes, index, h: c.headingAt(p.s), pos: c.toWorld(p.s, p.u, p.y) };
        page.pickups.push(rec);
        this.pickupSlots.set(id, rec);
      });
    }
  }

  // 풍경: 쪽 번호로 정한 씨앗(언제 다시 만들어도 같은 자리)
  buildDecor(page, s0, s1) {
    const c = this.c;
    const rnd = mulberry(1234 + page.k * 7919);
    const items = new Map();
    const add = (kind, s, u, y, scale = 1, yaw = 0, sy = 1) => {
      if (!items.has(kind)) items.set(kind, []);
      items.get(kind).push({ s, u, y, scale, yaw, sy });
    };
    for (let s = s0 + rnd() * 4; s < s1; s += 3 + rnd() * 4) {
      const i = Math.min(c.n - 2, Math.floor(s));
      const th = this.fixedTheme ?? c.theme[i];
      const hw = c.widthAt(s) / 2;
      for (const side of [-1, 1]) {
        if (rnd() < 0.25) continue;
        const edge = side < 0 ? c.edgeL[i] : c.edgeR[i];
        const g = c.groundAt(s, side * hw * 0.999, false) ?? c.elevAt(s);
        const prof = this.profile(i, side, g, hw);
        const ext = this.extent(i, side);
        const yAt = (du) => {
          for (let p = 1; p < prof.length; p++) {
            const [a, ya] = prof[p - 1], [b, yb] = prof[p];
            if (du <= b) return g + ya + (yb - ya) * ((du - a) / Math.max(1e-3, b - a));
          }
          return g + prof.at(-1)[1];
        };
        const roll = rnd();
        if (edge === EDGE.WALL && (th === THEME.HILL || c.zone[i] === ZONE.BARN)) {
          let du = 3 + rnd() * Math.min(45, ext - 4);
          const kind = roll < 0.55 ? 'pine' : roll < 0.85 ? 'pineS' : roll < 0.95 ? 'boulder' : du > 14 ? 'cabin' : 'mound';
          if (kind === 'pine') du = Math.max(du, 7); // 큰 나무는 길에서 조금 떨어져(카메라 앞을 가리지 않게)
          add(kind, s, side * (hw + du), yAt(du) - 0.2, 0.8 + rnd() * 0.6, rnd() * 6);
          if (rnd() < 0.12) add('flag', s, side * (hw + 1.0), g + WALL_H + 0.1, 1, side > 0 ? Math.PI : 0);
          continue;
        }
        const floorY = c.below[i];
        switch (th) {
          case THEME.LAKE: {
            const du = 4 + rnd() * 50;
            if (roll < 0.5) add('floe', s, side * (hw + du), floorY + 0.05, 0.6 + rnd() * 1.2, rnd() * 6);
            else if (roll < 0.62) add('fishHut', s, side * (hw + du), floorY + 0.3, 1, rnd() * 6);
            else if (roll < 0.9) add('snowPine', s, side * (hw + 60 + rnd() * 40), floorY + 0.2, 1.2 + rnd() * 1.2, rnd() * 6);
            break;
          }
          case THEME.ROOF: {
            const du = 4 + rnd() * 30;
            const drop = Math.max(6, g - floorY);
            const target = drop - 1.5 - rnd() * 7; // 지붕 꼭대기가 길보다 조금 아래
            if (roll < 0.7) add('house', s, side * (hw + du), floorY, 1 + rnd() * 0.4, Math.round(rnd() * 4) * (Math.PI / 2), Math.max(0.5, target / 8.4));
            else if (roll < 0.74) add('spire', s, side * (hw + 40 + rnd() * 30), floorY, 1.3, 0, Math.max(0.8, (drop + 10) / 19));
            break;
          }
          case THEME.AURORA: {
            if (roll < 0.22) add('lamp', s, side * (hw + 0.95), g - 0.4, 1, 0);
            else if (roll < 0.55) { const du = 2 + rnd() * 8; add('crystalBig', s, side * (hw + du), yAt(du) - 0.6, 0.5 + rnd() * 0.7, rnd() * 6); }
            else if (roll < 0.85) { const du = 6 + rnd() * 16; add('snowPine', s, side * (hw + du), yAt(du), 0.9 + rnd() * 0.8, rnd() * 6); }
            break;
          }
          default: {
            const du = 4 + rnd() * 20;
            if (roll < 0.7) add(roll < 0.4 ? 'pine' : 'pineS', s, side * (hw + du), yAt(du) - 0.2, 0.8 + rnd() * 0.5, rnd() * 6);
          }
        }
      }
      // 지붕 마을: 길 아래 건물 벽의 창문(가장자리가 열린 곳)
    }
    const m4 = new THREE.Matrix4();
    for (const [kind, list] of items) {
      const meshes = instanced(this.model(`d:${kind}`, () => decorModel(kind)), this.mats, list.length, page.meshes);
      list.forEach((d, index) => {
        const [x, , z] = c.toWorld(d.s, d.u, 0);
        m4.compose(new THREE.Vector3(x, d.y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -c.headingAt(d.s) + d.yaw), new THREE.Vector3(d.scale, d.scale * d.sy, d.scale));
        for (const mesh of meshes) mesh.setMatrixAt(index, m4);
      });
      for (const mesh of meshes) mesh.computeBoundingSphere();
    }
  }

  dropPage(k) {
    const page = this.pages.get(k);
    if (!page) return;
    for (const m of page.meshes) {
      this.root.remove(m);
      // 공유 모델 기하는 남기고, 쪽마다 만든 기하만 버린다
      if (!(m instanceof THREE.InstancedMesh)) m.geometry.dispose();
      else m.dispose();
    }
    for (const b of page.banners || []) b.material.dispose();
    for (const p of page.pickups) this.pickupSlots.delete(p.id);
    this.movers = this.movers.filter((r) => !page.obstacles.includes(r));
    this.pages.delete(k);
  }

  // 카메라 가까이 온 현수막은 옅게
  fadeBanners(cam) {
    for (const page of this.pages.values()) {
      for (const b of page.banners || []) {
        const d = b.position.distanceTo(cam);
        b.material.opacity = Math.max(0, Math.min(1, (d - 3) / 5));
        b.visible = b.material.opacity > 0.01;
      }
    }
  }

  // 매 틱: 조개 빙글, 눈덩이 굴러감, 부서진 것 숨김
  animate(rider) {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler(0, 0, 0, 'YXZ');
    const v = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    const zero = new THREE.Vector3(0, 0, 0);
    const taken = rider?.taken;
    const t = this.t;
    for (const page of this.pages.values()) {
      for (const p of page.pickups) {
        const gone = taken && taken[p.id];
        if (gone && p.hidden) continue;
        const bob = Math.sin(t * 3 + p.id) * 0.12;
        const spin = p.kind === 'fish' ? Math.sin(t * 4 + p.id) * 0.6 : t * (p.kind === 'pearl' ? 1.2 : 2.4) + p.id;
        e.set(p.kind === 'fish' ? Math.sin(t * 6 + p.id) * 0.15 : 0, -p.h + spin, 0);
        q.setFromEuler(e);
        v.set(p.pos[0], p.pos[1] - (p.kind === 'shell' ? 0.35 : 0) + bob, p.pos[2]);
        const sc = p.kind === 'pearl' ? 1 + Math.sin(t * 4) * 0.06 : 1;
        m4.compose(v, q, gone ? zero : one.set(sc, sc, sc));
        for (const mesh of p.meshes) { mesh.setMatrixAt(p.index, m4); mesh.instanceMatrix.needsUpdate = true; }
        if (gone) p.hidden = true;
        one.set(1, 1, 1);
      }
      for (const rec of page.obstacles) {
        if (rec.broken) continue;
        if (rider?.broken?.has(rec.o.id)) {
          rec.broken = true;
          m4.compose(zero, q.identity(), zero);
          for (const mesh of rec.meshes) { mesh.setMatrixAt(rec.index, m4); mesh.instanceMatrix.needsUpdate = true; }
        }
      }
    }
    const rt = rider?.t ?? t;
    for (const rec of this.movers) {
      if (rec.broken) continue;
      const o = rec.o;
      const du = o.mover.amp * Math.sin((rt * Math.PI * 2) / o.mover.period + o.mover.phase);
      this.obstacleMatrix(o, o.u + du, m4, -du / OBST[o.kind].r);
      for (const mesh of rec.meshes) { mesh.setMatrixAt(rec.index, m4); mesh.instanceMatrix.needsUpdate = true; }
    }
  }

  // 지금 자리의 세계 빛깔(쪽 경계 없이 s로 정한다)
  themeAt(s) {
    if (this.fixedTheme !== null) return this.fixedTheme;
    const i = Math.max(0, Math.min(this.c.n - 1, Math.floor(s)));
    return this.c.theme[i];
  }
}
export { look as LOOKS };
