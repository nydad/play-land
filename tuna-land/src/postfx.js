// 후처리: 앰비언트 오클루전(n8ao) + 잉크 외곽선 + 블룸 + 톤매핑 + 색보정 + 비네트 + SMAA.
// 프레임이 버거우면 단계적으로 끈다.
import * as THREE from 'three';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  SMAAEffect,
  SMAAPreset,
  VignetteEffect,
  ToneMappingEffect,
  ToneMappingMode,
  Effect,
  EffectAttribute,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

// n8ao의 투명 물체 처리.
// true: 투명 물체만 골라 장면을 두 번 더 그려(그림자 맵까지 매 프레임) 그 자리의 AO를 지운다 → 바다·바닥·패드·길 위에 AO가 안 진다.
// false: 장면을 한 번만 그린다 → AO가 투명 바닥·장식 위와 물 너머 해저에도 진다.
// n8ao는 생성자에서 투명 재질을 보면 스스로 켜 두므로(autoDetectTransparency) 만든 직후에 덮어쓴다.
const AO_TRANSPARENCY_AWARE = false;

// 잉크 외곽선: 물체 가장자리에 가는 선을 긋는다.
// 평면 위에서는 1/z(깊이의 역수)가 화면에서 직선으로 변하니, 그 2차 차분은 0이다.
// 깊이가 끊기는 실루엣과 면이 꺾이는 모서리에서만 값이 남아 선이 된다.
// 선은 까만 한 가지 색이 아니라 그 자리 색을 짙게 누른 색이다(색칠 공부 그림이 아니라 그림책처럼). 멀수록 옅어지고,
// 물에 잠긴 것(world y < 물 높이)에는 긋지 않는다: 바다는 깊이를 쓰지 않아 해저의 선이 물 위에 떠 보이기 때문이다.
const INK_FRAG = /* glsl */ `
uniform float thickness;
uniform vec3 lineColor;
uniform float strength;
uniform vec2 fade;
uniform vec4 ray;
uniform float sea;
float invZ(const in vec2 p) { return 1.0 / max(1e-4, -getViewZ(readDepth(p))); }
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (depth >= 0.9999) { outputColor = inputColor; return; }
  vec2 o = texelSize * thickness;
  float z = -getViewZ(depth);
  float c = 1.0 / z;
  float hx = invZ(uv - vec2(o.x, 0.0)) + invZ(uv + vec2(o.x, 0.0)) - 2.0 * c;
  float hy = invZ(uv - vec2(0.0, o.y)) + invZ(uv + vec2(0.0, o.y)) - 2.0 * c;
  float far = max(hx, 0.0) + max(hy, 0.0);   // 뒤쪽 면·오목한 모서리
  float near = max(-hx, 0.0) + max(-hy, 0.0); // 앞쪽 면·볼록한 모서리
  float k = z / o.y;
  float e = max(smoothstep(0.55, 1.5, far * k), 0.7 * smoothstep(0.8, 2.2, near * k));
  e *= 1.0 - smoothstep(fade.x, fade.y, z);
  // 이 점의 높이: 카메라 높이 + 깊이 × 눈길의 y
  float wy = ray.x + z * (ray.y + (uv.y * 2.0 - 1.0) * ray.z);
  e *= smoothstep(sea - 0.22, sea + 0.04, wy);
  vec3 ink = mix(lineColor, inputColor.rgb * inputColor.rgb * 0.42, 0.55);
  outputColor = vec4(mix(inputColor.rgb, ink, e * strength), inputColor.a);
}
`;

class InkEffect extends Effect {
  constructor({ thickness = 1, color = '#2a1a14', strength = 0.8 } = {}) {
    super('InkEffect', INK_FRAG, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map([
        ['thickness', new THREE.Uniform(thickness)],
        ['lineColor', new THREE.Uniform(new THREE.Color(color))],
        ['strength', new THREE.Uniform(strength)],
        ['fade', new THREE.Uniform(new THREE.Vector2(34, 66))],
        ['ray', new THREE.Uniform(new THREE.Vector4(20, 0, 0, 0))],
        ['sea', new THREE.Uniform(-0.05)],
      ]),
    });
  }
}

// 색보정: 그늘에 색을 얹고(lift) 밝은 곳에 색을 곱하고(gain), 채도와 대비를 만진다. 값은 시간대(render/mood.js)가 정한다.
// 채도는 이미 진한 색보다 옅은 색에 더 건다(빨간 옷이 형광으로 타지 않게)
const GRADE_FRAG = /* glsl */ `
uniform vec3 lift;
uniform vec3 gain;
uniform float sat;
uniform float con;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = c * gain + lift * (1.0 - smoothstep(0.0, 0.55, l));
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float vivid = mx > 1e-4 ? (mx - mn) / mx : 0.0;
  c = l + (c - l) * (1.0 + (sat - 1.0) * (1.5 - vivid));
  // 가운데 밝기(0.18)를 축으로 한 대비
  c = max(c, 0.0);
  c = pow(c / 0.18, vec3(con)) * 0.18;
  outputColor = vec4(clamp(c, 0.0, 1.0), inputColor.a);
}
`;
class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', GRADE_FRAG, {
      uniforms: new Map([
        ['lift', new THREE.Uniform(new THREE.Color(0, 0, 0))],
        ['gain', new THREE.Uniform(new THREE.Color(1, 1, 1))],
        ['sat', new THREE.Uniform(1)],
        ['con', new THREE.Uniform(1)],
      ]),
    });
  }
}

export class PostFX {
  // floatTargets: 32비트 부동소수 텍스처에 그릴 수 있나(EXT_color_buffer_float). 없으면 AO 반해상도를 쓰지 않는다
  // (반해상도 깊이 타깃이 R32F다). 16비트(RGBA16F) 타깃은 부르는 쪽이 이미 확인했다
  constructor(renderer, scene, camera, { mobile = false, floatTargets = true } = {}) {
    this.renderer = renderer;
    this.camera = camera;
    this.floatTargets = floatTargets;
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
    this.composer.addPass(new RenderPass(scene, camera));
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.ao = new N8AOPostPass(scene, camera, size.x, size.y);
    // 자동 감지를 끄고 값을 직접 정한다(바꾸면 n8ao가 투명용 타깃을 만들거나 치운다)
    this.ao.autoDetectTransparency = false;
    const c = this.ao.configuration;
    c.transparencyAware = AO_TRANSPARENCY_AWARE;
    c.aoRadius = 0.9;
    c.distanceFalloff = 0.9;
    c.intensity = 5;
    c.color = new THREE.Color('#3a2233');
    // 처음 값은 적어 둔다(시험 삼아 내린 단계를 restore()로 되돌릴 때 쓴다)
    this.baseHalfRes = mobile && floatTargets;
    this.baseQuality = mobile ? 'Medium' : 'High';
    c.halfRes = this.baseHalfRes;
    this.ao.setQualityMode(this.baseQuality);
    this.composer.addPass(this.ao);
    this.bloom = new BloomEffect({ intensity: 0.4, luminanceThreshold: 0.92, luminanceSmoothing: 0.15, mipmapBlur: true, radius: 0.6 });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    this.grade = new GradeEffect();
    this.vignette = new VignetteEffect({ offset: 0.42, darkness: 0.2 });
    // 선 굵기는 한 칸(월드 1)이 화면에서 차지하는 픽셀에 맞춘다(fitInk): 세로 폰이 화면이 길다는 까닭으로 선이 굵어지지 않는다
    this.ink = new InkEffect({ thickness: Math.max(1, size.y / 640), strength: 0.8 });
    // 블룸을 빼고 다시 넣을 때 효과 차례를 지킨다. 채도·색조가 0인 HueSaturation은 하는 일이 없어 목록에 넣지 않는다.
    this.fxList = [this.ink, this.bloom, tone, this.grade, this.vignette];
    this.fxPass = new EffectPass(camera, ...this.fxList);
    this.composer.addPass(this.fxPass);
    this.smaa = new EffectPass(camera, new SMAAEffect({ preset: mobile ? SMAAPreset.HIGH : SMAAPreset.ULTRA }));
    this.composer.addPass(this.smaa);
    this.level = 0;
  }

  setSize(w, h) {
    this.composer.setSize(w, h);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.pxH = size.y;
    this.fitInk(this.camDist || 22);
  }

  // 카메라 거리에 맞춘 선 굵기와 옅어지는 거리(가로 22칸, 세로 36칸 안팎에서 같은 인상이 되게)
  fitInk(dist) {
    this.camDist = dist;
    const h = this.pxH || this.renderer.getDrawingBufferSize(new THREE.Vector2()).y;
    const px = h / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * dist);
    this.ink.uniforms.get('thickness').value = Math.max(1, Math.min(2.4, px * 0.0185));
    this.ink.uniforms.get('fade').value.set(dist * 1.12, dist * 2.3);
  }

  // 시간대(render/mood.js)가 정한 색보정·비네트·번짐
  setMood(c) {
    const u = this.grade.uniforms;
    u.get('lift').value.setRGB(...c.lift);
    u.get('gain').value.setRGB(...c.gain);
    u.get('sat').value = c.sat[0];
    u.get('con').value = c.con[0];
    this.vignette.darkness = c.vig[0];
    this.bloom.intensity = c.bloom[0];
    this.ink.uniforms.get('sea').value = -0.05 + c.swell[0] * 0.5;
  }

  // 블룸을 효과 목록에서 빼거나(on false) 처음 차례 그대로 다시 넣는다. 버퍼는 놓지 않는다(되돌릴 때 다시 짓지 않게)
  setBloom(on) {
    const fx = this.fxPass;
    if (on === fx.effects.includes(this.bloom)) return;
    if (on) {
      // 빠져 있는 동안은 composer가 크기를 알리지 않는다(효과 목록 밖): 지금 버퍼 크기로 맞춘다(composer.setSize와 같은 값)
      const s = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.bloom.setSize(s.x, s.y);
    }
    fx.setEffects(this.fxList.filter((e) => on || e !== this.bloom));
    fx.recompile();
  }

  render(dt) {
    // 잉크가 물에 잠긴 곳을 가려내도록 눈길의 y를 알려 준다(카메라는 기울지 않으니 가로로는 변하지 않는다)
    const e = this.camera.matrixWorld.elements;
    this.ink.uniforms.get('ray').value.set(this.camera.position.y, -e[9], e[5] * Math.tan((this.camera.fov * Math.PI) / 360), 0);
    this.composer.render(dt);
  }

  // 0: 전부, 1: AO 반해상도(R32F를 못 그리는 기기는 표본만 줄인다), 2: AO 끔, 3: 블룸까지 끔
  degrade() {
    this.level++;
    if (this.level === 1) {
      if (this.floatTargets) this.ao.configuration.halfRes = true;
      this.ao.setQualityMode('Performance');
    } else if (this.level === 2) {
      this.ao.enabled = false;
    } else if (this.level === 3) {
      // 세기만 0으로 두면 휘도 추출과 밉 블러가 매 프레임 그대로 돈다: 효과 목록에서 빼고 셰이더를 다시 짠다.
      // SCREEN 합성이라 효과 목록에 둔 채 세기를 0으로 한 그림과 같다. 버퍼는 남겨 되돌릴 수 있다(restore).
      this.setBloom(false);
    }
    return this.level;
  }

  // 내렸던 단계를 level까지 되돌린다: 화면이 30Hz에 묶인 기기에서 시험 삼아 내려 본 것을 원래대로, 또는 넉넉한 창이 오래 이어졌을 때
  // 한 계단씩(game.js watchPerf). 3단계에서 내려오면 블룸을 처음 차례 그대로 다시 넣는다
  restore(level) {
    level = Math.max(0, level);
    if (level >= this.level) return this.level;
    if (this.level >= 3 && level < 3) this.setBloom(true);
    if (level < 2) this.ao.enabled = true;
    if (level < 1) {
      this.ao.configuration.halfRes = this.baseHalfRes;
      this.ao.setQualityMode(this.baseQuality);
    }
    this.level = level;
    return this.level;
  }
}
