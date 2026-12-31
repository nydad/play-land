import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MAT, FORGE, GLOW } from './geo.js';

const templates = new Map();
export function cached(key, build) {
  if (!templates.has(key)) templates.set(key, build());
  return templates.get(key);
}

// Each opaque surface occupies one texel. Ordinary Three materials can read
// local gloss and emission even after the renderer batches the geometry.
const surfaces = [MAT.clay, MAT.metal, MAT.amber, MAT.spark, MAT.nut, MAT.litNut, ...Object.values(FORGE), ...Object.values(GLOW)];
function strip(colors) {
  const data = new Uint8Array(colors.flatMap(c => [...c, 255]));
  const texture = new THREE.DataTexture(data, colors.length, 1);
  texture.needsUpdate = true;
  return texture;
}
const pbr = strip(surfaces.map(m => [0, Math.round(m.roughness * 255), Math.round(m.metalness * 255)]));
const emission = strip(surfaces.map(m => m.emissive.toArray().map(v => Math.round(255 * v * m.emissiveIntensity / 2.6))));
const enamel = new THREE.MeshStandardMaterial({
  vertexColors: true, metalness: 1, roughness: 1, metalnessMap: pbr, roughnessMap: pbr,
  emissive: 0xffffff, emissiveIntensity: 2.6, emissiveMap: emission,
});

// The glow of every lit part (lamps, sparks, lit nuts) is this one material's emissive intensity; the view's night mood raises it (view/mood.js).
export const setEnamelGlow = scale => { enamel.emissiveIntensity = 2.6 * scale; };

// Input has already been baked in each pivot's local space. A bucket attached
// to one pivot is an ordinary mesh. Multiple moving pivots use rigid skin
// weights (one bone per vertex), preserving the source transforms exactly.
export function pack(root, islands = [], rigidParts = false) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const sources = [];
  root.traverse(node => { if (node.isMesh) sources.push(node); });
  for (const mesh of sources) {
    const opaque = surfaces.includes(mesh.material);
    const material = opaque ? enamel : mesh.material;
    let island = root;
    if (!material.transparent) {
      for (let ancestor = mesh.parent; ancestor; ancestor = ancestor.parent) {
        if (islands.includes(ancestor)) { island = ancestor; break; }
      }
    }
    // Multi-draw towers submit each joint with its world matrix. Their geometry stays in joint space.
    if (rigidParts) island = mesh.parent;
    if (!buckets.has(island)) buckets.set(island, new Map());
    const byMaterial = buckets.get(island);
    if (!byMaterial.has(material)) byMaterial.set(material, []);
    byMaterial.get(material).push(mesh);
    if (opaque) {
      const uv = new Float32Array(mesh.geometry.attributes.position.count * 2);
      const u = (surfaces.indexOf(mesh.material) + .5) / surfaces.length;
      for (let i = 0; i < uv.length; i += 2) { uv[i] = u; uv[i+1] = .5; }
      mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
  }
  for (const [island, byMaterial] of buckets) for (const [material, meshes] of byMaterial) {
    const bones = [...new Set(meshes.map(m => m.parent))];
    const skinned = bones.length > 1;
    const parent = skinned ? island : bones[0];
    const inverse = parent.matrixWorld.clone().invert();
    const matrix = new THREE.Matrix4();
    const geometries = meshes.map(mesh => {
      const g = mesh.geometry;
      g.applyMatrix4(matrix.multiplyMatrices(inverse, mesh.matrixWorld));
      if (skinned) {
        const index = bones.indexOf(mesh.parent);
        const indices = new Uint16Array(g.attributes.position.count * 4);
        const weights = new Uint8Array(indices.length);
        for (let i = 0; i < indices.length; i += 4) { indices[i] = index; weights[i] = 255; }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
        g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4, true));
      }
      mesh.removeFromParent();
      return g;
    });
    const geometry = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries);
    const mesh = skinned ? new THREE.SkinnedMesh(geometry, material) : new THREE.Mesh(geometry, material);
    parent.add(mesh);
    if (skinned) {
      mesh.bind(new THREE.Skeleton(bones), parent.matrixWorld);
      mesh.frustumCulled = false;
    }
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
  }
  return root;
}

export function instance(key, build) {
  const template = cached(key, build);
  const root = cloneSkeleton(template.root);
  const parts = {};
  for (const name of Object.keys(template.parts)) parts[name] = root.getObjectByName(template.parts[name].name);
  return {root, parts};
}
