import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PAL as P } from './palette.js';

export const TAU = Math.PI * 2;
export const sides = [-1, 1];
const vc = { vertexColors: true };
const standard = opts => new THREE.MeshStandardMaterial({ ...vc, roughness: .82, ...opts });
export const MAT = {
  clay: standard({}), metal: standard({ metalness: .28, roughness: .72 }),
  nut: standard({ roughness: .34, metalness: .08 }),
  litNut: standard({ roughness: .34, emissive: '#ff923a', emissiveIntensity: .52 }),
  amber: standard({ emissive: '#ffad3a', emissiveIntensity: 2.4 }),
  spark: standard({ emissive: '#84dbff', emissiveIntensity: 2.6 }),
  water: standard({ transparent: true, opacity: .76, roughness: .32, depthWrite: false }),
  glass: standard({ transparent: true, opacity: .21, roughness: .3, depthWrite: false }),
  // 3.3.0 flags that wave: cloth is its own material (userData.cloth), so the view can give it the flutter shader (view/wind.js clothMaterial);
  // its vertices carry `aFlutter`, how far each one may swing (metres, 0 at the pole), see details.js cloth().
  cloth: standard({ side: THREE.DoubleSide, roughness: .9 }),
};
MAT.cloth.userData.cloth = true;
// 5.0.0 진화 초소 (art/evolved.js): hewn stone, forged iron, and one glow for each family. rig.js gives each a texel of the same shared strip,
// so they cost no material and no draw of their own.
export const FORGE = {
  stone: standard({ roughness: .96 }), iron: standard({ metalness: .5, roughness: .4 }), gloss: standard({ roughness: .22 }),
};
export const GLOW = Object.fromEntries(Object.entries({
  sling: '#3fa9ff', cannon: '#ff4d14', trap: '#24d96b', fountain: '#4fd8f2', hive: '#ff9812', shroom: '#a45cff',
  mirror: '#ffcb45', dandelion: '#ffe9ae', scarecrow: '#ffb14d',
}).map(([family, emissive]) => [family, standard({ emissive, emissiveIntensity: 1.35, roughness: .5 })]));
const tint = new THREE.Color();
const temp = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
export function paint(g, color) {
  g.deleteAttribute('uv');
  g.clearGroups();
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  if (color) {
    const n = g.attributes.normal;
    const colors = new Float32Array(n.count * 3);
    tint.set(color);
    for (let i = 0; i < n.count; i++) {
      const shade = .94 + .06 * n.getY(i);
      colors[i * 3] = tint.r * shade;
      colors[i * 3 + 1] = tint.g * shade;
      colors[i * 3 + 2] = tint.b * shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return g;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  parent?.add(g);
  g.position.set(x, y, z);
  return g;
}
// Mark pivots that must survive baking. Other construction groups cost no draw calls.
const pivots = new WeakSet();
export function joint(parent, name, x = 0, y = 0, z = 0) {
  const g = new THREE.Bone();
  parent.add(g);
  g.position.set(x,y,z);
  g.name = name;
  pivots.add(g);
  return g;
}
export function piece(p, geometry, color, x, y, z, mat = MAT.clay) {
  const m = new THREE.Mesh(paint(geometry, color), mat);
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export function oval(p, c, x, y, z, rx, ry, rz, seg = 10, rows = 6, mat) {
  return piece(p, new THREE.SphereGeometry(1, seg, rows).scale(rx, ry, rz), c, x, y, z, mat);
}
export function box(p, c, x, y, z, w, h, d, bevel = 0, mat) {
  const g = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new THREE.BoxGeometry(w, h, d);
  return piece(p, g, c, x, y, z, mat);
}
export function cyl(p, c, x, y, z, top, bottom, h, seg = 12, mat) {
  return piece(p, new THREE.CylinderGeometry(top, bottom, h, seg), c, x, y, z, mat);
}
export function rod(p, c, a, b, r, end = r, seg = 7, mat) {
  const dir = temp.set(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
  const m = cyl(p, c, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, end, r, dir.length(), seg, mat);
  m.quaternion.setFromUnitVectors(up, dir.normalize());
  return m;
}
export function profile(p, c, x, y, z, rings, seg = 16, mat) {
  return piece(p, new THREE.LatheGeometry(rings.map(([r,h]) => new THREE.Vector2(r,h)), seg), c, x,y,z, mat);
}
export function hoop(p,c,x,y,z,r,tube,mat) {
  return piece(p,new THREE.TorusGeometry(r,tube,5,20).rotateX(Math.PI/2),c,x,y,z,mat);
}
// A closed tapered loft. Sections are [x,y,z, halfWidth, halfDepth, optionalColor].
// Width follows a stable projected reference axis, depth follows the local tangent.
export function sweep(p, color, rings, seg = 10, ref = [1,0,0], mat) {
  const verts = [], colors = [], indices = [];
  const points = rings.map(v => new THREE.Vector3(...v.slice(0,3)));
  const axis = new THREE.Vector3(...ref);
  for (let k = 0; k < rings.length; k++) {
    const tangent = points[Math.min(k+1,points.length-1)].clone().sub(points[Math.max(0,k-1)]).normalize();
    let width = axis.clone().addScaledVector(tangent,-axis.dot(tangent));
    if (width.lengthSq() < .0001) width = new THREE.Vector3(0,1,0).cross(tangent);
    width.normalize();
    const depth = tangent.clone().cross(width);
    tint.set(rings[k][5] || color);
    for (let i=0;i<seg;i++) {
      const a = TAU*i/seg;
      const v = points[k].clone().addScaledVector(width, Math.cos(a)*rings[k][3]).addScaledVector(depth, Math.sin(a)*rings[k][4]);
      verts.push(v.x,v.y,v.z);
      colors.push(tint.r,tint.g,tint.b);
      if (k) {
        const l=(k-1)*seg+i, n=(k-1)*seg+(i+1)%seg;
        indices.push(l,n,l+seg,n,n+seg,l+seg);
      }
    }
  }
  for (let i=1;i<seg-1;i++) {
    const last=(rings.length-1)*seg;
    indices.push(0,i+1,i,last,last+i,last+i+1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return piece(p,g,null,0,0,0,mat);
}
export function leaf(p,c,x,y,z,length,width,tilt = 0) {
  const g = group(p,x,y,z);
  sweep(g,c,[[0,0,0,.008,.006],[0,length*.33,.04,width*.9,width*.27],[0,length*.62,.07,width,width*.22],[0,length,.12,.007,.004]],6);
  g.rotation.z=tilt;
  return g;
}
export function eyes(p, x, y, z, r, gleam = true, angle = .3) {
  for (const s of sides) {
    const eye = group(p,s*x,y,z);
    eye.rotation.y=s*angle;
    oval(eye,P.eye,0,0,0,r,r*1.17,r*.55,12,7);
    if (gleam) oval(eye,P.white,-r*.26,r*.38,r*.44,r*.31,r*.32,r*.18,8,5);
  }
}
// Painted clay pieces carry Float32 position, normal and color. Weld only bit-identical tuples:
// hard edges and the two coats on a seam stay distinct, including their triangle winding.
function weldPainted(g) {
  const n = g.attributes.position.count;
  if (!g.index || n < 256) return g;
  const attributes = Object.values(g.attributes);
  if (!attributes.every(a => a.array instanceof Float32Array)) return g;
  const words = attributes.map(a => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length));
  const pos = g.attributes.position, xyz = new Uint32Array(pos.array.buffer, pos.array.byteOffset, n * 3);
  const heads = new Map(), next = new Int32Array(n), remap = new Uint32Array(n), unique = [];
  for (let i = 0; i < n; i++) {
    const off = i * 3;
    const hash = Math.imul(Math.imul(xyz[off], 16777619) ^ xyz[off + 1], 16777619) ^ xyz[off + 2];
    const head = heads.get(hash) ?? -1;
    let j = head;
    candidates: for (; j >= 0; j = next[j]) {
      for (let k = 0; k < attributes.length; k++) {
        const a = words[k], size = attributes[k].itemSize;
        for (let v = 0; v < size; v++) if (a[i * size + v] !== a[j * size + v]) continue candidates;
      }
      break;
    }
    if (j >= 0) remap[i] = remap[j];
    else {
      next[i] = head;
      heads.set(hash, i);
      remap[i] = unique.length;
      unique.push(i);
    }
  }
  if (unique.length === n) return g;
  for (const [key, attr] of Object.entries(g.attributes)) {
    const size = attr.itemSize, data = new Float32Array(unique.length * size);
    for (let i = 0; i < unique.length; i++)
      for (let k = 0; k < size; k++) data[i * size + k] = attr.array[unique[i] * size + k];
    g.setAttribute(key, new THREE.BufferAttribute(data, size, attr.normalized));
  }
  const indices = g.index.array;
  for (let i = 0; i < indices.length; i++) indices[i] = remap[indices[i]];
  return g;
}
export function bake(root, weld = false) {
  const buckets = new Map(), keep = [];
  function collect(o, parentMatrix) {
    o.updateMatrix();
    const matrix = parentMatrix.clone().multiply(o.matrix);
    if (pivots.has(o)) {
      bake(o, weld);
      matrix.decompose(o.position,o.quaternion,o.scale);
      keep.push(o);
    } else if (o.isMesh) {
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      if (matrix.determinant() < 0) {
        const index=o.geometry.index.array;
        for(let i=0;i<index.length;i+=3) [index[i+1],index[i+2]]=[index[i+2],index[i+1]];
      }
      buckets.get(o.material).push(o.geometry.applyMatrix4(matrix));
    } else {
      for (const child of o.children) collect(child,matrix);
    }
  }
  for (const child of root.children) collect(child,new THREE.Matrix4());
  root.clear();
  for (const child of keep) root.add(child);
  for (const [mat, geos] of buckets) {
    const geometry = geos.length === 1 ? geos[0] : mergeGeometries(geos);
    const m = new THREE.Mesh(weld ? weldPainted(geometry) : geometry, mat);
    m.castShadow = !mat.transparent;
    m.receiveShadow = true;
    root.add(m);
  }
  return root;
}
export function geometryOf(root, ground = true) {
  bake(root);
  const geos = root.children.map(o=>o.geometry);
  const g = geos.length === 1 ? geos[0] : mergeGeometries(geos);
  g.computeBoundingBox();
  if (ground) g.translate(0,-g.boundingBox.min.y,0);
  g.computeBoundingSphere();
  return g;
}

// Baked roots and stones meet the ground along one flat underside.
export function seatOnGround(root) {
  for(const m of root.children){
    if(!m.isMesh)continue;
    const pos=m.geometry.attributes.position;
    for(let i=0;i<pos.count;i++)if(pos.getY(i)<0)pos.setY(i,0);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
  }
  return root;
}
