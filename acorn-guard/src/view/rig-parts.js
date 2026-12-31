import * as THREE from 'three';
import { clothMaterial } from './wind.js';

// 5.0.0 how a blow shows on a body: 0 the old campaigns' white flash; 1 (a v5 board) a brief ember-warm tint, never more than 45%. One uniform for
// every fur, rig and skinned material: view/index.js useBoard turns it, and at 0 the old pictures are the same to the pixel.
export const warmFeel = { value: 0 };
// 5.0.0: how much of a warm edge the small animals wear (view/enemies.js). The two dark boards (4, 5) need it: a navy crow on navy ground had none.
export const duskEdge = { value: 0 };
export const HIT_GLSL = 'vec3 hitTone(vec3 c,float k,float w){return mix(mix(c,vec3(1.85,1.79,1.64),k),mix(c,c*1.25+vec3(.42,.2,.07),min(k,1.)*.45),w);}\n';
// Art can pack several moving pivots into one rigidly skinned mesh. Keep its bone
// palette and PBR maps intact. The view owns the proxy material and bone texture.
export function drawPart(scene, node, shadow, hero = false, scenery = null, wind = null, actor = false) {
  const m = node.material.clone(),
    flash = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.viewFlash = flash;
    shader.uniforms.warmFeel = warmFeel;
    shader.uniforms.heroRim = { value: hero ? 1 : 0 };
    shader.fragmentShader =
      'uniform float viewFlash,heroRim,warmFeel;\n' + HIT_GLSL +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#ifdef STANDARD
        outgoingLight += heroRim * vec3(.11,.30,.46) * pow(1.-abs(dot(normal,normalize(vViewPosition))),2.8);
        #endif
        outgoingLight=hitTone(outgoingLight,viewFlash,warmFeel);
        #include <opaque_fragment>`,
      );
  };
  if (scenery) scenery.patch(m, actor);
  if (m.userData.cloth) clothMaterial(m, wind);
  const mesh = node.isSkinnedMesh ? new THREE.SkinnedMesh(node.geometry, m) : new THREE.Mesh(node.geometry, m);
  if (node.isSkinnedMesh) {
    mesh.bindMode = node.bindMode;
    mesh.bind(new THREE.Skeleton(node.skeleton.bones, node.skeleton.boneInverses), node.bindMatrix);
    if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
    mesh.boundingSphere = node.geometry.boundingSphere.clone();
    mesh.boundingSphere.radius += 1.8;
  }
  mesh.castShadow = shadow && !m.transparent;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
  return { node, mesh, flash };
}
export function visiblePart(node) {
  for (let o = node; o; o = o.parent) if (!o.visible) return false;
  return true;
}
export function syncPart(part, tint, flash) {
  const m = part.mesh;
  m.visible = visiblePart(part.node);
  m.matrix.copy(part.node.matrixWorld);
  m.matrixWorldNeedsUpdate = true;
  m.material.color.copy(part.node.material.color).multiply(color.setHex(tint));
  part.flash.value = flash;
}
export function removePart(part) {
  const m = part.mesh;
  m.removeFromParent();
  m.material.dispose();
  m.skeleton?.dispose();
}
const color = new THREE.Color();
