import * as THREE from 'three';

// Art can pack several moving pivots into one rigidly skinned mesh. Keep its bone
// palette and PBR maps intact. The view owns the proxy material and bone texture.
export function drawPart(scene, node, shadow, hero = false, scenery = null) {
  const m = node.material.clone(),
    flash = { value: 0 },
    gray = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.viewFlash = flash;
    shader.uniforms.viewGray = gray;
    shader.uniforms.heroRim = { value: hero ? 1 : 0 };
    shader.fragmentShader =
      'uniform float viewFlash,viewGray,heroRim;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#ifdef STANDARD
        outgoingLight += heroRim * vec3(.11,.30,.46) * pow(1.-abs(dot(normal,normalize(vViewPosition))),2.8);
        #endif
        outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.28,.58,.14))),viewGray);
        outgoingLight=mix(outgoingLight,vec3(1.85,1.79,1.64),viewFlash);
        #include <opaque_fragment>`,
      );
  };
  if (scenery) scenery.patch(m);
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
  return { node, mesh, flash, gray };
}
export function visiblePart(node) {
  for (let o = node; o; o = o.parent) if (!o.visible) return false;
  return true;
}
export function syncPart(part, tint, flash, gray) {
  const m = part.mesh;
  m.visible = visiblePart(part.node);
  m.matrix.copy(part.node.matrixWorld);
  m.matrixWorldNeedsUpdate = true;
  m.material.color.copy(part.node.material.color).multiply(color.setHex(tint));
  part.flash.value = flash;
  part.gray.value = gray;
}
export function removePart(part) {
  const m = part.mesh;
  m.removeFromParent();
  m.material.dispose();
  m.skeleton?.dispose();
}
const color = new THREE.Color();
