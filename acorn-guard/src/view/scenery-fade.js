import * as THREE from 'three';
import { FEEL } from './feel.js';
import { windMaterial } from './wind.js';

// Positions are in normalized device coordinates. The Bayer cells are actual
// framebuffer pixels, independent of the phone's CSS size and quality level.
const fragment = /* glsl */ `
varying vec4 vScenery; // clip xy, view depth, world height
uniform vec4 heroFocus, bossFocus; // screen xy, view depth, radius fraction
uniform vec2 inverseRadii;
uniform float sceneryFrost; // how white the surfaces that face the sky are (season.js)
float cover(vec4 focus, vec2 screen) {
  if (focus.w <= 0.0 || vScenery.z >= focus.z) return 0.0;
  vec2 delta = (screen - focus.xy) * inverseRadii;
  float r = length(delta) / focus.w;
  return (1.0 - smoothstep(0.75, 1.0, r)) * smoothstep(0.0, 0.35, focus.z - vScenery.z);
}
const int bayer[16] = int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
`;

export class SceneryFade {
  constructor() {
    this.uniforms = {
      heroFocus: { value: new THREE.Vector4(0, 0, 0, 0) },
      bossFocus: { value: new THREE.Vector4(0, 0, 0, 0) },
      inverseRadii: { value: new THREE.Vector2() },
    };
    this.projected = new THREE.Vector3();
    this.materials = new Map();
    this.wind = { value: 0 };
    // Rime and snow on roofs, tree tops and the far treeline: 0 none, 1 white.
    this.frost = { value: 0 };
    this.windMaterials = new Map();
    this.windDepth = windMaterial(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), this.wind);
  }
  reset() {
    this.uniforms.heroFocus.value.w = this.uniforms.bossFocus.value.w = 0;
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
  patch(material) {
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey() + '/scenery-fade';
    material.customProgramCacheKey = () => key;
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      Object.assign(shader.uniforms, this.uniforms);
      shader.uniforms.sceneryFrost = this.frost;
      shader.vertexShader = 'varying vec4 vScenery;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vScenery = vec4(gl_Position.xy, -mvPosition.z, cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz));`,
      );
      shader.fragmentShader = fragment + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (vScenery.w > 0.7) {
          vec2 screen = vScenery.xy * gl_FragCoord.w;
          float faded = max(cover(heroFocus, screen), cover(bossFocus, screen));
          ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
          if (float(bayer[cell.y * 4 + cell.x]) + 0.5 < 16.0 * 0.65 * faded) discard;
        }`,
      ).replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.94, 0.97),
          sceneryFrost * smoothstep(0.3, 0.8, dot(normal, viewMatrix[1].xyz)));`,
      );
    };
    return material;
  }
  shared(source, wind = false) {
    const cache = wind ? this.windMaterials : this.materials;
    if (!cache.has(source)) {
      const material = this.patch(source.clone());
      cache.set(source, wind ? windMaterial(material,this.wind) : material);
    }
    return cache.get(source);
  }
  dispose() {
    for (const material of this.materials.values()) material.dispose();
    for (const material of this.windMaterials.values()) material.dispose();
    this.windMaterials.clear();
    this.windDepth.dispose();
    this.materials.clear();
  }
}
