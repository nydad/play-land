import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const media = (f) => window.packed?.[f] || 'assets/' + f;
const pool = new Map();
export function picture(f) {
  if (f.startsWith('riders'))
    for (const key of pool.keys()) if (key !== f && key.startsWith('riders')) pool.delete(key);
  // The twelve full-width panoramas take far more memory decoded than
  // on disk. Keep one for instant retries and leave active copies to
  // their renderer. Trees and rocks are shared across courses.
  if (!f.startsWith('riders') && !['firs.webp', 'rocks.webp'].includes(f)) {
    for (const key of pool.keys())
      if (key !== f && !key.startsWith('riders') && key !== 'firs.webp' && key !== 'rocks.webp') pool.delete(key);
  }
  if (!pool.has(f))
    pool.set(
      f,
      new Promise((resolve, reject) => {
        const img = new Image();
        // Prioritize the selected course while the hub fetches its offline cache.
        img.fetchPriority = 'high';
        img.onload = () => resolve(img);
        img.onerror = () => {
          pool.delete(f);
          reject(Error('Cannot read ' + f));
        };
        img.src = media(f);
      }),
    );
  return pool.get(f);
}
export const color = (c) => new T.Color(c);
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const rgb = (c) => new T.Color(c).convertLinearToSRGB();
export function texture(image, srgb = true) {
  const map = new T.Texture(image);
  map.needsUpdate = true;
  if (srgb) map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function sheet(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  let ctx = c.getContext('2d');
  draw(ctx, w, h);
  return texture(c, srgb);
}
export function geometry(pos, uv, idx, col) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  if (idx) g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Row-major parametric surface where U goes across and V up.
export function grid(cols, rows, point, reverse = false) {
  let p = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows;
      const xy = point(u, v);
      p.push(xy[0], xy[1], xy[2]);
      uv.push(xy[3] ?? u, xy[4] ?? v);
      if (i < cols && j < rows) {
        let a = j * (cols + 1) + i,
          b = a + 1,
          c = a + cols + 1,
          d = c + 1;
        if (reverse) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    }
  return geometry(p, uv, idx);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export function box(parent, mat, w, h, d, x = 0, y = 0, z = 0, r = 0) {
  return mesh(parent, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), mat, x, y, z);
}
export function ball(parent, mat, w, h, d, x = 0, y = 0, z = 0, n = 20) {
  const geo = new T.SphereGeometry(1, n, Math.ceil(n * 0.65));
  geo.scale(w, h, d);
  return mesh(parent, geo, mat, x, y, z);
}
export function beam(parent, mat, a, b, r, radial = 8, top = r) {
  let v = vec().subVectors(b, a),
    len = v.length();
  let m = mesh(parent, new T.CylinderGeometry(top, r, len, radial), mat);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize());
  return m;
}
export function tube(parent, mat, points, r, steps = 24, rings = 7, closed = false) {
  const p = new T.CatmullRomCurve3(points, closed);
  return mesh(parent, new T.TubeGeometry(p, steps, r, rings, closed), mat);
}
export function standard(color, opts = {}) {
  return new T.MeshStandardMaterial({ color, roughness: 0.76, ...opts });
}
export function plain(color, opts = {}) {
  return new T.MeshBasicMaterial({ color, ...opts });
}
export function matte(color, opts = {}) {
  return new T.MeshLambertMaterial({ color, ...opts });
}
export function solid(g, c) {
  const a = g.attributes.position.array,
    arr = new Float32Array(a.length),
    clr = color(c);
  for (let j = 0; j < a.length; j += 3) clr.toArray(arr, j);
  g.setAttribute('color', new T.BufferAttribute(arr, 3));
}
// A chunk is culled as a unit. Combining its rigid detail by material keeps
// the cost of latticework, huts, board buckles, etc. out of the render loop.
export function batch(root, paint = null, lamps = null) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    map = new Map(),
    old = [];
  root.traverse((obj) => {
    if (
      !obj.isMesh ||
      obj.isInstancedMesh ||
      obj.userData.keep ||
      Array.isArray(obj.material) ||
      (obj.material.transparent && (obj.material.depthWrite || obj.material.blending !== T.AdditiveBlending))
    )
      return;
    // Additive glows with depth writes off are order-independent. Opaque
    // unlit bulbs can also share a draw, with their colours on the vertices.
    const mat =
      paint && !obj.material.map && obj.material.isMeshLambertMaterial
        ? paint
        : lamps && obj.material.isMeshBasicMaterial && !obj.material.map && !obj.material.transparent
          ? lamps
          : obj.material;
    if (!map.has(mat)) map.set(mat, []);
    map.get(mat).push(obj);
  });
  for (const [mat, list] of map) {
    if (list.length === 1 && mat !== paint) continue;
    const geos = [],
      indexed = list.every((m) => m.geometry.index);
    for (const m of list) {
      let g = !indexed && m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
      if ((mat === paint || mat === lamps) && (!m.material.vertexColors || !g.attributes.color))
        solid(g, m.material.color);
      if (!g.attributes.uv)
        g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      geos.push(g);
    }
    const geo = mergeGeometries(geos, false);
    if (geo) {
      mesh(root, geo, mat);
      old.push(...list);
    }
  }
  for (const m of old) {
    m.removeFromParent();
    m.geometry.dispose();
  }
}
function uniqueMaterials(root) {
  const materials = new Set();
  root.traverse((o) => {
    const m = o.material;
    if (Array.isArray(m)) for (const part of m) materials.add(part);
    else if (m) materials.add(m);
  });
  return materials;
}
export function sceneTextures(root, materials = uniqueMaterials(root)) {
  const maps = new Set();
  for (const a of materials) {
    for (const v of Object.values(a)) if (v?.isTexture) maps.add(v);
    if (a.uniforms) for (const v of Object.values(a.uniforms)) if (v.value?.isTexture) maps.add(v.value);
  }
  return maps;
}
export function disposeTree(root) {
  const geos = new Set(),
    materials = uniqueMaterials(root);
  root.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
    if (m.geometry) geos.add(m.geometry);
  });
  for (const m of sceneTextures(root, materials)) m.dispose();
  for (const a of materials) a.dispose();
  for (const g of geos) g.dispose();
  root.clear();
}
export function paintShadow(ctx, w, h) {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.5);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.55, '#ffffffd2');
  grad.addColorStop(0.86, '#ffffff49');
  grad.addColorStop(1, '#ffffff00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}
export function glowMap() {
  return sheet(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [t, c] of [
      [0, 1],
      [0.05, 0.96],
      [0.15, 0.72],
      [0.25, 0.32],
      [0.48, 0.12],
      [0.75, 0.035],
      [1, 0],
    ])
      g.addColorStop(t, 'rgba(255,255,255,' + c + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
