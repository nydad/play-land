import * as THREE from 'three';
import { Layer } from './instances.js';
import { sways } from './wind.js';
import { actorProp, isBarn } from './scenery-fade.js';
import { drawPart, removePart, syncPart, visiblePart } from './rig-parts.js';

// The core WebGL2 path for phones without WEBGL_multi_draw. Static templates are
// hardware instanced, while articulated art retains its original packed draw islands.
export class PortableRigs {
  constructor(scene, scenery) {
    this.scene = scene;
    this.scenery = scenery;
    this.portable = true;
    this.layers = new Map();
    this.chunks = new Map();
    this.frustum = new THREE.Frustum();
    this.projection = new THREE.Matrix4();
  }
  attach(rig, key, shadow = true) {
    const decor = !!this.scenery && (isBarn(key) || key.startsWith('prop/'));
    const root = rig.root,
      nodes = [];
    root.updateMatrixWorld(true);
    root.traverse((n) => {
      if (n.isMesh) nodes.push(n);
    });
    const fixed =
      ((key.startsWith('prop/') && !key.startsWith('prop/windmill')) || key === 'pad' || key === 'empty') &&
      !nodes.some((n) => n.isSkinnedMesh);
    const rec = { rig, nodes, fixed, draws: [] };
    if (fixed) {
      let layers = this.layers.get(key);
      if (!layers) {
        layers = nodes.map((node) => {
          const wind = decor && sways(key);
          const material = decor ? this.scenery.shared(node.material, wind, actorProp(key)) : node.material.userData.cloth ? this.scenery.cloth(node.material) : node.material;
          const l = new Layer(this.scene, node.geometry, material, 16);
          if (wind) l.mesh.customDepthMaterial = this.scenery.windDepth;
          l.mesh.castShadow = shadow && !node.material.transparent;
          l.mesh.receiveShadow = true;
          return l;
        });
        this.layers.set(key, layers);
      }
      rec.draws = layers;
    } else {
      for (const node of nodes) rec.draws.push(drawPart(this.scene, node, shadow, key === 'hero', decor && this.scenery, this.scenery?.wind, actorProp(key)));
    }
    this.sync(rec);
    return rec;
  }
  sync(rec, tint = 0xffffff, flash = 0) {
    rec.rig.root.updateMatrixWorld(true);
    if (rec.fixed) {
      const p=rec.rig.root.position, x=Math.floor(p.x/12), z=Math.floor(p.z/12);
      if (rec.cellX!==x || rec.cellZ!==z) {
        rec.chunk?.records.delete(rec);
        const key=x+','+z;
        let chunk=this.chunks.get(key);
        if (!chunk) {
          chunk={records:new Set(),sphere:new THREE.Sphere(new THREE.Vector3((x+.5)*12,1.5,(z+.5)*12),15)};
          this.chunks.set(key,chunk);
        }
        chunk.records.add(rec);
        rec.chunk=chunk;
        rec.cellX=x; rec.cellZ=z;
      }
      rec.tint = tint;
      return;
    }
    for (const part of rec.draws) syncPart(part, tint, flash);
  }
  present(camera) {
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projection);
    for (const chunk of this.chunks.values()) {
      if (!this.frustum.intersectsSphere(chunk.sphere)) continue;
      for (const rec of chunk.records)
        if (rec.rig.root.visible)
          for (let i = 0; i < rec.nodes.length; i++)
            if (visiblePart(rec.nodes[i])) rec.draws[i].add(rec.nodes[i].matrixWorld, rec.tint);
    }
    for (const layers of this.layers.values()) for (const layer of layers) layer.flush();
  }
  remove(rec) {
    if (!rec) return;
    if (rec.fixed) {
      rec.chunk.records.delete(rec);
      return;
    }
    for (const part of rec.draws) removePart(part);
  }
  dispose() {
    for (const layers of this.layers.values()) for (const l of layers) l.dispose();
    this.chunks.clear();
    this.layers.clear();
  }
}
