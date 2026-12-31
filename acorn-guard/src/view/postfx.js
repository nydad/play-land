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
  ToneMappingEffect,
  ToneMappingMode,
  HueSaturationEffect,
  Effect,
  EffectAttribute,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { GRADE } from '../data/winter.js';

// n8ao의 투명 물체 처리.
// true: 투명 물체만 골라 장면을 두 번 더 그려(그림자 맵까지 매 프레임) 그 자리의 AO를 지운다 → 바다·바닥·패드·길 위에 AO가 안 진다.
// false: 장면을 한 번만 그린다 → AO가 투명 바닥·장식 위와 물 너머 해저에도 진다.
// n8ao는 생성자에서 투명 재질을 보면 스스로 켜 두므로(autoDetectTransparency) 만든 직후에 덮어쓴다.
const AO_TRANSPARENCY_AWARE = false;

// 잉크 외곽선: 모든 물체 가장자리에 가는 짙은 선을 긋는다.
// 평면 위에서는 1/z(깊이의 역수)가 화면에서 직선으로 변하니, 그 2차 차분은 0이다.
// 깊이가 끊기는 실루엣과 면이 꺾이는 모서리에서만 값이 남아 선이 된다.
const INK_FRAG = /* glsl */ `
uniform float thickness;
uniform vec3 lineColor;
uniform float strength;
uniform vec4 heroFocus, bossFocus;
uniform vec2 inverseRadii;
float invZ(const in vec2 p) { return 1.0 / max(1e-4, -getViewZ(readDepth(p))); }
bool nearFocus(vec2 screen, vec4 focus) {
  vec2 delta = (screen - focus.xy) * inverseRadii;
  return dot(delta, delta) < focus.w * focus.w;
}
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (depth >= 0.9999) { outputColor = inputColor; return; }
  vec2 o = texelSize * thickness;
  float z = -getViewZ(depth);
  float c = 1.0 / z;
  float hx = invZ(uv - vec2(o.x, 0.0)) + invZ(uv + vec2(o.x, 0.0)) - 2.0 * c;
  float hy = invZ(uv - vec2(0.0, o.y)) + invZ(uv + vec2(0.0, o.y)) - 2.0 * c;
  // A Bayer hole has a depth edge at every remaining pixel. Confirm ink edges
  // against samples in the same Bayer cell of adjacent tiles on the same axis.
  vec2 screen = uv * 2.0 - 1.0;
  if (nearFocus(screen, heroFocus) || nearFocus(screen, bossFocus)) {
    vec2 tile = texelSize * (4.0 * ceil(thickness * 0.25));
    float tx = invZ(uv - vec2(tile.x, 0.0)) + invZ(uv + vec2(tile.x, 0.0)) - 2.0 * c;
    float ty = invZ(uv - vec2(0.0, tile.y)) + invZ(uv + vec2(0.0, tile.y)) - 2.0 * c;
    hx = sign(hx) * min(abs(hx), max(0.0, sign(hx) * tx));
    hy = sign(hy) * min(abs(hy), max(0.0, sign(hy) * ty));
  }
  float farEdge = max(hx, 0.0) + max(hy, 0.0);   // 뒤쪽 면·오목한 모서리
  float nearEdge = max(-hx, 0.0) + max(-hy, 0.0); // 앞쪽 면·볼록한 모서리
  float k = z / o.y;
  float e = max(smoothstep(0.55, 1.5, farEdge * k), 0.22 * smoothstep(0.8, 2.2, nearEdge * k));
  e *= 1.0 - smoothstep(42.0, 70.0, z);
  outputColor = vec4(mix(inputColor.rgb, lineColor, e * strength), inputColor.a);
}
`;

class InkEffect extends Effect {
  constructor({ thickness = 1, color = '#1b1730', strength = 0.8, sceneryUniforms }) {
    super('InkEffect', INK_FRAG, {
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map([
        ['thickness', new THREE.Uniform(thickness)],
        ['lineColor', new THREE.Uniform(new THREE.Color(color))],
        ['strength', new THREE.Uniform(strength)],
        ...Object.entries(sceneryUniforms),
      ]),
    });
  }
}

// 5.0.0 the one grade of the whole picture, inside the merged pass (no extra full-screen pass, so it costs a phone a few instructions a pixel):
// a gentle S curve, cool shadows against warm highlights, a vignette that darkens toward violet, and a haze over the far end of the field in
// the fog's own colour (view/mood.js writes `haze`: rgb, and how much of it).
const GRADE_FRAG = /* glsl */ `
uniform vec4 haze;
uniform vec4 edge; // 5.0.0: the colour the picture's rim takes while the barn is in danger, and how much (view/siege.js; 0 anywhere else)
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = pow(max(inputColor.rgb, 0.0), vec3(0.4545));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.34);
  c += mix(vec3(-0.010, 0.003, 0.036), vec3(0.026, 0.012, -0.026), smoothstep(0.12, 0.78, dot(c, vec3(0.3, 0.59, 0.11))));
  vec2 q = (uv - vec2(0.5, 0.47)) * vec2(0.95, 1.0);
  c *= mix(vec3(1.0), vec3(0.60, 0.57, 0.70), smoothstep(0.28, 0.80, length(q)));
  c = mix(c, haze.rgb, haze.a * smoothstep(0.70, 1.0, uv.y));
  c = mix(c, edge.rgb, edge.a * smoothstep(0.34, 0.62, max(abs(uv.x - 0.5) * 1.12, abs(uv.y - 0.5))) * 2.2);
  outputColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(2.2)), inputColor.a);
}
`;
class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', GRADE_FRAG, { uniforms: new Map([['haze', new THREE.Uniform(new THREE.Vector4(0.93, 0.70, 0.52, 0.18))], ['edge', new THREE.Uniform(new THREE.Vector4(0, 0, 0, 0))]]) });
  }
}

export class PostFX {
  // The low-memory path keeps depth ink and SMAA using ordinary RGBA8 targets.
  constructor(renderer, scene, camera, { mobile = false, floatTargets = true, cheapAA = false, sceneryUniforms }) {
    this.renderer = renderer;
    this.floatTargets = floatTargets;
    this.composer = new EffectComposer(renderer, {
      frameBufferType: floatTargets ? THREE.HalfFloatType : THREE.UnsignedByteType,
      multisampling: 0,
    });
    this.composer.addPass(new RenderPass(scene, camera));
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (floatTargets) {
      this.ao = new N8AOPostPass(scene, camera, size.x, size.y);
      // 자동 감지를 끄고 값을 직접 정한다(바꾸면 n8ao가 투명용 타깃을 만들거나 치운다)
      this.ao.autoDetectTransparency = false;
      const c = this.ao.configuration;
      c.transparencyAware = AO_TRANSPARENCY_AWARE;
      c.aoRadius = 0.9;
      c.distanceFalloff = 0.9;
      c.intensity = 2.7;
      c.color = new THREE.Color('#3a2233');
      c.halfRes = mobile;
      this.ao.setQualityMode(mobile ? 'Medium' : 'High');
      this.composer.addPass(this.ao);
      this.bloom = new BloomEffect({
        intensity: 0.21,
        luminanceThreshold: 0.92,
        luminanceSmoothing: 0.15,
        mipmapBlur: true,
        radius: 0.6,
      });
    }
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const color = new HueSaturationEffect({ saturation: GRADE.saturation });
    this.grade = color;
    const finish = new GradeEffect();
    this.haze = finish.uniforms.get('haze').value;
    this.edge = finish.uniforms.get('edge').value;
    // 선 굵기는 화면 해상도에 맞춘다(세로 640px당 1px쯤)
    this.ink = new InkEffect({ thickness: Math.max(1, size.y / 640), strength: 0.5, sceneryUniforms });
    const fxList = [this.ink, this.bloom, tone, color, finish].filter(Boolean);
    this.fxPass = new EffectPass(camera, ...fxList);
    this.composer.addPass(this.fxPass);
    this.smaa = new EffectPass(camera, new SMAAEffect({ preset: cheapAA ? SMAAPreset.LOW : mobile ? SMAAPreset.HIGH : SMAAPreset.ULTRA }));
    this.composer.addPass(this.smaa);
    this.bloomUpdate = this.bloom?.update;
  }

  setSize(w, h) {
    this.composer.setSize(w, h, false);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.ink.uniforms.get('thickness').value = Math.max(1, size.y / 640);
  }

  setLevel(level) {
    if (this.ao) this.ao.enabled = level < 1;
    if (this.bloom) {
      // SCREEN blend at zero is the identity. Skip luminance/mip work without rebuilding the ink shader.
      this.bloom.intensity = level < 2 ? 0.21 : 0;
      this.bloom.update = level < 2 ? this.bloomUpdate : skipBloom;
    }
    const aa = level < 3;
    this.smaa.enabled = aa;
    this.fxPass.renderToScreen = !aa;
  }

  render(dt) {
    this.composer.render(dt);
  }

  dispose() {
    // N8AO's Pass disposal sees render targets, but its fullscreen materials
    // live one level deeper. Leave the library's shared triangle geometry alone.
    if (this.ao)
      for (const k of [
        'copyQuad',
        'accumulationQuad',
        'depthDownsampleQuad',
        'depthCopyPass',
        'effectShaderQuad',
        'effectCompositerQuad',
      ]) {
        this.ao[k]?.material?.dispose();
      }
    this.composer.dispose();
  }
}
function skipBloom() {}
