// 작살 겨눔 고리: 부른 참치 위로 큰 고리가 줄어들어 가운데 고리와 겹친다. 겹칠 때 톡 누르면 '완벽'(harpoon.js).
// 그림만 맡는다. left: 겹칠 때까지 남은 초(0이면 겹침)
import * as THREE from 'three';

const FS = /* glsl */ `
uniform float uR;     // 줄어드는 고리의 반지름(판 반폭 1 기준)
uniform float uHot;   // 겹칠 때가 가까울수록 1
varying vec2 vP;
void main() {
  float r = length(vP);
  float a = atan(vP.y, vP.x);
  float dash = smoothstep(0.25, 0.4, abs(fract(a * 2.5465 + 0.5) - 0.5) * 2.0);
  float core = smoothstep(0.045, 0.02, abs(r - 0.3)) * dash;
  float run = smoothstep(0.05, 0.02, abs(r - uR));
  vec3 cool = vec3(1.0);
  vec3 hot = vec3(1.0, 0.8, 0.16);
  vec3 c = mix(cool, hot, uHot);
  float al = max(core * 0.75, run * (0.35 + 0.65 * uHot));
  al = max(al, smoothstep(0.3, 0.0, r) * uHot * 0.35);
  gl_FragColor = vec4(c, al);
  #include <colorspace_fragment>
}`;
const HALF = 2.5;

export function makeAim() {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vP;\nvoid main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: FS,
      uniforms: { uR: { value: 1 }, uHot: { value: 0 } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  m.scale.setScalar(HALF);
  m.renderOrder = 8;
  m.visible = false;
  m.frustumCulled = false;
  return {
    mesh: m,
    show(x, z, left) {
      m.visible = true;
      m.position.set(x, 0.12, z);
      m.material.uniforms.uR.value = Math.min(0.96, 0.3 + Math.max(0, left) * 0.52);
      m.material.uniforms.uHot.value = Math.max(0, Math.min(1, 1 - (left - 0.18) / 0.35));
    },
    hide() {
      m.visible = false;
    },
  };
}
