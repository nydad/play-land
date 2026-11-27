// 밝고 부드러운 빛: 연분홍 반구광 + 서쪽 위에서 비추는 살짝 연둣빛 해 + 반사용 하늘 환경맵
// (환경맵은 위가 파랗고 지평선이 밝은 그라데이션 구에 해 반점과 길쭉한 밝은 판 하나를 띄워 굽는다).
// 그림자는 해만 가리고 하늘빛은 남는다. 하늘빛을 연분홍·연보라로 잡아 그림자가 회색이 아니라 자줏빛으로 떨어진다.
import * as THREE from 'three';

function makeEnvironment(renderer) {
  // 위는 하늘, 지평선은 밝고, 아래는 눈빛인 그라데이션 구 + 해 반점
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(50, 48, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#5d9de6') },
      mid: { value: new THREE.Color('#e6f2ff') },
      bottom: { value: new THREE.Color('#f3e2d6') },
      sun: { value: new THREE.Vector3(0.45, 0.75, 0.5).normalize() },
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
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3), side: THREE.DoubleSide }));
  strip.position.set(-20, 18, 25);
  strip.lookAt(0, 0, 0);
  scene.add(strip);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.02);
  pm.dispose();
  return rt.texture;
}

// shadowRadius는 PCF 반경(텍셀 단위): 월드에서 번지는 폭 = radius / shadowSize × 2·extent
export function setupLighting(scene, renderer, { shadowSize = 2048, shadowRadius = 9, extent = 18 } = {}) {
  const env = makeEnvironment(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.2;
  const hemi = new THREE.HemisphereLight('#ffe3f6', '#fff1eb', 1.4);
  scene.add(hemi);
  // 해는 살짝 연둣빛, 하늘빛은 연보라: 둘을 더한 밝은 곳은 중립이고 해가 가려진 그림자만 자줏빛이 된다
  const sun = new THREE.DirectionalLight('#f1ffe6', 2.31);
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
  // 해는 과녁에서 서쪽 위(sunOffset): 그림자가 화면 오른쪽 아래로 떨어진다
  const sunOffset = new THREE.Vector3(-10, 16, -2);
  return { env, hemi, sun, sunOffset };
}
