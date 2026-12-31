import * as THREE from 'three';
import * as art from '../art/index.js';
import { HIT_GLSL, drawPart, removePart, syncPart, warmFeel } from './rig-parts.js';
import { sways, windMaterial, clothMaterial } from './wind.js';
import { actorProp, isBarn } from './scenery-fade.js';

const noop = () => {};
const towerBounds = new THREE.Box3();
export function towerStarHeight(record) {
  const root = record.rig.root;
  // Each rebuilt rig gets a fresh record. Measure once so branch roofs,
  // flags and build-pop scaling all keep their stars clear.
  if (record.starHeight == null) {
    towerBounds.setFromObject(root);
    record.starHeight = (towerBounds.max.y - root.position.y) / root.scale.y;
  }
  return root.position.y + record.starHeight * root.scale.y + 0.58;
}
export class Assets {
  constructor() {
    this.warned = new Set();
    this.cache = new Map();
    this.owned = [];
  }
  call(name, args, geometry = false) {
    try {
      const result = art[name]?.(...args);
      if (result) return result;
      throw new Error('Builder is unavailable');
    } catch (error) {
      const key = name + '/' + (args[0] ?? '');
      if (!this.warned.has(key)) {
        this.warned.add(key);
        console.warn('[Acorn Guard] ' + key, error);
      }
      if (!this.capsule) {
        this.capsule = new THREE.CapsuleGeometry(0.26, 0.32, 3, 8).translate(0, 0.42, 0);
        const n = this.capsule.attributes.position.count,
          colors = new Float32Array(n * 3);
        const c = new THREE.Color('#dd9657');
        for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
        this.capsule.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.mat = new THREE.MeshStandardMaterial({ vertexColors: true });
        this.owned.push(this.capsule, this.mat);
      }
      if (name === 'makeEnemyGeometry') return { geometry: this.capsule, height: 0.84, size: 0.3 };
      if (geometry) return this.capsule;
      return new THREE.Mesh(this.capsule, this.mat);
    }
  }
  rig(name, ...args) {
    const r = this.call(name, args);
    return r.root ? r : { root: r, parts: r.parts || {}, update: noop };
  }
  // 5.0.0: a rig that may not be drawn yet (the v5 set pieces and landmarks, src/art/v5-sets.js): null without a word when no builder has it, so the
  // caller stands its own plain one there.
  optional(name, ...args) {
    if (typeof art[name] !== 'function') return null;
    const r = this.call(name, args);
    return r?.root ? r : null;
  }
  geometry(name, id) {
    const key = name + '/' + (id ?? '');
    if (!this.cache.has(key)) this.cache.set(key, this.call(name, id == null ? [] : [id], true));
    return this.cache.get(key);
  }
  dispose() {
    for (const r of this.owned) r.dispose();
    this.cache.clear();
  }
}

// BatchedMesh rewrites its list of drawn instances (the "indirect" texture) in every render pass and marks it for upload,
// whether or not the list changed. With the camera moving slowly the list is the same pass after pass, and each upload is a
// texture parameter reset and a texSubImage2D: about 10 a frame on a phone. This keeps the version the GPU already holds when
// the list is the one the last pass drew with. (three 0.186.1 internals, checked here: older or newer versions just draw as before.)
export function steadyIndirect(mesh) {
  const original = mesh.onBeforeRender;
  if (!mesh._indirectTexture?.image?.data || typeof original !== 'function') return;
  let texture = null, last = new Uint32Array(0), lastCount = -1;
  mesh.onBeforeRender = function (...args) {
    // setInstanceCount (a batch that outgrew its capacity) swaps in a new texture: follow it, and upload its first list.
    if (this._indirectTexture !== texture) { texture = this._indirectTexture; lastCount = -1; }
    const version = texture.version;
    original.apply(this, args);
    const count = this._multiDrawCount, data = texture.image.data;
    let same = count === lastCount;
    for (let i = 0; same && i < count; i++) same = data[i] === last[i];
    if (same) texture.version = version;
    else {
      if (last.length < count) last = new Uint32Array(count * 2);
      for (let i = 0; i < count; i++) last[i] = data[i];
      lastCount = count;
    }
  };
}
// Rig nodes stay off-scene. A material batch draws their articulated parts with the
// nodes' world matrices. Shared template keys also work with uncached art builders.
export class RigBatches {
  constructor(scene, scenery) {
    this.scene = scene;
    this.scenery = scenery;
    this.groups = new Map();
  }
  attach(rig, key, shadow = true) {
    const decor = !!this.scenery && (isBarn(key) || key.startsWith('prop/'));
    const actor = decor && actorProp(key), wind = decor && sways(key);
    const nodes = [],
      skins = [];
    let index = 0;
    rig.root.traverse((node) => {
      if (!node.isMesh) return;
      if (node.isSkinnedMesh) {
        skins.push(drawPart(this.scene, node, shadow, key === 'hero', decor && this.scenery, this.scenery?.wind, actor));
        return;
      }
      const m = node.material,
        cast = shadow && !m.transparent;
      const geo = node.geometry;
      const layout = Object.keys(geo.attributes)
        .sort()
        .map((k) => k + geo.attributes[k].itemSize + geo.attributes[k].normalized)
        .join('/');
      const groupKey = m.uuid + '/' + key.endsWith('/outer') + '/' + decor + '/' + actor + '/' + wind + '/' + cast + '/' + !!geo.index + '/' + layout;
      let group = this.groups.get(groupKey);
      if (!group) {
        const vertices = Math.max(4096, geo.attributes.position.count);
        const indices = Math.max(8192, geo.index?.count || 0);
        const material = m.clone();
        material.onBeforeCompile = (shader) => {
          shader.uniforms.warmFeel = warmFeel;
          const colorChunk = THREE.ShaderChunk.color_vertex.replace(
            'vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );',
            `vec4 partColor=getBatchingColor(getIndirectIndex(gl_DrawID));
             vPartFeel=max(0.,partColor.r-1.);
             vColor*=min(vec4(1.),partColor);`,
          );
          shader.vertexShader =
            'varying float vPartFeel;\n' +
            shader.vertexShader.replace('#include <color_vertex>', 'vPartFeel=0.;\n' + colorChunk);
          shader.fragmentShader =
            'varying float vPartFeel;uniform float warmFeel;\n' + HIT_GLSL +
            shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `outgoingLight=hitTone(outgoingLight,vPartFeel,warmFeel);
              #include <opaque_fragment>`,
            );
        };
        if (decor) this.scenery.patch(material, actor);
        if (wind) windMaterial(material,this.scenery.wind);
        // 3.3.0 flags that wave: cloth (art/geo.js MAT.cloth) gets the flutter shader on whichever rig it hangs from.
        if (m.userData.cloth) clothMaterial(material,this.scenery?.wind);
        const mesh = new THREE.BatchedMesh(64, vertices, indices, material);
        mesh.matrixAutoUpdate = false;
        if (wind) mesh.customDepthMaterial = this.scenery.windDepth;
        mesh.castShadow = cast;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.sortObjects = !!m.transparent;
        steadyIndirect(mesh);
        this.scene.add(mesh);
        group = { mesh, ids: new Map(), vertices, indices, capacity: 64 };
        this.groups.set(groupKey, group);
      }
      const mesh = group.mesh,
        geoKey = key + '/' + index++;
      let gid = group.ids.get(geoKey);
      if (gid === undefined) {
        const verts = geo.attributes.position.count,
          inds = geo.index?.count || 0;
        if (verts > mesh.unusedVertexCount || inds > mesh.unusedIndexCount) {
          group.vertices = Math.max((group.vertices * 1.5) | 0, group.vertices - mesh.unusedVertexCount + verts);
          group.indices = Math.max((group.indices * 1.5) | 0, group.indices - mesh.unusedIndexCount + inds);
          mesh.setGeometrySize(group.vertices, group.indices);
        }
        gid = mesh.addGeometry(geo);
        group.ids.set(geoKey, gid);
      }
      if (mesh.instanceCount >= group.capacity) mesh.setInstanceCount((group.capacity *= 2));
      nodes.push({ node, mesh, id: mesh.addInstance(gid), visible: null, tint: -1 });
    });
    const record = { rig, nodes, skins };
    this.sync(record);
    return record;
  }
  sync(record, tint = 0xffffff, flash = 0) {
    record.rig.root.updateMatrixWorld(true);
    for (const skin of record.skins) syncPart(skin, tint, flash);
    for (const slot of record.nodes) {
      let visible = true;
      for (let o = slot.node; o; o = o.parent)
        if (!o.visible) {
          visible = false;
          break;
        }
      if (visible !== slot.visible) {
        slot.mesh.setVisibleAt(slot.id, visible);
        slot.visible = visible;
      }
      // A part that has not moved leaves its matrix alone: setMatrixAt marks the whole matrix texture for upload.
      if (visible) {
        const e = slot.node.matrixWorld.elements, held = slot.held ??= new Float64Array(16);
        let moved = false;
        for (let i = 0; i < 16; i++) if (held[i] !== e[i]) { moved = true; held[i] = e[i]; }
        if (moved) slot.mesh.setMatrixAt(slot.id, slot.node.matrixWorld);
      }
      if (slot.tint !== tint || slot.flash !== flash) {
        color.setHex(tint);
        if (flash) color.r = 1 + flash;
        slot.mesh.setColorAt(slot.id, color);
        slot.tint = tint;
        slot.flash = flash;
      }
    }
  }
  remove(record) {
    if (!record) return;
    for (const s of record.nodes) s.mesh.deleteInstance(s.id);
    for (const skin of record.skins) removePart(skin);
  }
  dispose() {
    for (const g of this.groups.values()) {
      g.mesh.removeFromParent();
      g.mesh.material.dispose();
      g.mesh.dispose();
    }
    this.groups.clear();
  }
}
const color = new THREE.Color();
