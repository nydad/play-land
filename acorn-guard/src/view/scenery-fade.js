import * as THREE from 'three';
import { FEEL } from './feel.js';
import { windMaterial, clothMaterial } from './wind.js';
import { sceneryTone } from './shading.js';

// Positions are in normalized device coordinates. The Bayer cells are actual
// framebuffer pixels, independent of the phone's CSS size and quality level.
const fragment = /* glsl */ `
varying vec4 vScenery; // clip xy, view depth, world height
varying vec2 vSpot; // world x, z
uniform vec4 clearing, barnVeil; // 5.0.0: x, z, radius, how much of what stands there is left out
uniform vec4 heroFocus, bossFocus; // screen xy, view depth, radius fraction
uniform vec2 inverseRadii;
float cover(vec4 focus, vec2 screen) {
  if (focus.w <= 0.0 || vScenery.z >= focus.z) return 0.0;
  vec2 delta = (screen - focus.xy) * inverseRadii;
  float r = length(delta) / focus.w;
  return (1.0 - smoothstep(0.75, 1.0, r)) * smoothstep(0.0, 0.35, focus.z - vScenery.z);
}
float veil(vec4 at) { return at.w <= 0.0 ? 0.0 : at.w * (1.0 - smoothstep(at.z * 0.82, at.z, distance(vSpot, at.xy))); }
const int bayer[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
`;

// Props that belong to the fight, not to the forest: the barn and the burrows. They fade like scenery and keep an actor's light (shading.js).
// 5.0.0: the barn of the old boards, or the one of a v5 board (each with its own batch key).
export const isBarn = key => key === 'barn' || key.startsWith('barn5');
export const actorProp = key => isBarn(key) || /^prop\/(burrow|grownBurrow|landmark)/.test(key);

export class SceneryFade {
  constructor() {
    this.uniforms = {
      heroFocus: { value: new THREE.Vector4(0, 0, 0, 0) },
      bossFocus: { value: new THREE.Vector4(0, 0, 0, 0) },
      inverseRadii: { value: new THREE.Vector2() },
      // 5.0.0 the evolving tower's surroundings, and the barn while a thief is behind it (view/siege.js). Nothing on any other board: their w stays 0.
      clearing: { value: new THREE.Vector4(0, 0, 1, 0) }, barnVeil: { value: new THREE.Vector4(0, 0, 1, 0) },
    };
    this.projected = new THREE.Vector3();
    this.materials = new Map();
    this.actorMaterials = new Map();
    this.wind = { value: 0 };
    this.windMaterials = new Map();
    this.windDepth = windMaterial(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), this.wind);
  }
  reset() {
    this.uniforms.heroFocus.value.w = this.uniforms.bossFocus.value.w = this.uniforms.clearing.value.w = this.uniforms.barnVeil.value.w = 0;
  }
  resize(width, height) {
    const scale = Math.min(width, height) / 390;
    this.uniforms.inverseRadii.value.set(width / (150 * scale), height / (190 * scale));
  }
  focus(uniform, camera, position, height, dt) {
    const target = uniform.value;
    let visible = false;
    if (position) {
      const p = this.projected.copy(position);
      p.y += height;
      p.applyMatrix4(camera.matrixWorldInverse);
      const depth = -p.z;
      p.applyMatrix4(camera.projectionMatrix);
      visible = Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.abs(p.z) <= 1;
      if (depth > 0) target.set(p.x, p.y, depth, target.w);
    }
    const step = dt / FEEL.sceneryFadeTime;
    target.w = THREE.MathUtils.clamp(target.w + (visible ? step : -step), 0, 1);
  }
  patch(material, actor = false) {
    if (!actor) sceneryTone(material);
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey() + '/scenery-fade';
    material.customProgramCacheKey = () => key;
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = 'varying vec4 vScenery; varying vec2 vSpot;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vScenery = vec4(gl_Position.xy, -mvPosition.z, cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz));
        vSpot = cameraPosition.xz + vec2(dot(viewMatrix[0].xyz, mvPosition.xyz), dot(viewMatrix[2].xyz, mvPosition.xyz));`,
      );
      shader.fragmentShader = fragment + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (vScenery.w > 0.7) {
          vec2 screen = vScenery.xy * gl_FragCoord.w;
          float faded = max(cover(heroFocus, screen), cover(bossFocus, screen));
          ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
          if (float(bayer[cell.y * 4 + cell.x]) + 0.5 < 16.0 * max(0.65 * faded, max(veil(clearing), veil(barnVeil)))) discard;
        }`,
      );
    };
    return material;
  }
  shared(source, wind = false, actor = false) {
    const cache = actor ? this.actorMaterials : wind ? this.windMaterials : this.materials;
    if (!cache.has(source)) {
      const material = this.patch(source.clone(), actor);
      if (source.userData.cloth) clothMaterial(material,this.wind);
      cache.set(source, wind ? windMaterial(material,this.wind) : material);
    }
    return cache.get(source);
  }
  // The flutter-shader copy of a cloth material for a rig that is not scenery (the portable path's plot bases): no fade, only the wave.
  cloth(source) {
    if (!this.clothMaterials) this.clothMaterials = new Map();
    if (!this.clothMaterials.has(source)) this.clothMaterials.set(source, clothMaterial(source.clone(), this.wind));
    return this.clothMaterials.get(source);
  }
  dispose() {
    for (const material of this.materials.values()) material.dispose();
    for (const material of this.actorMaterials.values()) material.dispose();
    this.actorMaterials.clear();
    for (const material of this.windMaterials.values()) material.dispose();
    for (const material of this.clothMaterials?.values() ?? []) material.dispose();
    this.windMaterials.clear();
    this.windDepth.dispose();
    this.materials.clear();
  }
}
