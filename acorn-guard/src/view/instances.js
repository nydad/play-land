import * as THREE from 'three';

export const pose = new THREE.Object3D();
const transform = new THREE.Matrix4(), rotation = new THREE.Euler(), scale = new THREE.Vector3();
export function place(x, y, z, sx = 1, sy = sx, sz = sx, yaw = 0, rx = 0, rz = 0) {
  if (rx || rz) transform.makeRotationFromEuler(rotation.set(rx, yaw, rz, 'YXZ')).scale(scale.set(sx, sy, sz));
  else if (yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    transform.set(c*sx,0,s*sz,x, 0,sy,0,y, -s*sx,0,c*sz,z, 0,0,0,1);
    return transform;
  }
  else transform.makeScale(sx, sy, sz);
  return transform.setPosition(x, y, z);
}
// The camera already computed all three billboard axes for this frame.
export function billboard(camera, x, y, z, sx, sy = sx, sz = sx) {
  return transform.copy(camera.matrixWorld).scale(scale.set(sx, sy, sz)).setPosition(x, y, z);
}
export function between(ax, ay, az, bx, by, bz, r) {
  direction.set(bx - ax, by - ay, bz - az);
  const length = direction.length();
  pose.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
  pose.scale.set(r, length, r);
  pose.quaternion.setFromUnitVectors(up, direction.multiplyScalar(1 / (length || 1)));
  pose.updateMatrix();
  return pose.matrix;
}
const up = new THREE.Vector3(0, 1, 0),
  direction = new THREE.Vector3(),
  color = new THREE.Color();
function stream(mesh, size, keys) {
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.setColorAt(0, color.setHex(0xffffff));
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  if (keys)
    for (const [name, n] of keys)
      mesh.geometry.setAttribute(
        name,
        new THREE.InstancedBufferAttribute(new Float32Array(size * n), n).setUsage(THREE.DynamicDrawUsage),
      );
}
function upload(attribute, n) {
  if (!n) return;
  // Three clears this list after uploading. Keep the range object between frames.
  const range = attribute.viewPrefix ?? (attribute.viewPrefix = { start: 0, count: 0 });
  range.count = Math.max(attribute.updateRanges.length ? range.count : 0, n * attribute.itemSize);
  attribute.updateRanges[0] = range;
  attribute.needsUpdate = true;
}
export class Layer {
  constructor(scene, geometry, material, size = 32, attributes = null) {
    this.scene = scene;
    this.geo = geometry;
    this.material = material;
    this.capacity = size;
    this.keys = attributes;
    this.tints = [];
    this.colorsChanged = false;
    this.mesh = this.create(size);
    this.count = 0;
    scene.add(this.mesh);
  }
  create(n) {
    // Instance-specific attributes must never be installed on shared art geometry.
    const mesh = new THREE.InstancedMesh(this.keys ? this.geo.clone() : this.geo, this.material, n);
    mesh.matrixAutoUpdate = false;
    stream(mesh, n, this.keys);
    return mesh;
  }
  grow() {
    const old = this.mesh,
      next = this.create((this.capacity *= 2));
    next.instanceMatrix.array.set(old.instanceMatrix.array);
    next.instanceColor.array.set(old.instanceColor.array);
    next.renderOrder = old.renderOrder;
    next.userData.backdrop = old.userData.backdrop;
    next.castShadow = old.castShadow;
    next.customDepthMaterial = old.customDepthMaterial;
    next.receiveShadow = old.receiveShadow;
    if (this.keys)
      for (const [k] of this.keys) next.geometry.attributes[k].array.set(old.geometry.attributes[k].array);
    this.scene.add(next);
    old.removeFromParent();
    old.dispose();
    if (this.keys) old.geometry.dispose();
    this.mesh = next;
  }
  add(matrix, tint = 0xffffff) {
    if (this.count >= this.capacity) this.grow();
    const i = this.count++;
    this.mesh.setMatrixAt(i, matrix);
    // Most animal bodies stay white and the same bar slots reuse palette colors.
    // A mutable Three.Color can change even when its reference stays the same.
    if (tint !== this.tints[i]) {
      this.mesh.setColorAt(i, tint?.isColor ? tint : color.setHex(tint));
      this.tints[i] = tint?.isColor ? null : tint;
      this.colorsChanged = true;
    }
    return i;
  }
  flush() {
    const m = this.mesh,
      n = this.count;
    m.count = n;
    m.visible = n > 0;
    upload(m.instanceMatrix, n);
    if (this.colorsChanged) upload(m.instanceColor, n);
    this.colorsChanged = false;
    if (this.keys) for (const [k] of this.keys) upload(m.geometry.attributes[k], n);
    this.count = 0;
  }
  clear() {
    this.count = 0;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    if (this.keys) this.mesh.geometry.dispose();
  }
}
export class Layers {
  constructor(scene) {
    this.scene = scene;
    this.map = new Map();
    this.list = [];
    this.owned = [];
  }
  own(r) {
    this.owned.push(r);
    return r;
  }
  layer(key, geo, mat, size = 32, attrs = null) {
    const layer = new Layer(this.scene, geo, mat, size, attrs);
    this.map.set(key, layer);
    this.list.push(layer);
    return layer;
  }
  clear() {
    for (const l of this.list) l.clear();
  }
  flush() {
    for (const l of this.list) l.flush();
  }
  dispose() {
    for (const l of this.list) l.dispose();
    for (const r of this.owned) r.dispose();
  }
}
