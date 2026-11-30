import * as THREE from 'three';

// Reuse a draw slot for each live instance of a shape. Three's multi-draw
// backend sends the whole set of painted shapes with one material submission.
export class MobileBatch {
  constructor(scene, material) {
    this.mesh = new THREE.BatchedMesh(512, 16384, 49152, material);
    this.mesh.sortObjects = this.mesh.perObjectFrustumCulled = false;
    this.mesh.frustumCulled = this.mesh.matrixAutoUpdate = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.shapes = new Map();
    this.matrix = new THREE.Matrix4();
    this.color = new THREE.Vector4();
  }
  shape(layer) {
    const geo = layer.geo, mesh = this.mesh;
    const normalized = new THREE.BufferGeometry();
    const {position, normal, color} = geo.attributes;
    normalized.setAttribute('position', position);
    normalized.setAttribute('normal', normal);
    normalized.setAttribute('color', color ?? new THREE.Float32BufferAttribute(new Float32Array(position.count*3).fill(1),3));
    normalized.setIndex(geo.index ?? Array.from({length:position.count}, (_,i)=>i));
    if (position.count > mesh.unusedVertexCount || normalized.index.count > mesh.unusedIndexCount)
      mesh.setGeometrySize((mesh.geometry.attributes.position?.count ?? mesh.unusedVertexCount)*2 + position.count,
        (mesh.geometry.index?.count ?? mesh.unusedIndexCount)*2 + normalized.index.count);
    const shape = { geometry:mesh.addGeometry(normalized), slots:[], used:0 };
    this.shapes.set(layer, shape);
    return shape;
  }
  collect(layer) {
    const source = layer.mesh, mesh = this.mesh;
    const count = source.visible ? source.count : 0;
    const shape = this.shapes.get(layer) ?? (count && this.shape(layer));
    if (!shape) return;
    const hit = source.geometry.attributes.aHit;
    for (let i=0; i<count; i++) {
      let slot=shape.slots[i];
      if (slot === undefined) {
        if (mesh.instanceCount >= mesh.maxInstanceCount) mesh.setInstanceCount(mesh.maxInstanceCount*2);
        shape.slots.push(slot=mesh.addInstance(shape.geometry));
      } else if (i>=shape.used) mesh.setVisibleAt(slot,true);
      source.getMatrixAt(i,this.matrix);
      mesh.setMatrixAt(slot,this.matrix);
      if (hit) this.color.set(hit.getX(i),hit.getY(i),hit.getZ(i),1);
      else this.color.fromBufferAttribute(source.instanceColor,i).w=1;
      mesh.setColorAt(slot,this.color);
    }
    for (let i=count; i<shape.used; i++) mesh.setVisibleAt(shape.slots[i],false);
    shape.used=count;
    source.visible=false;
    if (count) mesh.visible=true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.mesh.material.dispose();
  }
}
