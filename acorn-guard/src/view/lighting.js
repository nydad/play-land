// A warm western sun models the clay forms, with lilac skylight in the shadows.
import * as THREE from 'three';

function makeEnvironment(renderer) {
  // Reflection colors progress from lavender overhead to peach and golden grass.
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#c9a6e2') },
      mid: { value: new THREE.Color('#ffe4bb') },
      bottom: { value: new THREE.Color('#edc58e') },
      sun: { value: new THREE.Vector3(-0.64, 0.74, -0.22).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 sun;
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 c = y > 0.0 ? mix(mid, top, pow(y, 0.6)) : mix(mid, bottom, pow(-y, 0.5));
        float s = pow(max(dot(normalize(vDir), sun), 0.0), 220.0) * 14.0 + pow(max(dot(normalize(vDir), sun), 0.0), 12.0) * 0.6;
        gl_FragColor = vec4(c + s, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(geo, mat));
  // 옆으로 길쭉한 밝은 판(창문 반사 같은 하이라이트) 한 장
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3), side: THREE.DoubleSide }),
  );
  strip.position.set(-20, 18, 25);
  strip.lookAt(0, 0, 0);
  scene.add(strip);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.02);
  pm.dispose();
  geo.dispose();
  mat.dispose();
  strip.geometry.dispose();
  strip.material.dispose();
  return rt;
}

// shadowRadius는 PCF 반경(텍셀 단위): 월드에서 번지는 폭 = radius / shadowSize × 2·extent
export function setupLighting(scene, renderer, { shadowSize = 2048, shadowRadius = 3, extent = 24 } = {}) {
  const env = renderer.extensions.has('EXT_color_buffer_float') ? makeEnvironment(renderer) : null;
  scene.environment = env?.texture ?? null;
  scene.environmentIntensity = 0.2;
  const hemi = new THREE.HemisphereLight('#ece5ff', '#c2a2c4', 1.34);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe3ae', 2.32);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = sun.shadow.camera;
  sc.left = -extent;
  sc.right = extent;
  sc.top = extent;
  sc.bottom = -extent;
  sc.near = 1;
  sc.far = 90;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = shadowRadius;
  sun.shadow.intensity = 1.0;
  scene.add(sun, sun.target);
  // Golden key light from camera-left keeps the eyes and front of the muzzle readable.
  const sunOffset = new THREE.Vector3(-19, 32, 14);
  return { env, hemi, sun, sunOffset };
}
